# 22. Implementation Roadmap

> **Delivery Strategy:** Phased incremental rollout inside `c:\portofolio` preserving `/` and `/home` at every step.

---

## Phase Overview

| Phase | Name | Primary Deliverables | Exit Gate |
| --- | --- | --- | --- |
| **Phase 0** | Audit & Discovery | Repository audit, dataset inspection (`OpenJLPT`, `JMdict`, `KANJIDIC2`, `KanjiVG`), Node v24 `node:sqlite` check, official JLPT text-section timings | **Completed** — all baseline counts, licenses, and runtime constraints verified |
| **Phase 1** | Portal & Routing Baseline | `/` Sekaipedia portal, `/home` portfolio split, `src/middleware.ts` `jp.*` rewrite, `Shippori Mincho` stylesheet fix | **Completed** — clean `tsc`, `next build`, HTTP 200, and visual QA passed |
| **Phase 2** | Architecture, Docs, Schema, Curriculum & Pure Engines | `docs/00`–`docs/24`, `src/lib/jp/db/schema.sql`, `learner-schema.ts`, `types.ts`, `data/curriculum/*` (Foundations, 8 grammar comparisons, 18 reading passages, unit DAG), `src/lib/jp/engine/*` (all 9 pure modules) | **In Progress** — `npx tsc --noEmit` exits 0 across all contracts |
| **Phase 3** | Data Ingestion Pipeline & Canonical SQLite | `scripts/ingest/*` streaming parsers (JMdict DTD entities, KANJIDIC2, OpenJLPT, KanjiVG SVG sanitizer, curriculum loader, FTS5 builder), `data/processed/japanese.sqlite`, post-ingest audit report | `npm run jp:ingest` succeeds deterministically; FTS5 & FK validation pass |
| **Phase 4** | Dual-Mode `LearnerStore` & API Layer | Server `node:sqlite` adapter + client IndexedDB/localStorage mirror + JSON export/import; `/api/jp/*` route handlers (`dictionary`, `curriculum`, `reading`, `analyze`, `learner`, `sources`) | Read-only canonical DB queries work; fallback handles read-only FS |
| **Phase 5** | Full `jp.*` UI & `.jp-platform-scope` | All 24+ platform routes: Dashboard, Foundations (5 routes), Learn `[level]` (10 subroutes), Dictionary (3 routes), Review, Practice, Mistakes, Conjugation, Analyzer, Progress, Settings, Sources, legacy `/n5`–`/n1` redirects | Zero overflow (`390px`/`1440px`), zero furigana leaks, zero audio UI |
| **Phase 6** | Verification, Coverage Audit & Deployment Hardening | Full `npm run test:jp` suite, update `docs/23_CURRICULUM_COVERAGE_REPORT.md` with post-ingest numbers, `next build` with `outputFileTracingIncludes`, Vercel/local smoke test | All tests green, clean production build, honest provenance verified |

---

## Key Milestones & Dependencies

```mermaid
flowchart LR
    P0["Phase 0: Audit"] --> P1["Phase 1: Portal + Middleware"]
    P1 --> P2["Phase 2: Docs + Schema + Curriculum + Engines"]
    P2 --> P3["Phase 3: Ingestion -> japanese.sqlite"]
    P2 --> P4["Phase 4: LearnerStore + /api/jp/*"]
    P3 --> P4
    P4 --> P5["Phase 5: Full .jp-platform-scope UI"]
    P5 --> P6["Phase 6: Tests + Coverage Report + Build"]
```

---

## Explicit Post-v1 Candidates (Not in Current Scope)

- Native-speaker editorial review to promote the 18 original reading passages from `draft_original` to `editorial_reviewed` / `published_verified`.
- Expanded Indonesian (`xml:lang="ind"`) curriculum explanations beyond JMdict's built-in Indonesian glosses.
- Additional graded reading passages per level (targeting 8–12 per tier over time).
- Optional user-supplied cloud sync backend (keeping local-first privacy as the default).

> **Permanently Out of Scope for This Edition:** Listening sections, audio playback, pronunciation audio, TTS, STT, microphone input, speaking assessments, official JLPT scaled scoring, and pass/fail predictions.
