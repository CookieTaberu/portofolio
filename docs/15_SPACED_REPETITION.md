# 15. Spaced Repetition System (FSRS v4.5 / v5)

> **Module:** `src/lib/jp/engine/fsrs.ts`  
> **Algorithm Family:** Free Spaced Repetition Scheduler (FSRS v4.5 / v5 memory model)  
> **Ratings:** `Again (1)` · `Hard (2)` · `Good (3)` · `Easy (4)`

---

## 1. Why FSRS Over Legacy SM-2

Classic SM-2 adjusts a single ease factor linearly and fails to model memory decay probability cleanly across varied intervals or repeated lapses. FSRS models **DSR** (Difficulty, Stability, Retrievability) explicitly:

- **Stability (`S`):** Interval in days over which recall probability (`R`) decays from `100%` to `90%`.
- **Difficulty (`D`):** Inherent item complexity bounded within `[1, 10]`.
- **Retrievability (`R`):** Predicted instantaneous probability of recalling the item given elapsed time `t` days and stability `S`.

Using FSRS provides sharper scheduling for high-volume Japanese corpora (2,383 curriculum kanji, 7,811 vocabulary items, 526 grammar points, and kana foundations) without overloading learners with premature reviews.

---

## 2. Card Data Model

Each scheduled flashcard tracks:

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | Unique card ID (composed from target ID + direction) |
| `targetId` | `string` | Canonical linguistic/curriculum entity ID |
| `direction` | `string` | Card direction (e.g., `recognition`, `recall`, `reading`, `meaning`, `usage`) |
| `level` | `CourseId` | Associated course level (`foundations`, `n5`–`n1`) for scoped filtering |
| `state` | `'new' \| 'learning' \| 'review' \| 'relearning'` | Current lifecycle state |
| `stability` | `number` | Memory stability `S` in days |
| `difficulty` | `number` | Difficulty `D` clamped to `[1, 10]` |
| `elapsedDays` | `number` | Days elapsed since `lastReview` |
| `scheduledDays` | `number` | Assigned interval length for current review |
| `reps` | `number` | Cumulative completed reviews |
| `lapses` | `number` | Number of times a `review` card was rated `Again` |
| `lastReview` | `string \| null` | ISO timestamp of most recent rating |
| `due` | `string` | ISO timestamp when card next becomes due |

### Multi-Direction Cards

A single canonical learning target can spawn distinct review cards for independent cognitive directions (for example, `kanji:065e5:meaning` vs `kanji:065e5:reading`, or `vocab:1234560:jp_to_en` vs `vocab:1234560:en_to_jp`). Each direction maintains its own FSRS stability, difficulty, and due date so strong recognition never masks weak recall.

---

## 3. Core Mathematical Model

### 3.1 Forgetting Curve (Retrievability)

With the FSRS power-law forgetting curve (`DECAY = -0.5`, `FACTOR = 19/81`):

$$R(t, S) = \left(1 + \text{FACTOR} \cdot \frac{t}{S}\right)^{\text{DECAY}}$$

When `t = S`, `R(S, S) = 0.9` (90% target retention).

### 3.2 Initial Stability & Difficulty (New Cards)

On the first rating `g ∈ {1, 2, 3, 4}`, initial stability `S₀(g)` and initial difficulty `D₀(g)` come from the FSRS v4.5/v5 weight vector `w[0..18]`:

- `Again (1)` → shortest initial stability, highest initial difficulty (enters `learning`)
- `Hard (2)` → short learning interval, elevated difficulty
- `Good (3)` → moderate initial stability (enters short learning/review step)
- `Easy (4)` → longest initial stability, lower difficulty (graduates immediately to `review`)

### 3.3 Review Update & Difficulty Mean Reversion

For subsequent reviews, difficulty adjusts toward `D₀(4)` (mean reversion) to prevent permanent "ease hell":

- Higher ratings decrease `D`; `Again` and `Hard` increase `D`.
- On **recall** (`Hard`, `Good`, `Easy`), stability grows multiplicatively as a function of current `D`, `S`, and `(e^(1-R) - 1)`, ensuring overdue successful reviews earn larger stability gains than premature reviews.
- On **lapse** (`Again`), `lapses` increments by 1, the card enters `relearning`, and post-lapse stability contracts smoothly via the forgetting stability formula rather than resetting destructively to zero.

### 3.4 Interval Calculation

Given target retention `r` (default `0.90`, configurable within `[0.75, 0.97]` in `/settings`):

$$I(r, S) = \frac{S}{\text{FACTOR}} \cdot \left(r^{1/\text{DECAY}} - 1\right)$$

Intervals are clamped to integer days `>= 1` for graduated `review` cards, while `learning` / `relearning` steps schedule short intra-day intervals (minutes to hours) to reinforce fresh errors.

---

## 4. Scheduler API Surface

| Function | Signature Summary | Purpose |
| --- | --- | --- |
| `createInitialCard` | `(targetId, direction, level, now?) => FsrsCard` | Creates a clean `new` card ready for initial study |
| `reviewCard` | `(card, rating, now?, desiredRetention?) => FsrsCard` | Pure transition returning updated card with new `S`, `D`, `state`, `lapses`, `due` |
| `getRetrievability` | `(card, now?) => number` | Returns current recall probability `R ∈ [0, 1]` |
| `previewIntervals` | `(card, now?, desiredRetention?) => Record<FsrsRating, string>` | Computes button previews (e.g., `10m`, `1d`, `4d`, `9d`) for all 4 ratings |
| `getDueCards` | `(cards, now?, opts?) => FsrsCard[]` | Filters and sorts overdue cards globally or scoped to specific levels/directions |

---

## 5. Multi-Level Queue Preservation

Switching the learner's active course (for example, studying Foundations, then N5, then starting N4) **never deletes, resets, or hides previously scheduled cards**.

- `/review` defaults to the **global queue** ordered by overdue severity (lowest retrievability / most overdue first, prioritizing `relearning` cards).
- Learners can optionally filter `/review` to a single level (`foundations`, `n5`, `n4`, `n3`, `n2`, `n1`) or direction without losing cards from any other level.
- Every review rating appends an immutable event row to `review_history` and updates the linked target's `user_mastery` record (`fsrsStability`, `reps`, `lapses`, and transition to `needs_review` on lapse).

---

## 6. Guardrails & Honesty Rules

- **No silent auto-advance:** Learners explicitly rate recall via `Again`, `Hard`, `Good`, or `Easy` after revealing the answer (or via objective graded input mapped transparently to suggested ratings in typed drills).
- **Predictable retention:** Default `desiredRetention = 0.90` balances review workload with durable recall; raising it above `0.95` warns users of steeper daily review volume.
- **No fabricated stats:** Forecast charts and workload projections are computed strictly from real card `due` timestamps in `LearnerStore`.
