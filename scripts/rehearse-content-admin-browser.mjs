import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { access, readFile, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { startLocalPostgres } from "./local-postgres.mjs";

// Loopback-only rehearsal: disposable PostgreSQL + ephemeral production HTTP
// server + installed WebKitGTK. No external origin, hosted DB or real data.
const root = fileURLToPath(new URL("../", import.meta.url));
const admin = {
  email: "content-browser-admin@example.invalid",
  password: "Synthetic-Browser-Admin-Pass-42!",
};
const item = {
  slug: "browser-synthetic-project",
  initialTitle: "Browser Synthetic Draft",
  title: {
    fa: "پروژه آزمایشی مرورگر",
    en: "Browser Synthetic Published",
    ar: "مشروع مرورگر تجريبي",
  },
  summary: {
    fa: "خلاصه آزمایشی مرورگر",
    en: "Updated browser synthetic summary",
    enDraft: "Draft browser synthetic summary",
    ar: "ملخص مرورگر تجريبي",
  },
  description: {
    fa: "توضیح کامل آزمایشی مرورگر برای پایگاه داده موقت",
    en: "Updated browser synthetic description for public verification.",
    enDraft: "Draft browser synthetic description for disposable local validation.",
    ar: "وصف مرورگر تجريبي كامل لقاعدة بيانات مؤقتة",
  },
  link: {
    url: "https://example.com/",
    label: {
      fa: "مشاهده پیش‌نمایش",
      en: "View preview",
      ar: "معاينة العرض",
    },
  },
  kind: "internal",
};
const sensitive = [
  admin.email, admin.password, item.slug, item.initialTitle,
  ...Object.values(item.title), ...Object.values(item.summary), ...Object.values(item.description),
  ...Object.values(item.link.label), item.link.url,
];

let cluster;
let server;
let serverOutput = "";
let owner;
let rehearsalPassed = false;
let clusterRemoved = false;
let logClean = false;

function fail(message) {
  throw new Error(message);
}
function hasSyntheticData(text) {
  return sensitive.some((value) => text.includes(value));
}
function waitForExit(child, timeoutMs) {
  if (!child || child.exitCode !== null) return Promise.resolve();
  return Promise.race([
    once(child, "exit"),
    new Promise((resolveTimeout) => setTimeout(resolveTimeout, timeoutMs)),
  ]).then(() => {
    if (child.exitCode === null) child.kill("SIGKILL");
  });
}
function baseEnv() {
  const env = {
    PATH: process.env.PATH ?? "",
    HOME: process.env.HOME ?? "",
    LANG: process.env.LANG ?? "C.UTF-8",
  };
  for (const name of ["LC_ALL", "TMPDIR", "XDG_RUNTIME_DIR", "SWC_NATIVE_BINDING_CACHE"]) {
    if (process.env[name]) env[name] = process.env[name];
  }
  return env;
}

try {
  await access(resolve(root, ".next/BUILD_ID")).catch(() => fail("Production build required; run npm run build first"));
  const reservation = createServer();
  reservation.listen(0, "127.0.0.1");
  await once(reservation, "listening");
  const port = reservation.address().port;
  await new Promise((resolveClose, rejectClose) => reservation.close((error) => error ? rejectClose(error) : resolveClose()));
  const origin = `http://127.0.0.1:${port}`;

  cluster = await startLocalPostgres({ test: true });
  const account = spawnSync(process.execPath, ["scripts/admin-account.mjs", "create", admin.email], {
    cwd: root,
    input: `${admin.password}\n`,
    env: { ...baseEnv(), ADMIN_DATABASE_URL: cluster.adminUrl },
    encoding: "utf8",
    timeout: 15000,
  });
  if (account.status !== 0) fail("Could not create the disjoint disposable admin account");

  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: root,
    env: {
      ...baseEnv(),
      NODE_ENV: "production",
      NEXT_TELEMETRY_DISABLED: "1",
      ECHO_PUBLIC_INDEXING: "false",
      INQUIRIES_ENABLED: "false",
      DATABASE_URL: cluster.appUrl,
      CONTENT_DATABASE_URL: cluster.contentUrl,
      ADMIN_DATABASE_URL: cluster.adminUrl,
      ADMIN_ORIGIN: origin,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  await new Promise((resolveReady, rejectReady) => {
    const timer = setTimeout(() => rejectReady(new Error("Next startup timeout")), 20000);
    const onData = (chunk) => {
      serverOutput = (serverOutput + chunk.toString()).slice(-8000);
      if (serverOutput.includes("Ready in")) { clearTimeout(timer); resolveReady(); }
    };
    server.stdout.on("data", onData);
    server.stderr.on("data", onData);
    server.once("error", () => { clearTimeout(timer); rejectReady(new Error("Next startup failed")); });
    server.once("exit", () => { clearTimeout(timer); rejectReady(new Error("Next exited during startup")); });
  });

  const browserResult = await new Promise((resolveRun, rejectRun) => {
    const browser = spawn("xvfb-run", ["-a", "-s", "-screen 0 1280x1000x24 -nolisten tcp",
      "/usr/bin/python3", resolve(root, "scripts/content-admin-browser-rehearsal.py"), origin], {
      cwd: root, env: { ...baseEnv(), PYTHONIOENCODING: "utf-8" }, stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => { browser.kill("SIGKILL"); rejectRun(new Error("Browser rehearsal timeout")); }, 180000);
    browser.stdout.on("data", (chunk) => { stdout = (stdout + chunk.toString()).slice(-16000); });
    browser.stderr.on("data", (chunk) => { stderr = (stderr + chunk.toString()).slice(-4000); });
    browser.once("error", () => { clearTimeout(timer); rejectRun(new Error("Browser rehearsal could not start")); });
    browser.once("close", (code, signal) => {
      clearTimeout(timer);
      if (code !== 0) {
        const rawDetail = stderr.trim().split("\n").filter((line) => line.trim()).slice(-3).join(" | ");
        const detail = rawDetail ? (hasSyntheticData(rawDetail) ? "(details withheld)" : rawDetail) : `exit ${code ?? signal}`;
        rejectRun(new Error(`Browser rehearsal failed: ${detail}`));
        return;
      }
      try {
        const line = stdout.trim().split(/\r?\n/).filter(Boolean).at(-1);
        resolveRun(JSON.parse(line));
      } catch { rejectRun(new Error("Browser rehearsal returned invalid result")); }
    });
    browser.stdin.end(JSON.stringify({ origin, email: admin.email, password: admin.password, item }));
  });

  if (!browserResult || browserResult.ok !== true || browserResult.slug !== item.slug
    || browserResult.title !== item.title.en || browserResult.checks < 25) {
    fail("Browser rehearsal result did not match the synthetic admin flow");
  }

  owner = new pg.Pool({ connectionString: cluster.ownerUrl, max: 1 });
  const saved = await owner.query(
    `SELECT status, kind, slug, title_fa, title_en, title_ar,
            summary_fa, summary_en, summary_ar, description_fa, description_en, description_ar, links
     FROM portfolio_items WHERE slug=$1`,
    [item.slug],
  );
  if (saved.rowCount !== 1) fail("Published portfolio item was not persisted");
  const row = saved.rows[0];
  if (row.status !== "published" || row.kind !== item.kind || row.slug !== item.slug
    || row.title_fa !== item.title.fa || row.title_en !== item.title.en || row.title_ar !== item.title.ar
    || row.summary_fa !== item.summary.fa || row.summary_en !== item.summary.en || row.summary_ar !== item.summary.ar
    || row.description_fa !== item.description.fa || row.description_en !== item.description.en
    || row.description_ar !== item.description.ar || !Array.isArray(row.links) || row.links.length !== 1
    || row.links[0]?.url !== item.link.url || row.links[0]?.label?.en !== item.link.label.en) {
    fail("Persisted published item did not match browser-edited fields");
  }
  const sessions = await owner.query("SELECT count(*)::int AS count FROM admin_sessions");
  if (sessions.rows[0].count !== 0) fail("Browser sign-out did not revoke the admin session");

  for (const path of [`/en/work/${item.slug}`, "/en/work"]) {
    const response = await fetch(origin + path, { signal: AbortSignal.timeout(10000) });
    const html = await response.text();
    if (response.status !== 200 || !html.includes(item.title.en)
      || (path.includes(item.slug) && (!html.includes(item.summary.en) || !html.includes(item.description.en)
        || !html.includes(item.link.url)))) {
      fail("Public HTTP response did not match the browser-published item");
    }
  }

  await waitForExit(server, 5000);
  if (hasSyntheticData(serverOutput)) fail("HTTP server log contained synthetic admin or content data");
  rehearsalPassed = true;
  console.log("PASS local WebKitGTK/Xvfb admin flow: login -> draft privacy -> edit -> publish -> FA/EN/AR public pages -> sign out");
  console.log("PASS disposable database persistence, session revocation and HTTP server log privacy");
} catch (error) {
  console.error("Local content-admin browser rehearsal failed:", error instanceof Error ? error.message : "unknown error");
  process.exitCode = 1;
} finally {
  if (owner) await owner.end().catch(() => {});
  await waitForExit(server, 5000);
  if (cluster) {
    try {
      cluster.stop();
      const logs = await readFile(`${cluster.directory}/postgres.log`, "utf8");
      logClean = !hasSyntheticData(logs);
      if (!logClean) {
        console.error("FAIL database log privacy check (contents withheld)");
        process.exitCode = 1;
      }
      if (!cluster.directory.includes("/.local/test-pg-")) fail("Unsafe disposable cleanup path");
      await rm(cluster.directory, { recursive: true });
      const exists = await access(cluster.directory).then(() => true, () => false);
      clusterRemoved = !exists;
    } catch {
      console.error("FAIL disposable PostgreSQL cleanup (details redacted)");
      process.exitCode = 1;
    }
  }
  if (rehearsalPassed && logClean && clusterRemoved) {
    console.log("PASS database log privacy and disposable cluster removal");
  }
}
