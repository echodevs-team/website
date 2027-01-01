"""Package the reviewed owner archive without modifying it or serving its parent."""

import argparse
import hashlib
from pathlib import Path
import re
import shutil
import stat
import tempfile
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile, ZipInfo


SOURCE_SHA256 = "9747428c63724a377d598e51ea4fd8ba6660f3a28394a7526a8e93199d7f148b"
SOURCE_FILES = {
    "base.js", "icons.js", "assets/lucide-static-license.txt", "fa/OFL.txt",
    "fa/vazir.woff2", "fa/common.css", "fa/common.js", "fa/data.js", "fa/img/credits.txt",
    *(f"fa/{demo}/{name}" for demo in ("counter", "cookbook")
      for name in ("index.html", "app.js", "style.css")),
}
SOURCE_DIRS = {"assets", "fa", "fa/counter", "fa/cookbook", "fa/img"}
IMAGE = re.compile(r"fa/img/[a-z0-9]+\.(?:jpg|webp)")
LANDING = Path(__file__).resolve().parents[1] / "design/restaurant-demo"


def validate_entries(archive):
    files, seen = {}, set()
    entries = archive.infolist()
    if len(entries) > 200 or sum(item.file_size for item in entries) > 20 * 1024**2:
        raise ValueError("Archive exceeds the reviewed static package bounds")
    for item in entries:
        name = item.orig_filename.removesuffix("/")
        directory = item.is_dir()
        expected = name in SOURCE_DIRS if directory else name in SOURCE_FILES or IMAGE.fullmatch(name)
        mode = stat.S_IFMT(item.external_attr >> 16)
        dos_type = item.external_attr & 0x18
        if (not expected or name.casefold() in seen or item.flag_bits & 1
                or mode not in (0, stat.S_IFDIR if directory else stat.S_IFREG)
                or dos_type != (0x10 if directory else 0)
                or item.compress_type not in (ZIP_STORED, ZIP_DEFLATED)
                or (directory and item.file_size)):
            raise ValueError("Unsafe or unexpected ZIP entry")
        seen.add(name.casefold())
        if not directory:
            files[name] = item
    if not SOURCE_FILES.union({"fa/img/0.webp", "fa/img/25.webp"}).issubset(files):
        raise ValueError("Missing demo routes, shared assets or attribution")
    return files


def package(source, output):
    # One open handle for digest and extraction; no extractall or archived permissions.
    with source.open("rb") as incoming:
        if incoming.seek(0, 2) > 8 * 1024**2:
            raise ValueError("Unexpected archive size")
        incoming.seek(0)
        if hashlib.file_digest(incoming, "sha256").hexdigest() != SOURCE_SHA256:
            raise ValueError("Unexpected source digest; review the new input before changing the pin")
        incoming.seek(0)
        with ZipFile(incoming) as archive, tempfile.TemporaryDirectory(prefix="echo-restaurant-", dir=output.parent) as temp:
            files = validate_entries(archive)
            root = Path(temp)
            for name, item in files.items():
                dest = root / name
                dest.parent.mkdir(parents=True, exist_ok=True)
                with archive.open(item) as payload, dest.open("xb") as handle:
                    shutil.copyfileobj(payload, handle)
            for name in ("index.html", "showcase.css"):
                shutil.copyfile(LANDING / name, root / name)
            (root / "robots.txt").write_bytes(b"User-agent: *\nDisallow: /\n")
            staged = root / "package.zip"
            with ZipFile(staged, "x", compression=ZIP_DEFLATED, compresslevel=9) as result:
                for name in sorted([*files, "index.html", "showcase.css", "robots.txt"]):
                    entry = ZipInfo(name, date_time=(2027, 1, 1, 0, 0, 0))
                    entry.external_attr = (stat.S_IFREG | 0o644) << 16
                    result.writestr(entry, (root / name).read_bytes(), ZIP_DEFLATED, compresslevel=9)
            with ZipFile(staged) as result:
                if result.testzip() is not None:
                    raise ValueError("Output archive failed integrity verification")
            staged.chmod(0o600)
            # Atomic publication in the chosen private output directory; refuse overwrites.
            output.hardlink_to(staged)
    with output.open("rb") as result:
        print(f"{hashlib.file_digest(result, 'sha256').hexdigest()}  {output}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path, help="New ZIP in an existing private output directory")
    args = parser.parse_args()
    package(args.source, args.output)
