# 18. Assessment Engine Specification

> **Scope:** Written/text-only assessments, Foundations checkpoint, section practice, and JLPT-style mock exams  
> **Strict Exclusion:** Listening sections, audio playback, speaking tasks, official pass/fail verdicts, and scaled JLPT score claims are **explicitly excluded**.

---

## 1. Official JLPT Text-Section Timings (Verified Reference)

Mock exam blueprints mirror the **written sections only** of the official JLPT structure (sourced from official JLPT test guide specifications):

| Level | Written Section Structure | Time Breakdown | Total Text Time | Excluded Official Section |
| --- | --- | --- | --- | --- |
| **N5** | Language Knowledge (Vocab) · Language Knowledge (Grammar) & Reading | `20m` + `40m` | **`60 min`** | Listening (`30m`) — excluded |
| **N4** | Language Knowledge (Vocab) · Language Knowledge (Grammar) & Reading | `25m` + `55m` | **`80 min`** | Listening (`35m`) — excluded |
| **N3** | Language Knowledge (Vocab) · Language Knowledge (Grammar) & Reading | `30m` + `70m` | **`100 min`** | Listening (`40m`) — excluded |
| **N2** | Language Knowledge (Vocab/Grammar) & Reading (combined) | `105m` combined | **`105 min`** | Listening (`50m`) — excluded |
| **N1** | Language Knowledge (Vocab/Grammar) & Reading (combined) | `110m` combined | **`110 min`** | Listening (`60m`) — excluded |

> **Honesty Banner (Required on Every Exam & Result View):**  
> *"This mock assessment covers written sections only (vocabulary, kanji, grammar, and reading). Official JLPT listening sections are not included. Results show raw section accuracy and timing diagnostics — they are NOT official JLPT scaled scores and do NOT predict pass/fail status."*

---

## 2. Assessment Types

1. **Foundations Checkpoint (`/foundations/assessment`)**
   - Untimed or softly timed diagnostic covering hiragana, katakana, extended katakana, dakuten/handakuten, small kana, long vowels, confusable pairs (`シ/ツ`, `ソ/ン`, etc.), and basic visual radicals.
   - Produces per-skill readiness flags before entering N5.
2. **Level Section Practice (`/learn/[level]/practice`)**
   - Focused untimed sets pulling from the 16 non-audio exercise types with instant strict grading, explanations, and automatic Mistake Notebook recording.
3. **Timed JLPT-Style Written Mock Exam (`/learn/[level]/exam`)**
   - Enforces official text-section durations and section transitions (separate timed sections for N5/N4/N3; single combined timer for N2/N1).
   - Locks answer reveal until section/exam submission.
   - Supports safe pause/resume only in explicitly labeled *untimed practice mode*; strict timed mode records actual elapsed seconds.

---

## 3. Attempt Lifecycle & Data Flow

```mermaid
flowchart LR
    Start["Create assessment_attempt"] --> Active["Timed Section Active (user_answers buffered)"]
    Active -->|Section timer expires or manual next| Transition["Lock Section / Advance"]
    Transition --> Submit["Submit Attempt"]
    Submit --> Grade["Deterministic Server/Engine Grading"]
    Grade --> Result["Write assessment_results (raw counts, accuracy %, timing)"]
    Grade --> Mistakes["Log incorrect items to mistake_records"]
    Grade --> Mastery["Update user_mastery contextCorrect/Total"]
    Result --> Report["Diagnostic Breakdown View"]
```

### Persisted Tables (in `LearnerStore`)
- `assessment_attempts` — attempt ID, assessment ID, level, mode (`timed` / `untimed`), started/submitted timestamps, status.
- `user_answers` — question ID, submitted raw payload, normalized answer, `is_correct`, time spent ms.
- `assessment_results` — per-section raw correct count, total count, percentage accuracy, elapsed seconds vs allocated seconds.
- `readiness_reports` — advisory diagnostics summarizing strong/weak categories (kanji reading, vocab usage, grammar formation, reading comprehension) with explicit links to remediation routes.

---

## 4. Scoring & Diagnostic Rules

- **Deterministic grading:** Multiple-choice, star-order rearrangement, matching, and reading comprehension grade deterministically against `question_options` / `accepted_answers`. Typed items route through `src/lib/jp/engine/grading.ts`.
- **No fabricated IRT scaling:** JLPT's official Item Response Theory (IRT) scaled scoring (`0–180`) and sectional pass marks are proprietary and depend on population calibration plus listening sections. Our platform reports **only** objective raw accuracy (`X / Y`, `Z%`), time pacing (`avg sec / question`), and weak-topic clusters.
- **No pass/fail badge:** Result screens deliberately avoid words like `"PASS"`, `"FAIL"`, `"CERTIFIED"`, or `"JLPT Ready"` — using neutral factual phrasing such as `"Written section accuracy: 78% (39/50)"` and `"Incomplete exam: listening excluded"`.

---

## 5. Anti-Bias & Fairness Guardrails

- **Shuffle reproducibility:** Questions and answer choices use deterministic seeds tied to `attempt_id`, allowing reliable re-grading without answer drift.
- **Ambiguity exclusion:** Questions pulled into mock exams must have unique unambiguous answer keys (see [19_CONTENT_VALIDATION.md](file:///c:/portofolio/docs/19_CONTENT_VALIDATION.md)).
- **Draft transparency:** Original authored reading passages and comprehension questions carry `validation_status` tags (`draft_original` until formally reviewed) surfaced cleanly in provenance metadata.
