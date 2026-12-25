// Prove the standalone hosted-inquiry tests fail when security expectations regress.
// Copy only the reviewed test and its local modules, never .env, Git state or reference assets.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const inputs = [
  "tests/standalone/inquiry-hosted.test.mjs",
  "src/lib/db/managed-tls.mjs",
  "scripts/inquiry-ingress.mjs",
];

const cases = [
  {
    name: "managed-TLS refusal",
    file: "src/lib/db/managed-tls.mjs",
    from: "url.search || url.hash || /[?#]/.test(value) ||",
    to: "false ||",
    expected: [/✖ TLS config fails closed/u, /Missing expected exception/u],
  },
  {
    name: "signing",
    file: "scripts/inquiry-ingress.mjs",
    from: 'createHmac("sha256", secret)',
    to: 'createHmac("sha256", "regressed-signing-key")',
    expected: [/✖ signs actual local peer/u, /AssertionError/u],
  },
  {
    name: "origin rejection",
    file: "scripts/inquiry-ingress.mjs",
    from: 'if (single(req, "origin") !== origin || single(req, "sec-fetch-site") === "cross-site") throw new Refusal(403);',
    to: 'if (single(req, "sec-fetch-site") === "cross-site") throw new Refusal(403);',
    expected: [/✖ rejects cross-origin/u, /201 !== 403/u],
  },
  {
    name: "header stripping",
    file: "scripts/inquiry-ingress.mjs",
    from: '"x-echo-client-ip": ip,',
    to: '"x-echo-client-ip": single(req, "x-echo-client-ip") ?? ip,',
    expected: [/✖ signs actual local peer/u, /actual: '203\.0\.113\.1'/u, /expected: '127\.0\.0\.1'/u],
  },
  {
    name: "trusted peer",
    file: "scripts/inquiry-ingress.mjs",
    from: "if ((peers.size && !peers.has(peer)) || (!peers.size && !loopback(peer))) throw new Refusal(403);",
    to: "if (!peers.size && !loopback(peer)) throw new Refusal(403);",
    expected: [/✖ requires explicit proxy peer/u, /201 !== 403/u],
  },
];

async function expectFailure(regression) {
  const temporary = await mkdtemp(join(tmpdir(), "echo-standalone-ci-"));
  try {
    for (const input of inputs) {
      const destination = join(temporary, input);
      await mkdir(dirname(destination), { recursive: true });
      await cp(join(root, input), destination, { errorOnExist: true, force: false });
    }
    const target = join(temporary, regression.file);
    const source = await readFile(target, "utf8");
    assert.equal(
      source.split(regression.from).length - 1,
      1,
      `${regression.name}: expected one fixture target in ${regression.file}`,
    );
    await writeFile(target, source.replace(regression.from, regression.to), "utf8");

    const result = spawnSync("node", ["--test", "tests/standalone/inquiry-hosted.test.mjs"], {
      cwd: temporary,
      encoding: "utf8",
      env: { ...process.env, NO_COLOR: "1" },
      timeout: 60_000,
      maxBuffer: 1024 * 1024,
    });
    if (result.error) throw result.error;
    assert.equal(result.signal, null, `${regression.name} must not pass by being killed`);
    assert.ok(Number.isInteger(result.status) && result.status !== 0, `${regression.name} unexpectedly passed`);
    const output = result.stdout + result.stderr;
    for (const pattern of regression.expected) {
      assert.match(output, pattern, `${regression.name} failed for the wrong reason`);
    }
    console.log(`PASS negative standalone ${regression.name}: exit ${result.status}`);
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

try {
  for (const regression of cases) await expectFailure(regression);
} finally {
  console.log("Removed disposable standalone negative-check copies; project source was not edited");
}
