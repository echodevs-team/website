# Hosted inquiry staging candidate

This is a candidate for the existing EchoDevs staging environment, not a production or deployment approval. It was merged into `main` via PR #1 (`8ad7b9a323113afde80caae8ed1ae64f78f73e9a`, 2026-12-19) as undeployed preparatory code; merge is not staging acceptance. Leave public intake disabled until the checks below pass. No secrets belong in Git, CLI arguments, URLs shown in tickets, or logs.

## Services and trust

- The existing Next.js handler remains the authoritative validation, storage, replay and rate-limit layer. `scripts/inquiry-ingress.mjs` signs only `POST /api/inquiries` and forwards from a fixed loopback origin. It checks the exact browser origin, bounds the request, forwards an allowlist and replaces any client-supplied identity/signature. Set `INQUIRY_ORIGIN`, `INQUIRY_PROXY_SECRET` (independent random secret, also supplied to Next), `INQUIRY_INGRESS_BACKEND` (e.g. `http://127.0.0.1:3000`), and optional listener `INQUIRY_INGRESS_BIND` / `INQUIRY_INGRESS_PORT` (defaults: 127.0.0.1 / 3001).
- For a real host, the front router must send only `/api/inquiries` to this ingress and prevent direct public reachability of the backend's inquiry route. The router must overwrite a dedicated header with a single verified client IP. Set `INQUIRY_INGRESS_TRUSTED_PEERS` to the verified exact router addresses and `INQUIRY_INGRESS_VERIFIED_IP_HEADER` to that header's lowercase name. Never set these based on an unverified forwarded header, a guessed proxy address, or a broad cluster range. Loopback-only mode is for synthetic local calls, not for proxying public traffic. Until the actual Runflare route and trust contract are demonstrated, this is a deployment gate, not a reason to bypass the signed-proxy requirement. Keep Next's `INQUIRY_NETWORK_MODE=signed-proxy` for the hosted test.
- For the app, set `INQUIRY_DATABASE_MODE=managed-tls` and supply `DATABASE_URL` using an application-only login. For the existing CLI's `list` / `show`, set `INQUIRY_OPERATOR_MODE=managed-tls` and supply `OPERATOR_DATABASE_URL` using a separate reader-only login. Set `INQUIRY_DB_TLS_HOST` to the actual verified internal hostname and `INQUIRY_DB_TLS_CA_FILE` to a mounted PEM containing exactly one trusted CA certificate. The client verifies both chain and hostname and rejects URL parameters that could override TLS. Do not copy the staging server private key into the app. Do not use database-owner credentials for either login. Managed CLI erasure, backup and restore are intentionally not enabled.
- Preserve the existing local Unix-socket paths by leaving the new mode variables unset in local development. The CLI continues to require explicit private output, even for access over TLS.

## Before opening intake

1. Confirm the Runflare edge route, header overwrite, verified peer source, backend isolation, and secret injection without showing any real values. Test that a client-supplied identity is replaced, that requests directly to the backend without a valid signature are refused, and that the form can fail without a success message. If the provider cannot supply this routing contract, leave intake disabled and use an isolated loopback rehearsal.
2. Apply migrations with the migration identity, and verify separate writer/reader access. Verify certificate hostname and trust, reject a false hostname or CA, and record the staging certificate expiration. Set the exact staging HTTPS origin; no production origin changes.
3. In an isolated staging test, send one obviously synthetic request through the actual form. Expect HTTP 201 only after the commit and one matching record from `inquiries:ops show`. Replay the same key and payload; confirm 200 and no second record. Confirm the reader cannot update, the unauthenticated route cannot read, and no diagnostic logs or public response contain submitted data. Clean up the synthetic fixture using the approved operator path. Keep public intake off outside the authorized test window.
4. Rollback: unset `INQUIRIES_ENABLED` first, restore the previous ingress routing and app release, and retain the private DB. Do not delete the database or disable TLS as a workaround.

## Candidate validation

From a checkout with the patch applied: `node --test tests/standalone/inquiry-hosted.test.mjs`; this covers signing, spoofed headers, proxy trust, bounded bodies and TLS configuration using an isolated backend fixture, not the live site. A separate disposable PostgreSQL 18.6 fixture also validated authenticated CLI list/show and private output, rejection of a TLS downgrade, refusal of remote deletion, and rejection of a reader login with a column-level write grant. The full deployed browser-to-database flow and Runflare ingress are not yet verified.

Validated again on the `staging/hosted-inquiries` branch based on `f810c0e` (2026-12-19); PR #1 merged that tree unchanged into `main` as `8ad7b9a`:

- `git diff --check`: PASS.
- `node --test tests/standalone/inquiry-hosted.test.mjs`: PASS, 6/6 tests.
- `npm run build`: PASS (35 static pages); `npm run lint`, `npm run typecheck`: PASS; `npm test`: PASS, 41 files / 455 tests.
- `npm run test:inquiries -- --http`: PASS, 4 files / 40 tests, database log privacy check PASS.
- `npm run test:operations`: PASS, 1 file / 14 tests, database log privacy check PASS.
- `node scripts/audit-secrets.ts` (clean tree): PASS, 277 tracked text files and 13 build output files clean.
- Disposable local PostgreSQL 18.6 TLS fixture (loopback only, synthetic self-signed CA/server certificate, removed afterwards): verified a real `managedTlsOptions` connection with `pg_stat_ssl.ssl = true` as reader, private 0600 `inquiries:ops list` readback, refusal of managed deletion, refusal of a reader login with a column-level write grant, and refusal of host mismatch and non-CA certificate.

No deployment, DNS, Runflare or server-credential change was performed. The deployed browser-to-database flow, real staging certificate/CA, Runflare route/header/trusted-peer contract and staging migrations/readback/cleanup remain unverified; `INQUIRIES_ENABLED` stays `false` until authorized staging checks pass.

**ECHO-211 follow-up (2026-12-20):** the standalone test and a negative failure-propagation helper (`scripts/check-standalone-ci-failures.mjs`) are wired into `.github/workflows/ci.yml` as two separate blocking steps after the unit tests. They remain loopback/synthetic-only and require no hosted DB, staging/production endpoint or credentials. Implementation and local verification are complete (standalone 6/6 PASS; five injected regressions each fail with expected diagnostics; no project source changes), and hosted verification succeeded in CI run `50587953745` (job `156095305788`) at commit `9de52ec`; see `docs/CI.md`.
