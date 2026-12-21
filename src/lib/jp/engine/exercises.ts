/**
 * Exercise Types, Deterministic Shuffling & Grading Engine.
 *
 * Covers all 16 non-audio written exercise types.
 * STRICT EXCLUSION: zero listening, audio, TTS, STT, or speaking exercise types.
 */

import { gradeAnswer, gradeEnglishAnswer, gradeJapaneseAnswer, type GradeOptions } from './grading';

export const EXERCISE_TYPES = [
  'multiple_choice',
  'typed_answer',
  'kana_recognition',
  'kanji_meaning',
  'kanji_reading',
  'vocab_recall',
  'reverse_vocab_recall',
  'grammar_completion',
  'particle_selection',
  'verb_conjugation',
  'sentence_completion',
  'sentence_rearrangement',
  'matching',
  'error_identification',
  'reading_comprehension',
  'stroke_order_practice',
] as const;

export type ExerciseType = (typeof EXERCISE_TYPES)[number];

export type ExerciseDimension = 'recognition' | 'recall' | 'context';

export interface ExerciseOption {
  id: string;
  label: string;
  text: string;
  isCorrect?: boolean;
  explanation?: string;
}

export interface MatchingPair {
  leftId: string;
  left: string;
  rightId: string;
  right: string;
}

export interface StrokeOrderSpec {
  character: string;
  expectedStrokeCount: number;
  /** Optional expected coarse direction sequence (e.g. ['right', 'down', 'right']). */
  expectedDirections?: string[];
  /** Tolerance ratio for stroke count matching (default 0 = exact). */
  strokeCountTolerance?: number;
}

export interface ExerciseItem {
  id: string;
  type: ExerciseType;
  prompt: string;
  /** Optional context sentence or reading passage snippet. */
  context?: string;
  /** Target learning item IDs linked for mastery tracking. */
  targetIds?: string[];
  jlptLevel?: 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
  /** Multiple-choice options (for MCQ / particle / grammar / error_id / reading / kana / kanji_meaning). */
  options?: ExerciseOption[];
  /** Correct option ID (for choice-based items). */
  correctOptionId?: string;
  /** Accepted typed answers (for typed / recall / kanji_reading / verb_conjugation). */
  acceptedAnswers?: string[];
  /** Ordered sequence of expected token IDs or text strings (for sentence_rearrangement). */
  expectedOrder?: string[];
  /** Pairs for matching exercises. */
  matchingPairs?: MatchingPair[];
  /** Stroke validation metadata (for stroke_order_practice). */
  strokeSpec?: StrokeOrderSpec;
  /** Optional grading overrides (e.g. allowKanaScriptSwap). */
  gradeOptions?: GradeOptions;
  /** Shown after grading. */
  explanation?: string;
  /** Optional grammar/vocab tags for mistake classification. */
  tags?: string[];
}

export type ExerciseResponse =
  | { kind: 'option'; optionId: string }
  | { kind: 'text'; text: string }
  | { kind: 'order'; items: string[] }
  | { kind: 'matching'; pairs: Array<{ leftId: string; rightId: string }> }
  | { kind: 'stroke'; strokeCount: number; directions?: string[]; selfConfirmed?: boolean };

export interface ExerciseGradeResult {
  exerciseId: string;
  type: ExerciseType;
  dimension: ExerciseDimension;
  isCorrect: boolean;
  /** Normalized score in [0, 1]. */
  score: number;
  feedback: string;
  mismatchHint?: string;
  explanation?: string;
  correctAnswerDisplay?: string;
  /** Per-pair details for matching exercises. */
  pairResults?: Array<{ leftId: string; rightId: string; isCorrect: boolean }>;
  /** Exact index mismatches for sentence rearrangement. */
  wrongPositions?: number[];
}

export function getExerciseDimension(type: ExerciseType): ExerciseDimension {
  switch (type) {
    case 'kana_recognition':
    case 'kanji_meaning':
    case 'multiple_choice':
    case 'matching':
      return 'recognition';
    case 'typed_answer':
    case 'kanji_reading':
    case 'vocab_recall':
    case 'reverse_vocab_recall':
    case 'verb_conjugation':
    case 'stroke_order_practice':
      return 'recall';
    case 'grammar_completion':
    case 'particle_selection':
    case 'sentence_completion':
    case 'sentence_rearrangement':
    case 'error_identification':
    case 'reading_comprehension':
      return 'context';
  }
}

export function isChoiceExercise(type: ExerciseType): boolean {
  return (
    type === 'multiple_choice' ||
    type === 'kana_recognition' ||
    type === 'kanji_meaning' ||
    type === 'grammar_completion' ||
    type === 'particle_selection' ||
    type === 'sentence_completion' ||
    type === 'error_identification' ||
    type === 'reading_comprehension'
  );
}

/** Deterministic string hash (FNV-1a 32-bit) for reproducible PRNG seeds. */
function hashSeed(seed: string | number): number {
  const str = String(seed);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Mulberry32 deterministic 32-bit PRNG returning values in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pure deterministic Fisher-Yates shuffle. Never mutates the input array.
 */
export function buildShuffleSeeded<T>(items: readonly T[], seed: string | number): T[] {
  const result = items.slice();
  const rng = mulberry32(hashSeed(seed));
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function gradeOptionResponse(
  exercise: ExerciseItem,
  optionId: string
): ExerciseGradeResult {
  const dimension = getExerciseDimension(exercise.type);
  const options = exercise.options ?? [];
  const chosen = options.find((opt) => opt.id === optionId);
  const correctOpt =
    options.find((opt) => opt.id === exercise.correctOptionId) ??
    options.find((opt) => opt.isCorrect);

  const isCorrect = Boolean(correctOpt && optionId === correctOpt.id);
  return {
    exerciseId: exercise.id,
    type: exercise.type,
    dimension,
    isCorrect,
    score: isCorrect ? 1 : 0,
    feedback: isCorrect
      ? 'Correct.'
      : correctOpt
        ? `Incorrect — you selected "${chosen?.text ?? optionId}", expected "${correctOpt.text}".`
        : 'Incorrect.',
    explanation: chosen?.explanation ?? exercise.explanation,
    correctAnswerDisplay: correctOpt?.text,
  };
}

function gradeTextResponse(
  exercise: ExerciseItem,
  text: string
): ExerciseGradeResult {
  const dimension = getExerciseDimension(exercise.type);
  const accepted = exercise.acceptedAnswers ?? [];
  const opts: GradeOptions = {
    allowKanaScriptSwap: false,
    ...exercise.gradeOptions,
  };

  let result;
  if (
    exercise.type === 'kanji_reading' ||
    exercise.type === 'verb_conjugation' ||
    exercise.type === 'reverse_vocab_recall'
  ) {
    result = gradeJapaneseAnswer(text, accepted, opts);
  } else if (exercise.type === 'kanji_meaning' || exercise.type === 'vocab_recall') {
    result = gradeEnglishAnswer(text, accepted, opts);
  } else {
    result = gradeAnswer(text, accepted, opts);
  }

  return {
    exerciseId: exercise.id,
    type: exercise.type,
    dimension,
    isCorrect: result.isCorrect,
    score: result.score,
    feedback: result.feedback,
    mismatchHint: result.mismatchHint,
    explanation: exercise.explanation,
    correctAnswerDisplay: accepted[0],
  };
}

/**
 * Grade any of the 16 non-audio exercise types against a learner's response.
 */
export function gradeExercise(
  exercise: ExerciseItem,
  response: ExerciseResponse
): ExerciseGradeResult {
  const dimension = getExerciseDimension(exercise.type);

  if (exercise.type === 'sentence_rearrangement') {
    const expected = exercise.expectedOrder ?? [];
    const submitted = response.kind === 'order' ? response.items : [];
    const wrongPositions: number[] = [];
    const maxLen = Math.max(expected.length, submitted.length);

    for (let i = 0; i < maxLen; i++) {
      if (expected[i] !== submitted[i]) {
        wrongPositions.push(i);
      }
    }

    const matches = expected.length - wrongPositions.filter((i) => i < expected.length).length;
    const isCorrect = expected.length > 0 && wrongPositions.length === 0;
    const score =
      expected.length > 0 ? Math.max(0, Math.round((matches / expected.length) * 100) / 100) : 0;

    return {
      exerciseId: exercise.id,
      type: exercise.type,
      dimension,
      isCorrect,
      score: isCorrect ? 1 : score,
      feedback: isCorrect
        ? 'Correct word order.'
        : `Order mismatch at position${wrongPositions.length === 1 ? '' : 's'} ${wrongPositions.map((i) => i + 1).join(', ')}.`,
      explanation: exercise.explanation,
      correctAnswerDisplay: expected.join(' '),
      wrongPositions,
    };
  }

  if (exercise.type === 'matching') {
    const expectedPairs = exercise.matchingPairs ?? [];
    const expectedMap = new Map<string, string>();
    for (const p of expectedPairs) {
      expectedMap.set(p.leftId, p.rightId);
    }

    const submitted = response.kind === 'matching' ? response.pairs : [];
    const pairResults = submitted.map((pair) => ({
      leftId: pair.leftId,
      rightId: pair.rightId,
      isCorrect: expectedMap.get(pair.leftId) === pair.rightId,
    }));

    const correctCount = pairResults.filter((r) => r.isCorrect).length;
    const total = expectedPairs.length;
    const isCorrect = total > 0 && correctCount === total && submitted.length === total;
    const score = total > 0 ? Math.round((correctCount / total) * 100) / 100 : 0;

    return {
      exerciseId: exercise.id,
      type: exercise.type,
      dimension,
      isCorrect,
      score,
      feedback: isCorrect
        ? `All ${total} pairs matched correctly.`
        : `${correctCount} / ${total} pairs matched correctly.`,
      explanation: exercise.explanation,
      pairResults,
    };
  }

  if (exercise.type === 'stroke_order_practice') {
    const spec = exercise.strokeSpec;
    if (!spec) {
      const ok = response.kind === 'stroke' && Boolean(response.selfConfirmed);
      return {
        exerciseId: exercise.id,
        type: exercise.type,
        dimension,
        isCorrect: ok,
        score: ok ? 1 : 0,
        feedback: ok ? 'Stroke order practice completed.' : 'Complete the stroke sequence.',
        explanation: exercise.explanation,
      };
    }

    if (response.kind !== 'stroke') {
      return {
        exerciseId: exercise.id,
        type: exercise.type,
        dimension,
        isCorrect: false,
        score: 0,
        feedback: 'Invalid stroke practice response.',
        explanation: exercise.explanation,
      };
    }

    const tol = spec.strokeCountTolerance ?? 0;
    const countDiff = Math.abs(response.strokeCount - spec.expectedStrokeCount);
    const countOk = countDiff <= tol;

    let directionOk = true;
    let directionHint: string | undefined;
    if (
      spec.expectedDirections &&
      spec.expectedDirections.length > 0 &&
      response.directions &&
      response.directions.length > 0
    ) {
      let dirMatches = 0;
      const len = spec.expectedDirections.length;
      for (let i = 0; i < len; i++) {
        if (response.directions[i] === spec.expectedDirections[i]) {
          dirMatches += 1;
        }
      }
      directionOk = dirMatches === len;
      if (!directionOk) {
        directionHint = `Check stroke direction sequence (${dirMatches}/${len} matched).`;
      }
    }

    const isCorrect = countOk && directionOk;
    const score = isCorrect ? 1 : countOk ? 0.6 : Math.max(0, 1 - countDiff / Math.max(1, spec.expectedStrokeCount));

    return {
      exerciseId: exercise.id,
      type: exercise.type,
      dimension,
      isCorrect,
      score: Math.round(score * 100) / 100,
      feedback: isCorrect
        ? `Correct stroke order (${spec.expectedStrokeCount} strokes).`
        : !countOk
          ? `Expected ${spec.expectedStrokeCount} strokes for "${spec.character}", got ${response.strokeCount}.`
          : `Stroke count matched (${spec.expectedStrokeCount}), but direction order differed.`,
      mismatchHint: directionHint,
      explanation: exercise.explanation,
      correctAnswerDisplay: `${spec.expectedStrokeCount} strokes`,
    };
  }

  // Hybrid choice/text support for reading/kana/kanji/grammar/typed exercises.
  if (response.kind === 'option') {
    return gradeOptionResponse(exercise, response.optionId);
  }
  if (response.kind === 'text') {
    return gradeTextResponse(exercise, response.text);
  }

  return {
    exerciseId: exercise.id,
    type: exercise.type,
    dimension,
    isCorrect: false,
    score: 0,
    feedback: 'Response format does not match exercise type.',
    explanation: exercise.explanation,
  };
}
