# 23. Curriculum Coverage Report

> **Metric Status:** **Post-ingest verified (`2026-12-21`)**  
> All counts below come directly from `data/reports/coverage-report.json` produced by `npm run jp:ingest` (job `ingest_2026-12-21T03-58-57-064Z`, elapsed `43.43s`, `176.99 MB` vacuumed single-file SQLite).

---

## 1. Foundations Coverage (Original Curriculum)

| Domain | Verified Curriculum Target | Status |
| --- | --- | --- |
| Hiragana | `105` entries (`46` basic + `20` dakuten + `5` handakuten + `33` yōon + small `っ` + long-vowel rules) | Post-ingest verified |
| Katakana | `125` entries (`46` basic + `20` dakuten + `5` handakuten + `33` yōon + small `ッ` + long-vowel `ー` + `18` extended foreign sounds incl. `トゥ`/`ドゥ`) | Post-ingest verified |
| Written Pronunciation Rules | Mora timing, long/short vowels, sokuon double consonants, particle spelling (`は`/`へ`/`を`), Hepburn vs Kunrei romanization | Post-ingest verified |
| Confusable Pairs | `10` curated visual trap sets (`シ/ツ`, `ソ/ン`, `め/ぬ`, `わ/れ/ね`, `は/ほ`, `さ/き`, `る/ろ`, `ウ/ワ`, `ク/ケ/ワ`, `マ/ム`) | Post-ingest verified |
| Core Radicals / Components | `50` progressive visual components with stroke count, meaning, category, example kanji | Post-ingest verified |
| Foundations Units | `6` structured thematic units (`19` lessons) | Post-ingest verified |

---

## 2. JLPT N5–N1 Source Dataset Coverage (OpenJLPT `0.3.0`)

Verified from `c:\portofolio\japanese\OpenJLPT\` (commit `0d1d3410bec90bd4098a7c72de820543cb4f707c`, `CC BY-SA 4.0`):

| Level | OpenJLPT Vocab (Raw) | Unique Linked Core Rows | Kanji | Grammar Patterns | Thematic Units | Original Reading Passages | Text-Only Mock Exam Blueprint |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| **N5** | `674` | `669` | `84` | `81` | `15` | `4` (`draft_original`) | `20m` + `40m` = `60m` |
| **N4** | `630` | `626` | `169` | `98` | `15` | `4` (`draft_original`) | `25m` + `55m` = `80m` |
| **N3** | `1,659` | `1,628` | `387` | `101` | `18` | `4` (`draft_original`) | `30m` + `70m` = `100m` |
| **N2** | `1,778` | `1,728` | `398` | `123` | `20` | `3` (`draft_original`) | `105m` combined |
| **N1** | `3,070` | `3,040` | `1,345` | `123` | `25` | `3` (`draft_original`) | `110m` combined |
| **Total** | **`7,811`** | **`7,691`** | **`2,383`** | **`526`** | **`93`** | **`18`** | **Text sections only** |

*Status: Post-ingest verified (`120` OpenJLPT entries share an already-mapped `jmdict_id`, so `7,691` unique `is_jlpt_core=1` canonical rows exist in `vocabulary_entries`).*

### OpenJLPT Data Quality Notes (Verified Post-Ingest)
- Vocabulary linked to JMdict via `jmdict_id`: **`7,789` direct** + **`11` exact word+reading fallback** + **`11` synthetic** (`is_synthetic_id = 1`, `0` fabricated links) = `7,811` OpenJLPT rows (`7,691` unique canonical core entries).
- Vocabulary Tatoeba example sentences (`{漢字|かな}` furigana): **`13,718`** (`1,526` grammar examples; **`15,244`** total `example_sentences`).
- Kanji marked `supplementary: true`: **`172` / `2,383`** (`2,383/2,383` matched to KanjiVG stroke assets!).
- Grammar patterns with example sentences: **`526` / `526`** (`100%`).
- Part-of-speech (POS) codes: **`47`**.
- Dedicated Grammar Comparison lessons: **`8`** (`は vs が`, `に vs で`, `から vs ので`, `ために vs ように`, `そうだ vs ようだ vs らしい`, `べき vs はず`, `によって vs に対して`, `わけではない vs とは限らない`).

---

## 3. Reference Dictionary & Stroke Asset Coverage

| Dataset | Verified Post-Ingest Count | Status |
| --- | ---: | --- |
| **JMdict** (`2025-03-29`, `CC BY-SA 4.0`) | `211,297` entries (+`11` synthetic = `211,308`) · `243,933` EN senses · `266` DTD XML entities parsed · **`0`** `<gloss xml:lang="ind">` glosses (`6` `<lsource xml:lang="ind">` etymology tags) | Post-ingest verified |
| **KANJIDIC2** (`2026-355`, `CC BY-SA 4.0`) | `13,108` characters · `40,502` readings · `24,824` meanings · `2,230` legacy 4-level `<jlpt>` (isolated as `historical_jlpt_4level`) | Post-ingest verified |
| **KanjiVG** (`9b39713b8901`, `CC BY-SA 3.0`) | `11,941` SVG files · `6,984` base index assets (`6,670` kanji, `90` hiragana, `94` katakana) · `36,920` component rows (`sanitized_svg` synthesized on demand via `renderSvgFromStrokes()`) | Post-ingest verified |

---

## 4. Pipeline Ingestion Metrics (Verified Post-Ingest)

Populated directly from `data/reports/coverage-report.json` after `npm run jp:ingest`:

- `canonical_db_size_bytes`: `185,585,664` (`176.99 MB`, compacted via 4 lossless optimizations under `180 MB` cap; down from `251.45 MB`)
- `vocabulary_entries_inserted`: `211,308` (`211,297` JMdict + `11` synthetic; `7,691` unique `is_jlpt_core=1` rows)
- `vocabulary_written_forms`: `222,854` · `vocabulary_readings`: `255,016` · `vocabulary_senses`: `243,933` · `vocabulary_kanji_relations`: `11,149`
- `vocabulary_synthetic_id_count`: `11` (`7,789` direct + `11` exact fallback + `11` synthetic; `0` broken refs)
- `vocabulary_senses_with_id_gloss`: **`0`** (`JMdict 2025-03-29` contains `0` `<gloss xml:lang="ind">` glosses and `6` `<lsource xml:lang="ind">` tags; `glosses_id_json` column retained for future sources)
- `kanji_entries_inserted`: `13,108` (`2,383` OpenJLPT, `172` supplementary, `2,230` historical 4-level)
- `kanji_stroke_assets_matched`: `6,984` total (`6,670` kanji matched, `2,383/2,383` JLPT kanji covered, `90` hiragana, `94` katakana; `日`, `あ`, `ア` verified present)
- `curriculum_structure`: `6` courses · `99` units (`6` Foundations + `93` JLPT) · `794` lessons (max JLPT lesson size: **`22`** targets) · `10,906` `learning_targets` / `curriculum_assignments` · `27` DAG edges (acyclic) · `18` reading passages · `54` questions · `11` assessments (`20` sections)
- `fts5_index_parity_check`: **PASS** (`vocabulary_fts`: `211,308/211,308` external-content `rowid`-joined; `kanji_fts`: `13,108/13,108`; `grammar_fts`: `526/526`)
- `quality_checks_passed`: **`9 / 9`** (incl. `zero_audio_tables` = 0 audio/listening/TTS/STT/speaking tables)
- `import_issues_total`: `153`
- `elapsed_ingest_ms`: `43,431` (`43.43s`)

---

## 5. Known Coverage Gaps

1. **No listening or speaking curriculum** (by explicit architectural exclusion).
2. **Reading passage depth:** `18` original passages (`3`–`4` per level) cover progressive exposure and mock structure, but do not yet match full commercial reading workbook volume.
3. **N1 nuance & formal written expressions:** While OpenJLPT provides `123` N1 grammar patterns and `3,070` N1 vocabulary items, exhaustive coverage of rare literary/official JLPT N1 expressions exceeds open community lists.
4. **Indonesian gloss coverage:** Empirical inspection confirmed **`JMdict 2025-03-29` contains `0` `<gloss xml:lang="ind">` glosses** (`6` `<lsource xml:lang="ind">` loanword etymology tags only). The `glosses_id_json` schema column is retained for future Indonesian dictionary integration; all entries currently serve English glosses.
