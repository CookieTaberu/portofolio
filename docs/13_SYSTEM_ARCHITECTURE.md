# 13. System Architecture

> **Status:** Active Architecture Specification (Phase 2 Blueprint)  
> **Scope:** Text-focused Japanese learning and partial JLPT preparation platform (`jp.*` subdomain inside `c:\portofolio`)  
> **Runtime:** Node.js `v24.12.0` · Next.js `15.3.x` · React `19` · TypeScript `5.8` · Tailwind CSS `v4` · Built-in `node:sqlite` (`DatabaseSync`)

---

## 1. Architectural Pattern: Modular Monolith

The Japanese Learning Platform is implemented as a **modular monolith** co-located inside the existing `c:\portofolio` Next.js App Router repository. It isolates all Japanese learning routes, styles, API endpoints, database access layers, and pure TypeScript engines behind dedicated namespaces while preserving the existing portfolio routes unchanged:

- `/` — Existing Sekaipedia-style BanG Dream! × AoButa landing portal
- `/home` — Existing trilingual personal portfolio (Tatak Asfarian Kurniadi)
- `/jp/*` (rewritten from `Host: jp.*` by `src/middleware.ts`) — Complete Japanese Learning Platform

Why a modular monolith instead of a separate microservice:

| Concern | Modular Monolith Decision |
| --- | --- |
| Deployment | Single Next.js build and deployment unit (local Node dev, self-hosted Node, or Vercel) |
| Shared toolchain | Single `package.json`, `tsconfig.json`, Tailwind v4 pipeline, and `tsx` runner |
| Database deps | Zero native C++ addons (`better-sqlite3` avoided); uses Node v24 built-in `node:sqlite` (`DatabaseSync`) |
| Bundle isolation | Canonical SQLite (`data/processed/japanese.sqlite`) stays server-only behind `/api/jp/*` |
| Style isolation | All new platform visual tokens are scoped inside `.jp-platform-scope` (leaving `/` and `/home` intact) |

---

## 2. High-Level Component Diagram

```mermaid
flowchart TD
    Browser["Browser Client (React 19 + .jp-platform-scope)"]
    MW["src/middleware.ts (Host: jp.* Rewrite)"]
    Pages["App Router Pages: src/app/jp/**"]
    API["Server Route Handlers: src/app/api/jp/**"]
    Engines["Pure TS Learning Engines: src/lib/jp/engine/**"]
    CanonDB["Read-Only Canonical DB: data/processed/japanese.sqlite"]
    LearnerSQLite["Local Learner DB: data/learner/learner.sqlite"]
    LearnerClient["Browser Store: IndexedDB / localStorage + JSON Backup"]

    Browser --> MW
    MW --> Pages
    MW --> API
    Pages --> Engines
    Pages --> LearnerClient
    Browser -->|JSON fetch| API
    API --> Engines
    API -->|DatabaseSync readOnly| CanonDB
    API -->|Writable Node runtime only| LearnerSQLite
```

### Runtime Configuration (`next.config.mjs`)

To run `node:sqlite` reliably under Next.js 15 server bundling and serverless packaging:

```js
const nextConfig = {
  images: { unoptimized: true },
  serverExternalPackages: ["node:sqlite"],
  outputFileTracingIncludes: {
    "/api/jp/**/*": ["./data/processed/japanese.sqlite"],
  },
};
```

- `serverExternalPackages: ["node:sqlite"]` prevents webpack from attempting to bundle the built-in Node module.
- `outputFileTracingIncludes` ensures Vercel traces and bundles the read-only canonical SQLite database alongside `/api/jp/**/*` route handlers.

---

## 3. Subdomain Routing & Full Route Tree

`src/middleware.ts` inspects the incoming `Host` header (lowercased, port stripped). If `host.startsWith("jp.")`:

- Requests matching bypass prefixes (`/_next`, `/api`, `/jp`, `/favicon.svg`, `/tatak-wordmark.svg`, `/robots.txt`, `/sitemap.xml`, `/opengraph-image`) pass through unmodified.
- Static assets matching the matcher exclusion regex (`svg`, `png`, `jpg`, `jpeg`, `webp`, `ico`, `css`, `js`, `map`, `woff2?`) bypass middleware.
- `/` rewrites internally to `/jp`.
- `/<path>` rewrites internally to `/jp/<path>`.

### Complete `jp.*` Route Tree

| Public Path (`jp.*`) | Internal App Router Path | Responsibility |
| --- | --- | --- |
| `/` | `/jp` | Platform entry / landing overview |
| `/dashboard` | `/jp/dashboard` | Daily queue, adaptive recommendations, active course, streaks, study summary |
| `/foundations/hiragana` | `/jp/foundations/hiragana` | Complete hiragana chart, dakuten/handakuten, yōon, sokuon, long vowels, stroke SVGs |
| `/foundations/katakana` | `/jp/foundations/katakana` | Complete katakana chart, extended foreign katakana, confusable pairs, stroke SVGs |
| `/foundations/components` | `/jp/foundations/components` | Core 50 radicals/visual components guide |
| `/foundations/practice` | `/jp/foundations/practice` | Written kana recognition, typing, and confusable-pair drills |
| `/foundations/assessment` | `/jp/foundations/assessment` | Foundations checkpoint diagnostic (text-only) |
| `/learn/[level]/path` | `/jp/learn/[level]/path` | Thematic unit roadmap & prerequisite DAG view (`n5`–`n1`) |
| `/learn/[level]/kanji` | `/jp/learn/[level]/kanji` | Level kanji catalog with readings, meanings, components, stroke order |
| `/learn/[level]/vocabulary` | `/jp/learn/[level]/vocabulary` | Level vocabulary list with POS, JMdict senses, and example sentences |
| `/learn/[level]/grammar` | `/jp/learn/[level]/grammar` | Grammar patterns, formations, notes, and 8 comparison lessons |
| `/learn/[level]/reading` | `/jp/learn/[level]/reading` | Graded original reading passages index for the level |
| `/learn/[level]/practice` | `/jp/learn/[level]/practice` | Level-scoped interactive practice across non-audio exercise types |
| `/learn/[level]/exam` | `/jp/learn/[level]/exam` | Timed text-only JLPT-style mock exam sections |
| `/learn/[level]/progress` | `/jp/learn/[level]/progress` | Level mastery breakdown and deduplicated coverage metrics |
| `/learn/[level]/lesson/[lessonId]` | `/jp/learn/[level]/lesson/[lessonId]` | Individual structured lesson player |
| `/learn/[level]/reading/[slug]` | `/jp/learn/[level]/reading/[slug]` | Annotated reading passage view with sentence breakdown & quiz |
| `/dictionary` | `/jp/dictionary` | Unified FTS5 search across JMdict, KANJIDIC2, and grammar |
| `/dictionary/kanji/[id]` | `/jp/dictionary/kanji/[id]` | Deep kanji entry (readings, EN/ID notes, components, KanjiVG animation, historical 4-level badge) |
| `/dictionary/vocabulary/[id]` | `/jp/dictionary/vocabulary/[id]` | Deep vocabulary entry (all forms, readings, EN/ID senses, verb conjugation link, examples) |
| `/review` | `/jp/review` | Global & level-scoped FSRS spaced repetition review queue |
| `/practice` | `/jp/practice` | Cross-level focused practice builder (weak items, grammar, conjugation, kana) |
| `/mistakes` | `/jp/mistakes` | Mistake Notebook with automatic error-pattern grouping |
| `/conjugation` | `/jp/conjugation` | Interactive conjugation trainer & rule breakdown (dictionary + 15 inflected forms) |
| `/analyzer` | `/jp/analyzer` | Tokenized Japanese text analyzer (`Intl.Segmenter("ja")` + de-inflection + JMdict lookup) |
| `/progress` | `/jp/progress` | Global deduplicated mastery dashboard across Foundations → N1 |
| `/settings` | `/jp/settings` | Study mode, furigana mode, daily targets, EN/ID gloss preference, JSON export/import |
| `/sources` | `/jp/sources` | Full dataset provenance, versions, exact licenses, and scope disclaimers |

### Legacy Route Redirects

Existing static level routes (`/jp/n5` through `/jp/n1`, exposed on `jp.*` as `/n5` through `/n1`) redirect cleanly to `/learn/n5` through `/learn/n1` so prior bookmarks remain valid.

---

## 4. Dual-Mode Persistence Architecture

A core design rule separates **immutable linguistic truth** from **mutable learner state** so dictionary upgrades never overwrite progress:

### 4.1 Canonical Linguistic Store (Read-Only)
- **File:** `data/processed/japanese.sqlite`
- **Access:** Opened exclusively on the server via `node:sqlite` `DatabaseSync` with `{ readOnly: true }`.
- **Contents:** Linguistic entities (kana, radicals, kanji, KanjiVG stroke paths, JMdict vocabulary & EN/ID senses, grammar, Tatoeba examples), Curriculum structure, Educational content (reading passages, questions), Assessment blueprints, Provenance metadata, and FTS5 full-text indexes (`vocabulary_fts`, `kanji_fts`, `grammar_fts`).
- **Delivery:** Never shipped to the browser as a raw multi-hundred-megabyte download. Clients query paginated, filtered, or FTS-indexed projections via `/api/jp/*`.

### 4.2 Learner Store (Dual-Target Adapter)
All mutable user state (`user_preferences`, `user_course_progress`, `user_lesson_progress`, `user_mastery`, `review_cards`, `review_history`, `mistake_records`, `bookmarks`, `study_sessions`, `assessment_attempts`, `user_answers`, `assessment_results`, `readiness_reports`) runs through a unified `LearnerStore` interface:

| Deployment Environment | Primary Persistence | Fallback / Sync |
| --- | --- | --- |
| Local Node dev / self-hosted Node (`data/learner/` writable) | `data/learner/learner.sqlite` via `DatabaseSync` (schema from `LEARNER_SCHEMA_SQL`) | Optional client mirror & JSON export/import |
| Vercel serverless (read-only filesystem) | Browser `IndexedDB` (with `localStorage` fallback for lightweight preferences) | Explicit JSON backup export and import (schema-versioned) |

Capability detection probes filesystem writability once at startup and degrades gracefully without throwing unhandled EROFS/EACCES errors. The UI transparently displays the active persistence mode in `/settings`.

---

## 5. Pure Engine Layer & Boundary Rules

All domain logic lives in `src/lib/jp/engine/` as **pure, zero-DOM, zero-npm-dependency TypeScript modules**:

- `fsrs.ts` — FSRS v4.5/v5 spaced repetition scheduler
- `mastery.ts` — 7-state mastery machine and deduplicated progress aggregators
- `conjugation.ts` — Forward conjugation (dictionary + 15 inflected forms) and reverse de-inflection
- `grading.ts` — Strict Japanese kana/dakuten/handakuten/long-vowel/English grader
- `exercises.ts` — 16 non-audio exercise definitions, deterministic shuffler, and grader dispatch
- `analyzer.ts` — `Intl.Segmenter("ja")` tokenizer + de-inflection + lookup callback analyzer
- `prerequisites.ts` — Acyclic DAG cycle detection and remediation traversal
- `recommendations.ts` — Explainable adaptive recommendation ranker
- `mistakes.ts` — Mistake error-pattern classifier and grouping logic

Because these modules depend on neither React nor `node:sqlite`, the exact same code executes inside:
1. Next.js API Route Handlers (server-side validation & exam grading)
2. React Client Components (instant feedback during drills & analyzer inspection)
3. Node built-in test runner (`tsx --test tests/jp/*.test.ts`)

---

## 6. API Surface Design (`/api/jp/*`)

| Endpoint Group | Responsibility | Access Pattern |
| --- | --- | --- |
| `GET /api/jp/dictionary/search` | FTS5 search across vocab (EN/ID/kana/kanji/romaji), kanji, and grammar | Read-only canonical DB, paginated |
| `GET /api/jp/dictionary/kanji/[id]` | Full kanji metadata, readings, components, KanjiVG stroke asset | Read-only canonical DB |
| `GET /api/jp/dictionary/vocab/[id]` | Full JMdict entry, written forms, readings, EN/ID senses, examples | Read-only canonical DB |
| `GET /api/jp/curriculum/[level]` | Course units, lessons, learning targets, prerequisite edges | Read-only canonical DB |
| `GET /api/jp/reading/[level]` / `[slug]` | Graded passages, sentence breakdowns, comprehension questions | Read-only canonical DB |
| `POST /api/jp/analyze` | Server-assisted tokenization + de-inflection + JMdict/KANJIDIC2 lookup | Read-only canonical DB + `analyzer.ts` |
| `GET/POST /api/jp/learner/*` | Sync/read learner state when running in writable Node SQLite mode | `LearnerStore` (`learner.sqlite` or `mode: "client"` signal) |
| `GET /api/jp/sources` | Dataset versions, licenses, import job timestamps, counts | Read-only provenance tables |

---

## 7. Security, Integrity & Scope Boundaries

- **Zero audio surface:** No audio elements, Web Audio API calls, TTS/STT integrations, microphone permission requests, or audio database tables exist anywhere in the architecture.
- **Parameterized SQL:** Every `DatabaseSync` query uses prepared statements with bound parameters (`?`). FTS5 user input is sanitized before `MATCH` execution to prevent FTS syntax injection.
- **SVG sanitization:** KanjiVG SVGs stored in `kanji_stroke_assets` are parsed and stripped of scripts, external links, and event handlers during ingestion before serving.
- **Read-only integrity:** Raw datasets under `c:\portofolio\japanese\` are never mutated by runtime code or ingestion scripts.
