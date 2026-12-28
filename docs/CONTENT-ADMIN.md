# Content admin and owner-managed launch content

**Status:** implemented in source on `integration/v1-staging-candidate`; runtime
verification (lint, typecheck, unit/integration, migration, HTTP smoke, build)
is **not yet recorded** for this slice. No deployment, push, public intake or
indexing is authorized. This document is the operator/developer guide for the
lightweight content panel approved with the 2026-12-27 launch-content update.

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

Public reads use `CONTENT_DATABASE_URL` (reader login); admin pages/APIs use
`ADMIN_DATABASE_URL` (admin login). Both refuse to start when their mode is set
to anything other than `managed-tls`; local Unix-socket development leaves the
mode unset. Hosted pools support `CONTENT_DATABASE_MODE=managed-tls` /
`ADMIN_DATABASE_MODE=managed-tls` with `CONTENT_DB_TLS_HOST`,
`CONTENT_DB_TLS_CA_FILE`, `ADMIN_DB_TLS_HOST`, `ADMIN_DB_TLS_CA_FILE`.

## Local setup

Requirements for these steps: Node 24 and the project-local dependencies. This
development VM currently has neither `node` nor `npm`, so the commands below are
documented workflow, not a claim that they ran in this session.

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

For a hosted database, run the migration with owner credentials
(`MIGRATION_DATABASE_URL=… npm run db:migrate`), provision groups
(`MIGRATION_DATABASE_URL=… npm run db:content-roles`), create the separate
logins/memberships in the provider's SQL console, and configure runtime env from
`.env.example`. Never put production credentials in the repository, transcript,
or `NEXT_PUBLIC_*` variables.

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
  facts, hosting/DNS/TLS, managed role provisioning evidence, browser/mobile/
  accessibility acceptance, and the separate mandatory private-analytics scope
  decision (still a launch blocker under current `SCOPE.md` §8.4/§12.1). Public
  inquiry intake remains `INQUIRIES_ENABLED=false`; indexing remains withheld.
