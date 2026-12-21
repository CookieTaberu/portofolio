"use client";

import React, { useMemo, useState } from "react";
import {
  buildShuffleSeeded,
  isChoiceExercise,
  type ExerciseGradeResult,
  type ExerciseItem,
  type ExerciseResponse,
} from "@/lib/jp/engine";
import { JpBadge, JpButton, RubyText } from "@/components/jp/ui";

export interface ExerciseRendererProps {
  exercise: ExerciseItem;
  /** Optional deterministic seed for shuffling rearrangement tokens / matching columns. */
  seed?: string;
  /** Controlled grade result if already submitted. */
  gradeResult?: ExerciseGradeResult | null;
  /** Called when learner submits an answer. */
  onSubmit: (response: ExerciseResponse) => void;
  /** Optional callback for immediate option selection (used in exams). */
  onDraftChange?: (response: ExerciseResponse | null) => void;
  /** Hide instant grading feedback (e.g. timed mock exam mode). */
  examMode?: boolean;
  /** Currently saved draft response (for mock exam navigation). */
  selectedResponse?: ExerciseResponse | null;
  /** Hide furigana when testing kanji reading strictly. */
  suppressFurigana?: boolean;
  /** Optional hint displayed after miss or when toggled. */
  hint?: string;
}

const TYPE_LABELS: Record<ExerciseItem["type"], string> = {
  multiple_choice: "Multiple Choice",
  typed_answer: "Typed Recall",
  kana_recognition: "Kana Recognition",
  kanji_meaning: "Kanji Meaning",
  kanji_reading: "Kanji Reading",
  vocab_recall: "Vocab Recall",
  reverse_vocab_recall: "Reverse Recall",
  grammar_completion: "Grammar Completion",
  particle_selection: "Particle Selection",
  verb_conjugation: "Verb Conjugation",
  sentence_completion: "Sentence Completion",
  sentence_rearrangement: "Sentence Order",
  matching: "Matching",
  error_identification: "Error Identification",
  reading_comprehension: "Reading Comprehension",
  stroke_order_practice: "Stroke Practice",
};

/**
 * Reusable interactive renderer for all 16 non-audio written exercise types.
 */
export function ExerciseRenderer({
  exercise,
  seed = exercise.id,
  gradeResult,
  onSubmit,
  onDraftChange,
  examMode = false,
  selectedResponse = null,
  suppressFurigana,
  hint,
}: ExerciseRendererProps) {
  const [typedText, setTypedText] = useState<string>(
    selectedResponse?.kind === "text" ? selectedResponse.text : ""
  );
  const [selectedOption, setSelectedOption] = useState<string | null>(
    selectedResponse?.kind === "option" ? selectedResponse.optionId : null
  );
  const [orderedTokens, setOrderedTokens] = useState<string[]>(
    selectedResponse?.kind === "order" ? selectedResponse.items : []
  );
  const [matchSelections, setMatchSelections] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    if (selectedResponse?.kind === "matching") {
      for (const pair of selectedResponse.pairs) {
        init[pair.leftId] = pair.rightId;
      }
    }
    return init;
  });
  const [strokeCountInput, setStrokeCountInput] = useState<string>(
    selectedResponse?.kind === "stroke" ? String(selectedResponse.strokeCount) : ""
  );
  const [showHint, setShowHint] = useState(false);

  const isLocked = Boolean(gradeResult) && !examMode;
  const hideReading = suppressFurigana ?? exercise.type === "kanji_reading";

  const shuffledTokens = useMemo(() => {
    if (!exercise.expectedOrder) return [];
    return buildShuffleSeeded(
      exercise.expectedOrder.map((text, idx) => ({ id: `${idx}:${text}`, text })),
      `${seed}-order`
    );
  }, [exercise.expectedOrder, seed]);

  const shuffledRightMatches = useMemo(() => {
    if (!exercise.matchingPairs) return [];
    return buildShuffleSeeded(
      exercise.matchingPairs.map((p) => ({ rightId: p.rightId, right: p.right })),
      `${seed}-match`
    );
  }, [exercise.matchingPairs, seed]);

  const usedTokenCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tok of orderedTokens) {
      counts.set(tok, (counts.get(tok) ?? 0) + 1);
    }
    return counts;
  }, [orderedTokens]);

  const handleOptionClick = (optionId: string) => {
    if (isLocked) return;
    setSelectedOption(optionId);
    const resp: ExerciseResponse = { kind: "option", optionId };
    onDraftChange?.(resp);
    if (examMode) {
      onSubmit(resp);
    }
  };

  const handleSubmitClick = () => {
    if (isLocked) return;
    if (exercise.type === "sentence_rearrangement") {
      onSubmit({ kind: "order", items: orderedTokens });
      return;
    }
    if (exercise.type === "matching") {
      const pairs = (exercise.matchingPairs ?? [])
        .filter((p) => matchSelections[p.leftId])
        .map((p) => ({ leftId: p.leftId, rightId: matchSelections[p.leftId] }));
      onSubmit({ kind: "matching", pairs });
      return;
    }
    if (exercise.type === "stroke_order_practice") {
      const parsed = Number.parseInt(strokeCountInput, 10);
      onSubmit({
        kind: "stroke",
        strokeCount: Number.isFinite(parsed) ? parsed : 0,
        selfConfirmed: strokeCountInput.trim() === "" && !exercise.strokeSpec,
      });
      return;
    }
    if (exercise.options && exercise.options.length > 0 && isChoiceExercise(exercise.type)) {
      if (selectedOption) onSubmit({ kind: "option", optionId: selectedOption });
      return;
    }
    if (typedText.trim()) {
      onSubmit({ kind: "text", text: typedText.trim() });
    }
  };

  const isChoice =
    Boolean(exercise.options && exercise.options.length > 0) &&
    exercise.type !== "sentence_rearrangement" &&
    exercise.type !== "matching" &&
    exercise.type !== "stroke_order_practice";

  const canSubmit = (() => {
    if (isLocked) return false;
    if (exercise.type === "sentence_rearrangement") {
      return orderedTokens.length === (exercise.expectedOrder?.length ?? 0) && orderedTokens.length > 0;
    }
    if (exercise.type === "matching") {
      const needed = exercise.matchingPairs?.length ?? 0;
      return needed > 0 && Object.keys(matchSelections).length === needed;
    }
    if (exercise.type === "stroke_order_practice") {
      return exercise.strokeSpec ? strokeCountInput.trim().length > 0 : true;
    }
    if (isChoice) return Boolean(selectedOption);
    return typedText.trim().length > 0;
  })();

  return (
    <div className="space-y-4">
      {/* Meta line */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <JpBadge tone="blue" mono>
            {TYPE_LABELS[exercise.type] ?? exercise.type}
          </JpBadge>
          {exercise.jlptLevel && (
            <JpBadge tone="neutral" mono>
              {exercise.jlptLevel}
            </JpBadge>
          )}
        </div>
        {hint && !examMode && !isLocked && (
          <JpButton variant="ghost" size="sm" onClick={() => setShowHint((v) => !v)}>
            {showHint ? "Hide hint" : "Show hint"}
          </JpButton>
        )}
      </div>

      {/* Prompt */}
      <div>
        <div
          className="text-base font-medium leading-relaxed sm:text-lg"
          style={{ color: "var(--jp-text)" }}
        >
          <RubyText text={exercise.prompt} showFurigana={hideReading ? false : undefined} />
        </div>
        {exercise.context && (
          <div
            className="mt-3 rounded-[6px] border px-4 py-3 text-sm leading-relaxed"
            style={{
              backgroundColor: "var(--jp-surface-deep)",
              borderColor: "var(--jp-border)",
              color: "var(--jp-text)",
            }}
          >
            <RubyText text={exercise.context} showFurigana={hideReading ? false : undefined} />
          </div>
        )}
        {showHint && hint && !examMode && (
          <p
            className="mt-2 rounded-[6px] border px-3 py-2 text-xs"
            style={{
              backgroundColor: "var(--jp-blue-soft)",
              borderColor: "color-mix(in srgb, var(--jp-blue-hi) 26%, transparent)",
              color: "var(--jp-blue-hi)",
            }}
          >
            Hint: {hint}
          </p>
        )}
      </div>

      {/* Choice options */}
      {isChoice && exercise.options && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {exercise.options.map((opt) => {
            const isSelected = selectedOption === opt.id;
            const isCorrectOpt =
              opt.id === exercise.correctOptionId || Boolean(opt.isCorrect);

            let borderColor = "var(--jp-border)";
            let bgColor = "var(--jp-surface-deep)";
            let textColor = "var(--jp-text)";

            if (isLocked && gradeResult) {
              if (isCorrectOpt) {
                borderColor = "var(--jp-success)";
                bgColor = "var(--jp-success-soft)";
                textColor = "var(--jp-success)";
              } else if (isSelected && !gradeResult.isCorrect) {
                borderColor = "var(--jp-error)";
                bgColor = "var(--jp-error-soft)";
                textColor = "var(--jp-error)";
              }
            } else if (isSelected) {
              borderColor = "var(--jp-blue-hi)";
              bgColor = "var(--jp-blue-soft)";
              textColor = "var(--jp-blue-hi)";
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={isLocked}
                onClick={() => handleOptionClick(opt.id)}
                aria-pressed={isSelected}
                className="flex min-h-[48px] w-full items-start gap-3 rounded-[6px] border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer disabled:cursor-default hover:border-[var(--jp-border-strong)]"
                style={{ borderColor, backgroundColor: bgColor, color: textColor }}
              >
                <span
                  className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border font-mono text-[11px]"
                  style={{ borderColor: "currentColor", opacity: 0.85 }}
                >
                  {opt.label}
                </span>
                <span className="leading-relaxed">
                  <RubyText
                    text={opt.text}
                    showFurigana={hideReading ? false : undefined}
                  />
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Typed recall input */}
      {!isChoice &&
        exercise.type !== "sentence_rearrangement" &&
        exercise.type !== "matching" &&
        exercise.type !== "stroke_order_practice" && (
          <div className="space-y-2">
            <label
              htmlFor={`ex-input-${exercise.id}`}
              className="block text-xs font-medium"
              style={{ color: "var(--jp-text-muted)" }}
            >
              {exercise.type === "kanji_reading" ||
              exercise.type === "verb_conjugation" ||
              exercise.type === "reverse_vocab_recall"
                ? "Type your Japanese answer (kana is checked strictly for っ / ゛ / long vowels)"
                : "Type your answer"}
            </label>
            <input
              id={`ex-input-${exercise.id}`}
              type="text"
              value={typedText}
              disabled={isLocked}
              onChange={(e) => {
                setTypedText(e.target.value);
                const val = e.target.value.trim();
                onDraftChange?.(val ? { kind: "text", text: val } : null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && canSubmit && !examMode) {
                  e.preventDefault();
                  handleSubmitClick();
                }
              }}
              placeholder="Enter answer…"
              autoComplete="off"
              className="w-full rounded-[6px] border px-3.5 py-2.5 text-base focus:outline-none focus-visible:border-[var(--jp-blue-hi)]"
              style={{
                backgroundColor: "var(--jp-surface-deep)",
                borderColor: "var(--jp-border)",
                color: "var(--jp-text)",
              }}
            />
          </div>
        )}

      {/* Sentence rearrangement */}
      {exercise.type === "sentence_rearrangement" && (
        <div className="space-y-3">
          <div
            className="min-h-[54px] rounded-[6px] border border-dashed p-3 flex flex-wrap items-center gap-2"
            style={{
              backgroundColor: "var(--jp-surface-deep)",
              borderColor: "var(--jp-border-strong)",
            }}
          >
            {orderedTokens.length === 0 ? (
              <span className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                Select tokens below in order to build the sentence…
              </span>
            ) : (
              orderedTokens.map((tok, idx) => (
                <button
                  key={`${tok}-${idx}`}
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    if (isLocked) return;
                    const next = orderedTokens.filter((_, i) => i !== idx);
                    setOrderedTokens(next);
                    onDraftChange?.(next.length ? { kind: "order", items: next } : null);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[5px] border px-2.5 text-sm cursor-pointer"
                  style={{
                    backgroundColor: "var(--jp-blue-soft)",
                    borderColor: "color-mix(in srgb, var(--jp-blue-hi) 40%, transparent)",
                    color: "var(--jp-text)",
                  }}
                  lang="ja"
                >
                  <span className="font-mono text-[10px] opacity-65">{idx + 1}</span>
                  <span>{tok}</span>
                </button>
              ))
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {shuffledTokens.map((tokObj) => {
              const totalOfText = (exercise.expectedOrder ?? []).filter(
                (t) => t === tokObj.text
              ).length;
              const usedCount = usedTokenCounts.get(tokObj.text) ?? 0;
              const instanceIndex = shuffledTokens
                .filter((x) => x.text === tokObj.text)
                .findIndex((x) => x.id === tokObj.id);
              const disabled = isLocked || instanceIndex < usedCount || usedCount >= totalOfText;
              return (
                <button
                  key={tokObj.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    const next = [...orderedTokens, tokObj.text];
                    setOrderedTokens(next);
                    onDraftChange?.({ kind: "order", items: next });
                  }}
                  className="inline-flex min-h-[40px] items-center rounded-[5px] border px-3 text-sm transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: "var(--jp-surface)",
                    borderColor: "var(--jp-border)",
                    color: "var(--jp-text)",
                  }}
                  lang="ja"
                >
                  {tokObj.text}
                </button>
              );
            })}
            {orderedTokens.length > 0 && !isLocked && (
              <JpButton
                variant="ghost"
                size="sm"
                onClick={() => {
                  setOrderedTokens([]);
                  onDraftChange?.(null);
                }}
              >
                Clear
              </JpButton>
            )}
          </div>
        </div>
      )}

      {/* Matching */}
      {exercise.type === "matching" && exercise.matchingPairs && (
        <div className="space-y-2.5">
          {exercise.matchingPairs.map((pair) => (
            <div
              key={pair.leftId}
              className="flex flex-col gap-2 rounded-[6px] border p-3 sm:flex-row sm:items-center sm:justify-between"
              style={{
                backgroundColor: "var(--jp-surface-deep)",
                borderColor: "var(--jp-border)",
              }}
            >
              <span className="text-sm font-medium" style={{ color: "var(--jp-text)" }} lang="ja">
                {pair.left}
              </span>
              <select
                value={matchSelections[pair.leftId] ?? ""}
                disabled={isLocked}
                onChange={(e) => {
                  const next = { ...matchSelections, [pair.leftId]: e.target.value };
                  if (!e.target.value) delete next[pair.leftId];
                  setMatchSelections(next);
                  const pairs = Object.entries(next).map(([leftId, rightId]) => ({
                    leftId,
                    rightId,
                  }));
                  onDraftChange?.(pairs.length ? { kind: "matching", pairs } : null);
                }}
                aria-label={`Match for ${pair.left}`}
                className="min-h-[40px] rounded-[6px] border px-3 text-sm sm:min-w-[200px]"
                style={{
                  backgroundColor: "var(--jp-surface)",
                  borderColor: "var(--jp-border)",
                  color: "var(--jp-text)",
                }}
              >
                <option value="">Choose match…</option>
                {shuffledRightMatches.map((r) => (
                  <option key={r.rightId} value={r.rightId}>
                    {r.right}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      {/* Stroke order written check */}
      {exercise.type === "stroke_order_practice" && (
        <div
          className="flex flex-col gap-3 rounded-[6px] border p-4 sm:flex-row sm:items-center sm:justify-between"
          style={{
            backgroundColor: "var(--jp-surface-deep)",
            borderColor: "var(--jp-border)",
          }}
        >
          <div className="flex items-center gap-3">
            {exercise.strokeSpec?.character && (
              <span
                className="jp-font-mincho flex h-14 w-14 items-center justify-center rounded-[6px] border text-3xl"
                style={{
                  backgroundColor: "var(--jp-surface)",
                  borderColor: "var(--jp-border)",
                  color: "var(--jp-text)",
                }}
                lang="ja"
              >
                {exercise.strokeSpec.character}
              </span>
            )}
            <div className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
              Enter the exact stroke count for this character.
            </div>
          </div>
          <input
            type="number"
            min={1}
            max={40}
            disabled={isLocked}
            value={strokeCountInput}
            onChange={(e) => {
              setStrokeCountInput(e.target.value);
              const parsed = Number.parseInt(e.target.value, 10);
              onDraftChange?.(
                Number.isFinite(parsed)
                  ? { kind: "stroke", strokeCount: parsed }
                  : null
              );
            }}
            placeholder="Strokes"
            className="min-h-[42px] w-28 rounded-[6px] border px-3 font-mono text-sm"
            style={{
              backgroundColor: "var(--jp-surface)",
              borderColor: "var(--jp-border)",
              color: "var(--jp-text)",
            }}
          />
        </div>
      )}

      {/* Submit button (hidden when instant-saving inside mock exam) */}
      {!examMode && !isLocked && (
        <div className="flex items-center gap-3 pt-1">
          <JpButton
            variant="primary"
            size="md"
            disabled={!canSubmit}
            onClick={handleSubmitClick}
          >
            Check Answer
          </JpButton>
        </div>
      )}

      {/* Feedback Banner */}
      {!examMode && gradeResult && (
        <div
          className="rounded-[6px] border px-4 py-3 text-sm space-y-1.5"
          style={{
            backgroundColor: gradeResult.isCorrect
              ? "var(--jp-success-soft)"
              : "var(--jp-error-soft)",
            borderColor: gradeResult.isCorrect
              ? "color-mix(in srgb, var(--jp-success) 38%, transparent)"
              : "color-mix(in srgb, var(--jp-error) 38%, transparent)",
          }}
        >
          <div
            className="font-semibold"
            style={{
              color: gradeResult.isCorrect ? "var(--jp-success)" : "var(--jp-error)",
            }}
          >
            {gradeResult.feedback}
          </div>
          {!gradeResult.isCorrect && gradeResult.correctAnswerDisplay && (
            <div className="text-xs" style={{ color: "var(--jp-text)" }}>
              Expected:{" "}
              <span className="font-medium" lang="ja">
                {gradeResult.correctAnswerDisplay}
              </span>
            </div>
          )}
          {gradeResult.mismatchHint && (
            <div className="text-xs font-medium" style={{ color: "var(--jp-warn)" }}>
              Tip: {gradeResult.mismatchHint}
            </div>
          )}
          {gradeResult.explanation && (
            <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
              <RubyText text={gradeResult.explanation} />
            </p>
          )}
        </div>
      )}
    </div>
  );
}
