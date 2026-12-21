# 00 — Project Audit

> **Status:** Baseline Phase 0 Audit (Verified against `c:\portofolio`)
> **Primary Stack:** Next.js 15 (`15.3.x`), React 19, TypeScript `5.8`, Tailwind CSS v4, Node.js `v24.12.0` (`node:sqlite` `DatabaseSync`)
> **Platform Scope:** Text-focused Japanese learning and partial JLPT preparation (Foundations → N5 → N4 → N3 → N2 → N1)

---

## 1. Executive Summary

This repository (`c:\portofolio`) hosts a multi-surface Next.js 15 App Router monorepo that preserves an existing Sekaipedia-style landing portal (`/`) and a trilingual developer portfolio (`/home`) while hosting a dedicated, database-backed, text-only Japanese learning platform routed under `/jp` and exposed on the `jp.*` subdomain via middleware rewrite.

Phase 0 confirmed that:
- Node.js `v24.12.0` provides built-in `node:sqlite` (`DatabaseSync`) with FTS5 support and **zero C++ native build dependencies**, eliminating `better-sqlite3` compilation risks on Windows PowerShell and serverless deployments.
- Four immutable primary datasets live in `c:\portofolio\japanese\`: **OpenJLPT `0.3.0`**, **JMdict**, **KANJIDIC2**, and **KanjiVG**.
- The earlier prototype inside `src/app/jp/` uses small static TypeScript arrays (`src/data/jlpt/n5.ts`, `src/data/jlpt/n4.ts`) for N5/N4 traps and marks N3/N2/N1 as coming soon. Phase 2 replaces those static arrays with a normalized SQLite database (`data/processed/japanese.sqlite`), an original structured curriculum layer (`data/curriculum/`), pure TypeScript learning engines (`src/lib/jp/engine/`), and dual-mode learner persistence.
- **Strict Scope Exclusion:** Zero listening, audio playback, pronunciation audio, TTS, STT, microphone input, speaking assessments, or audio database tables exist or will be introduced.

---

## 2. Repository Structure & Runtime Inventory

| Path / Component | Current Role | Audit Status |
|---|---|---|
| `package.json` | Defines `tatak-portfolio` v1.0.0 (`next ^15.3.0`, `react ^19.0.0`, `tailwindcss ^4.1.0`, `tsx ^4.23.16`, `typescript ^5.8.0`). Scripts include `dev`, `build`, `start`, `typecheck`, `lint`, `jp:ingest`, `test:jp`. | Verified |
| `next.config.mjs` | Sets `images: { unoptimized: true }`, `serverExternalPackages: ["node:sqlite"]`, and `outputFileTracingIncludes: { "/api/jp/**/*": ["./data/processed/japanese.sqlite"] }`. | Verified |
| `tsconfig.json` | Strict TypeScript (`ES2022`, `moduleResolution: "bundler"`, `@/*` → `./src/*`). | Verified |
| `src/middleware.ts` | Host-based rewrite: `jp.*` `/` → `/jp`, `/<path>` → `/jp/<path>`. Bypasses `/_next`, `/api`, `/jp`, static assets, `/favicon.svg`, `/tatak-wordmark.svg`, `/robots.txt`, `/sitemap.xml`, `/opengraph-image`. | Verified |
| `src/app/page.tsx` | **Preserved route `/`**: Sekaipedia-style BanG Dream! × *Seishun Buta Yarou* (*AoButa*) portal landing page (`PortalLanding`). | Preserved |
| `src/app/home/page.tsx` | **Preserved route `/home`**: Tatak Asfarian Kurniadi trilingual (`en`/`id`/`ja`) engineering portfolio (personal mobile phone number intentionally omitted for anti-spam privacy). | Preserved |
| `src/app/jp/` | Existing Japanese study prototype (`layout.tsx`, `page.tsx`, `n5/`..`n1/`). Uses `StudySettingsContext`, `.jp-study-scope`, and static `src/data/jlpt/{n5,n4,registry,types}.ts`. | Baseline to evolve |
| `src/app/globals.css` | Tailwind v4 `@import "tailwindcss"`, Daylight/Dusk tokens for `/` and `/home`, `.jp-study-scope` legacy tokens, and `.jp-platform-scope` MyGO!!!!!-inspired tokens (`#0D1421` dark default + `[data-theme="day"]` light paper mode). | Verified |
| `src/components/ui/` | Shared UI primitives for `/` and `/home` (`PortalBox`, `DirectoryTile`, `RubyText`, `LanguageSwitcher`, `ThemeToggle`, etc.). | Preserved |
| `src/components/jp/` | Legacy `jp` UI components (`SiteHeader`, `HomeHubClient`, `LevelStudyWorkspace`, `ComingSoonLevelView`, `RubyText`, `FuriganaToggle`, etc.). | Baseline to evolve |
| `japanese/` | Immutable upstream raw datasets (OpenJLPT, `JMdict.gz`, `kanjidic2.xml.gz`, `kanjivg/`). Never mutated in place. | Verified |

---

## 3. Preserved Routes & Isolation Boundaries

To guarantee zero regression on existing public routes:
1. **`/` (Portal):** Continues serving the Sekaipedia-style BanG Dream! × AoButa portal with Daylight/Dusk theming, `en`/`id`/`ja` localization, and `{漢字|かな}` furigana rendering.
2. **`/home` (Portfolio):** Continues serving Tatak Asfarian Kurniadi's portfolio (`ST.01`–`ST.04` timeline, Godvlan, CareerBlueprint, U-Nice-LMS, Building Energy Predictor, Field Notes) with zero phone number exposure.
3. **Subdomain Routing:** Requests with `Host: jp.<domain>` rewrite cleanly into `/jp/*`. Requests to `/api/jp/*` bypass the rewrite so API endpoints are addressable uniformly on both apex and subdomain hosts.
4. **CSS Isolation:** The Japanese learning platform scopes all tokens and rules under `.jp-platform-scope` (with `[data-course="<course>"]` accent switching and optional `[data-theme="day"]` paper mode), leaving `/` and `/home` stylesheets untouched.
5. **Font Loading Note:** `Shippori Mincho` is loaded via Google Fonts `<link rel="stylesheet">` with `preconnect` in `src/app/layout.tsx` rather than `next/font/google`, avoiding build-time `socket hang up` / `ECONNRESET` retries across 360+ CJK unicode slices.

---

## 4. Upstream Dataset Audit Summary

| Dataset | Location | Size / Version | Verified Record Counts | License |
|---|---|---|---|---|
| **OpenJLPT** | `japanese/OpenJLPT/` | v`0.3.0`, commit `0d1d3410bec90bd4098a7c72de820543cb4f707c` | Vocab: `7,811` (`7,800` JMdict-linked, `11` unlinked; `7,245` w/ Tatoeba examples); Kanji: `2,383` (`172` supplementary); Grammar: `526` (all w/ examples); POS codes: `47` | CC BY-SA 4.0 |
| **JMdict** | `japanese/JMdict.gz` | `21,641,810` bytes, created `2025-03-29` | `211,297` entries, `267` DTD XML entities; contains English (default) **and Indonesian (`xml:lang="ind"`)** glosses | CC BY-SA 4.0 (EDRDG) |
| **KANJIDIC2** | `japanese/kanjidic2.xml.gz` | `1,488,574` bytes, `file_version: 4`, `database_version: 2026-355`, created `2026-12-21` | `13,108` characters (`2,230` carrying legacy 4-level `<jlpt>` tag) | CC BY-SA 4.0 (EDRDG) |
| **KanjiVG** | `japanese/kanjivg/` | `11,941` SVG files, `6,984` base index keys (`kvg-index.json`) | Covers kanji (`065e5.svg`), hiragana (`03042.svg`), katakana (`030a2.svg`), and stroke/component trees | CC BY-SA 3.0 (Ulrich Apel) |

### Key Technical Findings from Dataset Inspection
- **OpenJLPT upstream analyzer limitation:** `japanese/OpenJLPT/site/assets/analyzer.js` inspects individual kanji characters via regex (`/[㐀-䶿一-鿿豈-﫿々]/`) against `kanji-levels.json` only—it performs **no vocabulary tokenization, no de-inflection, and no JMdict lookup**. Our platform replaces it with `Intl.Segmenter("ja", { granularity: "word" })` + longest-match + reverse de-inflection + JMdict/OpenJLPT lookup.
- **Historical vs. Modern JLPT mismatch:** KANJIDIC2 `<jlpt>` encodes the pre-2010 4-level system (1–4). It is strictly stored in `kanji_entries.historical_jlpt_4level` and never merged into modern N5–N1 assignments.
- **Version delta between OpenJLPT internal snapshot and standalone archives:** OpenJLPT `meta.json` records `jmdict.created: "2026-09-29"` and `kanjidic2.database_version: "2026-272"`, whereas the standalone archives in `c:\portofolio\japanese\` are JMdict (`2025-03-29`) and KANJIDIC2 (`2026-355`). The ingestion pipeline tracks both explicitly in `dataset_versions`.
- **11 unlinked vocabulary entries:** Of `7,811` OpenJLPT vocab items, `11` lack `jmdict_id`; ingestion assigns deterministic synthetic IDs rather than silently dropping them.
- **Indonesian gloss coverage bonus:** Standalone `JMdict.gz` includes `xml:lang="ind"` glosses, enabling optional bilingual EN/ID dictionary display aligned with the portfolio owner's Indonesian context.

---

## 5. Key Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Vercel serverless read-only filesystem | Local SQLite writes fail at runtime in production | Separate immutable `data/processed/japanese.sqlite` (read-only API) from dual-target `LearnerStore` (local SQLite on Node self-host; IndexedDB/localStorage + JSON export/import on serverless). |
| Oversized dictionary payloads sent to browser | Slow initial load and high mobile memory usage | Never bundle raw JSON/SQLite to the client; serve paginated, filtered queries via `/api/jp/*` backed by SQLite indexes and FTS5. |
| Bundle size / cold start tracing on Vercel | Missing SQLite file in serverless function | Explicit `outputFileTracingIncludes` in `next.config.mjs` for `/api/jp/**/*` and `serverExternalPackages: ["node:sqlite"]`. |
| Windows PowerShell 5.1 shell incompatibility | Script commands using `&&` / `||` or POSIX flags fail | All scripts and commands use TypeScript (`tsx`) or PowerShell-safe `;` syntax. |
| Unofficial JLPT list drift | Misleading "official" claims to learners | Explicit UI/docs provenance labeling noting Japan Foundation does not publish official N5–N1 lists; cite Jonathan Waller / OpenJLPT honestly. |
| Scope creep into audio/listening | Violates strict project constraints | Zero audio assets, Web Speech APIs, microphone APIs, or listening tables; position honestly as text-focused partial JLPT preparation. |

---

## 6. Related Documentation

- Requirements & exclusions: [01_PRODUCT_REQUIREMENTS.md](file:///c:/portofolio/docs/01_PRODUCT_REQUIREMENTS.md)
- Dataset audit & ingestion: [10_DATASET_INVENTORY.md](file:///c:/portofolio/docs/10_DATASET_INVENTORY.md), [11_DATA_INGESTION.md](file:///c:/portofolio/docs/11_DATA_INGESTION.md)
- Database DDL & ER diagram: [12_DATABASE_SCHEMA.md](file:///c:/portofolio/docs/12_DATABASE_SCHEMA.md)
