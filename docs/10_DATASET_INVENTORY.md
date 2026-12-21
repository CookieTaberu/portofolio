# 10 — Dataset Inventory & Provenance Audit

> **Raw Data Location:** `c:\portofolio\japanese\` (**immutable** — never modified in place or copied into `data/raw/`)
> **Audit Date:** Phase 0 Baseline (`2026-12-21`)
> **Node Runtime:** `v24.12.0` (`node:sqlite` `DatabaseSync` verified working)

---

## 1. Master Inventory Table

| # | Dataset | Local Path | Format / Size | Version / Snapshot | Verified Counts | License |
|---|---|---|---|---|---|---|
| 1 | **OpenJLPT** | `japanese/OpenJLPT/` | JSON / CSV / SQLite (`openjlpt.sqlite`: `6,225,920` B) | `0.3.0`, git commit `0d1d3410bec90bd4098a7c72de820543cb4f707c` | Vocab: `7,811`; Kanji: `2,383`; Grammar: `526`; POS: `47` | CC BY-SA 4.0 |
| 2 | **JMdict** | `japanese/JMdict.gz` | Gzipped XML (`21,641,810` B) | Created `2025-03-29` | `211,297` `<entry>` nodes; `266` DTD XML entities parsed; `0` Indonesian glosses | CC BY-SA 4.0 (EDRDG) |
| 3 | **KANJIDIC2** | `japanese/kanjidic2.xml.gz` | Gzipped XML (`1,488,574` B) | `file_version: 4`, `database_version: 2026-355`, `date_of_creation: 2026-12-21` | `13,108` characters (`2,230` w/ legacy 4-level `<jlpt>`) | CC BY-SA 4.0 (EDRDG) |
| 4 | **KanjiVG** | `japanese/kanjivg/` | Directory of SVGs + `kvg-index.json` | Ulrich Apel upstream checkout | `11,941` SVG files; `6,984` base index keys | CC BY-SA 3.0 |

---

## 2. Detailed Dataset Breakdown

### 2.1 OpenJLPT (`japanese/OpenJLPT/`)
Files consumed by ingestion (`data/json/`):
- `data/json/meta.json` (`951` B) — version, counts, internal upstream references
- `data/json/pos.json` (`1,851` B) — `47` POS codes mapped to English descriptions
- `data/json/vocab/n{5,4,3,2,1}.json` (`488 KB` / `484 KB` / `1.31 MB` / `1.31 MB` / `2.16 MB`)
- `data/json/kanji/n{5,4,3,2,1}.json` (`46 KB` / `88 KB` / `202 KB` / `178 KB` / `526 KB`)
- `data/json/grammar/n{5,4,3,2,1}.json` (`88 KB` / `120 KB` / `148 KB` / `174 KB` / `203 KB`)

Verified per-level counts:

| Level | Vocab | Kanji | Grammar |
|---|---:|---:|---:|
| **N5** | `674` | `84` | `81` |
| **N4** | `630` | `169` | `98` |
| **N3** | `1,659` | `387` | `101` |
| **N2** | `1,778` | `398` | `123` |
| **N1** | `3,070` | `1,345` | `123` |
| **Total** | **`7,811`** | **`2,383`** | **`526`** |

Verified data quality characteristics:
- **JMdict linkage:** `7,800` vocab entries carry `jmdict_id` (`11` missing `jmdict_id`). Post-ingest against JMdict `2025-03-29`: `7,789` matched directly, `11` matched via exact `word + reading` fallback, and `11` assigned synthetic IDs (`is_synthetic_id = 1`). Because `120` OpenJLPT entries share an already-mapped `jmdict_id`, `7,691` unique `is_jlpt_core = 1` canonical rows exist in `vocabulary_entries`.
- **Example sentences:** `7,245` vocab entries carry Tatoeba examples formatted with `{漢字|かんじ}` furigana and `tatoeba_id`; all `526` grammar entries carry example sentences.
- **Supplementary kanji:** `172` of `2,383` kanji carry `supplementary: true`.
- **Internal upstream snapshot delta:** OpenJLPT `meta.json` lists `jmdict.created: "2026-09-29"` and `kanjidic2.database_version: "2026-272"` (`created: "2026-09-29"`), whereas our standalone archives are JMdict `2025-03-29` and KANJIDIC2 `2026-355`. Both snapshot versions are recorded explicitly in `dataset_versions` so any ID mismatch or gloss delta is traceable in `import_issues`.
- **Upstream analyzer limitation:** `site/assets/analyzer.js` inspects individual kanji characters only (no word segmentation, no de-inflection, no JMdict lookup).

### 2.2 JMdict (`japanese/JMdict.gz`)
- Compressed archive size: `21,641,810` bytes (`2025-03-29`).
- Contains **`211,297` dictionary entries** and **`266` extracted internal DTD XML entities** (POS, dialect, field, misc tags such as `&v5k-s;`, `&adj-ix;`, `&uk;`, `&hon;`, `&hum;`).
- **Empirical Indonesian gloss finding (verified post-ingest):** `JMdict 2025-03-29` contains **`0` `<gloss xml:lang="ind">` glosses**; the `6` occurrences of `xml:lang="ind"` in the archive are `<lsource xml:lang="ind"/>` loanword etymology tags (e.g., *gamelan*). All `422,603` untagged default `<gloss>` elements are English. The `glosses_id_json` column is retained in `vocabulary_senses` (nullable) for future Indonesian dictionary sources.
- Stores rich constraints: `stagk` (sense-specific kanji forms), `stagr` (sense-specific readings), `xref`, `ant`, `misc`, `field`, `dial`.

### 2.3 KANJIDIC2 (`japanese/kanjidic2.xml.gz`)
- Compressed archive size: `1,488,574` bytes.
- Header metadata: `file_version: 4`, `database_version: 2026-355`, `date_of_creation: 2026-12-21`.
- Contains **`13,108` characters** covering JIS X 0208, 0212, and 0213.
- Includes readings (`ja_on`, `ja_kun`, `nanori`), English meanings, stroke counts, school grade, newspaper frequency rank, classical Kangxi radical number, and cross-reference codes.
- **`2,230` entries** carry the **legacy pre-2010 4-level `<jlpt>` tag** (values `1`–`4`). Strictly stored in `kanji_entries.historical_jlpt_4level` — NEVER mixed with modern N5–N1 assignments.

### 2.4 KanjiVG (`japanese/kanjivg/`)
- Contains **`11,941` SVG files** under `kanjivg/kanji/` and **`6,984` base index keys** in `kvg-index.json`.
- Naming uses 5-digit lowercase hex Unicode code points, e.g.:
  - Kanji `日` → `065e5.svg`
  - Hiragana `あ` → `03042.svg`
  - Katakana `ア` → `030a2.svg`
- Embeds hierarchical `kvg:element`, `kvg:type`, and `kvg:radical` metadata inside `<g>` groups plus explicit stroke-number `<text>` coordinates.
- Strictly parsed/sanitized during ingestion into `strokes_json` and `component_tree_json`. To eliminate duplicate storage (~19 MB saved), `kanji_stroke_assets.sanitized_svg` is stored as `NULL` and synthesized cleanly on demand via `renderSvgFromStrokes()` in `src/lib/jp/db/sqlite.ts`.

---

## 3. Original Authored Curriculum Data (`data/curriculum/`)

Supplementing external datasets, 100% original TypeScript modules supply structured pedagogy:
- `data/curriculum/foundations.ts` — Full Hiragana, Katakana (incl. `18` extended foreign combos), written pronunciation rules, confusable pairs, `50` progressive core radicals/components, `6` Foundations units.
- `data/curriculum/grammar-comparisons.ts` — `8` dedicated contrastive grammar lessons.
- `data/curriculum/reading-passages.ts` — `18` original graded reading passages (`N5: 4`, `N4: 4`, `N3: 4`, `N2: 3`, `N1: 3`) marked `validation_status: 'draft_original'`.
- `data/curriculum/units-config.ts` — `99` thematic units across all 6 courses, acyclic `prerequisite_relations` DAG, and official text-only mock exam blueprints.

---

## 4. Directory Governance

| Directory | Mutable? | Git Tracked? | Purpose |
|---|---|---|---|
| `c:\portofolio\japanese\` | **No (Immutable)** | Ignored / external | Original upstream downloads; single source of truth |
| `data/raw/README.md` | Docs only | Yes | Pointer documenting immutable `japanese/` paths (no archive duplication) |
| `data/staging/` | Rebuildable | Ignored | Temporary parsed intermediates during ingestion |
| `data/processed/` | Rebuildable | `japanese.sqlite` traced for `/api/jp/**/*` | Canonical read-only SQLite database |
| `data/learner/` | Runtime mutable | Ignored | Local SQLite learner store (`learner.sqlite`) on Node self-host |
| `data/manifests/` | Rebuildable | Yes | Checksums, source versions, ingestion timestamps |
| `data/licenses/` | Reference | Yes | Copies/links of CC BY-SA 4.0, CC BY-SA 3.0, CC BY, CC BY 2.0 FR notices |
| `data/reports/` | Rebuildable | Yes | Ingestion validation & coverage reports |
