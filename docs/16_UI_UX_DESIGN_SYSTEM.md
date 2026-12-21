# 16. UI/UX Design System

> **Scope Root:** `.jp-platform-scope` (isolates all learning-platform tokens from existing `/` and `/home` routes)  
> **Styling Engine:** Tailwind CSS `v4` (`@theme inline`) + CSS custom properties  
> **Responsive Targets:** Mobile (`390×844`) through Desktop (`1440×900`–`1920px+`) with zero horizontal overflow

---

## 1. Visual Token System (`.jp-platform-scope`)

All learning platform pages apply `.jp-platform-scope` on their layout wrapper. This guarantees the new MyGO!!!!!-inspired nocturnal palette coexists safely alongside the existing portfolio Daylight/Dusk theme without token collisions.

### Core Palette Tokens

| Token Role | Hex Value | CSS Variable | Usage |
| --- | --- | --- | --- |
| Background | `#0D1421` | `--jp-bg` | Main page canvas |
| Sidebar / Shell | `#141E2D` | `--jp-sidebar` | Persistent navigation sidebar, top bar, drawer chrome |
| Surface / Card | `#1C2A3C` | `--jp-surface` | Lesson cards, quiz containers, tables, analyzer tokens |
| Primary Blue | `#6587B5` | `--jp-primary` | Primary buttons, active navigation indicators, progress fills |
| Highlight Blue | `#91B8DE` | `--jp-highlight` | Hover/focus states, selected tabs, subtle data emphasis |
| Primary Text | `#E5EAF0` | `--jp-text` | Japanese study targets, headings, primary prose |
| Secondary Text | `#9CAABC` | `--jp-text-muted` | Metadata, furigana annotations, secondary labels, timestamps |
| Accent Pink | `#C997B1` | `--jp-pink` | Secondary reflective accents, N3 badge, subtle contrast tags |
| Success | `#91B3A4` | `--jp-success` | Correct answers, mastered indicators, valid syntax states |
| Error | `#CF8490` | `--jp-error` | Incorrect answers, lapse warnings, validation errors |

### Course Accent Palette

Each course level carries one restrained, harmonized accent used consistently on route badges, path nodes, charts, and card left-borders:

| Course | Hex Value | Character |
| --- | --- | --- |
| Foundations | `#DFE6F0` | Mist white — clean starting slate |
| JLPT N5 | `#8AB8E6` | Clear sky blue — accessible entry |
| JLPT N4 | `#7E8CE0` | Twilight indigo — steady progression |
| JLPT N3 | `#C997B1` | Muted dusty rose — intermediate bridge |
| JLPT N2 | `#7AB3AD` | Deep sea teal — analytical fluency |
| JLPT N1 | `#9A86D9` | Quiet violet — nuanced mastery |

---

## 2. Typography & Ruby Furigana Hierarchy

- **Japanese Display & Sentences:** `Shippori Mincho` (loaded cleanly via `<link rel="stylesheet">` with `preconnect` in `<head>` to avoid `next/font/google` CJK slice stalls) paired with system CJK fallbacks (`"Hiragino Mincho ProN"`, `"Yu Mincho"`, `"Noto Serif JP"`, serif) for reflective prompts and reading passages.
- **Japanese Study UI & Dictionaries:** Clean Gothic sans-serif (`"Noto Sans JP"`, `"Hiragino Sans"`, `"Yu Gothic UI"`, sans-serif) for crisp kanji stroke legibility inside cards, tables, and dense analyzer views.
- **Latin UI & Body:** System/bundled sans-serif matching `c:\portofolio` typography, paired with `tabular-nums` for timers, accuracy percentages, stability values, and kanji stroke counts.
- **Furigana (`<ruby>` / `<rt>`):** All inline annotations use semantic HTML `<ruby>漢字<rt>かんじ</rt></ruby>` parsed cleanly from `{漢字|かんじ}` markup — never raw `{` or `|` leaks in `innerText`, `aria-label`, or `title`. Users can toggle furigana modes globally (`always`, `hover`, `off`) from `/settings` and inline study headers.

---

## 3. Navigation & Layout Shell

### Desktop (`>= 1024px`)
- **Left Fixed Sidebar (`#141E2D`):** Platform wordmark (`少しずつ、前へ。` micro-subtitle), grouped navigation sections:
  - *Core:* Dashboard, Review Queue, Practice, Mistakes
  - *Courses:* Foundations, N5, N4, N3, N2, N1 (expandable sub-links: Path, Kanji, Vocab, Grammar, Reading, Practice, Exam, Progress)
  - *Tools:* Dictionary, Conjugation, Text Analyzer
  - *System:* Progress, Settings, Sources
- **Fluid Content Canvas (`#0D1421`):** Centered comfortable reading widths (`max-w-3xl`–`max-w-4xl`) for prose, lessons, and reading passages; wider responsive grids (`max-w-[1440px]`) for kanji/vocabulary catalogs, dashboards, and dictionaries.

### Mobile (`390×844` and `< 1024px`)
- Collapsible top bar + slide-over navigation drawer preserving keyboard escape and focus return.
- Bottom-safe touch targets (`>= 44×44px`) on rating buttons (`Again`, `Hard`, `Good`, `Easy`), multiple-choice options, and kana grid tiles.
- Strictly zero horizontal page overflow (`document.documentElement.scrollWidth <= window.innerWidth`).

---

## 4. Core Component Inventory

| Component Group | Key Primitives | Accessibility & State Notes |
| --- | --- | --- |
| Actions & Inputs | `JpButton`, `JpInput`, `JpSelect`, `JpToggle` | Visible focus ring (`#91B8DE`), disabled state contrast, keyboard Enter/Space |
| Content Cards | `LessonCard`, `KanjiCard`, `VocabCard`, `GrammarCard` | Consistent `#1C2A3C` surface, hairline border, subtle course accent stripe |
| Japanese Text | `RubyText`, `FuriganaToggle`, `StrokeOrderPlayer` | `lang="ja"`, semantic `<ruby>`, SVG step/play/reset controls (no audio!) |
| Feedback & Status | `MasteryBadge` (7 states), `AccuracyMeter`, `MistakeClusterCard`, `LicenseTag` | Never rely on color alone — every state pairs text label/icon with hue |
| Drills & Assessments | `ExerciseShell`, `ChoiceGrid`, `StarOrderBuilder`, `MatchPairs`, `ExamTimer` | `aria-live="polite"` grading feedback, unambiguous selected/correct/incorrect states |
| Data & Discovery | `DictionarySearchBar`, `TokenizedPassage`, `PrereqDagMap`, `FsrsIntervalBar` | Keyboard-navigable search results and clickable analyzer tokens |

---

## 5. Accessibility & Contrast Standards

- **Contrast ratio:** Primary text `#E5EAF0` on `#0D1421` exceeds `14:1` (AAA); `#E5EAF0` on `#1C2A3C` exceeds `10:1` (AAA). Secondary text `#9CAABC` on `#0D1421` exceeds `7:1` (AAA) and on `#1C2A3C` exceeds `5:1` (AA).
- **Non-color redundancy:** Every grading result (`Correct` / `Incorrect`), mastery state, and historical-4-level badge includes explicit text or shape markers.
- **Reduced motion:** Respects `@media (prefers-reduced-motion: reduce)` by disabling smooth stroke animations and drawer transitions cleanly.
- **No audio UI noise:** Zero microphone icons, speaker icons, disabled audio buttons, or "coming soon: listening" placeholders anywhere in the interface.
- **Keyboard-first review:** During `/review`, `Space` reveals answers and `1`–`4` submit `Again`/`Hard`/`Good`/`Easy` ratings.
