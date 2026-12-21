# 03 — Curriculum Master Plan

> **Progression:** Foundations → N5 → N4 → N3 → N2 → N1
> **Total Structured Units:** `99` thematic units (`6 + 15 + 15 + 18 + 20 + 25`)
> **Dedicated Extras:** `8` contrastive grammar lessons, `18` original graded reading passages

---

## 1. End-to-End Course Architecture

The curriculum separates **canonical linguistic entities** (stored once in SQLite) from **pedagogical sequencing** (`courses`, `units`, `lessons`, `learning_targets`, `curriculum_assignments`, `prerequisite_relations`). This guarantees that:
- Every kanji, vocabulary entry, or grammar pattern keeps a single canonical identity across all views and FSRS review queues.
- Moving from N5 to N4 **never resets, duplicates, or hides** due review cards from earlier levels.
- Global progress strictly deduplicates canonical target IDs.

### Master Level Matrix (Phase 0 Verified Dataset Counts)

| Course | Units | Kanji (OpenJLPT) | Vocab (OpenJLPT) | Grammar (OpenJLPT) | Original Passages | Mock Exam Blueprint (Text Only) | Accent Token |
|---|---:|---:|---:|---:|---:|---|---|
| **Foundations** | `6` | `50` core radicals/components | Kana & syllable drills | Orthographic rules | — (script drills) | Script & Radical Assessment | `#DFE6F0` |
| **N5** | `15` | `84` | `674` | `81` | `4` | `20m` Vocab + `40m` Grammar/Reading = `60m` | `#8AB8E6` |
| **N4** | `15` | `169` | `630` | `98` | `4` | `25m` Vocab + `55m` Grammar/Reading = `80m` | `#7E8CE0` |
| **N3** | `18` | `387` | `1,659` | `101` | `4` | `30m` Vocab + `70m` Grammar/Reading = `100m` | `#C997B1` |
| **N2** | `20` | `398` | `1,778` | `123` | `3` | `105m` Combined | `#7AB3AD` |
| **N1** | `25` | `1,345` | `3,070` | `123` | `3` | `110m` Combined | `#9A86D9` |
| **Total** | **`99`** | **`2,383`** (`172` supp.) | **`7,811`** | **`526`** | **`18`** | **Text-only sections** | — |

> *Note on supplementary kanji:* `172` of the `2,383` OpenJLPT kanji carry `supplementary: true`. They are retained in the database with clear metadata tags so learners and reports can distinguish core vs. supplementary coverage.

---

## 2. Acyclic Prerequisite DAG

Progression relies on a directed acyclic graph (`prerequisite_relations`) validated by `detectCycles()` in `src/lib/jp/engine/prerequisites.ts`. Key structural edges include:

```mermaid
flowchart LR
  F1["Foundations: Hiragana & Mora"] --> F2["Foundations: Katakana & Extended"]
  F1 --> F3["Foundations: Core Radicals (50)"]
  F2 --> N5A["N5: Survival, Particles & Copula"]
  F3 --> N5B["N5: Core Kanji (84) & Verb Groups"]
  N5A --> N5C["N5: Adjective/Te-Form & Reading"]
  N5B --> N5C
  N5C --> N4A["N4: Conjugation Expansion (Potential/Passive/Causative)"]
  N4A --> N4B["N4: Keigo Basics, Conditionals & Clauses"]
  N4B --> N3A["N3: Mid-Level Discourse & Compound Verbs"]
  N3A --> N2A["N2: Formal Written Prose & Opinion Markers"]
  N2A --> N1A["N1: Literary, Legal & Classical-Root Expressions"]
```

- Soft prerequisites guide adaptive recommendations (`getPrerequisiteRemediation`) rather than hard-locking exploration, allowing experienced learners to jump directly into N3/N2/N1 while flagging missing fundamentals when mistakes cluster.

---

## 3. Eight Dedicated Grammar Comparison Lessons

Stored in `data/curriculum/grammar-comparisons.ts` and persisted in `grammar_comparisons`:

| # | Contrast Lesson | Target Level Window | Core Pedagogical Focus |
|---|---|---|---|
| 1 | **`は` vs `が`** | N5 → N4 | Topic vs. subject marker, known vs. new information, contrast, subordinate clauses |
| 2 | **`に` vs `で`** | N5 | Static location/target/time point vs. action location/means/reason |
| 3 | **`から` vs `ので`** | N4 | Subjective reason/command allowance vs. objective soft causality |
| 4 | **`ために` vs `ように`** | N4 → N3 | Controllable intentional goal vs. non-volitional state/change goal |
| 5 | **`そうだ` vs `ようだ` vs `らしい`** | N4 → N3 | Appearance/hearsay vs. direct inference/simile vs. secondhand evidence/typicality |
| 6 | **`べき` vs `はず`** | N3 | Moral/normative obligation vs. logical expectation based on premise |
| 7 | **`によって` vs `に対して`** | N3 → N2 | Cause/agent/means/variation vs. contrast/attitude directed at target |
| 8 | **`わけではない` vs `とは限らない`** | N2 → N1 | Partial negation ("does not mean that...") vs. uncertainty of universal claim ("not necessarily...") |

---

## 4. Lesson & Unit Cycle Template

Every thematic unit follows a consistent 5-step study loop:
1. **Orient:** Unit goal, prerequisites, and estimated item counts.
2. **Learn (Input):** Kanji cards with stroke-order SVG, vocabulary with EN/ID glosses + Tatoeba sentences, and grammar explanations with formation templates.
3. **Contrast & Notice:** Confusable pairs, kanji lookalikes, or dedicated grammar comparison cards.
4. **Practice (Active Retrieval):** Mixed non-audio exercises (typing with strict kana grading, conjugation, particle selection, sentence rearrangement, matching, error identification).
5. **Read & Assess:** Unit checkpoint feeding FSRS cards, Mistake Notebook entries, and graded reading passages at course milestones.

---

## 5. Individual Level Curricula

- [04_FOUNDATIONS_CURRICULUM.md](file:///c:/portofolio/docs/04_FOUNDATIONS_CURRICULUM.md)
- [05_N5_CURRICULUM.md](file:///c:/portofolio/docs/05_N5_CURRICULUM.md)
- [06_N4_CURRICULUM.md](file:///c:/portofolio/docs/06_N4_CURRICULUM.md)
- [07_N3_CURRICULUM.md](file:///c:/portofolio/docs/07_N3_CURRICULUM.md)
- [08_N2_CURRICULUM.md](file:///c:/portofolio/docs/08_N2_CURRICULUM.md)
- [09_N1_CURRICULUM.md](file:///c:/portofolio/docs/09_N1_CURRICULUM.md)
