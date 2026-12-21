# 20. Data Sources, Attribution & Licenses

> **Transparency Rule:** Every third-party dataset bundled or queried by this platform is documented with its exact verified version, commit/snapshot date, record count, license, and attribution obligations. All attributions are surfaced publicly on `/sources`.

---

## 1. Master Attribution & License Inventory

| Dataset | Author / Maintainer | Verified Version / Snapshot | Record / File Count | License | Required Attribution / ShareAlike Note |
| --- | --- | --- | --- | --- | --- |
| **OpenJLPT** | OpenJLPT Contributors | `0.3.0` (commit `0d1d3410bec90bd4098a7c72de820543cb4f707c`) | Vocab `7,811` · Kanji `2,383` · Grammar `526` · POS `47` | **CC BY-SA 4.0** | Credit OpenJLPT; adapted/derived vocabulary, kanji, and grammar collections remain under CC BY-SA 4.0 |
| **Jonathan Waller JLPT Lists** | Jonathan Waller (`tanos.co.uk`) | Upstream reference embedded in OpenJLPT classifications | Legacy/community JLPT mappings | **CC BY** | Credit Jonathan Waller (`http://www.tanos.co.uk/jlpt/`) |
| **JMdict** | EDRDG (Electronic Dictionary Research and Development Group) | `2025-03-29` (`JMdict.gz`, `21,641,810` bytes) | `211,297` entries (`267` DTD XML entities) | **CC BY-SA 4.0** | Credit EDRDG & JMdict project; includes English & Indonesian (`xml:lang="ind"`) glosses |
| **KANJIDIC2** | EDRDG | `2026-355` (`file_version: 4`, `date_of_creation: 2026-12-21`, `1,488,574` bytes) | `13,108` characters (`2,230` legacy 4-level `<jlpt>`) | **CC BY-SA 4.0** | Credit EDRDG & KANJIDIC2 project; legacy 4-level JLPT tags kept separate as `historical_jlpt_4level` |
| **Tatoeba** | Tatoeba Contributors | Example sentences linked inside OpenJLPT (`7,245` vocab with examples) | Example sentences with `{漢字|かな}` furigana | **CC BY 2.0 FR** | Credit Tatoeba (`https://tatoeba.org/`) and preserve contributor attribution chain |
| **KanjiVG** | Ulrich Apel & Contributors | Local archive `c:\portofolio\japanese\kanjivg\` | `11,941` SVG files (`6,984` base index keys in `kvg-index.json`) | **CC BY-SA 3.0** | Credit Ulrich Apel / KanjiVG (`https://kanjivg.tagaini.net/`); note CC BY-SA 3.0 ShareAlike terms on derived stroke data |

---

## 2. Original Authored Content (First-Party)

The following assets are authored originally for this platform and contain zero copyrighted textbook excerpts, JLPT official past papers, anime dialogue, or song lyrics:

- Foundations curriculum data (kana tables, extended katakana, confusable pairs, 50 core component notes, written pronunciation guide)
- 8 dedicated Grammar Comparison lessons
- 18 original graded Reading Passages (`draft_original`) with sentence breakdowns and comprehension questions
- Thematic unit structures (`N5: 15`, `N4: 15`, `N3: 18`, `N2: 20`, `N1: 25`), acyclic prerequisite DAG, and text-only mock exam blueprints
- Pure TypeScript learning engines, UI components, and original reflective micro-copy (e.g., `少しずつ、前へ。`)

---

## 3. Compliance & ShareAlike Handling

1. **No raw-file mutation:** Upstream archives in `c:\portofolio\japanese\` remain untouched and immutable.
2. **Database provenance tracking:** Tables `data_sources`, `dataset_versions`, `import_jobs`, `classification_sources`, and `source_licenses` record which source contributed each entity and license string.
3. **Separate license preservation:** CC BY-SA 3.0 (KanjiVG), CC BY-SA 4.0 (OpenJLPT, JMdict, KANJIDIC2), CC BY 2.0 FR (Tatoeba), and CC BY (Jonathan Waller) are tracked independently — we never falsely re-license third-party data under a single proprietary or MIT notice.
4. **In-app attribution surface:** `/sources` renders live provenance data pulled from the database alongside clickable links to upstream license texts and projects.
5. **No trademark or copyrighted media misuse:** Official JLPT name is used descriptively only ("partial JLPT preparation platform", "JLPT-style text sections") with explicit disclaimers stating zero affiliation with The Japan Foundation or JEES. No BanG Dream! / MyGO!!!!! images, logos, lyrics, or scripts are redistributed.

---

## 4. Known Source Caveats

- **JLPT level lists are unofficial:** Since the Japan Foundation stopped publishing official JLPT vocabulary/kanji lists after the 2010 revision (`N5`–`N1`), OpenJLPT and community lists represent curated unofficial approximations.
- **KANJIDIC2 legacy `<jlpt>` values** correspond to the pre-2010 4-level exam (`1`–`4`) and are **not** 1:1 equivalent to modern `N1`–`N5`.
- **11 OpenJLPT vocabulary entries** lack a `jmdict_id` and receive explicit synthetic internal identifiers during ingestion.
- **JMdict Indonesian gloss coverage** (`xml:lang="ind"`) is a subset of the 211,297 entries; entries without Indonesian glosses fall back cleanly to English.
