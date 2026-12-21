# 02 — Research, Pedagogical Basis & Visual References

> **Purpose:** Documents verified external references—official JLPT exam timing, open linguistic datasets, learning-science principles, and abstract visual design inspiration—while explicitly distinguishing verified facts from unofficial approximations.

---

## 1. Official JLPT Exam Structure & Text-Section Timings

The Japan Foundation and JEES administer the modern 5-level JLPT (introduced in 2010, replacing the pre-2010 4-level system). Our platform covers **only the text-based sections** and uses verified official durations for mock exam blueprints:

| Level | Official Text Sections | Duration | Excluded Section (Listening) | Platform Exam Blueprint |
|---|---|---|---|---|
| **N5** | Language Knowledge (Vocabulary): `20 min` + Language Knowledge (Grammar) & Reading: `40 min` | **`60 min`** | Listening (`30 min`) — excluded | 2 timed sections (`20m` + `40m`) |
| **N4** | Language Knowledge (Vocabulary): `25 min` + Language Knowledge (Grammar) & Reading: `55 min` | **`80 min`** | Listening (`35 min`) — excluded | 2 timed sections (`25m` + `55m`) |
| **N3** | Language Knowledge (Vocabulary): `30 min` + Language Knowledge (Grammar) & Reading: `70 min` | **`100 min`** | Listening (`40 min`) — excluded | 2 timed sections (`30m` + `70m`) |
| **N2** | Language Knowledge (Vocabulary/Grammar) & Reading (combined) | **`105 min`** | Listening (`50 min`) — excluded | 1 combined timed section (`105m`) |
| **N1** | Language Knowledge (Vocabulary/Grammar) & Reading (combined) | **`110 min`** | Listening (`55 min`) — excluded | 1 combined timed section (`110m`) |

> **Important Official Caveat:** Since 2010, the Japan Foundation **no longer publishes official vocabulary, kanji, or grammar lists**. Community-standard N5–N1 lists (such as Jonathan Waller's `tanos.co.uk` lists, consumed by OpenJLPT) are unofficial approximations. KANJIDIC2's `<jlpt>` attribute reflects the **legacy pre-2010 4-level system (1–4)** and is strictly isolated in `kanji_entries.historical_jlpt_4level`.

---

## 2. Learning-Science & Pedagogical References

1. **Spaced Repetition (FSRS v4.5 / v5):**
   - Modern memory-state scheduling replaces rigid SM-2 ease multipliers with the DSR model: **Difficulty (`D`)**, **Stability (`S`, interval in days for retrievability to fall from 100% to 90%)**, and **Retrievability (`R`)**.
   - Four explicit review ratings (`Again = 1`, `Hard = 2`, `Good = 3`, `Easy = 4`) drive lapse tracking and interval recalculation without permanently locking mature items into overly aggressive backoff.
2. **Multi-Dimension Mastery (Recognition vs. Recall vs. Context):**
   - Knowing that `食べる` means "to eat" in isolation (recognition) does not guarantee accurate typing of `食べたくなかった` (recall + conjugation) or choosing the right particle in a passage (context).
   - Consequently, our 7-state mastery model tracks `exposureCount`, `recognitionCorrect/Total`, `recallCorrect/Total`, `contextCorrect/Total`, `fsrsStability`, and `lapses` separately.
3. **Orthographic & Phonological Contrast Training (Text-Only):**
   - Even without audio, written Japanese demands strict awareness of mora timing via orthography: double consonants (`っ` vs `つ`: `きって` vs `きて`), long vowels (`おばさん` vs `おばあさん`, `えい`/`おう`, Katakana `ー`), voicing (`は/ば/ぱ`), and particle spelling (`は`/`へ`/`を`).
4. **Input Comprhensibility & Analyzer Thresholds:**
   - OpenJLPT's original `site/assets/analyzer.js` highlights only single kanji characters with a 90% unique-kanji heuristic. Upgrading to word-level tokenization (`Intl.Segmenter("ja")` + de-inflection + JMdict) aligns much better with reading-comprehension research, where **vocabulary coverage** (typically ~85%–95% known tokens for learner texts) predicts readability far better than isolated kanji characters.
5. **Contrastive Grammar Instruction:**
   - High-frequency learner errors cluster around minimal semantic pairs (`は vs が`, `に vs で`, `から vs ので`, `ために vs ように`, `そうだ vs ようだ vs らしい`, `べき vs はず`, `によって vs に対して`, `わけではない vs とは限らない`). Dedicated side-by-side comparison lessons address these directly.

---

## 3. Linguistic Data & Reference Standards

| Reference | Role in Platform | Notes |
|---|---|---|
| **OpenJLPT `0.3.0`** (`evanclan/OpenJLPT`) | Baseline N5–N1 vocab (`7,811`), kanji (`2,383`), grammar (`526`), `47` POS codes, Tatoeba example links | Derived work incorporating Jonathan Waller (`tanos.co.uk`), EDRDG, Tatoeba; CC BY-SA 4.0 |
| **Jonathan Waller JLPT Lists** (`tanos.co.uk`) | Origin of modern unofficial N5–N1 assignments bundled inside OpenJLPT | CC BY |
| **EDRDG JMdict** | Canonical Japanese lexicon (`211,297` entries), POS/misc/field/dial DTD entities, English & **Indonesian (`xml:lang="ind"`)** glosses | CC BY-SA 4.0 |
| **EDRDG KANJIDIC2** | Character metadata (`13,108` chars), readings (`on`/`kun`/`nanori`), grade, stroke count, frequency, legacy `<jlpt>` | CC BY-SA 4.0 |
| **Tatoeba / Tanaka Corpus** | Contextual example sentences linked via `tatoeba_id` inside OpenJLPT vocab | CC BY 2.0 FR |
| **KanjiVG** (Ulrich Apel) | Vector stroke-order SVG paths & component hierarchy (`11,941` SVGs covering kanji, hiragana, katakana) | CC BY-SA 3.0 |
| **Unicode / ECMAScript `Intl.Segmenter`** | Built-in zero-dependency Japanese word boundary segmentation in Node.js v24 and modern browsers | Standard |

---

## 4. Visual Design Reference: *BanG Dream! It's MyGO!!!!!* Principles

Visual direction draws **abstract design principles** from the *BanG Dream! It's MyGO!!!!!* official web aesthetic as analyzed through **IROKOTO** (color & mood analysis):
- **Palette mood:** Muted, low-saturation urban slate blue (`#0D1421` canvas, `#141E2D` sidebar, `#1C2A3C` surface, `#6587B5` primary blue, `#91B8DE` highlight blue, `#E5EAF0` / `#9CAABC` ink) conveying **calm, reflective concentration and quiet hesitation** rather than loud gamified neon.
- **Typography hierarchy:** Clean Japanese gothic sans (`Noto Sans JP` / `Plus Jakarta Sans`) for UI density paired with refined serif (`Shippori Mincho`) for study headings, grammar patterns, and reflective reading passages.
- **Spatial restraint:** Generous negative space, subtle notebook horizontal guides (`.jp-platform-notebook`), restrained `1px` borders, and subtle grain texture (`.jp-platform-grain`).
- **Original progression motif:** Compass/journey accents across levels—Foundations (`#DFE6F0`), N5 (`#8AB8E6`), N4 (`#7E8CE0`), N3 (`#C997B1`), N2 (`#7AB3AD`), N1 (`#9A86D9`)—paired with original reflective micro-copy (e.g., `少しずつ、前へ。`).
- **Strict IP Compliance:** Zero copyrighted anime lyrics, scripts, character illustrations, logos, or scraped site assets. Every brand mark, SVG motif, and reading passage is 100% original.

---

## 5. Technical Architecture References

- **Next.js 15 App Router:** Host-based middleware rewrite (`src/middleware.ts`), `serverExternalPackages: ["node:sqlite"]`, and `outputFileTracingIncludes` for serverless SQLite packaging.
- **Node.js `v24.12.0` `node:sqlite`:** Official built-in synchronous SQLite (`DatabaseSync`) enabling FTS5 and zero-native-addon installs on Windows, Linux, and CI.
- **Tailwind CSS v4:** CSS-first `@theme inline` token mapping scoped cleanly under `.jp-platform-scope`.
