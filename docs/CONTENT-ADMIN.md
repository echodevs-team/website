# Content admin and owner-managed launch content

**Status: PARTIAL.** The slice was implemented and runtime-validated locally on
`integration/v1-staging-candidate`. On 2026-12-28 it passed lint, typecheck, unit tests,
production build, server-rendered HTTP smoke, disposable PostgreSQL
migration/role/admin-flow tests and a local WebKitGTK/Xvfb admin-to-public
rehearsal. Hosted/managed-TLS provisioning, owner-supplied facts, native and
editorial copy review, legal/privacy approval and browser/mobile/accessibility
acceptance remain open. No deployment, push, public intake or indexing is
authorized. This document is the operator/developer guide for the lightweight
content panel approved with the 2026-12-27 launch-content update.

## ECHO-408 independent review findings

Source inspected at `9512e80c2e73a0bda16b71e02c07e750568be1e0` on
`integration/v1-staging-candidate`. GitHub Actions
[run 52462555445](https://github.com/echodevs-team/website/actions/runs/52462555445)
completed successfully at that SHA. It did not exercise the disposable PostgreSQL
content-admin suite or the managed provider. ECHO-408 stays **PARTIAL**;
R01–R03 are **PARTIAL**; R04–R07 are **OPEN**. The original findings came
from source review. The entries distinguish local evidence from remaining checks.

### ECHO-408-R01 — High · PARTIAL · Managed TLS consistency

- **Root cause:** Both operator tools previously handed raw URLs to `pg` instead
  of applying the runtime's CA and hostname verification policy.
- **Implemented:** The content/admin pools and both CLIs use the shared managed
  TLS verifier or the explicit Unix-socket path; the roles remain separate.
- **Local evidence:** `PG-CONTENT-MANAGED-TLS` covers both real operator CLIs
  and runtime pools against disposable PostgreSQL, including certificate and
  configuration refusal, no cleartext fallback, and Unix-socket operation.
  See the QA registry for clean-commit results.
- **Remaining:** Obtain separately approved staging access, the provider's DNS
  name and CA, and scoped operator and runtime credentials. No hosted database
  connection or deployment was attempted in R01.
- **Full acceptance:** Both tools and the content/admin runtime pools connect in the
  approved hosted setup with the expected CA and hostname. In a disposable
  fixture, each managed path refuses an untrusted certificate and a hostname
  mismatch; local socket workflows still pass.

### ECHO-408-R02 — High · PARTIAL · Session invalidation concurrency

- **Root cause (source review):** Session issuance previously used the account ID
  alone after password verification; it did not recheck the account state.
- **Synchronization:** Login reads the password hash and account revision together
  and verifies the password without holding any row lock. One SQL statement then
  locks the account row and inserts only while the same revision is enabled.
  A rejected issuance returns the existing generic 401 without a session cookie.
- **Transaction boundary:** Migration 004 adds an opaque account revision and a
  trigger for updates to the password or disabled state. The same transaction
  rotates the revision and deletes the account's sessions while holding the row
  lock. If issuance commits first, the update revokes it; if the update commits
  first, issuance cannot use the previous revision. Rollback restores both the
  revision and sessions. Any successful reset, disable or enable rotates the
  revision. The database enforces this across app instances.
- **Acceptance:** Controlled overlaps with reset and disable must leave no
  usable sessions authorized by the prior state, including after re-enable.
  Previously issued sessions must be revoked and current credentials must work.
- **Local HTTP evidence:** `PG-ADMIN-SESSION-REVISION` covers six real login
  overlaps across two loopback instances: reset, disable, and disable/re-enable
  in both commit orders. PostgreSQL lock observations confirm the overlap; the
  fixture-only insert barrier requires no production hooks. When the account
  change commits first, login returns generic `401` with no cookie and no
  surviving session. When issuance commits first, its cookie works before the
  account change commits and is rejected by both instances afterward. The
  disable/re-enable overlap ends enabled in the same transaction; separate
  committed disable and enable are also covered and do not restore old cookies.
  Fresh credentials work, and the existing logout and expiry tests still run.
- **Migration evidence:** The existing upgrade fixture verifies that migration
  004 preserves the account, password hash and disabled status, sets a revision
  and removes pre-migration sessions. The transaction tests verify revision
  rotation, revocation and rollback on the installed trigger, and the role
  tests verify reader/admin/inquiry separation on the migrated schema. The
  [worker stop requirement](#database-and-least-privilege-roles) is unchanged.
- **Review and limits:** The independent reviewer accepted the new HTTP
  concurrency evidence for the published `0352727` baseline. Only the fixed
  implementation was exercised; no dynamic vulnerable-baseline comparison
  exists. This records evidence acceptance, not finding closure. Revocation
  does not cancel requests that already passed authentication.

### ECHO-408-R03 — High · PARTIAL · Admin login availability

- **Application behavior:** `src/lib/admin/rate-limit.ts` and
  `src/app/admin/api/login/route.ts` charge the shared global and normalized
  account budgets before password verification (30 global, 5 per account per
  fixed 15-minute window). A global rejection does not charge the account
  bucket; an account rejection still charges the global bucket. Rejections
  neither issue sessions nor extend either window. `429` includes an integer
  `Retry-After` from 1 to 900 seconds, even with correct credentials. Successful
  sign-in clears only that account's counter. No runtime policy changed.
- **Local evidence:** `PG-CONTENT-ADMIN-HTTP` exercises both budget boundaries
  across two production-build loopback app instances sharing disposable
  PostgreSQL. Deterministic fixtures advance each affected window separately;
  correct credentials recover, failures for existing/unknown/disabled accounts
  stay generic, and fixture logs are checked for sensitive data. R02 database
  and HTTP regressions run in the same suite. This is not ingress evidence or
  a guarantee of hosted recovery time.
- **Risk:** Traffic that can reach login shares those budgets and can delay even
  a valid sign-in. `ADMIN_ORIGIN` and `Sec-Fetch-Site` checks protect the browser
  request boundary; they do not prove operator identity. The application has no
  independent ingress gate. Account CLI changes are not a rate-limit reset.
- **Acceptance:** Document tested abuse and legitimate sign-in/recovery scenarios
  against the approved ingress. Unauthorized traffic is denied or throttled,
  rejected logins keep bounded retry guidance, and an authorized operator can
  regain access within a documented recovery window without disabling protections.

#### Proposed ingress requirements (not implemented or approved)

- Require a fail-closed, independently authenticated operator gate for `/admin`
  and all `/admin/**`, including login POSTs. Prefer named, revocable operator
  identities with MFA at the gate or an approved authenticated private access
  path. Keep application passwords, sessions, origin/CSRF checks and both
  budgets in force behind the gate. Rate-limit at ingress as defense in depth
  using verified identity or trusted edge metadata, not client-supplied headers.
  Public throttling alone does not ensure distributed traffic cannot consume the
  shared allowance.
- Make the app origin reachable only through trusted ingress. Apply equivalent
  rules across replicas, host aliases, and normalized/routed admin paths. Deny
  unauthorized traffic before it reaches the app; do not make public marketing,
  inquiry or published media routes private. Monitor aggregate ingress denials
  and application `429`s without recording login bodies, credentials, cookies,
  CSRF values or database URLs.

#### Proposed operator recovery (no emergency access or counter resets)

1. On `429`, stop retries, note the time and `Retry-After`, and contact the
   named incident operator through the approved out-of-band channel. Use only
   sanitized status and counts. Have that operator confirm the trusted ingress
   is containing the traffic and that the owner's authorized access still works
   at the gate; keep the origin closed. Do not retry on a different instance.
2. With traffic contained and retries paused, allow the affected fixed windows
   to expire. Wait at least the advertised interval before any retry; if the
   affected windows are not known, allow up to one full 15-minute window after
   containment before a single retry through normal gated sign-in. If `429`
   persists, escalate and verify containment; the application window is not a
   recovery SLA and does not include incident response or infrastructure downtime.
3. If there is a separate credential or account incident, a named authorized
   operator on the protected administration path uses the existing
   [account CLI](#local-setup) with scoped credentials and verified TLS. Use
   `disable` to contain a compromised account; after identity verification use
   `reset-password` and, when authorized, `enable`. These operations revoke
   sessions under R02 and do not clear either login budget. Never reset a password
   solely for a `429`, edit counters, create a fallback account, or disable rate
   limiting. Confirm ordinary sign-in and record the recovery outcome without
   credentials or identifying payloads.

**Owner decisions:** Approve the ingress model, who may access/revoke it, the
named incident operator and escalation path, log handling, and a recovery time
target. Separately approve staging access with synthetic accounts and R01 TLS
settings; no provider or recovery policy is approved here.

**Staging acceptance still required:** With the approved ingress active, verify
unauthorized admin traffic is stopped before it spends application budget,
including alternate routes to the app origin. Confirm public routes still work.
Use synthetic accounts to verify authorized sign-in, both application `429` and
bounded retry responses, time to recover after containment, and R02 revocation.
Verify redaction in ingress/app/database logs and record the measured recovery
window against the approved target without bypasses or counter resets.

### ECHO-408-R04 — Medium · OPEN · Media lifecycle management

- **Confirmed:** `src/components/admin/admin-panel.tsx` and
  `src/app/admin/api/media/route.ts` upload before the parent record is saved.
  Canceling an edit does not remove that asset. `src/lib/content/admin-repository.ts`
  replaces references or deletes parent records without deleting the asset row.
  In `db/migrations/003_content_admin.sql`, deleting a media row would remove
  portfolio links or null team references; foreign keys alone are not a cleanup guard.
- **Risk to measure:** The amount of unreferenced storage and the retention window
  needed for in-progress edits are not established.
- **Proposed:** Define a dry-run inventory against all references, not published
  views; add a grace period and recheck references atomically before any deletion.
- **Dependencies:** Retention and recovery policy, disposable media fixtures and
  coordination with R07 on in-progress editor saves and retries.
- **Acceptance:** Dry-run output lists eligible IDs and byte totals without writes.
  Fixture cleanup removes only aged, unreferenced assets from canceled uploads,
  replacements or deletions. Shared, draft, published and recently uploaded
  assets remain intact, including when a reference is added during cleanup.

### ECHO-408-R05 — Medium · OPEN · Database dependency and public availability

- **Confirmed:** Marketing pages under `src/app/[locale]/(marketing)/` are
  `force-dynamic`. Configured reads in `src/lib/content/repository.ts` propagate
  DB errors; an unset URL returning empty content is not an outage fallback.
  `src/proxy.ts` fetches the full ordered published-slug list to check one slug.
  The work detail page separately looks up the item in metadata and rendering.
  `src/lib/db/client.ts` caps content/admin/inquiry pools at 4/3/4 per process,
  respectively; these are not deployment-wide limits.
- **Risk to measure:** Actual outage status/UX, duplicate query cost, saturated
  latency and total connection demand at expected replica counts are unmeasured.
- **Proposed:** Document and test a route-by-route failure/recovery policy. Measure
  before choosing optimizations such as a targeted slug check or request-local
  reuse; preserve real localized 404s and published-only reads.
- **Dependencies:** Representative synthetic data and load, provider connection
  budget and replica count, approved staging for provider-specific measurements.
- **Acceptance:** Record status and UX for DB outage and recovery, plus query
  counts, query plans, p50/p95 latency and peak connections at a stated load.
  Keep connections within the provider budget and show before/after evidence for
  any optimization, or document why no change is justified. Verify a DB error is
  not treated as a missing slug and drafts remain private.

### ECHO-408-R06 — Medium · OPEN · Hosted CI coverage

- **Confirmed:** `scripts/test-content-admin.mjs` starts disposable PostgreSQL and
  selects `tests/integration/content-migration-roles.test.ts` and
  `tests/integration/content-admin-http.test.ts`; the HTTP suite uses a production
  build. `.github/workflows/ci.yml` builds the app and runs unit, standalone
  inquiry and registry/reference checks but does not run this suite.
- **Proposed:** Add a blocking hosted check that runs the existing command after
  a production build on a compatible runner, with isolated fixture configuration.
- **Dependencies:** Pinned Node/npm, locked embedded PostgreSQL dependencies,
  compatible runner and production build. No managed DB or production secrets.
- **Acceptance:** A fresh hosted run executes both integration files with no
  skips, checks log privacy and removes the cluster. A failing assertion fails
  the job. All DB access uses disposable local fixtures, without external DB access.

### ECHO-408-R07 — Medium · OPEN · Content mutation consistency

- **Confirmed:** `src/components/admin/admin-panel.tsx` reports an action's
  success only after list refresh and clears create forms only after that refresh.
  A successful write and failed refresh can leave an error notice and the original
  create form. `src/lib/content/admin-repository.ts` inserts without a replay key
  and updates by ID without checking a prior revision. Migration 003 enforces
  unique portfolio slugs, but that is not replay protection for all entities.
- **Risk to verify:** Repeating a create may duplicate team/contact records;
  concurrent editors may overwrite newer content. These outcomes were not reproduced.
- **Proposed:** Distinguish committed, unsaved and unconfirmed writes from list
  refresh failures; reconcile using returned records, make creates replay-safe,
  and add stale-write conflict handling.
- **Dependencies:** Disposable HTTP/browser fixtures, a retry/version contract for
  the three entity types and coordination with the R04 media grace period.
- **Acceptance:** A forced refresh failure after a commit shows the saved state
  and a refresh-only retry. A failed write preserves unsaved input. A replay after
  a lost response results in one row per create intent for each entity type.
  Two edits from the same revision produce one accepted update and one explicit
  stale conflict; the rejected editor keeps their input and can reload or reconcile.

## Scope

The panel manages only three public content groups plus their images:

- **Portfolio:** title, summary, description in `fa`/`en`/`ar`, slug, kind
  (`internal` or `client`, never `concept`), ordered images, and optional
  verified HTTPS links.
- **Team directory:** name, role/specialty in `fa`/`en`/`ar`, optional image and
  profile link. There is no invented team content; with no published members,
  About shows an honest empty directory state.
- **Contact channels:** email, international phone or HTTPS link with localized
  labels. The approved seed is the public email `echodevs.team@gmail.com`;
  additional channels are published only after owner approval.

It does **not** read or display inquiries. Inquiry records stay on the existing
insert-only `echo_app` path; content/admin roles have no privileges on inquiry
tables, submission metadata or `schema_migrations`. There is no public sign-up,
default account, password reset email flow, or public admin API without a
session.

## Database and least-privilege roles

Migration `db/migrations/003_content_admin.sql` is additive and adds:

- `media_assets` (WebP bytes in `bytea`, dimensions, byte size, SHA-256, alt text),
  `team_members`, `portfolio_items`, `portfolio_media`, `contact_channels`;
- `admin_users`, `admin_sessions`, `admin_login_attempts` (no seeded account);
- `security_barrier` views `published_portfolio`, `published_portfolio_media`,
  `published_team_members`, `published_contact_channels`, `published_media`,
  which expose published rows only;
- deterministic owner-approved seeds: GraphDesk as an internal product under
  active development (no stack, links, images, metrics or client results) and
  the approved public email channel.

Migration `004_admin_session_revision.sql` adds the account revision and
the transactional revocation trigger. When separately authorized to deploy,
stop old admin login workers before applying migration 004, verify migrations,
then start only the updated workers. The migration preserves accounts, passwords
and disabled status, but clears existing admin sessions once: administrators
must sign in again. Do not resume old writers after applying the migration.

`scripts/provision-content-roles.mjs` creates two `NOLOGIN` capability groups:

| Group | Privileges |
|---|---|
| `echo_content_reader` | `SELECT` on the five `published_*` views only |
| `echo_content_admin` | `SELECT/INSERT/UPDATE/DELETE` on the content and admin tables only |

The script creates **no logins and no memberships**. Provision dedicated login
roles separately and grant membership only through these groups (for example a
public-content login that inherits `echo_content_reader`, and an admin login
that inherits `echo_content_admin`). Keep inquiry credentials distinct. Managed
deployments must run migrations and role provisioning with owner credentials,
then keep `MIGRATION_DATABASE_URL` out of the application runtime.

### Managed PostgreSQL connection settings

| Consumer | Dedicated URL | Required mode for TCP | Expected DNS hostname / trusted CA file |
|---|---|---|---|
| Public content pool | `CONTENT_DATABASE_URL` (published-view reader) | `CONTENT_DATABASE_MODE=managed-tls` | `CONTENT_DB_TLS_HOST` / `CONTENT_DB_TLS_CA_FILE` |
| Admin runtime and account CLI | `ADMIN_DATABASE_URL` (content admin login) | `ADMIN_DATABASE_MODE=managed-tls` | `ADMIN_DB_TLS_HOST` / `ADMIN_DB_TLS_CA_FILE` |
| Content role provisioning CLI | `MIGRATION_DATABASE_URL` (migration/owner login) | `MIGRATION_DATABASE_MODE=managed-tls` | `MIGRATION_DB_TLS_HOST` / `MIGRATION_DB_TLS_CA_FILE` |

Use the provider's expected DNS hostname both in the URL and the matching
`*_DB_TLS_HOST`. The server certificate must verify for that hostname. Use a
`postgresql://` URL with user, password, database and optional port, but no
query string or fragment (including `sslmode`, `sslrootcert` or a `host`
override). Point `*_DB_TLS_CA_FILE` to a readable, trusted, single PEM **CA
certificate** supplied or verified by the provider, not a leaf certificate,
private key or bundle. Mount it read-only at a stable path and verify its
provenance and rotation before replacing it. The shared policy requires TLS
1.2 or newer and rejects missing/invalid settings, untrusted certificates
and name mismatches without retrying in cleartext. Operator failures exit
nonzero with database details withheld; correct the configuration, never
disable verification.

For the generated disposable Unix-socket URLs, leave the corresponding mode,
hostname and CA file unset. In that case the shared path accepts only the
generated URL form (`localhost` with a single absolute `host` socket path),
not TCP or extra connection options. Inquiry connection policy is unchanged.

## Local setup

Requirements for these steps: Node 24 and the project-local dependencies.
Local validation on 2026-12-28 used Node v24.22.1 / npm 11.19.1 from the
installed toolchain with the committed project-local dependencies; it did not
install or upgrade global packages. All database verification used a disposable
embedded PostgreSQL cluster on a private Unix socket under `.local/test-pg-*`.

1. Start a disposable local PostgreSQL cluster (private Unix socket, loopback
   only, randomly generated local passwords written to ignored `.local/`):
   `npm run db:dev`. Leave it running in that foreground session.
2. In another terminal, the generated ignored `.local/dev-pg/app.env` carries
   `CONTENT_DATABASE_URL`, `ADMIN_DATABASE_URL` and
   `ADMIN_ORIGIN=http://127.0.0.1:3000`. Start the app with the environment
   loaded, for example `npm run dev:inquiries` (runs `next dev` on
   `127.0.0.1:3000`); that command does not enable inquiry intake.
3. Create the first owner account interactively (there is no default account):
   `node --env-file=.local/dev-pg/app.env scripts/admin-account.mjs create owner@example.invalid`.
   The script prompts for a hidden password of 12–200 characters on a TTY, or
   reads the first line from stdin when piped. It stores an scrypt hash; it does
   not create a default email or password. `list`, `disable`, `enable` and
   `reset-password` (which revokes existing sessions) are available. Treat the
   password as a secret and never paste it into tracked files or logs.
4. Open `http://127.0.0.1:3000/admin/login` in a browser on the same host (or
   through an approved localhost-only tunnel) and sign in.

For a separately authorized hosted setup, apply migrations using the approved
provider procedure with a verified TLS connection and migration/owner access.
The R01 `MIGRATION_*` TLS policy covers content role provisioning, not the
general `db:migrate` command. Then use only the operator settings needed for
each command. For example, on an authorized terminal using separate, protected
environment files outside the checkout (or equivalent injected secrets):

```bash
node --env-file=/secure/operator/content-roles.env scripts/provision-content-roles.mjs
node --env-file=/secure/operator/content-admin.env scripts/admin-account.mjs create owner@example.invalid
```

Create the separate logins/memberships through the approved provider procedure
before running the account command. Use the hidden password prompt; avoid
putting a password on a command line. Keep migration credentials out of the
application runtime and the admin account environment; do not use inquiry
credentials for content, administration or provisioning. Never put production
credentials in the repository, transcript or `NEXT_PUBLIC_*` variables.

## Local validation commands

These commands never read externally supplied database credentials. The
PostgreSQL suites start and remove their own disposable `.local/test-pg-*`
cluster, create synthetic accounts/records and check database log privacy.

- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`,
  `npm run test:http` — static, unit, production build and server-rendered HTTP
  checks (including localized 404 and preview robots/sitemap behavior).
- `npm run qa:run -- --only PG-CONTENT-MANAGED-TLS --include-opt-in` — short-lived
  synthetic certificates generated with OpenSSL; real CLI and runtime tests on
  disposable loopback PostgreSQL, not hosted provider acceptance.
- `npm run test:content-admin` — migration, session revision and HTTP tests on a
  disposable PostgreSQL cluster and production `next start`: upgrade from a
  populated inquiry-only schema, role separation, anonymous/auth/CSRF/origin/
  rate-limit/session behavior, portfolio/team/contact CRUD and reorder,
  publish/unpublish privacy, WebP upload/re-encode/limits/serving, approved
  content/email, removed-concept boundaries and isolated inquiry submission.
  `npm run test:content-admin -- --migration-only` runs only the migration/role
  file. `npm run test:content-admin -- --sessions-only` runs the focused
  PostgreSQL session-revision tests without a Next server.
- `npm run test:inquiries -- --http` and `npm run test:operations` — the
  existing inquiry HTTP and operations/recovery regressions.
- `npm run rehearse:content-admin` — requires the latest production build and
  the installed WebKitGTK/Xvfb stack; drives the real hydrated `/admin` UI on
  loopback through sign-in, draft privacy, edit, publish, FA/EN/AR public pages
  and sign-out, then verifies database persistence, session revocation,
  server/database log privacy and disposable cluster removal. It is not a
  substitute for cross-browser, mobile, keyboard, native-language or
  accessibility acceptance.

On 2026-12-28 the full matrix above passed: 45 unit files / 498 tests;
content-admin 2 files / 14 tests; inquiry HTTP 5 passed + 1 skipped files (45
passed / 9 skipped tests); operations 14 tests; HTTP smoke 18 localized
documents / 62 unique destinations; and the WebKitGTK rehearsal. Automated QA
results are recorded through `npm run qa:run` from a clean commit; manual,
owner, legal and native-language gates are never self-approved. The final
clean-tree `npm run qa:run -- --include-opt-in` run at `d10296b` recorded
**31 PASS / 0 FAIL / 1 BLOCKED / 0 STALE / 11 NOT_RUN** across 43 cases / 26
suites (`qa/results/automated.jsonl`, commit `4bdd8a5`); `MANUAL-FIREFOX-GLASS`
remains BLOCKED and the eleven other manual owner/legal/native/release gates
remain NOT_RUN.

## Authentication and request security

- **Passwords:** `node:crypto` scrypt (`N=32768, r=8, p=1`), 16-byte salt,
  periodic and per-account reset support; verification uses `timingSafeEqual`.
  Unknown emails run a dummy scrypt derivation and return a generic failure.
- **Sessions:** opaque 32-byte hex token; only its SHA-256 hash is stored in
  `admin_sessions`. Cookie `echo_admin_session` is `HttpOnly`, `SameSite=Strict`,
  `Path=/admin`, 8-hour TTL, and `Secure` when `ADMIN_ORIGIN` is HTTPS.
- **Origin and CSRF:** mutating admin APIs require an exact `Origin` match with
  `ADMIN_ORIGIN` (HTTPS in production; loopback HTTP only locally), reject
  cross-site `Sec-Fetch-Site`, require a valid session, and compare the
  per-session `X-CSRF-Token` in constant time. Origin values are never derived
  from request `Host`/forwarded headers. Login rate limits apply per account and
  globally (5 per account and 30 globally per 15-minute window; `429` with
  `Retry-After`).
- **Input:** strict Zod schemas with localized fields, length caps, control
  character rejection, HTTPS-only link checks (no credentials, custom ports,
  IP literals or local/internal/test hostnames), UUID/ID checks, JSON size and
  media-type checks, and a 5-second read deadline. Responses use `no-store`,
  `nosniff` and `no-referrer`; admin pages set `robots: noindex, nofollow`.
- **Reads:** admin pages call `getAdminPageSession()` and redirect unauthenticated
  requests to `/admin/login`; admin GET APIs require a session; admin preview
  media is session-protected and `private, no-store`.

## Content workflow

1. Create draft records with any subset of fields (localized inputs are marked
   for `fa`, `en`, `ar`; RTL direction is set on Arabic/Persian fields).
2. Upload images from the editor: JPEG/PNG/WebP up to 8 MiB and 16 MP. The
   server validates the real format with `sharp`, auto-rotates, resizes to at
   most 4096 px, re-encodes to WebP at quality 82→72→62 until each output is at
   most 2 MiB, strips metadata and stores the bytes plus SHA-256 in PostgreSQL.
   No local upload directory is used.
3. Complete all three languages (names/roles, titles/summaries/descriptions and
   every link label for portfolio; labels for contact) before switching status
   to `published`. Database `CHECK` constraints and Zod schemas both reject
   incomplete published rows; `published` is not a display flag for drafts.
4. Unpublishing returns a row to `draft` immediately: public pages query only the
   `published_*` views, so drafts disappear from pages, `/work/[slug]` (404),
   sitemap input and `/media/[id]` (404 for media attached only to drafts).
   Reordering uses explicit IDs within the same entity and an atomic update.
5. The public site is dynamic (`force-dynamic`): published changes appear on the
   next request without a rebuild. Unknown, draft or malformed work slugs return
   the localized 404; metadata is only generated for published records.
   `src/proxy.ts` preflights canonical localized `/work/[slug]` paths against
   `getPublishedPortfolioSlugs()` and routes missing slugs (and invalid-locale
   localized marketing paths) to the unmatched localized 404 document. This
   avoids Next.js streaming `notFound()` rendering a bare error shell while
   preserving the real HTTP 404 status and single `noindex` directive.
   `src/app/robots.ts` is likewise dynamic so `ECHO_PUBLIC_INDEXING` and
   `ECHO_SITE_ORIGIN` take effect at runtime without a rebuild.

## Public image delivery and safety

`/media/[id]` reads through `published_media`, so an asset is public only while
attached to a published portfolio item or team member. It serves the stored WebP
with an ETag derived from SHA-256, `304` revalidation, `Cache-Control: public,
max-age=0, must-revalidate`, `nosniff`, `Content-Security-Policy: default-src
'none'; sandbox` and `Cross-Origin-Resource-Policy: same-origin`. Missing/draft
assets return generic `404`; storage failures return generic `503`.

Public components also revalidate contact values, portfolio links and team
profile URLs at the rendering boundary (`src/lib/content/public.ts`) as defense
in depth. Invalid records are omitted rather than emitted.

## Current seeded content and remaining owner facts

- **GraphDesk** is published as an internal Echo Devs product under active
  development. Only the approved description is seeded: no stack, links,
  screenshots, client references, metrics or results are invented. Details are
  edited in the admin panel once the owner provides and verifies them.
- **Contact:** the approved public email `echodevs.team@gmail.com` is seeded and
  published. Additional phone/social/business channels remain unapproved.
- **Team:** no members are seeded. Add real names, roles, images and public
  profile links only with owner approval; the About page shows an honest empty
  directory until then.
- **Concept studies** (analytics, chat, booking) and their detail routes were
  removed from the public UI, CSS and content modules; only published internal
  or client records appear under `/work`.
- **Still open:** native FA/AR and editorial EN review of the new copy, final
  legal/privacy/retention decisions, optional channel facts, GraphDesk detail
  facts, hosting/DNS/TLS, managed/hosted role provisioning and TLS evidence,
  browser/mobile/accessibility acceptance, and the separate mandatory
  private-analytics scope decision (still a launch blocker under current
  `SCOPE.md` §8.4/§12.1). Local disposable PostgreSQL validation does not
  substitute for those gates. Public inquiry intake remains
  `INQUIRIES_ENABLED=false`; indexing remains withheld.
