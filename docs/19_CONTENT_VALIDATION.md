# 19. Content Validation & Integrity Rules

> **Goal:** Prevent silent linguistic errors, duplicate entities, broken references, circular prerequisites, or misleading provenance from entering `data/processed/japanese.sqlite`.

---

## 1. Validation Principles

Every dataset ingested from `c:\portofolio\japanese\` and every original curriculum module under `data/curriculum/` passes automated structural and linguistic checks before publication. Issues never silently vanish — they are recorded in the `import_issues` table and surfaced in ingestion reports.

---

## 2. Automated Ingestion Validation Checks

| Category | Rule | Failure / Issue Handling |
| --- | --- | --- |
| **Schema Integrity** | All SQLite foreign keys (`PRAGMA foreign_keys = ON`) enabled during build | Hard fail on orphan FK references |
| **JMdict Linking** | Match OpenJLPT vocabulary (`7,811` items) against JMdict `jmdict_id` | Known `11` unlinked items receive explicit synthetic IDs + `import_issues` warning |
| **Duplicate Detection** | Canonical `kanji_entries` unique by character; `vocabulary_entries` unique by `jmdict_id` or synthetic ID | Merge/deduplicate via provenance mapping; never inflate counts |
| **Historical vs Modern JLPT** | KANJIDIC2 legacy 4-level `<jlpt>` (`2,230` chars) stored strictly in `historical_jlpt_4level` | Never overwrite modern 5-level `jlpt_level` assignments |
| **XML Entity Safety** | Expand JMdict's `267` DTD XML entities explicitly during streaming parse | Log any unrecognized entity; never drop sense metadata silently |
| **SVG Sanitization** | Strip `<script>`, event attributes (`on*`), external refs, and unsafe styles from KanjiVG SVGs (`11,941` files) | Extract sanitized stroke path JSON `{d, type?, numX?, numY?}` |
| **Furigana Syntax** | Validate balanced `{漢字|かな}` pairs across all Tatoeba examples (`7,245` vocab with examples), grammar notes, and authored reading passages | Reject unbalanced braces or empty reading segments |
| **FTS5 Parity** | Confirm `vocabulary_fts`, `kanji_fts`, and `grammar_fts` row counts match base tables | Hard fail if index count diverges |
| **Audio Exclusion** | Verify zero audio tables, `.mp3`/`.wav`/`.ogg` references, or listening exercise types exist | Hard fail if audio artifact appears |

---

## 3. Curriculum & Prerequisite DAG Validation

1. **Acyclic Prerequisite Guarantee:** Run `detectCycles(edges)` from `src/lib/jp/engine/prerequisites.ts` across all unit and target prerequisites. Any cycle blocks build/test pass.
2. **Orphan Target Detection:** Every `learning_target` referenced in a lesson, grammar comparison, or reading passage must exist in the canonical tables.
3. **Foundations Completeness Check:**
   - Hiragana: `46` basic + `20` dakuten + `5` handakuten + `33` yōon + small `っ` + long-vowel rules.
   - Katakana: `46` basic + `20` dakuten + `5` handakuten + `33` yōon + small `ッ` + long-vowel `ー` + `18` extended foreign sounds (including `トゥ`/`ドゥ`).
   - Core visual components/radicals: `50` progressive entries.
4. **Grammar Comparisons Check:** Verify all `8` contrast lessons (`は vs が`, `に vs で`, `から vs ので`, `ために vs ように`, `そうだ vs ようだ vs らしい`, `べき vs はず`, `によって vs に対して`, `わけではない vs とは限らない`) contain structural contrasts, valid `{漢字|かな}` examples, and unambiguous mini-quiz keys.

---

## 4. Original Content Review Status (`validation_status`)

Original authored reading passages and questions carry explicit lifecycle states rather than masquerading as officially vetted JLPT exam items:

| Status Value | Meaning |
| --- | --- |
| `draft_original` | Newly authored original Japanese content passing automated furigana, JSON, and answer-key checks; awaiting native/editorial linguistic review |
| `editorial_reviewed` | Checked for naturalness, register consistency, and grammatical accuracy against canonical references |
| `published_verified` | Approved for mock-exam and high-stakes practice rotation |

All **18 original graded reading passages** (N5: 4, N4: 4, N3: 4, N2: 3, N1: 3) begin explicitly tagged `draft_original`.

---

## 5. Question & Answer-Key Validation

Every generated or authored assessment question enforces:

- Non-empty prompt and explanation.
- Unique option IDs for choice-based items; **exact count of 1 correct option** for single-select types (`multiple_choice`, `particle_selection`, `reading_comprehension`, `error_identification`).
- Strict `accepted_answers` verified against `grading.ts` (for example, typed answers containing small kana or dakuten must pass round-trip grading without false rejection).
- Explicit exercise type membership in the **16 allowed non-audio exercise types**.
- Clear `source_license` / attribution tag traceable through `classification_sources`.

---

## 6. Post-Ingest Verification Report

Each run of `npm run jp:ingest` writes a machine-readable audit summary under `data/reports/` capturing:
- Exact input file checksums and source versions
- Inserted row counts per table
- Count of linked vs synthetic-ID vocabulary entries
- Count of KANJIDIC2 entries with legacy `historical_jlpt_4level`
- Count of sanitized KanjiVG SVGs matched to kana and kanji
- Total `import_issues` grouped by severity (`info`, `warning`, `error`)
