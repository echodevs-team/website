// Production HTTP with the A15 seed and then no published records. No shared
// credentials, admin sessions, external navigation, or inquiry payloads.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { rm } from "node:fs/promises";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { JSDOM } from "jsdom";
import pg from "pg";
import { startLocalPostgres } from "./local-postgres.mjs";

const cluster = await startLocalPostgres({ test: true });
let child;
let exited;
let owner;
try {
  const socket = createServer().listen(0, "127.0.0.1");
  await once(socket, "listening");
  const { port } = socket.address();
  await new Promise((resolve, reject) => socket.close((error) => error ? reject(error) : resolve()));
  const origin = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    stdio: "ignore",
    env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: "production", NEXT_TELEMETRY_DISABLED: "1",
      CONTENT_DATABASE_URL: cluster.contentUrl, INQUIRIES_ENABLED: "false", ECHO_PUBLIC_INDEXING: "false" },
  });
  exited = once(child, "exit");
  const request = (path, method = "GET") => fetch(origin + path, { method, redirect: "manual", signal: AbortSignal.timeout(3000) });
  let ready = false;
  for (let attempt = 0; attempt < 80 && child.exitCode === null; attempt++) {
    try { if ((await request("/robots.txt")).ok) { ready = true; break; } } catch (error) {
      if (!(error instanceof TypeError)) throw error;
    }
    await delay(150);
  }
  assert.ok(ready, "Disposable production server is ready");
  const statusNote = {
    fa: "در این پیش‌نمایش، ارسال درخواست پروژه از طریق فرم ممکن نیست.",
    en: "This preview does not accept project inquiries through the form.",
    ar: "لا تستقبل هذه المعاينة طلبات المشاريع عبر النموذج.",
  };
  const routes = ["", "/services", "/work", "/about", "/contact", "/privacy", "/work/graphdesk"];
  for (const published of [true, false]) {
    if (!published) {
      owner = new pg.Client({ connectionString: cluster.ownerUrl });
      await owner.connect();
      assert.equal((await owner.query("UPDATE portfolio_items SET status='draft' WHERE slug='graphdesk' AND status='published'")).rowCount, 1);
      assert.equal((await owner.query("UPDATE contact_channels SET status='draft' WHERE kind='email' AND status='published'")).rowCount, 1);
    }
    for (const locale of ["fa", "en", "ar"]) {
      for (const route of routes) {
        const path = `/${locale}${route}`;
        const draft = !published && route === "/work/graphdesk";
        const response = await request(path);
        assert.equal(response.status, draft ? 404 : 200, path);
        const dom = new JSDOM(await response.text());
        try {
          const doc = dom.window.document;
          assert.equal(doc.documentElement.lang, locale, path);
          assert.match(doc.querySelector('meta[name="robots"]')?.content ?? "", /\bnoindex\b/, path);
          if (draft) { assert.doesNotMatch(doc.documentElement.textContent, /GraphDesk/u, path); continue; }
          assert.equal(doc.querySelector('meta[name="robots"]').content, "noindex, nofollow", path);
          const emails = [...doc.querySelectorAll('a[href^="mailto:"]')];
          assert.ok(published ? emails.length > 0 : emails.length === 0, path);
          for (const email of emails) {
            assert.equal(email.getAttribute("href"), "mailto:echodevs.team@gmail.com", path);
            assert.equal(email.querySelector("bdi")?.dir, "ltr", path);
          }
          if (route === "" || route === "/work") {
            assert.equal(!!doc.querySelector(`main a[href="/${locale}/work/graphdesk"]`), published, path);
            assert.equal(!!doc.querySelector(route === "" ? ".portfolio-empty" : "#internal.work-empty"), !published, path);
          }
          if (route === "/about") assert.ok(doc.querySelector(".about-team-empty"), path);
          if (route === "/work/graphdesk") {
            assert.equal(doc.title, "GraphDesk — Echo Devs", path);
            assert.ok(doc.querySelector('main[data-work-kind="internal"]'), path);
            assert.equal(doc.querySelectorAll("main img, #work-detail-links").length, 0, path);
          }
          if (route === "" || route === "/contact") {
            const form = doc.querySelector(".inquiry-form");
            assert.ok(form?.getAttribute("aria-describedby")?.split(" ").includes("inquiry-availability"), path);
            assert.equal(doc.getElementById("inquiry-availability")?.textContent, statusNote[locale], path);
          }
        } finally { dom.window.close(); }
      }
      for (const slug of ["analytics", "chat", "booking", "missing"]) {
        assert.equal((await request(`/${locale}/work/${slug}`)).status, 404);
      }
    }
    assert.doesNotMatch(await (await request("/sitemap.xml")).text(), /<loc>/u);
    assert.equal((await request("/api/inquiries", "POST")).status, 503);
    console.log(`PASS ${published ? "A15 seed" : "no published records"}: 21 localized documents, 12 excluded slugs, robots/sitemap and disabled inquiry`);
  }
} finally {
  if (child) { child.kill("SIGTERM"); await exited; }
  try { await owner?.end(); } finally {
    cluster.stop();
    await rm(cluster.directory, { recursive: true });
  }
}
