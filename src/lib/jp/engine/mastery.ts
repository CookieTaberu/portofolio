/**
 * 7-State Learner Mastery State Machine.
 *
 * Tracks multi-dimensional competence separately:
 *   - Exposure (lesson views / introductions)
 *   - Recognition (multiple choice, kana/kanji recognition)
 *   - Recall (typed answers, conjugation, reverse recall)
 *   - Context (reading comprehension, grammar completion, sentence tasks)
 *   - Retention (FSRS stability, reps, lapses)
 *
 * NEVER marks an item `mastered` after a single correct answer.
 * Automatically transitions to `needs_review` on lapse or repeated recent misses.
 */

export type MasteryState =
  | 'not_started'
  | 'introduced'
  | 'learning'
  | 'developing'
  | 'proficient'
  | 'mastered'
  | 'needs_review';

export type MasteryDimension = 'recognition' | 'recall' | 'context';

export interface MasteryRecord {
  /** Canonical target ID shared across levels to prevent double-counting. */
  targetId: string;
  state: MasteryState;
  exposureCount: number;
  recognitionCorrect: number;
  recognitionTotal: number;
  recallCorrect: number;
  recallTotal: number;
  contextCorrect: number;
  contextTotal: number;
  fsrsStability: number;
  fsrsReps: number;
  lapses: number;
  /** Rolling window of recent attempt booleans (oldest → newest, max 8). */
  recentResults: boolean[];
  lastReviewedAt: string | null;
  lastLapsedAt: string | null;
}

export interface MasteryAttemptEvent {
  type: 'exposure' | 'attempt';
  dimension?: MasteryDimension;
  correct?: boolean;
  fsrsStability?: number;
  fsrsReps?: number;
  lapsed?: boolean;
  timestamp?: Date | string;
}

export interface AccuracyBreakdown {
  recognition: number | null;
  recall: number | null;
  context: number | null;
  overall: number;
  totalCorrect: number;
  totalAttempts: number;
  dimensionsPracticed: number;
}

export interface LevelProgressSummary {
  levelId: string;
  totalTargets: number;
  countsByState: Record<MasteryState, number>;
  introducedCount: number;
  masteredCount: number;
  proficientOrAboveCount: number;
  needsReviewCount: number;
  completionPct: number;
  masteryPct: number;
  averageAccuracyPct: number;
}

export interface GlobalDeduplicatedProgress {
  uniqueTargetCount: number;
  rawAssignmentCount: number;
  duplicateAssignmentCount: number;
  countsByState: Record<MasteryState, number>;
  masteredCount: number;
  proficientOrAboveCount: number;
  needsReviewCount: number;
  overallMasteryPct: number;
  averageAccuracyPct: number;
  byLevel: Record<string, LevelProgressSummary>;
}

/** Explicit, documented promotion thresholds. */
export const MASTERY_THRESHOLDS = {
  mastered: {
    minStabilityDays: 21,
    minReps: 4,
    minAccuracy: 0.85,
    minTotalAttempts: 4,
    minDimensions: 2,
  },
  proficient: {
    minStabilityDays: 7,
    minReps: 2,
    minAccuracy: 0.78,
    minTotalAttempts: 3,
  },
  developing: {
    minStabilityDays: 1,
    minAccuracy: 0.6,
    minTotalAttempts: 2,
  },
  needsReview: {
    missesInLastThree: 2,
    missesInLastFive: 3,
  },
  recentWindowSize: 8,
} as const;

export const MASTERY_STATE_ORDER: readonly MasteryState[] = [
  'not_started',
  'introduced',
  'learning',
  'developing',
  'proficient',
  'mastered',
  'needs_review',
] as const;

export const MASTERY_RANK: Record<MasteryState, number> = {
  not_started: 0,
  introduced: 1,
  needs_review: 2,
  learning: 2,
  developing: 3,
  proficient: 4,
  mastered: 5,
};

function createEmptyCounts(): Record<MasteryState, number> {
  return {
    not_started: 0,
    introduced: 0,
    learning: 0,
    developing: 0,
    proficient: 0,
    mastered: 0,
    needs_review: 0,
  };
}

function toIso(ts?: Date | string): string {
  if (!ts) return new Date().toISOString();
  return ts instanceof Date ? ts.toISOString() : new Date(ts).toISOString();
}

export function createInitialMasteryRecord(targetId: string): MasteryRecord {
  return {
    targetId,
    state: 'not_started',
    exposureCount: 0,
    recognitionCorrect: 0,
    recognitionTotal: 0,
    recallCorrect: 0,
    recallTotal: 0,
    contextCorrect: 0,
    contextTotal: 0,
    fsrsStability: 0,
    fsrsReps: 0,
    lapses: 0,
    recentResults: [],
    lastReviewedAt: null,
    lastLapsedAt: null,
  };
}

export function computeMasteryAccuracy(record: MasteryRecord): AccuracyBreakdown {
  const totalCorrect = record.recognitionCorrect + record.recallCorrect + record.contextCorrect;
  const totalAttempts = record.recognitionTotal + record.recallTotal + record.contextTotal;
  const dimensionsPracticed =
    (record.recognitionTotal > 0 ? 1 : 0) +
    (record.recallTotal > 0 ? 1 : 0) +
    (record.contextTotal > 0 ? 1 : 0);

  return {
    recognition: record.recognitionTotal > 0 ? record.recognitionCorrect / record.recognitionTotal : null,
    recall: record.recallTotal > 0 ? record.recallCorrect / record.recallTotal : null,
    context: record.contextTotal > 0 ? record.contextCorrect / record.contextTotal : null,
    overall: totalAttempts > 0 ? totalCorrect / totalAttempts : 0,
    totalCorrect,
    totalAttempts,
    dimensionsPracticed,
  };
}

function hasRepeatedRecentMisses(recentResults: readonly boolean[]): boolean {
  const lastThree = recentResults.slice(-3);
  const missesInLastThree = lastThree.filter((r) => !r).length;
  if (missesInLastThree >= MASTERY_THRESHOLDS.needsReview.missesInLastThree) {
    return true;
  }
  const lastFive = recentResults.slice(-5);
  const missesInLastFive = lastFive.filter((r) => !r).length;
  return missesInLastFive >= MASTERY_THRESHOLDS.needsReview.missesInLastFive;
}

/**
 * Pure state evaluation from current counters and retention signals.
 */
export function evaluateMasteryState(
  record: MasteryRecord,
  options?: { justLapsed?: boolean }
): MasteryState {
  const acc = computeMasteryAccuracy(record);
  const totalAttempts = acc.totalAttempts;

  if (totalAttempts === 0) {
    return record.exposureCount > 0 ? 'introduced' : 'not_started';
  }

  // Immediate lapse or repeated recent misses always flags `needs_review`.
  if (options?.justLapsed || hasRepeatedRecentMisses(record.recentResults)) {
    return 'needs_review';
  }

  // If the item has previously lapsed and hasn't re-established 2 consecutive correct answers, keep `needs_review`.
  const lastTwo = record.recentResults.slice(-2);
  const recoveredFromLapse =
    record.lapses === 0 || (lastTwo.length >= 2 && lastTwo.every(Boolean));
  if (!recoveredFromLapse) {
    return 'needs_review';
  }

  const hasNonRecognitionEvidence = record.recallTotal > 0 || record.contextTotal > 0;

  // `mastered`: strict multi-dimension accuracy + long-term FSRS retention + zero active lapse flag.
  if (
    record.lapses === 0 &&
    record.fsrsStability >= MASTERY_THRESHOLDS.mastered.minStabilityDays &&
    record.fsrsReps >= MASTERY_THRESHOLDS.mastered.minReps &&
    totalAttempts >= MASTERY_THRESHOLDS.mastered.minTotalAttempts &&
    acc.overall >= MASTERY_THRESHOLDS.mastered.minAccuracy &&
    acc.dimensionsPracticed >= MASTERY_THRESHOLDS.mastered.minDimensions &&
    hasNonRecognitionEvidence &&
    lastTwo.length >= 2 &&
    lastTwo.every(Boolean)
  ) {
    return 'mastered';
  }

  // Note: If an item lapsed long ago but rebuilt strong stability (>= 21d), reps (>= 4),
  // multi-dimension accuracy (>= 0.85), and a clean 3-answer streak, allow re-mastery.
  const lastThree = record.recentResults.slice(-3);
  if (
    record.lapses > 0 &&
    record.fsrsStability >= MASTERY_THRESHOLDS.mastered.minStabilityDays &&
    record.fsrsReps >= MASTERY_THRESHOLDS.mastered.minReps + record.lapses &&
    totalAttempts >= MASTERY_THRESHOLDS.mastered.minTotalAttempts &&
    acc.overall >= MASTERY_THRESHOLDS.mastered.minAccuracy &&
    acc.dimensionsPracticed >= MASTERY_THRESHOLDS.mastered.minDimensions &&
    hasNonRecognitionEvidence &&
    lastThree.length >= 3 &&
    lastThree.every(Boolean)
  ) {
    return 'mastered';
  }

  if (
    record.fsrsStability >= MASTERY_THRESHOLDS.proficient.minStabilityDays &&
    record.fsrsReps >= MASTERY_THRESHOLDS.proficient.minReps &&
    totalAttempts >= MASTERY_THRESHOLDS.proficient.minTotalAttempts &&
    acc.overall >= MASTERY_THRESHOLDS.proficient.minAccuracy
  ) {
    return 'proficient';
  }

  if (
    totalAttempts >= MASTERY_THRESHOLDS.developing.minTotalAttempts &&
    acc.overall >= MASTERY_THRESHOLDS.developing.minAccuracy &&
    (record.fsrsStability >= MASTERY_THRESHOLDS.developing.minStabilityDays ||
      acc.dimensionsPracticed >= 2)
  ) {
    return 'developing';
  }

  return 'learning';
}

/** Apply an exposure or practice attempt event and return an updated immutable MasteryRecord. */
export function updateMasteryRecord(
  current: MasteryRecord,
  event: MasteryAttemptEvent
): MasteryRecord {
  const iso = toIso(event.timestamp);

  if (event.type === 'exposure') {
    const updated: MasteryRecord = {
      ...current,
      exposureCount: current.exposureCount + 1,
    };
    return {
      ...updated,
      state: evaluateMasteryState(updated),
    };
  }

  const dimension: MasteryDimension = event.dimension ?? 'recognition';
  const correct = Boolean(event.correct);
  const justLapsed = Boolean(event.lapsed);

  const recentResults = [...current.recentResults, correct].slice(
    -MASTERY_THRESHOLDS.recentWindowSize
  );

  const next: MasteryRecord = {
    ...current,
    exposureCount: Math.max(1, current.exposureCount),
    recognitionCorrect:
      current.recognitionCorrect + (dimension === 'recognition' && correct ? 1 : 0),
    recognitionTotal: current.recognitionTotal + (dimension === 'recognition' ? 1 : 0),
    recallCorrect: current.recallCorrect + (dimension === 'recall' && correct ? 1 : 0),
    recallTotal: current.recallTotal + (dimension === 'recall' ? 1 : 0),
    contextCorrect: current.contextCorrect + (dimension === 'context' && correct ? 1 : 0),
    contextTotal: current.contextTotal + (dimension === 'context' ? 1 : 0),
    fsrsStability:
      typeof event.fsrsStability === 'number' ? event.fsrsStability : current.fsrsStability,
    fsrsReps: typeof event.fsrsReps === 'number' ? event.fsrsReps : current.fsrsReps + 1,
    lapses: current.lapses + (justLapsed ? 1 : 0),
    recentResults,
    lastReviewedAt: iso,
    lastLapsedAt: justLapsed ? iso : current.lastLapsedAt,
  };

  return {
    ...next,
    state: evaluateMasteryState(next, { justLapsed }),
  };
}

/**
 * Compute progress summary for a single level from its unique target IDs.
 */
function lookupMastery(
  masteryMap: ReadonlyMap<string, MasteryRecord> | Record<string, MasteryRecord>,
  id: string
): MasteryRecord | undefined {
  if (masteryMap instanceof Map) {
    return masteryMap.get(id);
  }
  return (masteryMap as Record<string, MasteryRecord>)[id];
}

export function computeLevelProgressSummary(
  levelId: string,
  targetIds: readonly string[],
  masteryMap: ReadonlyMap<string, MasteryRecord> | Record<string, MasteryRecord>
): LevelProgressSummary {
  const uniqueIds = Array.from(new Set(targetIds));
  const countsByState = createEmptyCounts();
  let accuracySum = 0;
  let accuracyCount = 0;

  for (const id of uniqueIds) {
    const rec = lookupMastery(masteryMap, id);
    const state = rec?.state ?? 'not_started';
    countsByState[state] += 1;

    if (rec) {
      const acc = computeMasteryAccuracy(rec);
      if (acc.totalAttempts > 0) {
        accuracySum += acc.overall;
        accuracyCount += 1;
      }
    }
  }

  const totalTargets = uniqueIds.length;
  const introducedCount = totalTargets - countsByState.not_started;
  const masteredCount = countsByState.mastered;
  const proficientOrAboveCount = countsByState.proficient + countsByState.mastered;
  const needsReviewCount = countsByState.needs_review;

  return {
    levelId,
    totalTargets,
    countsByState,
    introducedCount,
    masteredCount,
    proficientOrAboveCount,
    needsReviewCount,
    completionPct: totalTargets > 0 ? Math.round((introducedCount / totalTargets) * 1000) / 10 : 0,
    masteryPct: totalTargets > 0 ? Math.round((masteredCount / totalTargets) * 1000) / 10 : 0,
    averageAccuracyPct:
      accuracyCount > 0 ? Math.round((accuracySum / accuracyCount) * 1000) / 10 : 0,
  };
}

/**
 * Compute global progress across multiple levels while strictly deduplicating
 * canonical target IDs so shared items are NEVER double-counted.
 */
export function computeGlobalDeduplicatedProgress(
  levelTargets: Record<string, readonly string[]>,
  masteryMap: ReadonlyMap<string, MasteryRecord> | Record<string, MasteryRecord>
): GlobalDeduplicatedProgress {
  const byLevel: Record<string, LevelProgressSummary> = {};
  const uniqueTargetIds = new Set<string>();
  let rawAssignmentCount = 0;

  for (const [levelId, ids] of Object.entries(levelTargets)) {
    byLevel[levelId] = computeLevelProgressSummary(levelId, ids, masteryMap);
    rawAssignmentCount += ids.length;
    for (const id of ids) {
      uniqueTargetIds.add(id);
    }
  }

  const countsByState = createEmptyCounts();
  let accuracySum = 0;
  let accuracyCount = 0;

  for (const id of uniqueTargetIds) {
    const rec = lookupMastery(masteryMap, id);
    const state = rec?.state ?? 'not_started';
    countsByState[state] += 1;

    if (rec) {
      const acc = computeMasteryAccuracy(rec);
      if (acc.totalAttempts > 0) {
        accuracySum += acc.overall;
        accuracyCount += 1;
      }
    }
  }

  const uniqueTargetCount = uniqueTargetIds.size;
  const masteredCount = countsByState.mastered;
  const proficientOrAboveCount = countsByState.proficient + countsByState.mastered;
  const needsReviewCount = countsByState.needs_review;

  return {
    uniqueTargetCount,
    rawAssignmentCount,
    duplicateAssignmentCount: Math.max(0, rawAssignmentCount - uniqueTargetCount),
    countsByState,
    masteredCount,
    proficientOrAboveCount,
    needsReviewCount,
    overallMasteryPct:
      uniqueTargetCount > 0 ? Math.round((masteredCount / uniqueTargetCount) * 1000) / 10 : 0,
    averageAccuracyPct:
      accuracyCount > 0 ? Math.round((accuracySum / accuracyCount) * 1000) / 10 : 0,
    byLevel,
  };
}
