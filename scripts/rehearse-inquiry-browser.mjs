import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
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
const cases = [
  { locale: "en", fields: { fullName: "Synthetic Browser Rehearsal EN", email: "browser-rehearsal-en@example.invalid", phone: "+442079460018", service: "website", timeline: "Synthetic timeline", description: "Synthetic browser rehearsal only; disposable local PostgreSQL fixture. No real customer data." } },
  { locale: "fa", fields: { fullName: "آزمایش مرورگر ساختگی", email: "browser-rehearsal-fa@example.invalid", phone: "+442079460018", service: "website", timeline: "زمان‌بندی آزمایشی", description: "تمرین مرورگر ساختگی فقط برای پایگاه داده موقت محلی. هیچ داده واقعی مشتری نیست." } },
  { locale: "ar", fields: { fullName: "اختبار متصفح اصطناعي", email: "browser-rehearsal-ar@example.invalid", phone: "+442079460018", service: "website", timeline: "جدول زمني اصطناعي", description: "تدريب متصفح اصطناعي فقط لقاعدة بيانات محلية مؤقتة. لا توجد بيانات عملاء حقيقية." } },
];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const sensitive = cases.flatMap(({ fields }) => [fields.fullName, fields.email, fields.phone, fields.timeline, fields.description]);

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
  for (const name of ["LC_ALL", "TMPDIR", "XDG_RUNTIME_DIR"]) {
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
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: root,
    env: {
      ...baseEnv(),
      NODE_ENV: "production",
      NEXT_TELEMETRY_DISABLED: "1",
      ECHO_PUBLIC_INDEXING: "false",
      INQUIRIES_ENABLED: "true",
      INQUIRY_NETWORK_MODE: "loopback",
      INQUIRY_ORIGIN: origin,
      INQUIRY_DIGEST_SECRET: randomBytes(32).toString("hex"),
      DATABASE_URL: cluster.appUrl,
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
      "/usr/bin/python3", resolve(root, "scripts/inquiry-browser-rehearsal.py"), origin], {
      cwd: root, env: baseEnv(), stdio: ["pipe", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => { browser.kill("SIGKILL"); rejectRun(new Error("Browser rehearsal timeout")); }, 120000);
    browser.stdout.on("data", (chunk) => { stdout = (stdout + chunk.toString()).slice(-16000); });
    browser.stderr.on("data", (chunk) => { stderr = (stderr + chunk.toString()).slice(-4000); });
    browser.once("error", () => { clearTimeout(timer); rejectRun(new Error("Browser rehearsal could not start")); });
    browser.once("exit", (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        const detail = stderr.trim().split("\n").slice(-3).join(" | ");
        rejectRun(new Error(`Browser rehearsal failed${detail ? `: ${detail}` : ""}`));
        return;
      }
      try {
        const line = stdout.trim().split(/\r?\n/).filter(Boolean).at(-1);
        resolveRun(JSON.parse(line));
      } catch { rejectRun(new Error("Browser rehearsal returned invalid result")); }
    });
    browser.stdin.end(JSON.stringify(cases));
  });

  if (!Array.isArray(browserResult) || browserResult.length !== cases.length
    || browserResult.some((item, index) => item.locale !== cases[index].locale || !uuid.test(item.reference))
    || new Set(browserResult.map((item) => item.reference)).size !== cases.length) {
    fail("Browser rehearsal references did not match the three synthetic cases");
  }

  owner = new pg.Pool({ connectionString: cluster.ownerUrl, max: 1 });
  const rows = (await owner.query("SELECT id, full_name, email, phone, service, timeline, description, locale, source_page FROM inquiries")).rows;
  if (rows.length !== cases.length) fail("Unexpected inquiry row count after browser rehearsal");
  const byLocale = new Map(rows.map((row) => [row.locale, row]));
  const references = browserResult.map((item) => item.reference);
  for (const expected of cases) {
    const row = byLocale.get(expected.locale);
    if (!row || !references.includes(row.id)
      || row.full_name !== expected.fields.fullName || row.email !== expected.fields.email
      || row.phone !== expected.fields.phone || row.service !== expected.fields.service
      || row.timeline !== expected.fields.timeline || row.description !== expected.fields.description
      || row.source_page !== `/${expected.locale}`) {
      fail("Persisted inquiry did not match the browser-submitted synthetic case");
    }
  }
  const mappings = await owner.query("SELECT count(*)::int AS count FROM inquiry_submissions WHERE inquiry_id = ANY($1::uuid[])", [references]);
  if (mappings.rows[0].count !== cases.length) fail("Replay metadata count did not match saved inquiries");

  const paths = [`/api/inquiries/${references[0]}`, "/api/inquiries"];
  for (const path of paths) {
    const response = await fetch(origin + path, { signal: AbortSignal.timeout(5000) });
    const body = await response.text();
    if (![404, 405].includes(response.status) || sensitive.some((value) => body.includes(value))) {
      fail("Unauthenticated API readback was not refused without data");
    }
  }

  await waitForExit(server, 5000);
  if (hasSyntheticData(serverOutput)) fail("HTTP server log contained synthetic request data");
  rehearsalPassed = true;
  console.log("PASS 3 localized browser form submissions (WebKitGTK/Xvfb) persisted to disposable PostgreSQL with replay metadata");
  console.log("PASS unauthenticated readback refused; HTTP server log privacy check passed");
} catch (error) {
  console.error("Local browser inquiry rehearsal failed:", error instanceof Error ? error.message : "unknown error");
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
