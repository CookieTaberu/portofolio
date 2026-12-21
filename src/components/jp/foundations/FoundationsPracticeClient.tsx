"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  ALL_FOUNDATIONS_KANA,
  CONFUSABLE_PAIRS,
  CORE_RADICALS,
  HIRAGANA_ENTRIES,
  KATAKANA_ENTRIES,
  type CurriculumKanaEntry,
} from "../../../../data/curriculum/foundations";
import { gradeAnswer, type GradeResult } from "@/lib/jp/engine";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { JpBadge, JpButton, JpProgressBar, JpSurface } from "@/components/jp/ui";

type PracticeMode =
  | "recognition"
  | "kana_to_romaji"
  | "romaji_to_kana"
  | "confusables"
  | "mixed";

type ScriptScope = "both" | "hiragana" | "katakana";

interface DrillQuestion {
  id: string;
  targetId: string;
  mode: "recognition" | "kana_to_romaji" | "romaji_to_kana" | "confusables";
  kindLabel: string;
  promptChar: string;
  promptText: string;
  inputType: "mcq" | "text";
  options?: string[];
  accepted: string[];
  displayAnswer: string;
  explanation: string;
  allowKanaScriptSwap?: boolean;
  tags: string[];
}

function shuffle<T>(arr: readonly T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function getPool(script: ScriptScope): CurriculumKanaEntry[] {
  const base =
    script === "hiragana"
      ? HIRAGANA_ENTRIES
      : script === "katakana"
        ? KATAKANA_ENTRIES
        : ALL_FOUNDATIONS_KANA;
  // Exclude punctuation/standalone timing marks that don't have simple romaji mappings
  return base.filter((e) => e.category !== "sokuon" && e.category !== "long_vowel");
}

function makeRecognitionQuestion(entry: CurriculumKanaEntry, pool: CurriculumKanaEntry[], idx: number): DrillQuestion {
  const distractors = shuffle(
    pool.filter((e) => e.romajiHepburn !== entry.romajiHepburn)
  )
    .map((e) => e.romajiHepburn)
    .filter((v, i, a) => a.indexOf(v) === i)
    .slice(0, 3);
  const options = shuffle([entry.romajiHepburn, ...distractors]);
  return {
    id: `rec-${idx}-${entry.id}`,
    targetId: entry.id,
    mode: "recognition",
    kindLabel: "Kana Recognition",
    promptChar: entry.character,
    promptText: `Select the Hepburn romaji for this ${entry.script} character.`,
    inputType: "mcq",
    options,
    accepted: [entry.romajiHepburn],
    displayAnswer: entry.romajiHepburn,
    explanation: `${entry.character} is "${entry.romajiHepburn}"${
      entry.romajiKunrei !== entry.romajiHepburn ? ` (Kunrei: ${entry.romajiKunrei})` : ""
    }. Example: ${entry.exampleWord} (${entry.exampleMeaning}).`,
    tags: ["kana", entry.script, entry.category],
  };
}

function makeKanaToRomajiQuestion(entry: CurriculumKanaEntry, idx: number): DrillQuestion {
  const accepted = Array.from(new Set([entry.romajiHepburn, entry.romajiKunrei]));
  return {
    id: `k2r-${idx}-${entry.id}`,
    targetId: entry.id,
    mode: "kana_to_romaji",
    kindLabel: "Kana → Romaji Recall",
    promptChar: entry.character,
    promptText: `Type the romaji (Hepburn or Kunrei) for this ${entry.script}.`,
    inputType: "text",
    accepted,
    displayAnswer: entry.romajiHepburn,
    explanation: `${entry.character} = ${entry.romajiHepburn}${
      entry.romajiKunrei !== entry.romajiHepburn ? ` (or ${entry.romajiKunrei})` : ""
    }. Example: ${entry.exampleWord} — ${entry.exampleMeaning}.`,
    tags: ["kana", entry.script, "recall"],
  };
}

function makeRomajiToKanaQuestion(entry: CurriculumKanaEntry, idx: number): DrillQuestion {
  return {
    id: `r2k-${idx}-${entry.id}`,
    targetId: entry.id,
    mode: "romaji_to_kana",
    kindLabel: `Romaji → ${entry.script === "hiragana" ? "Hiragana" : "Katakana"}`,
    promptChar: entry.romajiHepburn,
    promptText: `Type the exact ${entry.script} for "${entry.romajiHepburn}" (strict script & voicing check).`,
    inputType: "text",
    accepted: [entry.character],
    displayAnswer: entry.character,
    allowKanaScriptSwap: false,
    explanation: `"${entry.romajiHepburn}" in ${entry.script} is ${entry.character}. Example: ${entry.exampleWord} (${entry.exampleMeaning}).`,
    tags: ["kana", entry.script, "typing", "recall"],
  };
}

function makeConfusableQuestion(script: ScriptScope, idx: number): DrillQuestion {
  const pairs =
    script === "both"
      ? CONFUSABLE_PAIRS
      : CONFUSABLE_PAIRS.filter((p) => p.script === script);
  const pair = pairs[idx % pairs.length];
  const chosenEx = pair.examples[Math.floor(Math.random() * pair.examples.length)];
  const entry = ALL_FOUNDATIONS_KANA.find(
    (e) => e.character === chosenEx.char && e.script === pair.script
  );
  const answer = entry?.romajiHepburn ?? chosenEx.char;
  const optionSet = Array.from(
    new Set(
      pair.characters.map((ch) => {
        const found = ALL_FOUNDATIONS_KANA.find((e) => e.character === ch && e.script === pair.script);
        return found ? `${found.romajiHepburn}` : ch;
      })
    )
  );
  // Pad to 4 options if a pair only has 2 characters
  if (optionSet.length < 4) {
    const extras = shuffle(
      ALL_FOUNDATIONS_KANA.filter(
        (e) => e.script === pair.script && e.category === "basic" && !optionSet.includes(e.romajiHepburn)
      )
    )
      .map((e) => e.romajiHepburn)
      .slice(0, 4 - optionSet.length);
    optionSet.push(...extras);
  }
  return {
    id: `conf-${idx}-${pair.id}-${chosenEx.char}`,
    targetId: entry?.id ?? `conf_${chosenEx.char}`,
    mode: "confusables",
    kindLabel: `Confusable Pair (${pair.label})`,
    promptChar: chosenEx.char,
    promptText: `Which reading matches this character from the look-alike group ${pair.label}?`,
    inputType: "mcq",
    options: shuffle(optionSet),
    accepted: [answer],
    displayAnswer: answer,
    explanation: `${pair.distinguishingRule} Tip: ${pair.strokeTip}`,
    tags: ["kana", "confusable", pair.script],
  };
}

function makeRadicalQuestion(idx: number): DrillQuestion {
  const rad = CORE_RADICALS[Math.floor(Math.random() * CORE_RADICALS.length)];
  const distractors = shuffle(CORE_RADICALS.filter((r) => r.id !== rad.id))
    .map((r) => r.nameEn)
    .slice(0, 3);
  return {
    id: `rad-${idx}-${rad.id}`,
    targetId: rad.id,
    mode: "recognition",
    kindLabel: "Core Radical",
    promptChar: rad.character,
    promptText: "Select the core meaning/name of this kanji component.",
    inputType: "mcq",
    options: shuffle([rad.nameEn, ...distractors]),
    accepted: [rad.nameEn],
    displayAnswer: `${rad.nameEn} (${rad.meaning})`,
    explanation: `${rad.character} (${rad.nameJa}) means "${rad.meaning}". Position: ${rad.positionCategory}. Examples: ${rad.exampleKanji.join("・")}.`,
    tags: ["radical"],
  };
}

function buildSession(mode: PracticeMode, script: ScriptScope, count = 12): DrillQuestion[] {
  const pool = shuffle(getPool(script));
  const questions: DrillQuestion[] = [];
  for (let i = 0; i < count; i++) {
    const entry = pool[i % pool.length];
    if (mode === "recognition") {
      questions.push(makeRecognitionQuestion(entry, pool, i));
    } else if (mode === "kana_to_romaji") {
      questions.push(makeKanaToRomajiQuestion(entry, i));
    } else if (mode === "romaji_to_kana") {
      questions.push(makeRomajiToKanaQuestion(entry, i));
    } else if (mode === "confusables") {
      questions.push(makeConfusableQuestion(script, i));
    } else {
      // Mixed quiz — non-chart-order variety across kana, confusables, and radicals
      const roll = i % 5;
      if (roll === 0) questions.push(makeRecognitionQuestion(entry, pool, i));
      else if (roll === 1) questions.push(makeKanaToRomajiQuestion(entry, i));
      else if (roll === 2) questions.push(makeConfusableQuestion(script, i));
      else if (roll === 3) questions.push(makeRomajiToKanaQuestion(entry, i));
      else questions.push(makeRadicalQuestion(i));
    }
  }
  return shuffle(questions);
}

const MODE_TABS: Array<{ key: PracticeMode; label: string; desc: string }> = [
  { key: "recognition", label: "Kana Recognition", desc: "Multiple choice reading identification" },
  { key: "kana_to_romaji", label: "Kana → Romaji", desc: "Typed Hepburn or Kunrei recall" },
  { key: "romaji_to_kana", label: "Romaji → Kana", desc: "Strict kana typing (preserves small kana & voicing)" },
  { key: "confusables", label: "Confusable Pairs", desc: "シ/ツ, ソ/ン, め/ぬ, わ/れ/ね, は/ほ, さ/き, る/ろ, ウ/ワ, ク/ケ/ワ, マ/ム" },
  { key: "mixed", label: "Mixed Quiz", desc: "Randomized kana, typing, confusables & radicals" },
];

export function FoundationsPracticeClient({ initialScript = "both" }: { initialScript?: ScriptScope }) {
  const { recordExerciseAttempt, jpHref } = useJpPlatform();
  const [mode, setMode] = useState<PracticeMode>("confusables");
  const [script, setScript] = useState<ScriptScope>(initialScript);
  const [questions, setQuestions] = useState<DrillQuestion[]>(() => buildSession("confusables", initialScript, 12));
  const [index, setIndex] = useState(0);
  const [textInput, setTextInput] = useState("");
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);

  const current = questions[index];

  const startNewSession = useCallback((nextMode: PracticeMode, nextScript: ScriptScope) => {
    setMode(nextMode);
    setScript(nextScript);
    setQuestions(buildSession(nextMode, nextScript, 12));
    setIndex(0);
    setTextInput("");
    setSelectedOption(null);
    setGrade(null);
    setCorrectCount(0);
    setStreak(0);
    setFinished(false);
  }, []);

  const submitAnswer = useCallback(
    (answerValue: string) => {
      if (!current || grade) return;
      const isKanaTarget = current.mode === "romaji_to_kana";
      const result = gradeAnswer(answerValue, current.accepted, {
        allowKanaScriptSwap: false,
        mode: isKanaTarget ? "japanese" : "english",
      });
      setGrade(result);
      if (result.isCorrect) {
        setCorrectCount((c) => c + 1);
        setStreak((s) => s + 1);
      } else {
        setStreak(0);
      }

      recordExerciseAttempt({
        targetId: current.targetId,
        targetType: current.tags.includes("radical") ? "radical" : "kana",
        courseId: "foundations",
        exerciseType: current.inputType === "mcq" ? "kana_recognition" : "typed_answer",
        dimension: current.inputType === "mcq" ? "recognition" : "recall",
        correct: result.isCorrect,
        userAnswer: answerValue,
        expectedAnswer: current.accepted[0],
        prompt: `${current.promptChar} — ${current.promptText}`,
        mismatchHint: result.mismatchHint,
        tags: current.tags,
      });
    },
    [current, grade, recordExerciseAttempt]
  );

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setTextInput("");
    setSelectedOption(null);
    setGrade(null);
  };

  const activeModeMeta = useMemo(
    () => MODE_TABS.find((t) => t.key === mode) ?? MODE_TABS[0],
    [mode]
  );

  const accuracyPct =
    index + (grade ? 1 : 0) > 0
      ? Math.round((correctCount / (index + (grade ? 1 : 0))) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {MODE_TABS.map((tab) => {
          const active = mode === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => startNewSession(tab.key, script)}
              aria-pressed={active}
              className="inline-flex min-h-[38px] items-center rounded-[6px] border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? "var(--jp-blue-soft)" : "var(--jp-surface)",
                borderColor: active ? "var(--jp-border-strong)" : "var(--jp-border)",
                color: active ? "var(--jp-blue-hi)" : "var(--jp-text-muted)",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Script Filter & Session Info */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {(["both", "hiragana", "katakana"] as const).map((sc) => {
            const active = script === sc;
            return (
              <button
                key={sc}
                type="button"
                onClick={() => startNewSession(mode, sc)}
                aria-pressed={active}
                className="inline-flex min-h-[32px] items-center rounded-[6px] border px-2.5 text-[11px] font-mono uppercase tracking-wider cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? "var(--jp-surface-hover)" : "transparent",
                  borderColor: active ? "var(--jp-border-strong)" : "var(--jp-border)",
                  color: active ? "var(--jp-text)" : "var(--jp-text-subtle)",
                }}
              >
                {sc}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 font-mono text-xs" style={{ color: "var(--jp-text-muted)" }}>
          <span>Streak: <strong style={{ color: "var(--jp-blue-hi)" }}>{streak}</strong></span>
          <span>Accuracy: <strong style={{ color: "var(--jp-text)" }}>{accuracyPct}%</strong></span>
        </div>
      </div>

      {/* Drill Card */}
      {finished ? (
        <JpSurface tone="notebook" padding="lg" className="mx-auto max-w-xl text-center space-y-5">
          <JpBadge tone={accuracyPct >= 80 ? "success" : "warn"} mono>
            Session Complete
          </JpBadge>
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold" style={{ color: "var(--jp-text)" }}>
              {correctCount} / {questions.length} correct ({Math.round((correctCount / questions.length) * 100)}%)
            </h2>
            <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
              Attempts and mistakes have been saved locally to your Mistake Notebook and mastery profile.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <JpButton variant="primary" onClick={() => startNewSession(mode, script)}>
              Practice Another Set
            </JpButton>
            <JpButton href={jpHref("/mistakes")} variant="secondary">
              Review Mistakes
            </JpButton>
            <JpButton href={jpHref("/foundations/assessment")} variant="ghost">
              Try Exit Assessment →
            </JpButton>
          </div>
        </JpSurface>
      ) : current ? (
        <JpSurface padding="lg" className="mx-auto max-w-2xl space-y-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <JpBadge tone="blue" mono>{current.kindLabel}</JpBadge>
              <span className="font-mono text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                {index + 1} / {questions.length}
              </span>
            </div>
            <JpProgressBar
              value={((index + (grade ? 1 : 0)) / questions.length) * 100}
              accentColor="var(--jp-blue-hi)"
            />
          </div>

          {/* Prompt */}
          <div className="py-4 text-center space-y-3">
            <div
              className={`jp-font-mincho leading-none select-none ${
                current.mode === "romaji_to_kana" ? "text-4xl sm:text-5xl font-mono" : "text-7xl sm:text-8xl"
              }`}
              style={{ color: "var(--jp-text)" }}
              lang={current.mode === "romaji_to_kana" ? "en" : "ja"}
            >
              {current.promptChar}
            </div>
            <p className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
              {current.promptText}
            </p>
          </div>

          {/* Answer Input */}
          {current.inputType === "mcq" && current.options ? (
            <div className="grid grid-cols-2 gap-2.5">
              {current.options.map((opt) => {
                const isSelected = selectedOption === opt;
                const isCorrectOpt = current.accepted.includes(opt);
                let borderColor = "var(--jp-border)";
                let bgColor = "var(--jp-surface-deep)";
                let textColor = "var(--jp-text)";
                if (grade) {
                  if (isCorrectOpt) {
                    borderColor = "var(--jp-success)";
                    bgColor = "var(--jp-success-soft)";
                    textColor = "var(--jp-success)";
                  } else if (isSelected && !grade.isCorrect) {
                    borderColor = "var(--jp-error)";
                    bgColor = "var(--jp-error-soft)";
                    textColor = "var(--jp-error)";
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={Boolean(grade)}
                    onClick={() => {
                      setSelectedOption(opt);
                      submitAnswer(opt);
                    }}
                    className="min-h-[52px] rounded-[8px] border px-4 py-3 text-sm font-medium transition-colors cursor-pointer hover:bg-[var(--jp-surface-hover)] hover:border-[var(--jp-border-strong)] disabled:cursor-default"
                    style={{
                      backgroundColor: bgColor,
                      borderColor,
                      color: textColor,
                    }}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!grade && textInput.trim()) submitAnswer(textInput);
                else if (grade) handleNext();
              }}
              className="space-y-3"
            >
              <input
                type="text"
                autoComplete="off"
                autoCapitalize="none"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                disabled={Boolean(grade)}
                placeholder={
                  current.mode === "romaji_to_kana"
                    ? "Type exact Japanese kana (e.g. か or カ)…"
                    : "Type romaji (e.g. shi, tsu, fa)…"
                }
                className="w-full rounded-[8px] border px-4 py-3 text-center text-lg outline-none transition-colors focus:border-[var(--jp-blue-hi)] disabled:opacity-75"
                style={{
                  backgroundColor: "var(--jp-surface-deep)",
                  borderColor: "var(--jp-border)",
                  color: "var(--jp-text)",
                }}
              />
              {!grade && (
                <div className="flex justify-center">
                  <JpButton type="submit" variant="primary" disabled={!textInput.trim()}>
                    Check Answer
                  </JpButton>
                </div>
              )}
            </form>
          )}

          {/* Feedback */}
          {grade && (
            <div
              className="rounded-[8px] border p-4 space-y-2"
              style={{
                backgroundColor: grade.isCorrect ? "var(--jp-success-soft)" : "var(--jp-error-soft)",
                borderColor: grade.isCorrect
                  ? "color-mix(in srgb, var(--jp-success) 38%, transparent)"
                  : "color-mix(in srgb, var(--jp-error) 38%, transparent)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-xs font-semibold"
                  style={{ color: grade.isCorrect ? "var(--jp-success)" : "var(--jp-error)" }}
                >
                  {grade.isCorrect ? "Correct" : `Not quite — expected ${current.displayAnswer}`}
                </span>
                <span className="font-mono text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                  {grade.mismatchHint ?? ""}
                </span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text)" }}>
                {current.explanation}
              </p>
              <div className="pt-1 flex justify-end">
                <JpButton variant="secondary" size="sm" onClick={handleNext}>
                  {index + 1 >= questions.length ? "View Summary →" : "Next Question →"}
                </JpButton>
              </div>
            </div>
          )}

          <p className="text-center text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
            {activeModeMeta.desc} · Strict grading preserves small kana, dakuten, handakuten &amp; long vowels.
          </p>
        </JpSurface>
      ) : null}

      {/* Confusable Quick Reference Strip */}
      {mode === "confusables" && (
        <section className="space-y-3 pt-2">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: "var(--jp-text-subtle)" }}>
            10 High-Confusion Kana Groups Covered
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CONFUSABLE_PAIRS.map((pair) => (
              <div
                key={pair.id}
                className="rounded-[8px] border p-3.5 space-y-1.5"
                style={{
                  backgroundColor: "var(--jp-surface)",
                  borderColor: "var(--jp-border)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="jp-font-mincho text-base font-medium" style={{ color: "var(--jp-text)" }} lang="ja">
                    {pair.label}
                  </span>
                  <JpBadge tone="neutral" mono>{pair.script}</JpBadge>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                  {pair.distinguishingRule}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
