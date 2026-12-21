# 04 — Foundations Curriculum

> **Course ID:** `foundations` · **Accent:** `#DFE6F0` (light mode `#475569`) · **Units:** `6`
> **Source Module:** `data/curriculum/foundations.ts` · **Routes:** `/foundations/{hiragana,katakana,components,practice,assessment}`

---

## 1. Objectives & Entry/Exit Criteria

- **Entry:** Complete beginner with zero prior Japanese reading experience.
- **Exit Criteria:**
  - Read and type all Hiragana and Katakana characters accurately (including dakuten, handakuten, yōon, sokuon `っ/ッ`, long vowels, and extended foreign Katakana combinations).
  - Distinguish high-frequency visual confusables without guessing.
  - Apply orthographic reading rules for particles (`は`, `へ`, `を`), long vowels, and romanization (Hepburn vs. Kunrei).
  - Recognize `50` progressive core kanji radicals/components and trace stroke direction conventions via KanjiVG SVGs.

---

## 2. Script Inventory & Scope

### 2.1 Hiragana (`kana_entries` where `script = 'hiragana'`)
| Group | Count | Examples / Notes |
|---|---:|---|
| Basic (*gojūon*) | `46` | `あ–ん` (includes `を`) |
| Voiced (*dakuten*) | `20` | `が・ぎ・ぐ・げ・ご`, `ざ` row, `だ` row, `ば` row |
| Semi-voiced (*handakuten*) | `5` | `ぱ・ぴ・ぷ・ぺ・ぽ` |
| Palatalized (*yōon*) | `33` | `きゃ・きゅ・きょ` … `ぴゃ・ぴゅ・ぴょ` |
| Special rules | — | Small `っ` (geminate/double consonant), long-vowel rules (`おう→ō`, `おお→ō`, `えい→ē`, `ええ→ē`, `ああ`, `いい`, `うう`) |

### 2.2 Katakana (`kana_entries` where `script = 'katakana'`)
| Group | Count | Examples / Notes |
|---|---:|---|
| Basic (*gojūon*) | `46` | `ア–ン` |
| Voiced (*dakuten*) | `20` | `ガ–ボ` |
| Semi-voiced (*handakuten*) | `5` | `パ–ポ` |
| Palatalized (*yōon*) | `33` | `キャ・キュ・キョ` … `ピャ・ピュ・ピョ` |
| Extended foreign combinations | `18` | `ファ/フィ/フェ/フォ`, `ティ/ディ/トゥ/ドゥ`, `ウィ/ウェ/ウォ`, `チェ/シェ/ジェ`, `ヴァ/ヴィ/ヴ/ヴェ/ヴォ` |
| Special rules | — | Small `ッ` (sokuon), chōonpu `ー` (long vowel mark) |

---

## 3. Written Pronunciation Fundamentals (Text-Only)

Zero audio is included; orthographic literacy covers every rule needed for accurate written input and reading:
- **Mora segmentation:** Counting timing units (`にっぽん` = 4 morae: に・っ・ぽ・ん; `とうきょう` = 4 morae: と・う・きょ・う).
- **Double consonants (`っ/ッ`):** Typing double consonant before the following kana (`kitte` → `きって`, `bakkupakku` → `バックパック`); graded strictly against single consonant errors.
- **Particle spelling exceptions:** Topic `は` (*wa*), direction `へ` (*e*), direct object `を` (*o*).
- **Romanization contrast:** Hepburn (e.g., `shi`, `chi`, `tsu`, `fu`, `ji`) vs. Kunrei-shiki (`si`, `ti`, `tu`, `hu`, `zi`). Input grading accepts standard IME forms while flagging exact mora mismatches.

---

## 4. High-Priority Visual Confusable Pairs

Dedicated recognition drills explicitly pair lookalike characters:

| Script | Confusable Group | Visual Cue |
|---|---|---|
| Katakana | **`シ` vs `ツ`** | `シ` strokes slant horizontally & sweep upward; `ツ` strokes drop vertically & sweep downward |
| Katakana | **`ソ` vs `ン`** | `ソ` top dot vertical, sweeps downward-left; `ン` top dot horizontal, sweeps upward-right |
| Hiragana | **`め` vs `ぬ`** | `ぬ` ends with a tail loop; `め` ends cleanly |
| Hiragana | **`わ` vs `れ` vs `ね`** | `わ` smooth right curve; `れ` flares outward; `ね` loops inward |
| Hiragana | **`は` vs `ほ`** | `ほ` has two horizontal crossbars and capped top |
| Hiragana | **`さ` vs `き`** | `き` has two crossbars |
| Hiragana | **`る` vs `ろ`** | `る` curls into a loop; `ろ` stops open |
| Katakana | **`ウ` vs `ワ`** | `ウ` has a short top vertical stroke |
| Katakana | **`ク` vs `ケ` vs `ワ`** | Crossbar placement and top stroke angle distinguish `ケ` from `ク`/`ワ` |
| Katakana | **`マ` vs `ム`** | `マ` is top-angled down-right; `ム` closes from lower-left to bottom-right |

---

## 5. `50` Progressive Core Radicals & Visual Components

Foundations introduces `50` essential radicals/components (`radicals` table), ordered from 1–2 stroke primitives (`一`, `丨`, `丶`, `人/亻`, `口`, `日`, `月`, `木`, `水/氵`, `火/灬`, `土`, `女`, `子`, `手/扌`, `心/忄`, `言/訁`, `糸`, `金`, `食`, `車`, `雨`, `辶`, etc.) up to multi-stroke semantic anchors. Each entry stores:
- Character & common positional variant (e.g., `水` / `氵`)
- Stroke count & category (`person`, `nature`, `body`, `action`, `tool`, `enclosure`, etc.)
- Meaning & semantic hint
- Representative kanji links pointing into N5–N3

> *Note:* The database cleanly separates formal Kangxi dictionary radicals (`is_dictionary_radical`) from pedagogical visual components (`kanji_components`) so learners are never confused by obscure formal classifications.

---

## 6. Six Thematic Units

| Unit | Title | Core Content | Assessment Focus |
|---|---|---|---|
| **F-01** | Hiragana Basics (`あ–の`) | First 25 basic kana, stroke order via KanjiVG | Recognition & strict romaji typing |
| **F-02** | Hiragana Complete (`は–ん`) | Remaining 21 basic kana, particle spelling (`は/へ/を`), lookalikes (`ぬ/め`, `わ/れ/ね`, `は/ほ`, `る/ろ`) | Confusable-pair discrimination |
| **F-03** | Mora & Hiragana Rules | Dakuten (`20`), handakuten (`5`), yōon (`33`), small `っ`, long vowels | Strict dakuten & sokuon grading |
| **F-04** | Katakana Basics & Complete | All `46` basic Katakana + `シ/ツ`, `ソ/ン`, `ウ/ワ`, `ク/ケ/ワ`, `マ/ム` | Confusable-pair discrimination |
| **F-05** | Katakana Extended & Loanwords | Dakuten, handakuten, yōon, `ー`, and `18` extended foreign combos (`トゥ/ドゥ`, `ファ/ティ/ヴァ` etc.) | Mixed loanword typing drills |
| **F-06** | Core Radicals & Stroke Principles | `50` progressive radicals/components, universal stroke-order rules (top→bottom, left→right, inside→outside) | Component-to-kanji matching + Foundations exit test |
