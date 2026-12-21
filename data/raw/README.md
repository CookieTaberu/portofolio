# Raw Immutable Datasets

This directory **does not** store copies of the upstream archives. All raw source datasets remain immutable in `c:\portofolio\japanese\` (gitignored via `.gitignore` entry `/japanese`) and are read in-place by the ingestion pipeline (`scripts/ingest/`).

## Verified Raw Source Inventory

| Dataset | Location | Version / Snapshot | Format & Size | License | Attribution |
|---|---|---|---|---|---|
| **OpenJLPT** | `c:\portofolio\japanese\OpenJLPT\` | `0.3.0`, commit `0d1d3410bec90bd4098a7c72de820543cb4f707c` | Git repo (`data/json/`, `data/csv/`, `data/openjlpt.sqlite`) | `CC BY-SA 4.0` | OpenJLPT contributors; integrates Jonathan Waller's JLPT lists (`CC BY`), JMdict, KANJIDIC2, and Tatoeba (`CC BY 2.0 FR`) |
| **JMdict** | `c:\portofolio\japanese\JMdict.gz` | Created `2025-03-29` (`211,297` entries, `267` DTD XML entities) | Gzipped XML (`21,641,810` bytes) | `CC BY-SA 4.0` | Electronic Dictionary Research and Development Group (EDRDG) — includes English and Indonesian (`xml:lang="ind"`) glosses |
| **KANJIDIC2** | `c:\portofolio\japanese\kanjidic2.xml.gz` | `file_version: 4`, `database_version: 2026-355`, `date_of_creation: 2026-12-21` (`13,108` characters; `2,230` legacy 4-level `<jlpt>` values) | Gzipped XML (`1,488,574` bytes) | `CC BY-SA 4.0` | Electronic Dictionary Research and Development Group (EDRDG) |
| **KanjiVG** | `c:\portofolio\japanese\kanjivg\` | Commit `9b39713b8901dbd8ac7fc69d27935168e3e44553` (`11,941` SVG files; `6,984` base index keys in `kvg-index.json`) | Git repo (`kanji/*.svg`, `kvg-index.json`) | `CC BY-SA 3.0` | Ulrich Apel / KanjiVG project |

## OpenJLPT Baseline Counts (Verified)

| Level | Vocabulary | Kanji | Grammar |
|---|---:|---:|---:|
| N5 | 674 | 84 | 81 |
| N4 | 630 | 169 | 98 |
| N3 | 1,659 | 387 | 101 |
| N2 | 1,778 | 398 | 123 |
| N1 | 3,070 | 1,345 | 123 |
| **Total** | **7,811** | **2,383** | **526** |

- Vocabulary linked to `jmdict_id`: `7,800` (with `11` unlinked items assigned synthetic IDs during ingest).
- Vocabulary with Tatoeba example sentences: `7,245` (formatted with `{漢字|かんじ}` furigana).
- Kanji marked `supplementary: true`: `172`.
- Grammar points with examples: `526`.
- Part-of-speech codes in `pos.json`: `47`.

> **Important Note on OpenJLPT `meta.json` vs Local Archives:**  
> OpenJLPT's `meta.json` records the upstream JMdict/KANJIDIC2 snapshots it was built against (`2026-09-29` / `2026-272`), whereas this repository's local standalone `JMdict.gz` and `kanjidic2.xml.gz` files may be newer or older snapshots. Ingestion manifests under `data/manifests/` record exact SHA-256 checksums, snapshot dates, and counts of the files actually ingested.

## Important Note on JLPT Levels

The Japan Foundation / JEES does **not** publish official N5–N1 vocabulary, kanji, or grammar lists. Modern 5-level assignments (`N5`–`N1`) are unofficial community approximations derived primarily from Jonathan Waller's lists (`tanos.co.uk`) and OpenJLPT grammar consensus. KANJIDIC2's `<jlpt>` field reflects the **pre-2010 4-level system (1–4)** and is stored strictly separately in `kanji_entries.historical_jlpt_4level`.

## Data Directory Pipeline Layout

- `data/raw/` — This README documenting immutable upstream sources (no duplicated binaries).
- `data/curriculum/` — Original authored TypeScript curriculum, foundations, grammar comparisons, reading passages, and exam blueprints.
- `data/staging/` — Temporary normalized intermediate JSON/NDJSON generated during ingestion.
- `data/processed/` — Read-only canonical `japanese.sqlite` database served via `/api/jp/*`.
- `data/manifests/` — Reproducible build manifests (checksums, source versions, row counts).
- `data/licenses/` — Copied license texts and attribution notices for bundled/derived data.
- `data/reports/` — Ingestion QA, coverage, duplicate, and validation reports.
