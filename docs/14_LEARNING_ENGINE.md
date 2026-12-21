# 14. Learning Engine Specification

> **Module Location:** `src/lib/jp/engine/`  
> **Runtime Guarantee:** Pure TypeScript · Zero DOM dependencies · Zero external npm dependencies  
> **Modality:** Strictly written/text-based Japanese learning (zero audio, listening, speaking, TTS, or STT)

---

## 1. Architecture Overview

The learning engine decouples pedagogical logic from UI rendering and storage persistence. It comprises nine cooperating pure modules exported through `src/lib/jp/engine/index.ts`:

| Module | Core Responsibility |
| --- | --- |
| `fsrs.ts` | FSRS v4.5/v5 memory state scheduling (detailed in [15_SPACED_REPETITION.md](file:///c:/portofolio/docs/15_SPACED_REPETITION.md)) |
| `mastery.ts` | 7-state mastery progression and deduplicated cross-level progress aggregation |
| `prerequisites.ts` | Acyclic prerequisite DAG validation, missing-prereq checks, and remediation lookup |
| `exercises.ts` | Schema and deterministic dispatch for 16 non-audio exercise types |
| `grading.ts` | Strict Japanese kana/dakuten/handakuten/long-vowel and English answer evaluation |
| `mistakes.ts` | Automatic error classification and recurring mistake grouping |
| `recommendations.ts` | Explainable adaptive next-action ranking |
| `conjugation.ts` | Forward conjugation (dictionary + 15 inflected forms) and reverse de-inflection |
| `analyzer.ts` | `Intl.Segmenter("ja")` tokenization + de-inflection + dictionary/kanji lookup |

---

## 2. Seven-State Mastery Model (`mastery.ts`)

Mastery is intentionally conservative: **a single correct answer can never mark an item `mastered`.** Each canonical learning target tracks multi-dimensional evidence:

- `exposureCount` — total views or practice encounters
- `recognitionCorrect` / `recognitionTotal` — choice or reading-recognition performance
- `recallCorrect` / `recallTotal` — typed/production performance
- `contextCorrect` / `contextTotal` — sentence/reading/grammar application performance
- `fsrsStability` — current FSRS stability in days (`S`)
- `reps` — total FSRS review repetitions
- `lapses` — count of `Again` ratings on previously learned/review cards

### State Transition Machine

```mermaid
stateDiagram-v2
    [*] --> not_started
    not_started --> introduced: First exposure (lesson / lookup / drill)
    introduced --> learning: First attempt recorded
    learning --> developing: Mixed or early accuracy (>= 2 exposures, growing recall)
    developing --> proficient: Consistent accuracy across attempts (S >= 7d)
    proficient --> mastered: S >= 21d, reps >= 4, accuracy >= 85%, not lapsed
    learning --> needs_review: Repeated misses
    developing --> needs_review: Lapse or repeated recent misses
    proficient --> needs_review: Lapse recorded
    mastered --> needs_review: Lapse or retrievability collapse with miss
    needs_review --> learning: Re-study initiated
    needs_review --> proficient: Recovered accuracy and stability
```

### Canonical State Definitions

| State | Entry Criteria | Pedagogical Meaning |
| --- | --- | --- |
| `not_started` | No exposures or attempts | Item sits untouched in curriculum |
| `introduced` | `exposureCount >= 1`, no graded attempts yet | Seen in a lesson or reference card |
| `learning` | `attempts >= 1`, early accuracy/stability below developing threshold | Active acquisition phase |
| `developing` | Multiple attempts with improving accuracy, not yet stable | Can recognize with effort; recall still fragile |
| `proficient` | Strong accuracy across recognition/recall/context and growing FSRS stability | Reliably usable in study sessions |
| `mastered` | **`fsrsStability >= 21` days AND `reps >= 4` AND `accuracy >= 0.85` AND active lapse cleared** | Long-term retained across dimensions |
| `needs_review` | FSRS lapse or repeated recent incorrect attempts | Flagged for immediate remediation in `/review` or `/mistakes` |

### Deduplicated Progress Aggregation

Because some foundational kanji, vocabulary, or grammar items may be referenced across multiple thematic units or review decks, `mastery.ts` exposes two distinct calculators:

- `computeLevelProgressSummary(level, targetIds, masteryMap)` — computes per-level distribution across all 7 states.
- `computeGlobalDeduplicatedProgress(allCourseTargets, masteryMap)` — deduplicates canonical target IDs before counting totals, preventing double-counted progress inflation across courses.

---

## 3. Acyclic Prerequisite DAG (`prerequisites.ts`)

Curriculum items and units connect via directed prerequisite edges (`prerequisite_id -> target_id`):

- **`detectCycles(edges)`** — runs depth-first graph coloring to guarantee the curriculum prerequisite graph is a strict DAG (zero circular unlocks). Used in both content validation and automated tests.
- **`getMissingPrerequisites(targetId, masteryMap, edges)`** — returns prerequisite IDs that have not reached minimum readiness before a learner enters a lesson or advanced topic.
- **`getPrerequisiteRemediation(weakTargetIds, edges)`** — traces backward from repeatedly missed targets to surface foundational gaps (for example, tracing verb-conjugation mistakes back to `godan` vs `ichidan` verb-class lessons or kana voicing).

---

## 4. Sixteen Non-Audio Exercise Types (`exercises.ts`)

All interactive drills and exams are constructed from exactly 16 text/visual exercise types. Audio or speaking types are strictly prohibited.

| # | Type ID | Focus Dimension | Grading Mode |
| --- | --- | --- | --- |
| 1 | `multiple_choice` | Recognition | Exact option ID match |
| 2 | `typed_answer` | Recall | Strict text/kana grading |
| 3 | `kana_recognition` | Foundations | Option or strict kana match |
| 4 | `kanji_meaning` | Kanji meaning | Option or normalized EN gloss match |
| 5 | `kanji_reading` | Kanji reading | Strict kana match (no script swap by default) |
| 6 | `vocab_recall` | Meaning → JP | Strict Japanese grading |
| 7 | `reverse_vocab_recall` | JP → Meaning | Normalized EN/ID gloss match |
| 8 | `grammar_completion` | Grammar form | Option or strict Japanese slot match |
| 9 | `particle_selection` | Particle nuance | Option or exact particle kana match |
| 10 | `verb_conjugation` | Inflection | Strict Japanese conjugated form match |
| 11 | `sentence_completion` | Context cloze | Option or strict Japanese match |
| 12 | `sentence_rearrangement` | Syntax / Star-Order | Exact token sequence match |
| 13 | `matching` | Association | Pairwise bijection verification |
| 14 | `error_identification` | Proofreading | Target error segment selection |
| 15 | `reading_comprehension` | Passage understanding | Option selection linked to passage |
| 16 | `stroke_order_practice` | KanjiVG visual recall | Step/direction stroke completion verification |

Deterministic shuffling is provided by `buildShuffleSeeded(items, seed)` so quiz order is reproducible during grading, review replay, and automated unit tests.

---

## 5. Strict Japanese Grading (`grading.ts`)

Grading enforces orthographic precision so subtle Japanese errors are caught rather than silently forgiven:

- **Unicode normalization:** Trims whitespace, applies Unicode NFC normalization, and converts fullwidth ASCII/punctuation where appropriate.
- **Small kana preserved:** `っ` vs `つ`, `ゃ` vs `や`, `ゅ` vs `ゆ`, `ょ` vs `よ` are distinct; substituting a full-size kana is marked incorrect with hint `"Check small っ / double consonant"` or small-kana guidance.
- **Voicing marks preserved:** Dakuten (`ば` vs `は`, `だ` vs `た`, `が` vs `か`) and handakuten (`ぱ` vs `ば`) are strictly differentiated, returning `"Check dakuten / voicing mark"` on mismatch.
- **Long vowels preserved:** `ー`, `おう`, `えい`, and repeated vowels are checked strictly, returning `"Check long vowel"` when only vowel length differs.
- **Script swap opt-in:** Hiragana↔katakana conversion occurs **only** when `allowKanaScriptSwap` is explicitly `true` (default `false` so kana and reading drills enforce exact script accuracy).

Every call returns `{ isCorrect, score, feedback, mismatchHint? }`.

---

## 6. Mistake Notebook Auto-Grouping (`mistakes.ts`)

Incorrect attempts recorded in `mistake_records` are automatically classified into seven normalized categories so learners see actionable patterns rather than an undifferentiated error list:

| Category | Trigger Heuristics |
| --- | --- |
| `particle_confusion` | Errors from `particle_selection` or particle-tagged targets (`は`/`が`, `に`/`で`, `を`/`に`, etc.) |
| `kana_confusion` | Small kana, dakuten/handakuten, long vowel, or confusable pair misses (`シ/ツ`, `ソ/ン`, etc.) |
| `kanji_reading` | Errors on `kanji_reading` (on'yomi vs kun'yomi or rendaku mismatch) |
| `conjugation_error` | Errors on `verb_conjugation` or inflected form targets |
| `grammar_confusion` | Errors on `grammar_completion`, `error_identification`, or contrast lessons |
| `vocab_recall` | Errors on `vocab_recall`, `reverse_vocab_recall`, or `typed_answer` |
| `other` | Uncategorized errors preserved with full item context |

---

## 7. Adaptive Recommendations (`recommendations.ts`)

`recommendations.ts` produces an ordered, explainable queue of recommended actions — every recommendation includes a human-readable `reason` so learners understand *why* it appears:

1. **Due FSRS reviews** — highest urgency when overdue items accumulate (`type: "review"`).
2. **Repeated mistake remediation** — surfaces dominant Mistake Notebook clusters (`type: "mistakes"`).
3. **Missing prerequisite lessons** — routes learners to foundational nodes blocking target units (`type: "prerequisite"`).
4. **Active course continuation** — next incomplete lesson in the currently selected course (`type: "lesson"`).
5. **Reading or conjugation consolidation** — balanced practice matching the learner's daily study goal (`type: "practice"`).

Each item conforms to `{ id, type, title, reason, targetRoute, priority }`.

---

## 8. Conjugation & De-Inflection Engine (`conjugation.ts`)

### Forward Conjugation
Accepts `(surface, reading, verbClass)` supporting:
- `ichidan` (ru-verbs)
- All 9 `godan` endings (`u`, `ku`, `gu`, `su`, `tsu`, `nu`, `bu`, `mu`, `ru`)
- `godan-iku` irregular exception (`行く → 行って / 行った`)
- `suru` irregular verb
- `kuru` irregular verb (`来る → 来て / 来た / こない`)
- `adj-i` (including irregular `いい → よくない / よかった / よくて / よければ`)
- `adj-na` and `copula`

Generates **16 forms total** (the dictionary base form plus **15 inflected forms**):
`dictionary`, `polite`, `negative`, `past`, `negative_past`, `polite_negative`, `polite_past`, `te`, `potential`, `passive`, `causative`, `causative_passive`, `conditional_ba`, `volitional`, `imperative`, `desire_tai`.

Each output record returns `{ form, label, surface, reading, ruleSteps[], exceptionNote? }` so learners see the exact morphological transformation.

### Reverse De-Inflection
`deinflect(surface)` iteratively unwinds suffix transformations to return ranked `{ lemma, chain[], readingHint? }[]` candidates, handling multi-step inflection chains such as:
- `食べたくなかった` → `食べる` (`desire_tai → negative → past`)
- `行かせられた` → `行く` (`causative → passive → past`)
- `読めなかった` → `読む` (`potential → negative → past`)
- `よくなかった` → `いい` (`negative → past`)

---

## 9. Tokenized Japanese Text Analyzer (`analyzer.ts`)

Upstream OpenJLPT's `site/assets/analyzer.js` only inspects individual kanji characters with no vocabulary tokenization. Our platform upgrades this into a pure callback-driven analyzer:

1. **Segmentation:** Uses built-in `Intl.Segmenter("ja", { granularity: "word" })` with zero heavy external morphological dictionaries bundled into the browser.
2. **Longest-match lookup:** Probes the injected `(surface) => VocabMatch | null` callback (backed by JMdict & OpenJLPT SQLite tables on `/api/jp/analyze`).
3. **De-inflection fallback:** When an exact inflected token misses lookup, invokes `deinflect()` from `conjugation.ts` and retries candidate lemmas against the dictionary callback.
4. **Kanji enrichment:** Calls `(char) => KanjiMatch | null` for every CJK ideograph encountered.
5. **Learner overlay & stats:** Optionally cross-references the learner's mastery set to highlight known vs unknown tokens, computes vocabulary/kanji coverage percentages, outputs JLPT level distribution counts, and reports a **heuristic estimated text level** (the smallest level covering `>= 85%` of unique tokens, explicitly labeled as a heuristic estimate — never an official JLPT rating).
