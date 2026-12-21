/**
 * FSRS v4.5 / v5 Spaced Repetition Scheduler.
 *
 * Pure, zero-DOM-dependency implementation compatible with Node.js and browsers.
 *
 * Parameter reference (FSRS-5 default weights `w[0..18]` from open-spaced-repetition):
 *   w[0..3]  : Initial stability S0(G) in days for Again(1), Hard(2), Good(3), Easy(4)
 *   w[4]     : Initial difficulty D0(1) anchor
 *   w[5]     : Initial difficulty exponential decay factor
 *   w[6]     : Difficulty delta step per rating grade offset (G - 3)
 *   w[7]     : Mean reversion weight toward D0(Easy)
 *   w[8]     : Recall stability log multiplier
 *   w[9]     : Recall stability S^(-w[9]) damping exponent
 *   w[10]    : Recall stability retrievability sensitivity (exp(w[10]*(1-R)) - 1)
 *   w[11]    : Post-lapse (forget) stability base multiplier
 *   w[12]    : Post-lapse stability difficulty exponent
 *   w[13]    : Post-lapse stability prior-S exponent
 *   w[14]    : Post-lapse stability retrievability sensitivity
 *   w[15]    : Hard penalty factor (< 1)
 *   w[16]    : Easy bonus factor (> 1)
 *   w[17]    : Same-day review stability exponent scale
 *   w[18]    : Same-day review rating offset
 *
 * Forgetting curve (power-law, FSRS v4.5/v5):
 *   DECAY  = -0.5
 *   FACTOR = 19 / 81  (ensures R(S, S) = 0.90)
 *   R(t, S) = (1 + FACTOR * t / S) ^ DECAY
 *   I(r, S) = (S / FACTOR) * (r ^ (1 / DECAY) - 1)
 */

export const Rating = {
  Again: 1,
  Hard: 2,
  Good: 3,
  Easy: 4,
} as const;

export type FsrsRating = (typeof Rating)[keyof typeof Rating];

export type FsrsState = 'new' | 'learning' | 'review' | 'relearning';

export type FsrsCourseId = 'foundations' | 'n5' | 'n4' | 'n3' | 'n2' | 'n1';
export type FsrsJlptLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

export interface FsrsCard {
  id: string;
  state: FsrsState;
  /** Memory stability in days (interval at which retrievability drops to 90%). */
  stability: number;
  /** Intrinsic item difficulty on [1, 10]. */
  difficulty: number;
  /** Days elapsed between the previous review and the current review. */
  elapsedDays: number;
  /** Days scheduled until the next review. */
  scheduledDays: number;
  /** Total review count (non-new reviews completed). */
  reps: number;
  /** Number of times a card in review state was rated Again. */
  lapses: number;
  /** Timestamp (ISO 8601 string) of the most recent review, or null if never reviewed. */
  lastReview: string | null;
  /** Timestamp (ISO 8601 string) when the card is next due. */
  due: string;
  /** Optional metadata used for scoped or cross-course queues. */
  targetId?: string;
  targetType?: string;
  courseId?: FsrsCourseId;
  jlptLevel?: FsrsJlptLevel | null;
  direction?: string;
}

export interface FsrsConfig {
  /** Target retention probability on (0, 1). Default: 0.9. */
  requestRetention: number;
  /** Maximum scheduled interval in days. Default: 36500 (100 years). */
  maximumInterval: number;
  /** 19 FSRS-5 weights. */
  w: readonly number[];
  /** Intra-day learning step delays in minutes for Again/Hard/Good. */
  learningStepsMinutes: {
    again: number;
    hard: number;
    good: number;
  };
  /** Relearning step delay in minutes when a review card lapses. */
  relearningStepMinutes: number;
}

export interface FsrsReviewResult {
  card: FsrsCard;
  rating: FsrsRating;
  retrievabilityBefore: number;
  lapsed: boolean;
  intervalDays: number;
  intervalLabel: string;
}

export interface IntervalPreview {
  rating: FsrsRating;
  label: string;
  intervalLabel: string;
  days: number;
  due: string;
  state: FsrsState;
  stability: number;
  difficulty: number;
}

export interface DueCardsOptions {
  /** Filter to a specific course. Omit for global cross-course queue (never drops earlier cards). */
  courseId?: FsrsCourseId;
  /** Filter to a specific JLPT level. Omit for global queue. */
  jlptLevel?: FsrsJlptLevel;
  /** Filter to a specific target type (e.g. 'kanji', 'vocab', 'grammar'). */
  targetType?: string;
  /** Whether to include unreviewed `new` cards. Default: true. */
  includeNew?: boolean;
  /** Maximum number of `new` cards to include. */
  maxNew?: number;
  /** Maximum total cards returned. */
  limit?: number;
  /** Ordering strategy. Default: 'due_asc' (most overdue first, then learning/relearning, then new). */
  sortBy?: 'due_asc' | 'retrievability_asc' | 'lapses_desc';
}

export const FSRS_DECAY = -0.5;
export const FSRS_FACTOR = 19 / 81;
const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

/** Default FSRS-5 parameters (open-spaced-repetition standard baseline). */
export const DEFAULT_FSRS_WEIGHTS: readonly number[] = [
  0.40255, // w[0]  S0(Again)
  1.18385, // w[1]  S0(Hard)
  3.173,   // w[2]  S0(Good)
  15.69105,// w[3]  S0(Easy)
  7.1949,  // w[4]  D0(1) anchor
  0.5345,  // w[5]  D0 exponent
  1.4604,  // w[6]  Difficulty delta step
  0.0046,  // w[7]  Mean reversion weight
  1.54575, // w[8]  Recall stability base exponent
  0.1192,  // w[9]  Recall stability S decay exponent
  1.01925, // w[10] Recall stability R sensitivity
  1.9395,  // w[11] Forget stability base
  0.11,    // w[12] Forget stability D exponent
  0.29605, // w[13] Forget stability prior-S exponent
  2.2698,  // w[14] Forget stability R sensitivity
  0.2315,  // w[15] Hard penalty
  2.9898,  // w[16] Easy bonus
  0.51655, // w[17] Same-day review scale
  0.6621,  // w[18] Same-day review offset
] as const;

export const DEFAULT_FSRS_CONFIG: FsrsConfig = {
  requestRetention: 0.9,
  maximumInterval: 36_500,
  w: DEFAULT_FSRS_WEIGHTS,
  learningStepsMinutes: {
    again: 1,
    hard: 5,
    good: 10,
  },
  relearningStepMinutes: 10,
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function toTimestampMs(input: Date | string | number): number {
  if (input instanceof Date) return input.getTime();
  if (typeof input === 'number') return input;
  return Date.parse(input);
}

function resolveConfig(override?: Partial<FsrsConfig>): FsrsConfig {
  if (!override) return DEFAULT_FSRS_CONFIG;
  return {
    ...DEFAULT_FSRS_CONFIG,
    ...override,
    w: override.w ?? DEFAULT_FSRS_CONFIG.w,
    learningStepsMinutes: {
      ...DEFAULT_FSRS_CONFIG.learningStepsMinutes,
      ...override.learningStepsMinutes,
    },
  };
}

function roundStability(s: number): number {
  return Math.max(0.01, Math.round(s * 10_000) / 10_000);
}

function roundDifficulty(d: number): number {
  return clamp(Math.round(d * 10_000) / 10_000, 1, 10);
}

/** Initial stability S0(G) in days for the card's first rating. */
export function initStability(rating: FsrsRating, w: readonly number[] = DEFAULT_FSRS_WEIGHTS): number {
  return roundStability(Math.max(w[rating - 1], 0.1));
}

/** Initial difficulty D0(G) clamped to [1, 10]. */
export function initDifficulty(rating: FsrsRating, w: readonly number[] = DEFAULT_FSRS_WEIGHTS): number {
  const raw = w[4] - Math.exp(w[5] * (rating - 1)) + 1;
  return roundDifficulty(raw);
}

/** FSRS-5 difficulty update with linear damping and mean reversion toward D0(Easy). */
export function nextDifficulty(
  currentD: number,
  rating: FsrsRating,
  w: readonly number[] = DEFAULT_FSRS_WEIGHTS
): number {
  const deltaD = -w[6] * (rating - 3);
  const damped = currentD + (deltaD * (10 - currentD)) / 9;
  const d0Easy = initDifficulty(Rating.Easy, w);
  const reverted = w[7] * d0Easy + (1 - w[7]) * damped;
  return roundDifficulty(reverted);
}

/** Power-law forgetting curve: probability of recall after `elapsedDays` with stability `stability`. */
export function forgettingCurve(elapsedDays: number, stability: number): number {
  if (stability <= 0) return 0;
  if (elapsedDays <= 0) return 1;
  return Math.pow(1 + (FSRS_FACTOR * elapsedDays) / stability, FSRS_DECAY);
}

/** Compute next review interval in whole days for a desired retention probability. */
export function nextIntervalDays(
  stability: number,
  requestRetention: number,
  maximumInterval: number
): number {
  const safeRetention = clamp(requestRetention, 0.5, 0.99);
  const rawDays = (stability / FSRS_FACTOR) * (Math.pow(safeRetention, 1 / FSRS_DECAY) - 1);
  return clamp(Math.round(rawDays), 1, maximumInterval);
}

/** Stability after a successful recall (Hard, Good, or Easy) on a non-same-day review. */
export function nextRecallStability(
  d: number,
  s: number,
  r: number,
  rating: FsrsRating,
  w: readonly number[] = DEFAULT_FSRS_WEIGHTS
): number {
  const hardPenalty = rating === Rating.Hard ? w[15] : 1;
  const easyBonus = rating === Rating.Easy ? w[16] : 1;
  const growth =
    Math.exp(w[8]) *
    (11 - d) *
    Math.pow(Math.max(s, 0.01), -w[9]) *
    (Math.exp((1 - r) * w[10]) - 1) *
    hardPenalty *
    easyBonus;
  return roundStability(s * (1 + growth));
}

/** Stability after forgetting (Again) in review state. */
export function nextForgetStability(
  d: number,
  s: number,
  r: number,
  w: readonly number[] = DEFAULT_FSRS_WEIGHTS
): number {
  const next =
    w[11] *
    Math.pow(d, -w[12]) *
    (Math.pow(Math.max(s, 0.01) + 1, w[13]) - 1) *
    Math.exp((1 - r) * w[14]);
  return roundStability(Math.min(next, Math.max(0.1, s)));
}

/** FSRS-5 short-term (same-day) stability update. */
export function nextShortTermStability(
  s: number,
  rating: FsrsRating,
  w: readonly number[] = DEFAULT_FSRS_WEIGHTS
): number {
  const mult = Math.exp(w[17] * (rating - 3 + w[18]));
  return roundStability(s * mult);
}

/** Human-friendly interval label (e.g. "10m", "1d", "14d", "2.1mo", "1.3y"). */
export function formatInterval(ms: number): string {
  if (ms < MS_PER_DAY) {
    const minutes = Math.max(1, Math.round(ms / MS_PER_MINUTE));
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.round(minutes / 60);
    return `${hours}h`;
  }
  const days = Math.max(1, Math.round(ms / MS_PER_DAY));
  if (days < 30) return `${days}d`;
  if (days < 365) {
    const months = Math.round((days / 30) * 10) / 10;
    return `${months}mo`;
  }
  const years = Math.round((days / 365) * 10) / 10;
  return `${years}y`;
}

/** Create a brand-new FSRS card ready for initial study. */
export function createInitialCard(
  id: string,
  meta?: Pick<FsrsCard, 'targetId' | 'targetType' | 'courseId' | 'jlptLevel' | 'direction'>,
  now: Date | string | number = new Date()
): FsrsCard {
  const nowIso = new Date(toTimestampMs(now)).toISOString();
  return {
    id,
    state: 'new',
    stability: 0,
    difficulty: 0,
    elapsedDays: 0,
    scheduledDays: 0,
    reps: 0,
    lapses: 0,
    lastReview: null,
    due: nowIso,
    ...meta,
  };
}

/** Compute instantaneous recall probability R(t, S) at `now`. */
export function getRetrievability(
  card: FsrsCard,
  now: Date | string | number = new Date()
): number {
  if (card.state === 'new' || !card.lastReview || card.stability <= 0) {
    return 0;
  }
  const elapsedMs = Math.max(0, toTimestampMs(now) - toTimestampMs(card.lastReview));
  const elapsedDays = elapsedMs / MS_PER_DAY;
  return Math.round(clamp(forgettingCurve(elapsedDays, card.stability), 0, 1) * 10_000) / 10_000;
}

/**
 * Apply a review rating to a card and return a new immutable card + review metadata.
 */
export function reviewCard(
  card: FsrsCard,
  rating: FsrsRating,
  now: Date | string | number = new Date(),
  configOverride?: Partial<FsrsConfig>
): FsrsReviewResult {
  const cfg = resolveConfig(configOverride);
  const nowMs = toTimestampMs(now);
  const nowIso = new Date(nowMs).toISOString();

  const elapsedMs = card.lastReview ? Math.max(0, nowMs - toTimestampMs(card.lastReview)) : 0;
  const elapsedDays = card.lastReview ? Math.max(0, elapsedMs / MS_PER_DAY) : 0;
  const sameDay = card.lastReview !== null && elapsedDays < 1;
  const retrievabilityBefore = getRetrievability(card, nowMs);

  let nextState: FsrsState;
  let stability: number;
  let difficulty: number;
  let scheduledDays = 0;
  let dueMs = nowMs;
  let lapsed = false;
  let lapses = card.lapses;

  if (card.state === 'new') {
    stability = initStability(rating, cfg.w);
    difficulty = initDifficulty(rating, cfg.w);

    if (rating === Rating.Again) {
      nextState = 'learning';
      dueMs = nowMs + cfg.learningStepsMinutes.again * MS_PER_MINUTE;
    } else if (rating === Rating.Hard) {
      nextState = 'learning';
      dueMs = nowMs + cfg.learningStepsMinutes.hard * MS_PER_MINUTE;
    } else if (rating === Rating.Good) {
      nextState = 'learning';
      dueMs = nowMs + cfg.learningStepsMinutes.good * MS_PER_MINUTE;
    } else {
      nextState = 'review';
      scheduledDays = nextIntervalDays(stability, cfg.requestRetention, cfg.maximumInterval);
      dueMs = nowMs + scheduledDays * MS_PER_DAY;
    }
  } else if (card.state === 'learning' || card.state === 'relearning') {
    difficulty = nextDifficulty(card.difficulty || initDifficulty(rating, cfg.w), rating, cfg.w);
    stability =
      card.stability > 0
        ? sameDay
          ? nextShortTermStability(card.stability, rating, cfg.w)
          : rating === Rating.Again
            ? nextForgetStability(difficulty, card.stability, retrievabilityBefore, cfg.w)
            : nextRecallStability(difficulty, card.stability, retrievabilityBefore, rating, cfg.w)
        : initStability(rating, cfg.w);

    if (rating === Rating.Again) {
      nextState = card.state;
      dueMs = nowMs + cfg.learningStepsMinutes.again * MS_PER_MINUTE;
    } else if (rating === Rating.Hard) {
      nextState = card.state;
      dueMs = nowMs + cfg.learningStepsMinutes.hard * MS_PER_MINUTE;
    } else if (rating === Rating.Good) {
      nextState = 'review';
      scheduledDays = Math.max(1, nextIntervalDays(stability, cfg.requestRetention, cfg.maximumInterval));
      dueMs = nowMs + scheduledDays * MS_PER_DAY;
    } else {
      nextState = 'review';
      const baseDays = nextIntervalDays(stability, cfg.requestRetention, cfg.maximumInterval);
      scheduledDays = clamp(Math.max(baseDays, 4), 1, cfg.maximumInterval);
      dueMs = nowMs + scheduledDays * MS_PER_DAY;
    }
  } else {
    // card.state === 'review'
    difficulty = nextDifficulty(card.difficulty, rating, cfg.w);

    if (rating === Rating.Again) {
      lapsed = true;
      lapses += 1;
      stability = nextForgetStability(difficulty, card.stability, retrievabilityBefore, cfg.w);
      nextState = 'relearning';
      scheduledDays = 0;
      dueMs = nowMs + cfg.relearningStepMinutes * MS_PER_MINUTE;
    } else {
      stability = sameDay
        ? nextShortTermStability(card.stability, rating, cfg.w)
        : nextRecallStability(difficulty, card.stability, retrievabilityBefore, rating, cfg.w);
      nextState = 'review';
      scheduledDays = nextIntervalDays(stability, cfg.requestRetention, cfg.maximumInterval);
      // Enforce monotonic spacing between Hard <= Good < Easy when possible.
      if (rating === Rating.Easy && scheduledDays <= card.scheduledDays) {
        scheduledDays = clamp(card.scheduledDays + 1, 1, cfg.maximumInterval);
      }
      dueMs = nowMs + scheduledDays * MS_PER_DAY;
    }
  }

  const nextCard: FsrsCard = {
    ...card,
    state: nextState,
    stability,
    difficulty,
    elapsedDays: Math.round(elapsedDays * 100) / 100,
    scheduledDays,
    reps: card.reps + 1,
    lapses,
    lastReview: nowIso,
    due: new Date(dueMs).toISOString(),
  };

  return {
    card: nextCard,
    rating,
    retrievabilityBefore,
    lapsed,
    intervalDays: Math.round(((dueMs - nowMs) / MS_PER_DAY) * 10_000) / 10_000,
    intervalLabel: formatInterval(dueMs - nowMs),
  };
}

const RATING_LABELS: Record<FsrsRating, string> = {
  [Rating.Again]: 'Again',
  [Rating.Hard]: 'Hard',
  [Rating.Good]: 'Good',
  [Rating.Easy]: 'Easy',
};

/** Preview the next state, stability, difficulty, and interval for all 4 ratings. */
export function previewIntervals(
  card: FsrsCard,
  now: Date | string | number = new Date(),
  configOverride?: Partial<FsrsConfig>
): Record<FsrsRating, IntervalPreview> {
  const ratings: FsrsRating[] = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy];
  const previews = {} as Record<FsrsRating, IntervalPreview>;

  for (const r of ratings) {
    const res = reviewCard(card, r, now, configOverride);
    previews[r] = {
      rating: r,
      label: RATING_LABELS[r],
      intervalLabel: res.intervalLabel,
      days: res.intervalDays,
      due: res.card.due,
      state: res.card.state,
      stability: res.card.stability,
      difficulty: res.card.difficulty,
    };
  }

  return previews;
}

/**
 * Retrieve due cards (global cross-course by default, or scoped by courseId / jlptLevel).
 *
 * Switching courses in the UI NEVER drops earlier cards — calling `getDueCards(allCards, now)`
 * without `courseId`/`jlptLevel` always surfaces overdue items from every course.
 */
export function getDueCards(
  cards: readonly FsrsCard[],
  now: Date | string | number = new Date(),
  opts: DueCardsOptions = {}
): FsrsCard[] {
  const nowMs = toTimestampMs(now);
  const includeNew = opts.includeNew ?? true;
  const sortBy = opts.sortBy ?? 'due_asc';

  const matching = cards.filter((card) => {
    if (opts.courseId && card.courseId !== opts.courseId) return false;
    if (opts.jlptLevel && card.jlptLevel !== opts.jlptLevel) return false;
    if (opts.targetType && card.targetType !== opts.targetType) return false;
    if (card.state === 'new') return includeNew;
    return toTimestampMs(card.due) <= nowMs;
  });

  const reviewDue: FsrsCard[] = [];
  const newCards: FsrsCard[] = [];

  for (const card of matching) {
    if (card.state === 'new') {
      newCards.push(card);
    } else {
      reviewDue.push(card);
    }
  }

  if (sortBy === 'retrievability_asc') {
    reviewDue.sort((a, b) => getRetrievability(a, nowMs) - getRetrievability(b, nowMs));
  } else if (sortBy === 'lapses_desc') {
    reviewDue.sort((a, b) => b.lapses - a.lapses || toTimestampMs(a.due) - toTimestampMs(b.due));
  } else {
    // Learning/relearning cards come right ahead of long-interval review cards if equally overdue.
    reviewDue.sort((a, b) => {
      const aUrgent = a.state === 'learning' || a.state === 'relearning' ? 0 : 1;
      const bUrgent = b.state === 'learning' || b.state === 'relearning' ? 0 : 1;
      return toTimestampMs(a.due) - toTimestampMs(b.due) || aUrgent - bUrgent;
    });
  }

  const cappedNew = typeof opts.maxNew === 'number' ? newCards.slice(0, Math.max(0, opts.maxNew)) : newCards;
  const combined = [...reviewDue, ...cappedNew];

  if (typeof opts.limit === 'number') {
    return combined.slice(0, Math.max(0, opts.limit));
  }
  return combined;
}
