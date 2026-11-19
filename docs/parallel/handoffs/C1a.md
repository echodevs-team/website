# C1a handoff — localized content review and publication readiness packet

**Task:** C1a (lane C — content / localization / SEO) · **Status:** COMPLETE for the
authorized scope. This is a review and evidence packet, not copy approval and not a
release decision. · **Branch/worktree:** `parallel/c1a` at
`~/projects/echodevs-c1a`, forked from `refs/remotes/coordinator/main`
`d968f81` · **Date:** 2026-11-19 · **Author:** Agent 2.

C1a refreshes the owner/native review surface against current source, names the
parts of `docs/P5-ECHO-502-OWNER-REVIEW.md` that are now obsolete, and gives exact
per-locale review targets. It rewrites no copy, changes no application file, records
no QA result and approves no gate. Native-language, legal, browser and release
acceptance remain human decisions and were **not** performed.

Legend: **[V]** executed or verified in this session · **[S]** source inspection ·
**[U]** not verifiable in this environment.

Severity here is **publication relevance**, not a claim that the preview is broken.
`BLOCKER` items are release gates; two of them are accurate today and become
incorrect only when a planned capability is enabled.

## 1. Executive summary

- The synced baseline is verified at
  `d968f8182b30d5c2a7fa9674c5a8b5e6052802da`; the last two commits since the
  planning baseline `cd29dbe` touch only four planning/QA documents, so the
  application content reviewed here is the same source NOW.md describes.
- All **27 localized marketing routes** (9 families × FA/EN/AR) are populated from
  in-repo localized content. No route falls back to English and no page is a
  visual mock without content. QA definitions for native/legal/SEO review exist,
  but no result record exists for any of them.
- The 2026-11-14 owner packet is partly stale. Five claims must not be reused:
  canonical/hreflang/sitemap/robots “not implemented”, the 404 “no return home
  link”, the “read-only `echo_locale` cookie”, the “small team/small group”
  wording, and the implication that ECHO-506 SEO work does not exist.
- No fabricated clients, metrics, certifications, contacts or legal terms were
  found. The commercial weakness is the opposite: the site is honest but thin on
  proof, contact routes and approved identity facts, all of which are owner inputs.
- Register: **2 BLOCKER (release), 1 HIGH, 3 MEDIUM, 7 LOW**. The one current copy
  defect with a clear rule violation is the Arabic singular CTA
  `اقرأ نطاق الخدمة` (`src/content/about.ts:247`), which also escapes the existing
  singular-imperative guard.
- C1 can start now with the packets in §10. C2 must not touch privacy/analytics
  wording; that stays with C5 against A3/D10 and H4. No owner question is answered
  here.

## 2. Verified synchronized baseline

| Item | Verified value | Evidence |
|---|---|---|
| Coordinator bundle | `/tmp/echodevs-main-transfer/echodevs-main-d968f8182b30.bundle` | [V] |
| SHA-256 | `c7e4aa32057dc8fd12e3c61c05a60574a492f3da83668a4d360f93c6f39a0147` | `sha256sum` [V] |
| Size | 1,557,197 bytes | `stat -c %s` [V] |
| Bundle target | `d968f8182b30d5c2a7fa9674c5a8b5e6052802da` (`HEAD` and `refs/heads/main`) | `git bundle verify` [V] |
| Fetch ref | `refs/remotes/coordinator/main` → `d968f81` | [V] |
| C1a worktree | `/home/worker2/projects/echodevs-c1a`, branch `parallel/c1a`, clean at start | `git status` [V] |
| Planning baseline | `cd29dbe31304020b6fac0d809711beedba67b1bc`, as stated by NOW.md | [S] |
| Source drift since planning baseline | none: `git diff --stat cd29dbe..HEAD -- src/` is empty; `cd29dbe..HEAD` changes 4 files under `docs/` only | [V] |

`git bundle verify` reported both advertised refs at `d968f81…`, a complete
history and SHA-1 object format. Other worktrees were preserved untouched:
`~/projects/echodevs` (`main` `7fccd96`), `~/projects/echodevs-b1a`
(`parallel/b1a` `71dcc5c`) and `~/projects/echodevs-e1` (`parallel/e1` `63a4bca`).
No local `main` reset, rebase, push or external Git contact occurred.

The bundle HEAD is two commits later than the revision NOW.md names. That delta is
planning-only (`docs/QA-SYSTEM.md`, `docs/parallel/F-quality-assurance.md`,
`docs/parallel/NOW.md`, `docs/parallel/README.md`), so no content line reference in
this packet is affected by it. Line numbers below are for `d968f81`.

## 3. Content inventory and coverage matrix

Nine route families × three locales = **27 localized documents**. The localized
404 is an additional shared surface outside that count. Route list is
`MARKETING_PATHS` in `src/lib/seo/policy.ts`.

| # | Route family | Paths | Primary content source | EN | FA | AR |
|---:|---|---|---|---|---|---|
| 1 | Home | `/{locale}` | `src/content/home.ts`, `src/components/marketing/homepage.tsx` | Populated | Populated | Populated |
| 2 | Services | `/{locale}/services` | `src/content/services.ts` | Populated | Populated | Populated |
| 3 | Work index | `/{locale}/work` | `src/content/work.ts` (reuses home concepts) | Populated | Populated | Populated |
| 4 | Work — analytics | `/{locale}/work/analytics` | `src/content/work-details.ts` | Populated | Populated | Populated |
| 5 | Work — chat | `/{locale}/work/chat` | `src/content/work-details.ts` | Populated | Populated | Populated |
| 6 | Work — booking | `/{locale}/work/booking` | `src/content/work-details.ts` | Populated | Populated | Populated |
| 7 | About | `/{locale}/about` | `src/content/about.ts` | Populated | Populated | Populated |
| 8 | Contact | `/{locale}/contact` | `src/content/contact.ts`, `src/content/inquiry.ts` | Populated | Populated | Populated |
| 9 | Privacy | `/{locale}/privacy` | `src/content/privacy.ts` | Populated | Populated | Populated |

Shared visitor-facing layers: `src/content/chrome.ts` (header/footer/navigation)
and `src/i18n/messages/{en,fa,ar}.json` (foundation, form status, 404). All three
message files exist and are loaded by locale; no untranslated English navigation,
button or form-control string was found on a Persian or Arabic route during source
inspection. The intentional English captions and technical tokens are listed in §5.

Coverage state is “populated / native review pending”. None of the three locale
columns has a completed native review: the registry defines `MANUAL-NATIVE-FA`,
`MANUAL-NATIVE-AR`, `MANUAL-LEGAL-PRIVACY` and `MANUAL-SEO-RELEASE-READINESS`, but
`qa/results/manual.jsonl` contains no record for them. **[S]** This packet does not
change that.

## 4. Findings by locale

### 4.1 English (editorial source locale)

| ID | Finding | Evidence |
|---|---|---|
| C1a-M01 | Four page descriptions are long enough to be truncated in search results: About 304, Contact 222, Services 216, Privacy 216 characters. | `src/content/about.ts:37`, `src/content/contact.ts:25`, `src/content/services.ts:16`, `src/content/privacy.ts:27` |
| C1a-L02 | Work-detail titles embed the internal category badge (“… — Concept · static preview”), producing a long, repetitive title and exposing an internal taxonomy term in the SERP title. | `src/app/[locale]/(marketing)/work/[slug]/page.tsx:23` |
| C1a-L06 | The work-detail “problem + solution” region is labelled only “Problem to explore”, although the region also contains the proposed solution. | `src/components/marketing/work-detail-page.tsx:26-28` |

English copy is otherwise internally consistent: one `h1` per route via
`SectionHeading level={1}`; a guard asserts presence and uniqueness of route
descriptions (`tests/unit/seo-metadata.test.ts:146`, not executed here); no
testimonials, client logos, uptime/SLA figures, revenue claims or certifications.
The six-stage home process and the four-stage About collaboration path are
different constructs with different headings, not a contradiction.

### 4.2 Persian (FA)

| ID | Finding | Evidence |
|---|---|---|
| C1a-L01 | “Focused services” is rendered `خدمات متمرکز`, which reads more naturally as “centralized services”; the Arabic counterpart uses `خدمات مركزة` (“focused”). | `src/content/home.ts:76` vs `src/content/home.ts:116` |
| C1a-L03 | The orthographic form `فرآیند` is used throughout; it is internally consistent but some Persian style guides prefer `فرایند`. Purely typographic. | e.g. `src/content/home.ts:98`, `src/content/contact.ts:101`, `src/content/about.ts:165` |
| C1a-M03 | “Opaque UUID” is translated as `شناسه مبهم UUID`, where `مبهم` means ambiguous/vague rather than non-semantic. This can imply the identifier is unclear rather than carrying no personal meaning. | `src/content/privacy.ts:124` |

No mixed Persian/Arabic yeh or kaf was found in FA content, and no Latin
comma, semicolon, question mark or exclamation mark adjacent to Persian text was
found in a scripted scan (the Latin full stop is the normal sentence terminator
here). Persian plural address (`شما`, `کنید`, `بگیرید`) is consistent on
visitor-facing CTAs; the only singular site-level imperative is the Arabic string
in §4.3.

### 4.3 Arabic (AR)

| ID | Finding | Evidence |
|---|---|---|
| C1a-H01 | The primary About CTA is singular `اقرأ نطاق الخدمة`, contrary to the plural-honorific rule and unlike every other AR CTA (`اقرأوا`, `استكشفوا`, `ناقشوا`). The existing guard regex does not include `اقرأ`, so the test is green. | `src/content/about.ts:247`; guard at `tests/unit/localization-parity.test.tsx:115` |
| C1a-M02 | One object is named with four different Arabic terms: `مفهوم` (home badges), `التصورات` (work title), `دراسات تصورية` (work group), `التصور`/`الأعمال التصورية` (detail, contact, about, chrome). The approved glossary term is `دراسة تصورية`. | `src/content/home.ts:127-129`, `src/content/work.ts:38,45`, `src/content/work-details.ts:81`, `src/content/contact.ts:164`, `src/content/about.ts:308`, `src/content/chrome.ts:42` |
| C1a-M03 | Same opaque-UUID drift: `معرّف UUID مبهمًا` reads “ambiguous identifier”. | `src/content/privacy.ts:198` |
| C1a-L04 | The 404 sentence mixes a verbal clause with an `أن` clause: `… أو تم نقلها أو أن العنوان غير مكتمل`. Grammatical, but the parallelism is uneven. | `src/i18n/messages/ar.json:15` |
| C1a-L07 | “Certification” appears as `اعتماد أمني` in privacy but `شهادة` in services (`لا نقدم شهادة قانونية أو شهادة امتثال`). Both are defensible; one noun should be chosen if the glossary is extended. | `src/content/privacy.ts:200`; `src/content/services.ts:123` |

Arabic plural address is otherwise consistent, including form guidance and status
messages. No mixed Arabic/Persian letter forms were found, and RTL bidi isolation
is applied to Latin stack tags and process codes by design.

## 5. Cross-locale consistency

- **Pillar term.** `حوزه` (FA), `محور` (AR) and “pillar” (EN) are used consistently
  across home badges, services navigation and footer, as required by
  `docs/I18N-TERMINOLOGY.md:34-37`. The services page uses the SCOPE §3.4 names
  (“Digital products / Software systems / Intelligent operations”), while home
  cards are more granular (“Websites & digital identity”, etc.). The terminology
  file explicitly records this as intentional and says to unify only with an
  approved copy decision. **Not registered as a defect.**
- **CTA register.** EN neutral “you”; FA formal plural; AR plural honorific. One
  AR exception (C1a-H01). No other site-level singular imperative was found in
  AR content after scanning imperatives outside the guard list.
- **Concept naming.** EN “concept study / static preview” and FA
  `طرح مفهومی / پیش‌نمایش ثابت` are stable; AR drifts (C1a-M02).
- **Identity noun.** EN uses “collective team / development collective” in About
  and “software engineering studio” in the footer; FA uses `تیم توسعه جمعی` and
  `استودیو مهندسی نرم‌افزار`; AR uses `فريق تطوير جماعي` and `استوديو هندسة
  برمجيات`. Both readings are true-sounding but they are different commercial
  identities. This is an owner branding decision (Q1), not an agent correction.
- **Process counts.** Home says six stages; About says four collaboration stages.
  They describe different things (delivery path vs engagement/review path) and are
  not inconsistent. **Not registered.**
- **English benefit captions.** The four mono captions on home benefit cards stay
  in English in every locale. `docs/I18N-TERMINOLOGY.md:154-157` records this as an
  approved reference treatment, not a translation gap. **Not registered.**
- **Stack tags and process codes.** Latin by design and isolated with `dir="ltr"` /
  `bdi`; not translation gaps.

## 6. Commercial credibility

What is credible and should be preserved:

- Every portfolio item is labelled concept/demo; the client and internal groups use
  explicit empty states rather than invented case studies
  (`src/content/work.ts:43-44`).
- Healthcare and legal-adjacent concepts disclaim medical records, payments,
  regulatory compliance and clinical advice (`src/content/work-details.ts:106`).
- No security certification is claimed; privacy explicitly limits what is
  implemented (`src/content/privacy.ts:52`).
- Pricing, response times, SLAs, client counts and testimonials are withheld rather
  than fabricated.

What weakens commercial conversion:

1. **No proof beyond concepts.** There is no approved client work, metric or
   testimonial. This is honest but means the site cannot yet demonstrate delivery.
   Only the owner can supply or explicitly omit this (Q2).
2. **No public contact channel.** Email, phone and social links are withheld; the
   inquiry form is the only implemented path, and real intake is not authorized
   (Q3, A3). A visitor cannot verify the team independently.
3. **Identity ambiguity.** “Collective team” and “software engineering studio”
   describe different structures. Without an approved answer, a buyer cannot tell
   whether this is a company, a network or a solo practice (Q1).
4. **No commercial terms.** No engagement model, typical timeline or budget band is
   published. The copy says timing follows scope, which is accurate but leaves the
   buyer without a qualification signal.
5. **Arabic register defect on About.** The singular CTA is a small but visible
   quality signal on the page that carries the identity argument.

Recommendation: keep the honesty guardrails; do not add proof, logos, metrics,
certifications or response promises without owner-supplied evidence. Improve
credibility through approved facts and clearer identity, not through new claims.

## 7. Privacy, editorial and SEO review

### 7.1 Privacy claims checked against implementation

| Claim in localized copy | Implementation evidence | Result |
|---|---|---|
| JSON-only, 32 KiB request cap, exact origin | `src/lib/inquiries/handler.ts:9`, request handling | Accurate [S] |
| Success only after confirmed PostgreSQL commit | `src/lib/inquiries/store.ts`, handler flow | Accurate [S] |
| Insert-only application role; no public read/admin | `db/` grants and readback tooling described in `docs/INQUIRY-PRIVACY.md` | Accurate [S] |
| 24-hour replay metadata | `src/lib/inquiries/limits.ts:18-20`, store | Accurate [S] |
| Keyed network identity for 10 minutes; IPv4 full, IPv6 /64 | `src/lib/inquiries/network.ts:9-25`, `src/lib/inquiries/limits.ts:22-30` | Accurate [S] |
| Shared global cap of 30 attempts / 10 minutes | `src/lib/inquiries/limits.ts:9-15` | Accurate [S] |
| Source page restricted to localized home or contact | `src/lib/validation/inquiry.ts:21-25` | Accurate [S] |
| `echo_locale` cookie, one year, locale code only | `src/i18n/preference.ts:6,18` | Accurate [S] |
| Theme in localStorage only | privacy copy; client preference code | Accurate [S] |
| No analytics, ad pixels, social embeds or external fonts | no tracker import/dependency or script found | Accurate today [S] |

Two disclosure observations, not defects:

- The per-network limit (5 attempts / 10 minutes, `src/lib/inquiries/limits.ts:30`) is not stated;
  the page discloses the identity/counter/expiry and the global 30 cap. A3/legal
  review can decide whether the per-network threshold must be explicit.
- “No analytics” is correct **now** and must not be softened in advance. It becomes
  false the moment V1 analytics is enabled; that is C5/H4 work, synchronized with
  the privacy disclosure.

### 7.2 SEO

- 27 routes; preview metadata sets `noindex, nofollow` through `PREVIEW_ROBOTS`
  (`src/lib/seo/policy.ts:15`). `robots.txt` disallows `/`, the sitemap is empty,
  and canonical/hreflang are withheld until an approved HTTPS origin exists
  (`src/lib/seo/site.ts`, `policy.ts`). This is deliberate and correct for preview.
- Unique description guard exists (`tests/unit/seo-metadata.test.ts:146`), but it
  checks presence/uniqueness, not snippet length (C1a-M01).
- Home has no route-specific `title`; it uses the layout default
  `${t("title")} — ${t("preview")}` with the `%s — Echo Devs` template
  (`src/app/[locale]/layout.tsx:26-27`). Other routes provide localized titles.
- Work-detail titles append the concept badge (C1a-L02). The visible page already
  labels the concept status twice (badge and notice), so the title suffix is not
  needed for honesty.
- Open Graph/social metadata is absent by design at preview and belongs to C4;
  production origin, reciprocal URLs and indexing authorization remain owner gates.

## 8. Prioritized issue register

Summary: `B01`, `B02` release blockers · `H01` high · `M01`–`M03` medium ·
`L01`–`L07` low. Stable IDs are unique in this document and do not reuse ROADMAP
task IDs.

### C1a-B01 — Privacy/legal facts and retention are unapproved before real intake

| Field | Value |
|---|---|
| Severity | **BLOCKER (release)** — not a preview defect |
| Route / locale | `/{locale}/privacy`; EN/FA/AR |
| Source | `src/content/privacy.ts:90`, `src/content/privacy.ts:164`, `src/content/privacy.ts:238`; `src/content/privacy.ts:69`, `src/content/privacy.ts:143`, `src/content/privacy.ts:219` |
| Current wording | “Open owner and legal decisions: legal entity or controller identity, jurisdiction, legal bases, business retention, privacy contact and verification, named operators and access review, hosting/logging/processor locations, backup custody and deletion times.” |
| Explanation | Intake is correctly blocked until A3/D9 is answered. The page itself says the notice is not final. Real-user intake and publication cannot proceed on this state. |
| Proposed correction | No copy change by C1a. Apply owner/legal answers in A3 → D2/C5, including retention, erasure contact, operators, backup custody and jurisdiction, in all three locales. |
| Confidence | High |
| Downstream | A3, D2, C5, A4 |
| Required approval | Owner + legal (`MANUAL-LEGAL-PRIVACY`); release A4 |

### C1a-B02 — “No analytics” disclosure must change with analytics activation

| Field | Value |
|---|---|
| Severity | **BLOCKER (release condition)** — accurate today |
| Route / locale | `/{locale}/privacy` (third-parties section); EN/FA/AR |
| Source | `src/content/privacy.ts:81`, `src/content/privacy.ts:155`, `src/content/privacy.ts:229`; related `src/content/privacy.ts:50`, `src/content/privacy.ts:124`, `src/content/privacy.ts:198` |
| Current wording | “There are no analytics scripts, advertising pixels, social embeds, marketing cookies or external notification providers.” / “never … inserted into analytics.” |
| Explanation | SCOPE §8.4/A13 makes private analytics mandatory V1 scope; provider, consent, scope, retention and access are unapproved (D10). The current statement is correct and must not be softened in advance (`docs/INQUIRY-PRIVACY.md:22`). Enabling any tracker without updating all three locales creates a false privacy claim. |
| Proposed correction | No change now. In H3/H4 → C5, add the approved provider/consent/retention/access disclosure and revise the three locale strings in the same change that enables collection. |
| Confidence | High |
| Downstream | H3, H4, C5, A4 |
| Required approval | Owner + legal (A3/D10); H4 evidence; release A4 |

### C1a-H01 — Arabic About CTA uses a singular imperative and escapes the guard

| Field | Value |
|---|---|
| Severity | **HIGH** |
| Route / locale | `/ar/about`, capabilities section; AR |
| Source | `src/content/about.ts:247`; guard at `tests/unit/localization-parity.test.tsx:115` |
| Current wording | `اقرأ نطاق الخدمة` |
| Explanation | `docs/I18N-TERMINOLOGY.md:42-48` requires the plural honorific for primary CTAs. Every comparable CTA uses `اقرأوا`/`استكشفوا`/`ناقشوا`. The singular guard list omits `اقرأ`, so parity tests do not catch it. |
| Proposed correction | `اقرأوا نطاق الخدمة` after native confirmation. Add `اقرأ` to the singular-imperative guard, with a regression assertion for this string. |
| Confidence | High |
| Downstream | C1 (native), C2 (apply), F2 (guard regression) |
| Required approval | Native AR reviewer; owner acceptance at A4 |

### C1a-M01 — Metadata descriptions exceed useful search-snippet length

| Field | Value |
|---|---|
| Severity | **MEDIUM (SEO/editorial)** |
| Route / locale | About, Contact, Services, Privacy; all locales |
| Source | `src/content/about.ts:37` (304), `src/content/about.ts:130` (269), `src/content/about.ts:223` (251); `src/content/contact.ts:74` (243), `src/content/contact.ts:25` (222); `src/content/services.ts:16` (216), `src/content/services.ts:62` (209); `src/content/privacy.ts:27` (216) |
| Current wording | Full top-level page descriptions, e.g. About EN: “Echo Devs is a collective software team. We design and build websites, custom systems and focused AI tools, and we explain the tradeoffs before work begins. We bring product thinking, interface design and reviewable engineering together, and keep decisions visible from the first conversation to handoff.” |
| Explanation | Search engines typically truncate around 150–160 characters. These values are unique and truthful but will be cut mid-sentence. Not a correctness or indexing defect. |
| Proposed correction | Editorial/native shortening to roughly ≤160 characters while preserving the honesty qualifiers. Do not drop “concept-only”, “no guarantee” or legal-review qualifiers to save space. No replacement copy is proposed here. |
| Confidence | High (lengths measured), Medium (desired target) |
| Downstream | C1 (copy decision), C2 (apply) |
| Required approval | EN editorial + FA/AR native reviewers; owner A2/A4 |

### C1a-M02 — Arabic concept terminology drifts across modules

| Field | Value |
|---|---|
| Severity | **MEDIUM** |
| Route / locale | Home, Work index, three Work details, Contact, About, chrome; AR |
| Source | `src/content/home.ts:127-129`; `src/content/work.ts:38`, `src/content/work.ts:45`; `src/content/work-details.ts:81`; `src/content/contact.ts:164`; `src/content/about.ts:308`; `src/content/chrome.ts:42` |
| Current wording | `مفهوم · عرض` / `الأعمال والتصورات` / `دراسات تصورية` / `استكشاف هذا التصور` / `الأعمال التصورية` / `النماذج والدراسات التصورية` |
| Explanation | The glossary fixes “concept study” as `دراسة تصورية`. Four variants name the same object, including a badge that uses the bare noun `مفهوم`. Consistency matters most on Work, where the category, card badge and detail title are adjacent. |
| Proposed correction | Standardize body copy on `دراسة تصورية` / `دراسات تصورية`. Decide separately whether the short badge may keep `مفهوم · …` as a label convention; do not change it without native approval. |
| Confidence | High |
| Downstream | C1 (AR reviewer), C2 (apply) |
| Required approval | Native AR reviewer; owner A2/A4 |

### C1a-M03 — “Opaque UUID” is rendered as “ambiguous” in FA and AR

| Field | Value |
|---|---|
| Severity | **MEDIUM (privacy clarity)** |
| Route / locale | `/{locale}/privacy`; FA and AR |
| Source | `src/content/privacy.ts:124`, `src/content/privacy.ts:198` |
| Current wording | `شناسه مبهم UUID` / `معرّف UUID مبهمًا` |
| Explanation | “Opaque” means the identifier carries no readable personal meaning. `مبهم` means unclear/ambiguous, which can suggest the reference itself is unreliable. This is a privacy-disclosure nuance, not a factual code mismatch. |
| Proposed correction | Use a non-ambiguous rendering such as `شناسه تصادفی UUID` / `معرّف UUID عشوائي` (“random UUID”), or `شناسه UUID بدون اطلاعات شخصی` / `معرّف UUID لا يحمل معلومات شخصية`. Native and legal reviewers choose; do not imply anonymity beyond the implemented pseudonymity. |
| Confidence | Medium |
| Downstream | C1, C2/C5 (privacy wording) |
| Required approval | Native FA/AR reviewers + legal (`MANUAL-LEGAL-PRIVACY`) |

### C1a-L01 — FA “Focused services” reads as “centralized services”

| Field | Value |
|---|---|
| Severity | **LOW (editorial)** |
| Route / locale | Home, capability strip; FA |
| Source | `src/content/home.ts:76`; compare `src/content/home.ts:116` |
| Current wording | `خدمات متمرکز` |
| Explanation | Understandable but semantically closer to “centralized”. The AR counterpart uses `خدمات مركزة`, which reads as “focused”. |
| Proposed correction | Native choice among `خدمات هدفمند`, `خدمات متمرکز بر نیاز` or retaining the current label. No factual impact. |
| Confidence | Medium |
| Downstream | C1, C2 |
| Required approval | Native FA reviewer |

### C1a-L02 — Work-detail titles append the internal concept badge

| Field | Value |
|---|---|
| Severity | **LOW (SEO)** |
| Route / locale | `/work/{analytics,chat,booking}`; all locales |
| Source | `src/app/[locale]/(marketing)/work/[slug]/page.tsx:23` |
| Current wording | ``title: `${item.title} — ${workContent[locale].groups.concept.badge}` `` |
| Explanation | Produces titles such as “… — Concept · static preview — Echo Devs”. Long, repetitive, and repeats a taxonomy label already visible on the page. |
| Proposed correction | Consider `${item.title}` with the layout template only, or a short approved suffix. The page keeps the badge and notice, so concept honesty is unaffected. |
| Confidence | High |
| Downstream | C2; coordinate with C4 title policy |
| Required approval | Owner editorial; native reviewers for any new suffix |

### C1a-L03 — FA uses `فرآیند` rather than the common `فرایند`

| Field | Value |
|---|---|
| Severity | **LOW (typographic)** |
| Route / locale | Multiple FA routes |
| Source | e.g. `src/content/home.ts:98`, `src/content/contact.ts:101`, `src/content/about.ts:165` |
| Current wording | `فرآیند` |
| Explanation | Internally consistent and widely used; some style guides prefer `فرایند`. No comprehension risk. |
| Proposed correction | Change only if the FA reviewer adopts one house style; then change all occurrences together. |
| Confidence | High |
| Downstream | C1, C2 |
| Required approval | Native FA reviewer |

### C1a-L04 — AR 404 sentence has uneven clause parallelism

| Field | Value |
|---|---|
| Severity | **LOW (editorial)** |
| Route / locale | Localized 404; AR |
| Source | `src/i18n/messages/ar.json:15` |
| Current wording | `الصفحة التي طلبتموها غير موجودة أو تم نقلها أو أن العنوان غير مكتمل.` |
| Explanation | The third clause switches from a verbal predicate to `أن` + nominal predicate. It is grammatical but reads less smoothly than the first two. |
| Proposed correction | Prefer parallel structure, e.g. `… أو أن العنوان غير مكتمل` → `… أو العنوان غير مكتمل` (native confirmation). Meaning is unchanged. |
| Confidence | Medium |
| Downstream | C1, C2 |
| Required approval | Native AR reviewer |

### C1a-L05 — Back-to-top arrow is part of the announced link name

| Field | Value |
|---|---|
| Severity | **LOW (accessibility)** |
| Route / locale | Footer, all locales |
| Source | `src/components/marketing/marketing-footer.tsx:45` |
| Current wording | `<Link href={`${home}#hero`}>{t.backTop} ↑</Link>` |
| Explanation | Screen readers may announce “upwards arrow” as part of the link name. The other decorative arrows in this footer are already `aria-hidden`. |
| Proposed correction | Wrap the arrow: `{t.backTop} <span aria-hidden="true">↑</span>`. No content change. |
| Confidence | High |
| Downstream | B2 (markup), F2 (regression) |
| Required approval | None beyond normal review |

### C1a-L06 — Work-detail region label names only the problem

| Field | Value |
|---|---|
| Severity | **LOW (accessibility/content structure)** |
| Route / locale | `/work/{slug}`; all locales |
| Source | `src/components/marketing/work-detail-page.tsx:26-28` |
| Current wording | `aria-labelledby="proposal-title"` where `{t.problem}` is “Problem to explore”; the region also contains “Proposed solution” |
| Explanation | The accessible name does not describe the whole region. A screen-reader user navigating by region hears a label that covers only half its content. |
| Proposed correction | Label the section with a neutral approved name (e.g. “Concept scope” / `دامنه طرح` / `نطاق التصور`) or use `aria-label` with the item title. Requires one new localized string; no speculative copy here. |
| Confidence | High |
| Downstream | C1 (string), B2 (markup) |
| Required approval | Native reviewers for the new label |

### C1a-L07 — AR “certification” noun varies between privacy and services

| Field | Value |
|---|---|
| Severity | **LOW (terminology)** |
| Route / locale | Privacy vs Services; AR |
| Source | `src/content/privacy.ts:200` (`اعتماد أمني`); `src/content/services.ts:123` (`شهادة قانونية أو شهادة امتثال`) |
| Current wording | `لا يُدّعى أي اعتماد أمني` vs `لا نقدم شهادة قانونية أو شهادة امتثال` |
| Explanation | Both nouns are correct in context; the glossary does not fix one. Readers see two words for the same concept. |
| Proposed correction | Choose one house noun (or keep both if the AR reviewer distinguishes accreditation from certification). Meaning and disclaimers stay unchanged. |
| Confidence | Medium |
| Downstream | C1, C2 |
| Required approval | Native AR reviewer |

## 9. Owner questions (not answered here)

These are inputs C1a cannot supply. No default is asserted and no answer is
inferred from current copy.

| ID | Question | Why it matters | Answer owner / task | Blocks |
|---|---|---|---|---|
| Q1 | Is the public identity a “collective team”, a “software engineering studio”, or a specific legal structure, and which wording should be primary? | Footer and About currently use both; buyers cannot tell what the entity is. | Owner (A2, D3) | C2, A4 |
| Q2 | Which client/internal work, metrics or testimonials are publishable, or is “concept-only” the accepted public position? | All portfolio items are concepts; no proof exists. Do not invent. | Owner (A2) | C2, C1 |
| Q3 | Which public contact channels (email, phone, social, business address) are approved, and who owns replies? | The inquiry form is the only implemented route; real intake is blocked. | Owner (A2/D9) | C2, A4 |
| Q4 | What are the legal entity/controller, jurisdiction, lawful basis, privacy contact and verification method? | Required for a publishable privacy notice and real intake. | Owner + legal (A3/D9) | B01, C5, A4 |
| Q5 | What business retention period, erasure workflow, backup retention/RPO/RTO and operator roles apply? | Current page says retention is unset; backups may outlive row deletion. | Owner + legal (A3) | B01, D2, C5 |
| Q6 | Which analytics provider, consent position, event scope, retention and dashboard access owner are approved? | V1 analytics is mandatory, but no tracker may be enabled before D10. | Owner + legal (A3/D10, H2) | B02, H3, C5 |
| Q7 | Should home card titles be unified with the SCOPE §3.4 pillar names, or stay granular? | Terminology file calls the difference intentional; changing it is a copy decision. | Owner (A2) + C1 | C2 |
| Q8 | Which production origin, redirect policy and indexing authorization apply at release? | Canonical/hreflang/sitemap are origin-gated and preview stays `noindex`. | Owner (A5, A6, G3) | C4, C5, A4 |

## 10. Native reviewer packets

No named reviewer is available in this environment, and none is invented. The
registry cases below remain **NOT_RUN**. A reviewer must be a real named person;
the coordinator records the outcome through `npm run qa:manual` after the work.

### 10.1 Persian reviewer packet (`MANUAL-NATIVE-FA`)

- **Scope:** all 9 FA routes plus FA chrome, footer, form guidance and 404.
- **Read against:** `docs/I18N-TERMINOLOGY.md`, this packet §4.2 and §5.
- **Decide:** C1a-L01 (`خدمات متمرکز`), C1a-L03 (`فرآیند`/`فرایند`), C1a-M03
  (`شناسه مبهم UUID`), and C1a-M01 FA descriptions (About 269, Contact 243,
  Services 209).
- **Check:** half-spaces, Persian punctuation, Persian digits, mixed Latin tokens,
  natural buyer-first register, no implied team size/clients/metrics/credentials.
- **Render:** 320 px and 375 px widths, FA light/dark, font shaping and expansion.
- **Output:** per-route accept/change notes with exact strings; screenshots for
  typography defects. Do not approve legal wording.

### 10.2 Arabic reviewer packet (`MANUAL-NATIVE-AR`)

- **Scope:** all 9 AR routes plus AR chrome, footer, form guidance and 404.
- **Read against:** `docs/I18N-TERMINOLOGY.md`, this packet §4.3 and §5.
- **Decide:** C1a-H01 (`اقرأ` → `اقرأوا`), C1a-M02 (one concept term), C1a-M03
  (`معرّف UUID مبهمًا`), C1a-L04 (404 parallelism), C1a-L07 (`اعتماد`/`شهادة`),
  and C1a-M01 AR descriptions (About 251).
- **Check:** plural honorific throughout visitor guidance, Arabic punctuation,
  numeral shaping, bidi isolation of Latin stack tags, RTL layout at 320/375 px.
- **Output:** per-route accept/change notes with exact strings; a single concept-term
  decision. Do not approve legal or analytics wording.

### 10.3 English editorial packet

- **Scope:** all 9 EN routes, EN metadata and shared chrome.
- **Decide:** C1a-M01 (shorten About/Contact/Services/Privacy descriptions),
  C1a-L02 (work-detail title suffix), C1a-L06 (region label wording), and Q1/Q2/Q7
  inputs owned by A2.
- **Check:** consistency of “collective team” vs “studio”, claim tone, absence of
  unsupported proof, and that shortening descriptions does not remove honesty
  qualifiers.
- **Output:** approved strings or explicit omissions; no invented clients, metrics,
  contacts or legal terms.

### 10.4 Legal/privacy packet (`MANUAL-LEGAL-PRIVACY`)

- **Scope:** three privacy routes and the privacy/analytics strings in §7.1.
- **Decide:** retention, erasure contact and verification, operator access, backup
  custody, jurisdiction/legal basis, per-network disclosure, and the analytics
  disclosure plan (B01/B02).
- **Constraint:** technical accuracy is not legal approval. C1a verified behavior
  against code; it did not approve the notice.

## 11. Downstream recommendations

1. **C1:** give §10 to named FA/AR reviewers and an EN editor. Triage C1a-H01
   first; it is a rule violation with a one-word fix plus a test gap. Treat
   C1a-M02 as a terminology decision, not 12 independent edits.
2. **C2:** apply only accepted business facts and editorial changes. Do not apply
   privacy/analytics wording here; C-content-seo assigns final privacy wording to
   C5 against D2/H4. Preserve concept-only labels and disclaimers while shortening
   metadata.
3. **C5:** integrate final privacy disclosure, analytics disclosure (only with H4
   evidence), metadata and locale acceptance on one staging revision. Re-run the
   native/legal/SEO manual cases there.
4. **A2/A3/A4/A5/A6:** answer §9 before the corresponding copy or release gate. No
   agent should fill these with plausible text.
5. **B2:** take C1a-L05 and C1a-L06 as markup/accessibility fixes once the label
   string is approved. Do not reopen accepted Work/About corrections.
6. **F2:** after C1a-H01, extend the singular-imperative guard with `اقرأ` and add
   a regression test. After any copy change, re-run localization parity and the
   document audits.
7. **C4:** keep Open Graph, reciprocal canonical/hreflang and origin/indexing work
   there; C1a found no preview regression in the current gating.

## 12. Remaining effort and limitations

- **C1a effort:** authorized at 2–3 h. This session produced this packet and the
  verification in §13; no application edit or re-review of A1/D1/H1/E1/F1/B1a/F2a
  was performed.
- **C1:** 4–7 h of human native/editorial review, plus reviewer scheduling and
  `qa:manual` recording. Not started.
- **C2:** 3–6 h after owner facts and C1 decisions.
- **C5:** 3–5 h on integrated staging, including legal/privacy and SEO acceptance.
- **Environment limits:** no Node, npm or `node_modules` in this VM. `npm run
  qa:validate`, lint, typecheck, unit/integration tests and build are **NOT_RUN**;
  dependencies were not installed. No browser or screenshot tooling is available,
  so no visual acceptance was attempted.
- **Human gates:** native language, legal/privacy, browser and release acceptance
  cannot be performed by an agent and are not claimed. `MANUAL-NATIVE-FA`,
  `MANUAL-NATIVE-AR`, `MANUAL-LEGAL-PRIVACY`, `MANUAL-SEO-RELEASE-READINESS` and
  `MANUAL-404-METADATA` remain NOT_RUN.
- **Reference drift:** line numbers are exact at `d968f81`. Any subsequent content
  edit can shift them; re-resolve before applying a fix.
- **Scope:** only `docs/parallel/handoffs/C1a.md` is written. No source,
  dictionary, style, QA registry/result/evidence, shared planning file or other
  handoff was changed.

## 13. Actual verification results

All checks ran in `/home/worker2/projects/echodevs-c1a` unless noted.

| # | Check | Command / method | Result |
|---:|---|---|---|
| 1 | Bundle integrity and target refs | `git bundle verify …d968f8182b30.bundle` | PASS — 2 refs at `d968f81`, complete history [V] |
| 2 | Bundle checksum | `sha256sum` | `c7e4aa32…a0147`, matches the coordinator value [V] |
| 3 | Bundle size | `stat -c %s` | 1,557,197 bytes [V] |
| 4 | Baseline identity | `git rev-parse HEAD` | `d968f8182b30d5c2a7fa9674c5a8b5e6052802da` [V] |
| 5 | No application drift since NOW baseline | `git diff --stat cd29dbe..HEAD -- src/` | empty; only four `docs/` files changed [V] |
| 6 | Other worktrees preserved | `git worktree list` | `main` `7fccd96`, `parallel/b1a` `71dcc5c`, `parallel/e1` `63a4bca` [V] |
| 7 | Planning graph, links, estimates | `python3 docs/parallel/check-plan.py` | exit 0 — “OK: 40 tasks; unique IDs, dependencies, reverse edges, DAG, estimates and local Markdown links” [V] |
| 8 | Cited `path:line` references resolve | scripted check over this document at `d968f81` | 84 references (57 unique) resolved; no missing file or out-of-range line [V] |
| 9 | Issue IDs unique and contiguous | scripted check of §8 headings | 13 unique IDs (2 B, 1 H, 3 M, 7 L) [V] |
| 10 | No whitespace errors | `git diff --check` | clean [V] |
| 11 | Changed-file scope | `git status --porcelain` | only `docs/parallel/handoffs/C1a.md` [V] |
| 12 | Secret/external-link scan of the deliverable | targeted pattern scan | no credentials, tokens or external URLs [V] |
| 13 | QA registry validation | `npm run qa:validate` | **NOT_RUN** — `npm` not installed; no install attempted |
| 14 | App lint/typecheck/tests/build | `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` | **NOT_RUN** — no Node/npm/dependencies |
| 15 | Native/legal/SEO manual cases | registry execution | **NOT_RUN** — requires named human reviewers and owner/legal authority |
| 16 | Browser/visual acceptance | browser inspection | **NOT_RUN** — no browser engine in this VM |

A successful source check in this packet is not a QA PASS record, a native review,
a legal approval or a release sign-off.
