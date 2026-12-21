# 11 — Data Ingestion Pipeline

> **Entry Point:** `npm run jp:ingest` (`tsx scripts/ingest/run-ingest.ts`)
> **Database Driver:** Node.js `v24.12.0` built-in `node:sqlite` (`DatabaseSync`) — zero native C++ addons
> **Output Artifact:** `data/processed/japanese.sqlite` (read-only canonical database)

---

## 1. Pipeline Principles

1. **Idempotent & Reproducible:** Running `npm run jp:ingest` always builds cleanly from immutable sources in `c:\portofolio\japanese\` plus `data/curriculum/` into a staging file, validates integrity, and atomically swaps `data/processed/japanese.sqlite`.
2. **Zero Mutation of Raw Archives:** Files inside `c:\portofolio\japanese\` are opened read-only and streamed/decompressed via Node `zlib`.
3. **Strict Learner Isolation:** Ingestion **never touches** `data/learner/learner.sqlite` or browser IndexedDB stores. Canonical dictionary rebuilds cannot wipe learner progress.
4. **Full Provenance & Issue Logging:** Every source file records its SHA-256 hash, version, and license in `data_sources`, `dataset_versions`, and `source_licenses`; anomalies (missing `jmdict_id`, version deltas, unmapped radicals) log to `import_issues`.
5. **No Audio Ingestion:** Any upstream media/audio fields are ignored; zero audio files or tables are generated.

---

## 2. Pipeline Stages

```mermaid
flowchart TD
  S0["Stage 0: Init Staging DB & Apply schema.sql"] --> S1["Stage 1: Parse JMdict.gz (DTD + 211,297 entries, EN + ID glosses)"]
  S1 --> S2["Stage 2: Parse kanjidic2.xml.gz (13,108 chars, isolate legacy JLPT)"]
  S2 --> S3["Stage 3: Parse OpenJLPT 0.3.0 JSON (7,811 vocab, 2,383 kanji, 526 grammar, 47 POS)"]
  S3 --> S4["Stage 4: Parse & Sanitize KanjiVG SVGs (stroke paths + component trees)"]
  S4 --> S5["Stage 5: Load Original Curriculum (data/curriculum/*.ts)"]
  S5 --> S6["Stage 6: Reconcile Links, Generate Verb Classes & Build FTS5 Indexes"]
  S6 --> S7["Stage 7: Run Integrity Checks, Write Manifest & Report, Atomic Swap"]
```

### Stage 1 — JMdict (`JMdict.gz`)
- Streams through `zlib.createGunzip()` and extracts all **`267` DTD `<!ENTITY ...>` declarations** dynamically so XML entity references (`&v5k-s;`, `&adj-ix;`, `&n;`, `&uk;`, etc.) expand cleanly into human-readable codes and descriptions without hardcoding brittle lists.
- Parses all `211,297` `<entry>` records in batched SQLite transactions:
  - `vocabulary_entries` (`jmdict_id`, `priority`, `verb_class` derived from POS tags for the conjugation engine)
  - `vocabulary_written_forms` (`k_ele`: `keb`, `ke_inf`, `ke_pri`)
  - `vocabulary_readings` (`r_ele`: `reb`, `re_nokanji`, `re_restr`, `re_inf`, `re_pri`)
  - `vocabulary_senses` (`pos_json`, `misc_json`, `field_json`, `dial_json`, `glosses_en_json`, `glosses_id_json`, `xref_json`, `ant_json`, `stagk_json`, `stagr_json`)
- Captures both English (default) and Indonesian (`xml:lang="ind"`) glosses.

### Stage 2 — KANJIDIC2 (`kanjidic2.xml.gz`)
- Parses header metadata (`file_version`, `database_version`, `date_of_creation`) into `dataset_versions`.
- Loads all `13,108` `<character>` nodes:
  - `kanji_entries`: `literal`, `codepoint_hex`, `stroke_count`, `grade`, `freq`, `classical_radical_num`, and **`historical_jlpt_4level`** (explicitly isolated from modern `jlpt_level`!).
  - `kanji_readings`: split by `type` (`'on'`, `'kun'`, `'nanori'`).
  - `kanji_meanings`: English meanings indexed by order.

### Stage 3 — OpenJLPT `0.3.0` (`japanese/OpenJLPT/data/json/`)
- Imports `pos.json` (`47` POS codes) and `meta.json` (logging the internal snapshot delta vs. standalone archives into `dataset_versions` / `import_issues`).
- **Kanji (`2,383`):** Joins on character literal with KANJIDIC2, assigns modern `jlpt_level` (`N5`–`N1`) via `jlpt_classifications` citing `Jonathan Waller / OpenJLPT 0.3.0`, and preserves `supplementary: true` (`172` items).
- **Vocabulary (`7,811`):** Links `7,800` records by `jmdict_id` directly to JMdict entries (marking matching senses with `is_curriculum_sense`). For the **`11` unlinked items**, generates deterministic synthetic IDs (e.g., `openjlpt-syn-<level>-<hash>`), inserts them safely, and logs each in `import_issues`. Extracts `7,245` Tatoeba example sentences (`{漢字|かんじ}` furigana + `tatoeba_id`) into `example_sentences`.
- **Grammar (`526`):** Inserts patterns, readings, romaji, meanings, explanations, formations (`grammar_formations`), and example sentences (`example_sentences`).

### Stage 4 — KanjiVG (`japanese/kanjivg/`)
- Reads `kvg-index.json` (`6,984` base index keys) and processes SVG files covering all curriculum kanji, Hiragana (`03042.svg`..), and Katakana (`030a2.svg`..).
- **Sanitization:** Strips XML declarations, DOCTYPE, comments, `<script>`, event attributes, and external URLs; extracts clean `<path d="..." kvg:type="..."/>` arrays with stroke number `<text>` positions `(numX, numY)` and nested component hierarchy (`component_tree_json`).
- Populates `kanji_stroke_assets` and pedagogical visual decompositions in `kanji_components` (explicitly flagging `is_dictionary_radical` vs. visual component).

### Stage 5 — Original Curriculum (`data/curriculum/*.ts`)
- Loads `courses` (`6`: Foundations, N5, N4, N3, N2, N1), `jlpt_levels`, `units` (`99`), `lessons`, `learning_objectives`, `learning_targets`, `curriculum_assignments`, and `prerequisite_relations`.
- Loads `kana_entries`, `radicals` (`50`), `grammar_comparisons` (`8`), `reading_passages` (`18`), `questions`, `question_options`, `accepted_answers`, `question_learning_targets`, `assessments` (`6`), `assessment_sections`, and `assessment_questions`.

### Stage 6 — Reconciliation & FTS5 Indexing
- Links `vocabulary_kanji_relations` by scanning kanji characters inside each vocabulary entry's written forms.
- Validates `prerequisite_relations` contains zero cycles.
- Populates and optimizes SQLite FTS5 virtual tables:
  - `vocabulary_fts` (word, readings, glosses_en, glosses_id, romaji)
  - `kanji_fts` (character, meanings, onyomi, kunyomi)
  - `grammar_fts` (pattern, reading, romaji, meaning, notes)
- Runs `VACUUM` and `ANALYZE` for compact read-only performance.

### Stage 7 — Validation, Manifest & Report
Verifies row counts against Phase 0 baselines, checks foreign-key integrity (`PRAGMA foreign_key_check`), writes:
- `data/manifests/ingest-manifest.json` (timestamps, SHA-256 checksums, source versions, row counts)
- `data/reports/ingest-report.md` (warnings, 11 unlinked vocab IDs, version deltas, coverage summary)
- Atomically moves staging DB → `data/processed/japanese.sqlite`.

---

## 3. Running & Verifying Ingestion

```powershell
# Run full ingestion pipeline (Windows PowerShell 5.1)
npm run jp:ingest

# Run verification tests against engine + ingested database
npm run test:jp

# Typecheck
npx tsc --noEmit
```

> **Performance Tip:** Streaming `JMdict.gz` with batched `BEGIN`/`COMMIT` transactions (e.g., 5,000 entries per batch) and `PRAGMA journal_mode = OFF` during staging build keeps total ingestion time well under a minute on Node v24 `DatabaseSync`. Set `PRAGMA journal_mode = DELETE` before atomic swap so the read-only shipped `.sqlite` file requires no `-wal`/`-shm` sidecar files on Vercel serverless.
