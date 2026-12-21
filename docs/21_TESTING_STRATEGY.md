# 21. Testing Strategy

> **Test Runner:** Node.js built-in test runner via `tsx --test tests/jp/*.test.ts` (`npm run test:jp`)  
> **Type Checking:** `npx tsc --noEmit` (`npm run typecheck`)  
> **Build Verification:** `npm run build` + live HTTP/CDP browser QA

---

## 1. Test Pyramid & Layers

```mermaid
flowchart TD
    E2E["Layer 4: Runtime Route & Visual QA (HTTP + Headless CDP at 390px & 1440px)"]
    API["Layer 3: API & SQLite Integration Tests (Read-only canonical DB + Dual-mode LearnerStore)"]
    Ingest["Layer 2: Ingestion & Curriculum Integrity Tests (DAG cycles, FK, FTS5, audio exclusion)"]
    Unit["Layer 1: Pure Engine Unit Tests (FSRS, Mastery, Conjugation, Grading, Analyzer, Mistakes)"]

    Unit --> Ingest
    Ingest --> API
    API --> E2E
```

---

## 2. Layer 1: Pure Engine Unit Tests (`tests/jp/*.test.ts`)

Because `src/lib/jp/engine/` has zero DOM and zero external dependencies, tests run directly in Node in milliseconds:

| Module Under Test | Key Assertions |
| --- | --- |
| `fsrs.ts` | Initial stability/difficulty per rating (`1`–`4`), forgetting curve `R(S, S) ≈ 0.90`, interval growth on `Good`/`Easy`, lapse increment & `relearning` transition on `Again`, `getDueCards` preserving cards across level switches |
| `mastery.ts` | Single correct answer NEVER sets `mastered`; requires `S >= 21d`, `reps >= 4`, `accuracy >= 0.85`, not lapsed; transition to `needs_review` on lapse; `computeGlobalDeduplicatedProgress` never double-counts shared IDs |
| `conjugation.ts` | All 9 `godan` endings, `ichidan`, `godan-iku` (`行って`/`行った`), `suru`, `kuru` (`来て`/`こない`), `adj-i` including `いい` (`よくない`/`よかった`), `adj-na`, `copula`; multi-step `deinflect()` (`食べたくなかった`, `行かせられた`, `読めなかった`, `よくなかった`) |
| `grading.ts` | Rejects `つ` for `っ`, `よ` for `ょ`, `は` for `ば`, `は` for `ぱ`, wrong vowel length (`おばさん` vs `おばあさん`); script swap disabled by default and honored when `allowKanaScriptSwap: true`; Unicode NFC & fullwidth normalization |
| `exercises.ts` | All 16 non-audio exercise types grade accurately; deterministic `buildShuffleSeeded` produces identical output for same seed; zero audio exercise types accepted |
| `prerequisites.ts` | `detectCycles` passes clean DAGs and catches synthetic cycles; `getMissingPrerequisites` & `getPrerequisiteRemediation` resolve upstream gaps |
| `mistakes.ts` | Auto-grouping accurately classifies `particle_confusion`, `kana_confusion`, `kanji_reading`, `conjugation_error`, `grammar_confusion`, `vocab_recall` |
| `analyzer.ts` | `Intl.Segmenter("ja")` segments real sentences; inflected verbs resolve via `deinflect()` callback; heuristic level label explicitly marked heuristic |

---

## 3. Layer 2: Ingestion & Data Integrity Tests

- Verify canonical SQLite `data/processed/japanese.sqlite` opens cleanly in `{ readOnly: true }` mode via `node:sqlite` `DatabaseSync`.
- Verify expected row ranges for OpenJLPT (`7,811` vocab, `2,383` kanji, `526` grammar), JMdict (`211,297` entries), KANJIDIC2 (`13,108` characters, `2,230` legacy `historical_jlpt_4level`), and KanjiVG sanitized SVG records.
- Confirm `vocabulary_fts`, `kanji_fts`, and `grammar_fts` execute real `MATCH` queries (including EN, ID, kana, and kanji tokens) and safely escape special characters (`"`, `*`, `-`, `:`).
- Confirm `historical_jlpt_4level` never overwrites `jlpt_level`.
- Confirm prerequisite DAG across `data/curriculum/units-config.ts` contains zero cycles.
- Confirm all `{漢字|かな}` furigana strings across authored content have balanced braces and zero malformed pipes.

---

## 4. Layer 3: Dual-Mode Persistence & Route Checks

- **Writable SQLite mode:** Verify `LearnerStore` creates `learner.sqlite`, persists review cards/mastery/mistakes/assessment attempts, and survives canonical DB rebuild without data loss.
- **Read-only serverless fallback:** Simulate read-only mode, verify client IndexedDB/localStorage store handles state mutations cleanly and JSON export/import round-trips identically with zero lost fields.
- **Middleware rewrite check:** Verify `Host: jp.localhost:3000` rewrites `/` → `/jp` and `/dashboard` → `/jp/dashboard`, while bypassing `/api/*`, `/_next/*`, `/jp/*`, and static assets; verify legacy `/n5`–`/n1` redirect to `/learn/n5`–`/learn/n1`.

---

## 5. Layer 4: Static Audits & Browser Visual QA

Every milestone concludes with:

1. **Zero-audio audit:** Grep `src/` and `data/curriculum/` to confirm zero `<audio>`, `speechSynthesis`, `AudioContext`, `getUserMedia`, microphone UI, or disabled listening placeholders.
2. **Leak & token audit:** Confirm zero `{` or `|` raw furigana markup leaks in rendered `innerText`, `[aria-label]`, or `[title]`.
3. **Portfolio isolation check:** Verify `/` (Sekaipedia portal) and `/home` (portfolio) remain visually and functionally intact after `.jp-platform-scope` additions.
4. **Responsive overflow check:** Confirm `document.documentElement.scrollWidth <= window.innerWidth` at `390×844` (mobile) and `1440×900` (desktop) across key routes (`/jp`, `/jp/dashboard`, `/jp/foundations/hiragana`, `/jp/learn/n5/path`, `/jp/dictionary`, `/jp/review`, `/jp/conjugation`, `/jp/analyzer`, `/jp/sources`).
5. **Runtime error check:** Zero console errors, zero uncaught page errors, HTTP 200 across all static and dynamic routes under test.
