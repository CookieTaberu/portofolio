/**
 * Dual-Mode Server-Side Learner Persistence Helper.
 *
 * Uses the separate writable SQLite database (`learner.sqlite`) when running
 * on a writable local Node.js filesystem, and returns clean non-fatal fallback
 * responses (`persisted: false, mode: "ephemeral_client"`) on read-only
 * serverless environments (e.g. Vercel) so API routes can delegate durability
 * to client-side IndexedDB/localStorage seamlessly.
 */

import type {
  AssessmentAttemptRow,
  AssessmentResultRow,
  BookmarkRow,
  CourseId,
  FsrsCardState,
  FsrsRating,
  MasteryState,
  MistakeCategory,
  MistakeRecordRow,
  ReadinessBand,
  ReadinessReportRow,
  ReviewCardRow,
  ReviewDirection,
  StudyMode,
  StudySessionRow,
  TargetType,
  UserCourseProgressRow,
  UserLessonProgressRow,
  UserMasteryRow,
  UserPreferencesRow,
  UserRow,
} from "./types";
import {
  DEFAULT_USER_ID,
  getLearnerDb,
  getLearnerDbPath,
  type LearnerPersistenceMode,
} from "./sqlite";

export interface PersistenceResult<T> {
  persisted: boolean;
  mode: LearnerPersistenceMode;
  data: T;
}

export interface LearnerStoreStatus {
  mode: LearnerPersistenceMode;
  writable: boolean;
  dbPath: string | null;
}

export function getLearnerStoreStatus(): LearnerStoreStatus {
  const db = getLearnerDb();
  return db
    ? { mode: "sqlite", writable: true, dbPath: getLearnerDbPath() }
    : { mode: "ephemeral_client", writable: false, dbPath: null };
}

function nowIso(): string {
  return new Date().toISOString();
}

function defaultPrefs(userId: string): UserPreferencesRow {
  return {
    user_id: userId,
    active_course_id: "foundations",
    daily_goal_minutes: 20,
    daily_new_cards_limit: 20,
    daily_review_limit: 100,
    show_furigana: 1,
    show_romaji: 0,
    preferred_gloss_lang: "en",
    study_mode: "guided",
    updated_at: nowIso(),
  };
}

export function ensureLearnerUser(
  userId = DEFAULT_USER_ID,
  displayName = "Learner"
): PersistenceResult<UserRow> {
  const db = getLearnerDb();
  if (!db) {
    const ts = nowIso();
    return {
      persisted: false,
      mode: "ephemeral_client",
      data: { id: userId, display_name: displayName, locale: "en", created_at: ts, updated_at: ts },
    };
  }
  db.prepare(`INSERT OR IGNORE INTO users (id, display_name, locale) VALUES (?, ?, 'en')`).run(
    userId,
    displayName
  );
  db.prepare(`INSERT OR IGNORE INTO user_preferences (user_id) VALUES (?)`).run(userId);
  const row = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as unknown as UserRow;
  return { persisted: true, mode: "sqlite", data: row };
}

export function getUserPreferences(
  userId = DEFAULT_USER_ID
): PersistenceResult<UserPreferencesRow> {
  const db = getLearnerDb();
  if (!db) {
    return { persisted: false, mode: "ephemeral_client", data: defaultPrefs(userId) };
  }
  ensureLearnerUser(userId);
  const row = db
    .prepare(`SELECT * FROM user_preferences WHERE user_id = ?`)
    .get(userId) as unknown as UserPreferencesRow | undefined;
  return { persisted: true, mode: "sqlite", data: row ?? defaultPrefs(userId) };
}

export function updateUserPreferences(
  patch: Partial<
    Pick<
      UserPreferencesRow,
      | "active_course_id"
      | "daily_goal_minutes"
      | "daily_new_cards_limit"
      | "daily_review_limit"
      | "show_furigana"
      | "show_romaji"
      | "preferred_gloss_lang"
      | "study_mode"
    >
  >,
  userId = DEFAULT_USER_ID
): PersistenceResult<UserPreferencesRow> {
  const db = getLearnerDb();
  if (!db) {
    return {
      persisted: false,
      mode: "ephemeral_client",
      data: { ...defaultPrefs(userId), ...patch, updated_at: nowIso() },
    };
  }
  ensureLearnerUser(userId);
  const current = getUserPreferences(userId).data;
  const next: UserPreferencesRow = {
    ...current,
    ...patch,
    user_id: userId,
    updated_at: nowIso(),
  };
  db.prepare(
    `UPDATE user_preferences
     SET active_course_id = ?, daily_goal_minutes = ?, daily_new_cards_limit = ?,
         daily_review_limit = ?, show_furigana = ?, show_romaji = ?,
         preferred_gloss_lang = ?, study_mode = ?, updated_at = ?
     WHERE user_id = ?`
  ).run(
    next.active_course_id,
    next.daily_goal_minutes,
    next.daily_new_cards_limit,
    next.daily_review_limit,
    next.show_furigana,
    next.show_romaji,
    next.preferred_gloss_lang,
    next.study_mode,
    next.updated_at,
    userId
  );
  return { persisted: true, mode: "sqlite", data: next };
}

export function listCourseProgress(
  userId = DEFAULT_USER_ID
): PersistenceResult<UserCourseProgressRow[]> {
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: [] };
  const rows = db
    .prepare(`SELECT * FROM user_course_progress WHERE user_id = ?`)
    .all(userId) as unknown as UserCourseProgressRow[];
  return { persisted: true, mode: "sqlite", data: rows };
}

export function upsertCourseProgress(
  input: {
    courseId: CourseId;
    status: UserCourseProgressRow["status"];
    studyMinutesDelta?: number;
  },
  userId = DEFAULT_USER_ID
): PersistenceResult<UserCourseProgressRow> {
  const ts = nowIso();
  const db = getLearnerDb();
  if (!db) {
    return {
      persisted: false,
      mode: "ephemeral_client",
      data: {
        user_id: userId,
        course_id: input.courseId,
        status: input.status,
        started_at: ts,
        last_studied_at: ts,
        completed_at: input.status === "completed" ? ts : null,
        total_study_minutes: input.studyMinutesDelta ?? 0,
      },
    };
  }
  ensureLearnerUser(userId);
  db.prepare(
    `INSERT INTO user_course_progress (user_id, course_id, status, started_at, last_studied_at, completed_at, total_study_minutes)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, course_id) DO UPDATE SET
       status = excluded.status,
       last_studied_at = excluded.last_studied_at,
       completed_at = COALESCE(excluded.completed_at, user_course_progress.completed_at),
       total_study_minutes = user_course_progress.total_study_minutes + excluded.total_study_minutes`
  ).run(
    userId,
    input.courseId,
    input.status,
    ts,
    ts,
    input.status === "completed" ? ts : null,
    input.studyMinutesDelta ?? 0
  );
  const row = db
    .prepare(`SELECT * FROM user_course_progress WHERE user_id = ? AND course_id = ?`)
    .get(userId, input.courseId) as unknown as UserCourseProgressRow;
  return { persisted: true, mode: "sqlite", data: row };
}

export function listLessonProgress(
  userId = DEFAULT_USER_ID,
  courseId?: CourseId
): PersistenceResult<UserLessonProgressRow[]> {
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: [] };
  const rows = courseId
    ? (db
        .prepare(`SELECT * FROM user_lesson_progress WHERE user_id = ? AND course_id = ?`)
        .all(userId, courseId) as unknown as UserLessonProgressRow[])
    : (db
        .prepare(`SELECT * FROM user_lesson_progress WHERE user_id = ?`)
        .all(userId) as unknown as UserLessonProgressRow[]);
  return { persisted: true, mode: "sqlite", data: rows };
}

export function upsertLessonProgress(
  input: {
    lessonId: string;
    courseId: CourseId;
    status: UserLessonProgressRow["status"];
    scorePct?: number | null;
  },
  userId = DEFAULT_USER_ID
): PersistenceResult<UserLessonProgressRow> {
  const ts = nowIso();
  const db = getLearnerDb();
  if (!db) {
    return {
      persisted: false,
      mode: "ephemeral_client",
      data: {
        user_id: userId,
        lesson_id: input.lessonId,
        course_id: input.courseId,
        status: input.status,
        score_pct: input.scorePct ?? null,
        attempts_count: 1,
        started_at: ts,
        completed_at: input.status === "completed" ? ts : null,
        updated_at: ts,
      },
    };
  }
  ensureLearnerUser(userId);
  db.prepare(
    `INSERT INTO user_lesson_progress (user_id, lesson_id, course_id, status, score_pct, attempts_count, started_at, completed_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)
     ON CONFLICT(user_id, lesson_id) DO UPDATE SET
       status = excluded.status,
       score_pct = COALESCE(excluded.score_pct, user_lesson_progress.score_pct),
       attempts_count = user_lesson_progress.attempts_count + 1,
       completed_at = COALESCE(excluded.completed_at, user_lesson_progress.completed_at),
       updated_at = excluded.updated_at`
  ).run(
    userId,
    input.lessonId,
    input.courseId,
    input.status,
    input.scorePct ?? null,
    ts,
    input.status === "completed" ? ts : null,
    ts
  );
  const row = db
    .prepare(`SELECT * FROM user_lesson_progress WHERE user_id = ? AND lesson_id = ?`)
    .get(userId, input.lessonId) as unknown as UserLessonProgressRow;
  return { persisted: true, mode: "sqlite", data: row };
}

export function listUserMastery(
  userId = DEFAULT_USER_ID,
  opts?: { targetType?: TargetType; state?: MasteryState }
): PersistenceResult<UserMasteryRow[]> {
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: [] };
  const clauses = ["user_id = ?"];
  const params: Array<string> = [userId];
  if (opts?.targetType) {
    clauses.push("target_type = ?");
    params.push(opts.targetType);
  }
  if (opts?.state) {
    clauses.push("state = ?");
    params.push(opts.state);
  }
  const rows = db
    .prepare(`SELECT * FROM user_mastery WHERE ${clauses.join(" AND ")}`)
    .all(...params) as unknown as UserMasteryRow[];
  return { persisted: true, mode: "sqlite", data: rows };
}

export function upsertUserMastery(
  row: Omit<UserMasteryRow, "user_id" | "updated_at">,
  userId = DEFAULT_USER_ID
): PersistenceResult<UserMasteryRow> {
  const ts = nowIso();
  const full: UserMasteryRow = { ...row, user_id: userId, updated_at: ts };
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: full };
  ensureLearnerUser(userId);
  db.prepare(
    `INSERT INTO user_mastery (
       user_id, target_id, target_type, state, exposure_count,
       recognition_correct, recognition_total, recall_correct, recall_total,
       context_correct, context_total, consecutive_correct, consecutive_incorrect,
       fsrs_stability, lapses, last_reviewed_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, target_id) DO UPDATE SET
       state = excluded.state,
       exposure_count = excluded.exposure_count,
       recognition_correct = excluded.recognition_correct,
       recognition_total = excluded.recognition_total,
       recall_correct = excluded.recall_correct,
       recall_total = excluded.recall_total,
       context_correct = excluded.context_correct,
       context_total = excluded.context_total,
       consecutive_correct = excluded.consecutive_correct,
       consecutive_incorrect = excluded.consecutive_incorrect,
       fsrs_stability = excluded.fsrs_stability,
       lapses = excluded.lapses,
       last_reviewed_at = excluded.last_reviewed_at,
       updated_at = excluded.updated_at`
  ).run(
    full.user_id,
    full.target_id,
    full.target_type,
    full.state,
    full.exposure_count,
    full.recognition_correct,
    full.recognition_total,
    full.recall_correct,
    full.recall_total,
    full.context_correct,
    full.context_total,
    full.consecutive_correct,
    full.consecutive_incorrect,
    full.fsrs_stability,
    full.lapses,
    full.last_reviewed_at,
    full.updated_at
  );
  return { persisted: true, mode: "sqlite", data: full };
}

export function getDueReviewCards(
  userId = DEFAULT_USER_ID,
  opts?: { courseId?: CourseId; limit?: number; asOfIso?: string }
): PersistenceResult<ReviewCardRow[]> {
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: [] };
  const asOf = opts?.asOfIso ?? nowIso();
  const limit = opts?.limit ?? 50;
  const rows = opts?.courseId
    ? (db
        .prepare(
          `SELECT * FROM review_cards
           WHERE user_id = ? AND is_suspended = 0 AND course_id = ? AND due <= ?
           ORDER BY due ASC LIMIT ?`
        )
        .all(userId, opts.courseId, asOf, limit) as unknown as ReviewCardRow[])
    : (db
        .prepare(
          `SELECT * FROM review_cards
           WHERE user_id = ? AND is_suspended = 0 AND due <= ?
           ORDER BY due ASC LIMIT ?`
        )
        .all(userId, asOf, limit) as unknown as ReviewCardRow[]);
  return { persisted: true, mode: "sqlite", data: rows };
}

export function upsertReviewCard(
  card: Omit<ReviewCardRow, "user_id" | "created_at">,
  userId = DEFAULT_USER_ID
): PersistenceResult<ReviewCardRow> {
  const full: ReviewCardRow = { ...card, user_id: userId, created_at: nowIso() };
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: full };
  ensureLearnerUser(userId);
  db.prepare(
    `INSERT INTO review_cards (
       id, user_id, target_id, target_type, course_id, direction, state,
       stability, difficulty, elapsed_days, scheduled_days, reps, lapses,
       is_suspended, last_review, due, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, target_id, direction) DO UPDATE SET
       state = excluded.state,
       stability = excluded.stability,
       difficulty = excluded.difficulty,
       elapsed_days = excluded.elapsed_days,
       scheduled_days = excluded.scheduled_days,
       reps = excluded.reps,
       lapses = excluded.lapses,
       is_suspended = excluded.is_suspended,
       last_review = excluded.last_review,
       due = excluded.due`
  ).run(
    full.id,
    full.user_id,
    full.target_id,
    full.target_type,
    full.course_id,
    full.direction,
    full.state,
    full.stability,
    full.difficulty,
    full.elapsed_days,
    full.scheduled_days,
    full.reps,
    full.lapses,
    full.is_suspended,
    full.last_review,
    full.due,
    full.created_at
  );
  const saved = db
    .prepare(`SELECT * FROM review_cards WHERE user_id = ? AND target_id = ? AND direction = ?`)
    .get(userId, full.target_id, full.direction) as unknown as ReviewCardRow;
  return { persisted: true, mode: "sqlite", data: saved };
}

export function recordReviewTransaction(
  input: {
    card: Omit<ReviewCardRow, "user_id" | "created_at">;
    rating: FsrsRating;
    stateBefore: FsrsCardState;
    stabilityBefore: number;
    difficultyBefore: number;
    responseTimeMs?: number | null;
    direction?: ReviewDirection;
  },
  userId = DEFAULT_USER_ID
): PersistenceResult<ReviewCardRow> {
  const db = getLearnerDb();
  if (!db) {
    return {
      persisted: false,
      mode: "ephemeral_client",
      data: { ...input.card, user_id: userId, created_at: nowIso() },
    };
  }
  ensureLearnerUser(userId);
  db.exec("BEGIN");
  try {
    const saved = upsertReviewCard(input.card, userId).data;
    db.prepare(
      `INSERT INTO review_history (
         user_id, card_id, target_id, rating, state_before, state_after,
         stability_before, stability_after, difficulty_before, difficulty_after,
         elapsed_days, scheduled_days, response_time_ms, reviewed_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      userId,
      saved.id,
      saved.target_id,
      input.rating,
      input.stateBefore,
      saved.state,
      input.stabilityBefore,
      saved.stability,
      input.difficultyBefore,
      saved.difficulty,
      saved.elapsed_days,
      saved.scheduled_days,
      input.responseTimeMs ?? null,
      nowIso()
    );
    db.exec("COMMIT");
    return { persisted: true, mode: "sqlite", data: saved };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function listMistakes(
  userId = DEFAULT_USER_ID,
  opts?: { resolved?: boolean; category?: MistakeCategory; limit?: number }
): PersistenceResult<MistakeRecordRow[]> {
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: [] };
  const clauses = ["user_id = ?"];
  const params: Array<string | number> = [userId];
  if (opts?.resolved !== undefined) {
    clauses.push("resolved = ?");
    params.push(opts.resolved ? 1 : 0);
  }
  if (opts?.category) {
    clauses.push("category = ?");
    params.push(opts.category);
  }
  const limit = opts?.limit ?? 100;
  params.push(limit);
  const rows = db
    .prepare(
      `SELECT * FROM mistake_records WHERE ${clauses.join(" AND ")} ORDER BY last_seen_at DESC LIMIT ?`
    )
    .all(...params) as unknown as MistakeRecordRow[];
  return { persisted: true, mode: "sqlite", data: rows };
}

export function recordMistake(
  input: Omit<MistakeRecordRow, "user_id" | "occurrence_count" | "resolved" | "first_seen_at" | "last_seen_at">,
  userId = DEFAULT_USER_ID
): PersistenceResult<MistakeRecordRow> {
  const ts = nowIso();
  const full: MistakeRecordRow = {
    ...input,
    user_id: userId,
    occurrence_count: 1,
    resolved: 0,
    first_seen_at: ts,
    last_seen_at: ts,
  };
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: full };
  ensureLearnerUser(userId);
  db.prepare(
    `INSERT INTO mistake_records (
       id, user_id, target_id, target_type, question_id, exercise_type,
       course_id, category, user_response, expected_response, hint_shown,
       occurrence_count, resolved, first_seen_at, last_seen_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       occurrence_count = mistake_records.occurrence_count + 1,
       resolved = 0,
       user_response = excluded.user_response,
       last_seen_at = excluded.last_seen_at`
  ).run(
    full.id,
    full.user_id,
    full.target_id,
    full.target_type,
    full.question_id,
    full.exercise_type,
    full.course_id,
    full.category,
    full.user_response,
    full.expected_response,
    full.hint_shown,
    ts,
    ts
  );
  const row = db
    .prepare(`SELECT * FROM mistake_records WHERE id = ?`)
    .get(full.id) as unknown as MistakeRecordRow;
  return { persisted: true, mode: "sqlite", data: row };
}

export function resolveMistake(
  mistakeId: string,
  userId = DEFAULT_USER_ID
): PersistenceResult<boolean> {
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: true };
  db.prepare(`UPDATE mistake_records SET resolved = 1, last_seen_at = ? WHERE id = ? AND user_id = ?`).run(
    nowIso(),
    mistakeId,
    userId
  );
  return { persisted: true, mode: "sqlite", data: true };
}

export function listBookmarks(userId = DEFAULT_USER_ID): PersistenceResult<BookmarkRow[]> {
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: [] };
  const rows = db
    .prepare(`SELECT * FROM bookmarks WHERE user_id = ? ORDER BY created_at DESC`)
    .all(userId) as unknown as BookmarkRow[];
  return { persisted: true, mode: "sqlite", data: rows };
}

export function toggleBookmark(
  entityType: BookmarkRow["entity_type"],
  entityId: string,
  note: string | null = null,
  userId = DEFAULT_USER_ID
): PersistenceResult<{ bookmarked: boolean }> {
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: { bookmarked: true } };
  ensureLearnerUser(userId);
  const existing = db
    .prepare(`SELECT id FROM bookmarks WHERE user_id = ? AND entity_type = ? AND entity_id = ?`)
    .get(userId, entityType, entityId) as { id: number } | undefined;
  if (existing) {
    db.prepare(`DELETE FROM bookmarks WHERE id = ?`).run(existing.id);
    return { persisted: true, mode: "sqlite", data: { bookmarked: false } };
  }
  db.prepare(`INSERT INTO bookmarks (user_id, entity_type, entity_id, note) VALUES (?, ?, ?, ?)`).run(
    userId,
    entityType,
    entityId,
    note
  );
  return { persisted: true, mode: "sqlite", data: { bookmarked: true } };
}

export function recordStudySession(
  input: {
    id: string;
    courseId: CourseId | null;
    studyMode: StudyMode;
    startedAt: string;
    endedAt?: string | null;
    durationSeconds: number;
    itemsReviewed: number;
    itemsCorrect: number;
    summaryJson?: string | null;
  },
  userId = DEFAULT_USER_ID
): PersistenceResult<StudySessionRow> {
  const row: StudySessionRow = {
    id: input.id,
    user_id: userId,
    course_id: input.courseId,
    study_mode: input.studyMode,
    started_at: input.startedAt,
    ended_at: input.endedAt ?? nowIso(),
    duration_seconds: input.durationSeconds,
    items_reviewed: input.itemsReviewed,
    items_correct: input.itemsCorrect,
    summary_json: input.summaryJson ?? null,
  };
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: row };
  ensureLearnerUser(userId);
  db.prepare(
    `INSERT OR REPLACE INTO study_sessions (
       id, user_id, course_id, study_mode, started_at, ended_at,
       duration_seconds, items_reviewed, items_correct, summary_json
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    row.id,
    row.user_id,
    row.course_id,
    row.study_mode,
    row.started_at,
    row.ended_at,
    row.duration_seconds,
    row.items_reviewed,
    row.items_correct,
    row.summary_json
  );
  return { persisted: true, mode: "sqlite", data: row };
}

export function createAssessmentAttempt(
  input: {
    id: string;
    assessmentId: string;
    courseId: CourseId;
  },
  userId = DEFAULT_USER_ID
): PersistenceResult<AssessmentAttemptRow> {
  const row: AssessmentAttemptRow = {
    id: input.id,
    user_id: userId,
    assessment_id: input.assessmentId,
    course_id: input.courseId,
    status: "in_progress",
    started_at: nowIso(),
    submitted_at: null,
    elapsed_seconds: 0,
    current_section_number: 1,
  };
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: row };
  ensureLearnerUser(userId);
  db.prepare(
    `INSERT INTO assessment_attempts (
       id, user_id, assessment_id, course_id, status, started_at, submitted_at, elapsed_seconds, current_section_number
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    row.id,
    row.user_id,
    row.assessment_id,
    row.course_id,
    row.status,
    row.started_at,
    row.submitted_at,
    row.elapsed_seconds,
    row.current_section_number
  );
  return { persisted: true, mode: "sqlite", data: row };
}

export function saveAssessmentResult(
  input: {
    attemptId: string;
    assessmentId: string;
    totalCorrect: number;
    totalQuestions: number;
    accuracyPct: number;
    sectionScoresJson: string;
    weakTargetsJson: string;
    readinessBand: ReadinessBand;
    disclaimer: string;
    elapsedSeconds?: number;
  },
  userId = DEFAULT_USER_ID
): PersistenceResult<AssessmentResultRow> {
  const ts = nowIso();
  const row: AssessmentResultRow = {
    attempt_id: input.attemptId,
    user_id: userId,
    assessment_id: input.assessmentId,
    total_correct: input.totalCorrect,
    total_questions: input.totalQuestions,
    accuracy_pct: input.accuracyPct,
    section_scores_json: input.sectionScoresJson,
    weak_targets_json: input.weakTargetsJson,
    readiness_band: input.readinessBand,
    disclaimer: input.disclaimer,
    computed_at: ts,
  };
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: row };
  ensureLearnerUser(userId);
  db.exec("BEGIN");
  try {
    db.prepare(
      `UPDATE assessment_attempts SET status = 'submitted', submitted_at = ?, elapsed_seconds = COALESCE(?, elapsed_seconds) WHERE id = ? AND user_id = ?`
    ).run(ts, input.elapsedSeconds ?? null, input.attemptId, userId);
    db.prepare(
      `INSERT OR REPLACE INTO assessment_results (
         attempt_id, user_id, assessment_id, total_correct, total_questions,
         accuracy_pct, section_scores_json, weak_targets_json, readiness_band, disclaimer, computed_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      row.attempt_id,
      row.user_id,
      row.assessment_id,
      row.total_correct,
      row.total_questions,
      row.accuracy_pct,
      row.section_scores_json,
      row.weak_targets_json,
      row.readiness_band,
      row.disclaimer,
      row.computed_at
    );
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  return { persisted: true, mode: "sqlite", data: row };
}

export function listAssessmentResults(
  userId = DEFAULT_USER_ID,
  assessmentId?: string
): PersistenceResult<AssessmentResultRow[]> {
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: [] };
  const rows = assessmentId
    ? (db
        .prepare(
          `SELECT * FROM assessment_results WHERE user_id = ? AND assessment_id = ? ORDER BY computed_at DESC`
        )
        .all(userId, assessmentId) as unknown as AssessmentResultRow[])
    : (db
        .prepare(`SELECT * FROM assessment_results WHERE user_id = ? ORDER BY computed_at DESC`)
        .all(userId) as unknown as AssessmentResultRow[]);
  return { persisted: true, mode: "sqlite", data: rows };
}

export function saveReadinessReport(
  report: Omit<ReadinessReportRow, "user_id" | "generated_at">,
  userId = DEFAULT_USER_ID
): PersistenceResult<ReadinessReportRow> {
  const full: ReadinessReportRow = { ...report, user_id: userId, generated_at: nowIso() };
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: full };
  ensureLearnerUser(userId);
  db.prepare(
    `INSERT OR REPLACE INTO readiness_reports (
       id, user_id, course_id, coverage_pct, mastered_pct, retention_pct,
       recent_mock_accuracy_pct, weak_areas_json, recommendations_json, disclaimer, generated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    full.id,
    full.user_id,
    full.course_id,
    full.coverage_pct,
    full.mastered_pct,
    full.retention_pct,
    full.recent_mock_accuracy_pct,
    full.weak_areas_json,
    full.recommendations_json,
    full.disclaimer,
    full.generated_at
  );
  return { persisted: true, mode: "sqlite", data: full };
}

export function getLatestReadinessReport(
  courseId: CourseId,
  userId = DEFAULT_USER_ID
): PersistenceResult<ReadinessReportRow | null> {
  const db = getLearnerDb();
  if (!db) return { persisted: false, mode: "ephemeral_client", data: null };
  const row = db
    .prepare(
      `SELECT * FROM readiness_reports WHERE user_id = ? AND course_id = ? ORDER BY generated_at DESC LIMIT 1`
    )
    .get(userId, courseId) as unknown as ReadinessReportRow | undefined;
  return { persisted: true, mode: "sqlite", data: row ?? null };
}
