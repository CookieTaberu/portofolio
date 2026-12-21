# 01 — Product Requirements Document (PRD)

> **Product Scope:** Text-focused Japanese learning and partial JLPT preparation platform (Foundations → N5 → N4 → N3 → N2 → N1)
> **Host Integration:** `/jp` inside `c:\portofolio` (rewritten from `Host: jp.*`)

---

## 1. Product Vision & Positioning

The platform provides a calm, structured, self-paced Japanese study environment grounded in open linguistic datasets, original graded reading passages, spaced repetition (FSRS), and strict written assessment drills.

**Honest Positioning Statement:**
> This is a **text-focused Japanese learning and partial JLPT preparation platform**. It trains script mastery, kanji recognition/readings, vocabulary, grammar, conjugation, and reading comprehension. It does **not** include listening comprehension, speaking practice, audio playback, or official JLPT pass/fail score prediction.

---

## 2. Target Learners & Jobs-to-be-Done

1. **Absolute Beginner (Foundations):** Needs to learn Hiragana, Katakana, extended foreign Katakana combinations, dakuten/handakuten/yōon/sokuon rules, visual confusables, and core kanji radicals/components before tackling N5.
2. **Structured JLPT Learner (N5 → N1):** Wants a clear unit-by-unit path, explicit prerequisite dependencies, grammar contrast lessons (`は vs が`, `に vs で`, etc.), and honest mastery tracking that resists false "mastered after 1 click" optimism.
3. **Active Reader & Text Explorer:** Wants to paste authentic Japanese text, see word-level tokenization (not naive single-kanji highlighting), de-inflected lemmas, JLPT distribution, and dictionary lookup with English/Indonesian glosses.
4. **Exam-Oriented Reviewer:** Wants timed, written-only mock exams mirroring official JLPT text-section durations, a Mistake Notebook grouped by error pattern, and FSRS review queues that never discard earlier levels when progressing.

---

## 3. Functional Requirements

### 3.1 Core Learning Modules
| ID | Requirement | Priority |
|---|---|---|
| FR-01 | **Foundations Course:** Complete Hiragana (`46` + `20` dakuten + `5` handakuten + `33` yōon + small `っ` + long-vowel rules), complete Katakana (including `18` extended foreign sounds such as `ファ/フィ/フェ/フォ`, `ティ/ディ/トゥ/ドゥ`, `ウィ/ウェ/ウォ`, `チェ/シェ/ジェ`, `ヴァ/ヴィ/ヴ/ヴェ/ヴォ`), written pronunciation fundamentals, confusable pairs, and `50` progressive core radicals/components across `6` units. | P0 |
| FR-02 | **Structured N5–N1 Courses:** Thematic units (`Foundations: 6`, `N5: 15`, `N4: 15`, `N3: 18`, `N2: 20`, `N1: 25`), explicit learning objectives, learning targets linked to canonical linguistic entities, and an acyclic prerequisite DAG. | P0 |
| FR-03 | **Kanji Reference & Stroke Order:** Displays readings (`on`, `kun`, `nanori`), meanings, formal radical vs. visual components, stroke count, grade, frequency, vocabulary links, modern `jlpt_level` strictly separated from `historical_jlpt_4level`, and sanitized KanjiVG stroke-order SVGs (including kana). | P0 |
| FR-04 | **Vocabulary Dictionary (EN + ID):** Backed by `JMdict.gz` (`211,297` entries) linked to `7,811` OpenJLPT items (with synthetic IDs for the `11` unlinked items), showing written forms, readings, POS tags (`47` OpenJLPT codes + full JMdict DTD entities), English glosses, optional Indonesian (`xml:lang="ind"`) glosses, and Tatoeba example sentences with `{漢字|かんじ}` furigana. | P0 |
| FR-05 | **Grammar & Contrast Lessons:** All `526` OpenJLPT grammar patterns with formations, nuances, and examples, plus **8 dedicated Grammar Comparison lessons** (`は vs が`, `に vs で`, `から vs ので`, `ために vs ように`, `そうだ vs ようだ vs らしい`, `べき vs はず`, `によって vs に対して`, `わけではない vs とは限らない`). | P0 |
| FR-06 | **Original Graded Reading Passages:** `18` original authored passages (`N5: 4`, `N4: 4`, `N3: 4`, `N2: 3`, `N1: 3`) with toggleable furigana, sentence-by-sentence breakdown, vocabulary/grammar cross-links, English translation, and 3–4 comprehension questions per passage. | P0 |
| FR-07 | **Conjugation Engine & Drills:** Rule-based forward conjugation (`16` generated forms including dictionary, polite, negative, past, te, potential, passive, causative, causative-passive, conditional `ば`, volitional, imperative, desire `たい`) and reverse multi-step de-inflection across `ichidan`, all 9 `godan` endings, `godan-iku`, `suru`, `kuru`, `adj-i` (incl. `いい`), `adj-na`, and `copula`. | P0 |
| FR-08 | **Tokenized Text Analyzer:** Replaces OpenJLPT's single-kanji regex script with `Intl.Segmenter("ja", { granularity: "word" })`, longest-match lookup, reverse de-inflection fallback, token-level JLPT tagging, kanji/vocab coverage metrics, learner-known overlay, and a clearly labeled heuristic text-level estimate. | P0 |
| FR-09 | **Spaced Repetition (FSRS v4.5/v5):** Ratings `Again/Hard/Good/Easy`, tracking Stability (`S`), Difficulty (`D`), Retrievability (`R`), lapses, and multi-direction cards in both global and level-scoped review queues. Switching courses never drops earlier due cards. | P0 |
| FR-10 | **7-State Mastery Model:** `not_started`, `introduced`, `learning`, `developing`, `proficient`, `mastered`, `needs_review`. Reaching `mastered` requires multi-dimension accuracy, repetitions (`>= 4`), and stability (`>= 21` days)—never a single correct click. Global progress strictly deduplicates canonical target IDs across levels. | P0 |
| FR-11 | **16 Non-Audio Exercise Types & Strict Grading:** Supports MCQ, typed answer, kana recognition, kanji meaning/reading, vocab recall, reverse vocab recall, grammar completion, particle selection, verb conjugation, sentence completion, sentence rearrangement, matching, error identification, reading comprehension, and stroke-order practice. Grading strictly differentiates small kana (`っ`/`つ`), dakuten (`ば`/`は`), handakuten (`ぱ`/`ば`), and long vowels (`ー`/`おう`/`えい`). | P0 |
| FR-12 | **Timed Text-Only Mock Exams:** Follows official JLPT text-section timings: N5 (`20m + 40m = 60m`), N4 (`25m + 55m = 80m`), N3 (`30m + 70m = 100m`), N2 (`105m` combined), N1 (`110m` combined). Reports raw section scores and readiness diagnostics without claiming official scaled scores or pass/fail status. | P1 |
| FR-13 | **Mistake Notebook & Adaptive Recommendations:** Auto-groups recurring errors (`particle_confusion`, `kana_confusion`, `kanji_reading`, `conjugation_error`, `grammar_confusion`, `vocab_recall`) and ranks explainable next-step study recommendations based on due cards, missing prerequisites, and daily goal. | P1 |
| FR-14 | **Dual-Mode Learner Persistence:** Read-only canonical `data/processed/japanese.sqlite` queried via `/api/jp/*`, paired with `LearnerStore` targeting local SQLite (`data/learner/learner.sqlite`) on writable Node hosts and IndexedDB/localStorage + JSON export/import on read-only Vercel serverless. | P0 |
| FR-15 | **Sources & License Transparency:** Dedicated `/sources` route documenting dataset versions, commit hashes, licenses (CC BY-SA 4.0, CC BY-SA 3.0, CC BY, CC BY 2.0 FR), and unofficial JLPT list caveats. | P0 |

---

## 4. Non-Functional Requirements

- **Performance:** Zero full-dictionary dumps sent to the browser. All dictionary search, lookup, and FTS5 queries run server-side via `/api/jp/*` with pagination and indexed SQLite queries.
- **Responsive Design:** Zero horizontal overflow at `390×844` mobile and `1440×900` desktop across every route.
- **Accessibility:** Keyboard-accessible controls, visible focus rings (`2px solid var(--jp-blue-hi)`), `prefers-reduced-motion` support, semantic `<ruby>`/`<rt>` markup with clean toggle (`jp-furigana-off`), and AA-compliant text contrast in both dark default (`.jp-platform-scope`) and optional light paper mode (`[data-theme="day"]`).
- **Route & CSS Isolation:** Existing `/` and `/home` routes remain visually and functionally unchanged.
- **Data Integrity:** Canonical dictionary rebuilds never touch or overwrite learner progress (`learner.sqlite` / IndexedDB).
- **Licensing Compliance:** Visible attribution and ShareAlike compatibility for OpenJLPT, JMdict, KANJIDIC2, Tatoeba, Jonathan Waller, and KanjiVG. Zero copyrighted anime lyrics, scripts, stills, or textbook passages.

---

## 5. Strict Exclusions (Non-Goals)

The following items are **explicitly out of scope** and must NOT appear as active features, disabled stubs, or schema tables:
- Listening comprehension sections or audio mock exams
- Audio playback of vocabulary, kanji, sentences, or kana
- Text-to-Speech (TTS) or Speech-to-Text (STT) integrations
- Microphone input, pitch-accent audio capture, or speaking assessments
- Audio file storage, CDN buckets, or `audio_*` database tables
- Claims of official Japan Foundation endorsement, scaled JLPT 0–180 score prediction, or guaranteed pass/fail outcomes
- Copying copyrighted anime scripts, lyrics, character art, or commercial textbook pages (Genki, Minna no Nihongo, Shin Kanzen Master, etc.)

---

## 6. Success Criteria

1. `npm run jp:ingest` builds `data/processed/japanese.sqlite` reproducibly from `c:\portofolio\japanese\` with provenance records and validation reports.
2. All `7,811` vocab items, `2,383` kanji, `526` grammar points, `211,297` JMdict entries, `13,108` KANJIDIC2 entries, and KanjiVG stroke SVGs are queryable via `/api/jp/*` with sub-100ms local latency.
3. Unit tests (`npm run test:jp`) pass for FSRS scheduling, 7-state mastery transitions, conjugation + de-inflection, strict Japanese grading, acyclic DAG validation, and analyzer tokenization.
4. `npx tsc --noEmit` and `npm run build` exit `0`, with `/`, `/home`, and `/jp/*` all passing responsive and accessibility checks.
