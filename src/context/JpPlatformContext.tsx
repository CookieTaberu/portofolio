"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { hasJpPrefix } from "@/lib/jp/routing";
import {
  buildRecommendations,
  classifyMistakeCategory,
  createInitialCard,
  createInitialMasteryRecord,
  getDueCards,
  groupMistakes,
  normalizeMistakeText,
  Rating,
  reviewCard,
  updateMasteryRecord,
  type ExerciseType,
  type FsrsCard,
  type FsrsCourseId,
  type FsrsJlptLevel,
  type FsrsRating,
  type MasteryDimension,
  type MasteryRecord,
  type MistakeCategory,
  type Recommendation,
} from "@/lib/jp/engine";
import type { CourseId, JlptLevel, ReadinessBand, StudyMode, TargetType } from "@/lib/jp/db/types";

// ---------------------------------------------------------------------------
// Public Types
// ---------------------------------------------------------------------------

export type PlatformTheme = "night" | "day";
export type ReadingFontSize = "sm" | "md" | "lg" | "xl";
export type GlossLanguage = "en" | "id" | "both";

export interface LearnerPreferences {
  activeCourse: CourseId;
  showFurigana: boolean;
  showRomaji: boolean;
  readingFontSize: ReadingFontSize;
  theme: PlatformTheme;
  dailyGoal: number;
  preferredGlossLang: GlossLanguage;
}

export interface MistakeRecord {
  id: string;
  targetId?: string;
  targetType?: TargetType;
  courseId?: CourseId;
  exerciseType?: ExerciseType;
  category: MistakeCategory;
  userAnswer: string;
  expectedAnswer: string;
  prompt?: string;
  mismatchHint?: string;
  tags?: string[];
  occurrenceCount: number;
  resolved: boolean;
  timestamp: string;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface BookmarkItem {
  id: string;
  entityType: TargetType | "lesson";
  entityId: string;
  label: string;
  reading?: string;
  gloss?: string;
  courseId?: CourseId;
  note?: string;
  createdAt: string;
}

export interface ExamSectionScore {
  sectionId: string;
  title: string;
  correct: number;
  total: number;
  accuracyPct: number;
}

export interface ExamAttemptSummary {
  id: string;
  assessmentId: string;
  courseId: CourseId;
  title: string;
  totalCorrect: number;
  totalQuestions: number;
  accuracyPct: number;
  readinessBand: ReadinessBand;
  elapsedSeconds: number;
  sectionScores: ExamSectionScore[];
  completedAt: string;
}

export interface StudySessionSummary {
  id: string;
  dateKey: string;
  courseId: CourseId;
  studyMode: StudyMode;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  itemsReviewed: number;
  itemsCorrect: number;
}

export interface LessonTargetInput {
  targetId: string;
  targetType?: TargetType;
  courseId?: CourseId;
  jlptLevel?: JlptLevel | null;
  direction?: string;
}

export interface ExerciseAttemptInput {
  targetId?: string;
  targetType?: TargetType;
  courseId?: CourseId;
  jlptLevel?: JlptLevel | null;
  exerciseType?: ExerciseType;
  dimension?: MasteryDimension;
  correct: boolean;
  userAnswer?: string;
  expectedAnswer?: string;
  prompt?: string;
  mismatchHint?: string;
  tags?: string[];
  durationSeconds?: number;
}

export interface ToggleBookmarkInput {
  entityType: TargetType | "lesson";
  entityId: string;
  label: string;
  reading?: string;
  gloss?: string;
  courseId?: CourseId;
  note?: string;
}

export interface RecordExamResultInput {
  assessmentId: string;
  courseId: CourseId;
  title: string;
  totalCorrect: number;
  totalQuestions: number;
  elapsedSeconds: number;
  sectionScores: ExamSectionScore[];
  readinessBand?: ReadinessBand;
}

export interface LearnerBackupPayload {
  schemaVersion: "2.0.0";
  exportedAt: string;
  preferences: LearnerPreferences;
  masteryMap: Record<string, MasteryRecord>;
  reviewCards: Record<string, FsrsCard>;
  completedLessons: string[];
  mistakes: MistakeRecord[];
  bookmarks: BookmarkItem[];
  examHistory: ExamAttemptSummary[];
  studySessions: StudySessionSummary[];
}

export interface ImportBackupResult {
  ok: boolean;
  error?: string;
  stats?: {
    mastery: number;
    cards: number;
    lessons: number;
    mistakes: number;
    bookmarks: number;
    exams: number;
  };
}

export type SyncStatus = "local-only" | "synced" | "syncing" | "offline";

export interface JpPlatformContextValue {
  // Hydration & routing
  hydrated: boolean;
  basePath: string;
  jpHref: (path: string) => string;
  syncStatus: SyncStatus;

  // Preferences
  activeCourse: CourseId;
  showFurigana: boolean;
  showRomaji: boolean;
  readingFontSize: ReadingFontSize;
  theme: PlatformTheme;
  dailyGoal: number;
  preferredGlossLang: GlossLanguage;

  // Preference mutators
  setActiveCourse: (courseId: CourseId) => void;
  setShowFurigana: (value: boolean) => void;
  toggleFurigana: () => void;
  setShowRomaji: (value: boolean) => void;
  toggleRomaji: () => void;
  setReadingFontSize: (size: ReadingFontSize) => void;
  setTheme: (theme: PlatformTheme) => void;
  toggleTheme: () => void;
  setDailyGoal: (goal: number) => void;
  setPreferredGlossLang: (lang: GlossLanguage) => void;

  // Learner state
  masteryMap: Record<string, MasteryRecord>;
  reviewCards: Record<string, FsrsCard>;
  completedLessons: string[];
  mistakes: MistakeRecord[];
  bookmarks: BookmarkItem[];
  examHistory: ExamAttemptSummary[];
  studySessions: StudySessionSummary[];

  // Derived helpers
  getDueCount: (courseId?: CourseId, options?: { includeNew?: boolean }) => number;
  getDueQueue: (courseId?: CourseId, options?: { includeNew?: boolean; limit?: number }) => FsrsCard[];
  getUnresolvedMistakeCount: (courseId?: CourseId) => number;
  isLessonCompleted: (lessonId: string) => boolean;
  isBookmarked: (entityType: TargetType | "lesson", entityId: string) => boolean;
  getTodayReviewedCount: () => number;
  getRecommendations: (nextLesson?: { lessonId: string; title: string; courseId?: string }) => Recommendation[];

  // Learning actions
  recordLessonComplete: (
    lessonId: string,
    targets?: ReadonlyArray<string | LessonTargetInput>,
    courseId?: CourseId
  ) => void;
  recordExerciseAttempt: (input: ExerciseAttemptInput) => void;
  submitFsrsReview: (
    cardId: string,
    rating: FsrsRating,
    meta?: Pick<FsrsCard, "targetId" | "targetType" | "courseId" | "jlptLevel" | "direction">
  ) => FsrsCard;
  ensureReviewCard: (
    cardId: string,
    meta?: Pick<FsrsCard, "targetId" | "targetType" | "courseId" | "jlptLevel" | "direction">
  ) => FsrsCard;
  toggleBookmark: (item: ToggleBookmarkInput) => void;
  recordExamResult: (result: RecordExamResultInput) => ExamAttemptSummary;
  resolveMistake: (mistakeId: string, resolved?: boolean) => void;
  deleteMistake: (mistakeId: string) => void;

  // Backup & restore
  exportBackupJson: () => string;
  importBackupJson: (raw: string, mode?: "merge" | "replace") => ImportBackupResult;
  resetAllLearnerData: () => void;
}

// ---------------------------------------------------------------------------
// Storage Keys & Defaults
// ---------------------------------------------------------------------------

const STORAGE_KEYS = {
  preferences: "jp_platform_v2_preferences",
  masteryMap: "jp_platform_v2_mastery",
  reviewCards: "jp_platform_v2_review_cards",
  completedLessons: "jp_platform_v2_completed_lessons",
  mistakes: "jp_platform_v2_mistakes",
  bookmarks: "jp_platform_v2_bookmarks",
  examHistory: "jp_platform_v2_exam_history",
  studySessions: "jp_platform_v2_study_sessions",
} as const;

const DEFAULT_PREFERENCES: LearnerPreferences = {
  activeCourse: "foundations",
  showFurigana: true,
  showRomaji: false,
  readingFontSize: "md",
  theme: "night",
  dailyGoal: 20,
  preferredGlossLang: "en",
};

const VALID_COURSES: ReadonlySet<string> = new Set([
  "foundations",
  "n5",
  "n4",
  "n3",
  "n2",
  "n1",
]);

const VALID_FONT_SIZES: ReadonlySet<string> = new Set(["sm", "md", "lg", "xl"]);

function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function courseToJlpt(courseId?: CourseId): FsrsJlptLevel | null {
  if (!courseId || courseId === "foundations") return null;
  return courseId.toUpperCase() as FsrsJlptLevel;
}

function computeReadinessBand(accuracyPct: number): ReadinessBand {
  if (accuracyPct >= 80) return "solid_text_practice";
  if (accuracyPct >= 65) return "approaching_ready";
  if (accuracyPct >= 45) return "developing";
  return "needs_foundation";
}

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota exceeded or restricted browsing context — keep running in memory.
  }
}

function normalizePreferences(input: unknown): LearnerPreferences {
  if (!input || typeof input !== "object") return DEFAULT_PREFERENCES;
  const obj = input as Partial<LearnerPreferences>;
  return {
    activeCourse:
      typeof obj.activeCourse === "string" && VALID_COURSES.has(obj.activeCourse)
        ? (obj.activeCourse as CourseId)
        : DEFAULT_PREFERENCES.activeCourse,
    showFurigana:
      typeof obj.showFurigana === "boolean"
        ? obj.showFurigana
        : DEFAULT_PREFERENCES.showFurigana,
    showRomaji:
      typeof obj.showRomaji === "boolean"
        ? obj.showRomaji
        : DEFAULT_PREFERENCES.showRomaji,
    readingFontSize:
      typeof obj.readingFontSize === "string" && VALID_FONT_SIZES.has(obj.readingFontSize)
        ? (obj.readingFontSize as ReadingFontSize)
        : DEFAULT_PREFERENCES.readingFontSize,
    theme: obj.theme === "day" || obj.theme === "night" ? obj.theme : DEFAULT_PREFERENCES.theme,
    dailyGoal:
      typeof obj.dailyGoal === "number" && Number.isFinite(obj.dailyGoal)
        ? Math.min(200, Math.max(5, Math.round(obj.dailyGoal)))
        : DEFAULT_PREFERENCES.dailyGoal,
    preferredGlossLang:
      obj.preferredGlossLang === "en" ||
      obj.preferredGlossLang === "id" ||
      obj.preferredGlossLang === "both"
        ? obj.preferredGlossLang
        : DEFAULT_PREFERENCES.preferredGlossLang,
  };
}

function sanitizeRecordMap<T extends Record<string, unknown>>(raw: unknown): T {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {} as T;
  return raw as T;
}

function sanitizeArray<T>(raw: unknown): T[] {
  return Array.isArray(raw) ? (raw as T[]) : [];
}

function useStudyBasePath() {
  // Static HTML sees the internal rewrite. Only a visible /jp on a preview
  // or local host should add that prefix to links after hydration.
  const pathname = usePathname();
  const [basePath, setBasePath] = useState("");
  useEffect(() => {
    setBasePath(hasJpPrefix(window.location.pathname) ? "/jp" : "");
  }, [pathname]);
  return basePath;
}

function joinJpHref(basePath: string, path: string): string {
  if (!path) return basePath || "/";
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("#")) {
    return path;
  }
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (!basePath) return normalized;
  if (normalized === "/") return basePath;
  if (normalized === basePath || normalized.startsWith(`${basePath}/`)) return normalized;
  return `${basePath}${normalized}`;
}

function mergeMasteryRecords(
  local: Record<string, MasteryRecord>,
  incoming: Record<string, MasteryRecord>
): Record<string, MasteryRecord> {
  const merged: Record<string, MasteryRecord> = { ...local };
  for (const [id, rec] of Object.entries(incoming)) {
    const existing = merged[id];
    if (!existing) {
      merged[id] = rec;
      continue;
    }
    const existingTime = existing.lastReviewedAt ?? "";
    const incomingTime = rec.lastReviewedAt ?? "";
    if (incomingTime > existingTime) {
      merged[id] = rec;
    } else if (incomingTime === existingTime && rec.exposureCount > existing.exposureCount) {
      merged[id] = rec;
    }
  }
  return merged;
}

function mergeReviewCards(
  local: Record<string, FsrsCard>,
  incoming: Record<string, FsrsCard>
): Record<string, FsrsCard> {
  const merged: Record<string, FsrsCard> = { ...local };
  for (const [id, card] of Object.entries(incoming)) {
    const existing = merged[id];
    if (!existing) {
      merged[id] = card;
      continue;
    }
    const existingTime = existing.lastReview ?? "";
    const incomingTime = card.lastReview ?? "";
    if (incomingTime > existingTime || (incomingTime === existingTime && card.reps > existing.reps)) {
      merged[id] = card;
    }
  }
  return merged;
}

function upsertTodaySession(
  sessions: StudySessionSummary[],
  courseId: CourseId,
  studyMode: StudyMode,
  deltaItems: number,
  deltaCorrect: number,
  deltaSeconds: number
): StudySessionSummary[] {
  const nowIso = new Date().toISOString();
  const dateKey = getLocalDateKey();
  const existingIdx = sessions.findIndex(
    (s) => s.dateKey === dateKey && s.courseId === courseId && s.studyMode === studyMode
  );
  if (existingIdx >= 0) {
    const current = sessions[existingIdx];
    const next = sessions.slice();
    next[existingIdx] = {
      ...current,
      endedAt: nowIso,
      durationSeconds: current.durationSeconds + Math.max(0, deltaSeconds),
      itemsReviewed: current.itemsReviewed + Math.max(0, deltaItems),
      itemsCorrect: current.itemsCorrect + Math.max(0, deltaCorrect),
    };
    return next;
  }
  const created: StudySessionSummary = {
    id: makeId("session"),
    dateKey,
    courseId,
    studyMode,
    startedAt: nowIso,
    endedAt: nowIso,
    durationSeconds: Math.max(0, deltaSeconds),
    itemsReviewed: Math.max(0, deltaItems),
    itemsCorrect: Math.max(0, deltaCorrect),
  };
  return [created, ...sessions].slice(0, 180);
}

// ---------------------------------------------------------------------------
// Context Creation
// ---------------------------------------------------------------------------

const JpPlatformContext = createContext<JpPlatformContextValue | null>(null);

export function JpPlatformProvider({
  children,
  initialCourse,
}: {
  children: ReactNode;
  initialCourse?: CourseId;
}) {
  const basePath = useStudyBasePath();

  const jpHref = useCallback(
    (path: string) => joinJpHref(basePath, path),
    [basePath]
  );

  const [hydrated, setHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("local-only");

  const [preferences, setPreferences] = useState<LearnerPreferences>(() => ({
    ...DEFAULT_PREFERENCES,
    activeCourse: initialCourse ?? DEFAULT_PREFERENCES.activeCourse,
  }));
  const [masteryMap, setMasteryMap] = useState<Record<string, MasteryRecord>>({});
  const [reviewCards, setReviewCards] = useState<Record<string, FsrsCard>>({});
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState<MistakeRecord[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [examHistory, setExamHistory] = useState<ExamAttemptSummary[]>([]);
  const [studySessions, setStudySessions] = useState<StudySessionSummary[]>([]);

  const serverWritableRef = useRef<boolean>(false);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Build snapshot helper
  const buildBackupPayload = useCallback(
    (overrides?: Partial<Omit<LearnerBackupPayload, "schemaVersion" | "exportedAt">>): LearnerBackupPayload => ({
      schemaVersion: "2.0.0",
      exportedAt: new Date().toISOString(),
      preferences: overrides?.preferences ?? preferences,
      masteryMap: overrides?.masteryMap ?? masteryMap,
      reviewCards: overrides?.reviewCards ?? reviewCards,
      completedLessons: overrides?.completedLessons ?? completedLessons,
      mistakes: overrides?.mistakes ?? mistakes,
      bookmarks: overrides?.bookmarks ?? bookmarks,
      examHistory: overrides?.examHistory ?? examHistory,
      studySessions: overrides?.studySessions ?? studySessions,
    }),
    [preferences, masteryMap, reviewCards, completedLessons, mistakes, bookmarks, examHistory, studySessions]
  );

  // 1. Hydrate from localStorage immediately on mount
  useEffect(() => {
    let localPrefs = DEFAULT_PREFERENCES;
    let localMastery: Record<string, MasteryRecord> = {};
    let localCards: Record<string, FsrsCard> = {};
    let localLessons: string[] = [];
    let localMistakes: MistakeRecord[] = [];
    let localBookmarks: BookmarkItem[] = [];
    let localExams: ExamAttemptSummary[] = [];
    let localSessions: StudySessionSummary[] = [];

    try {
      localPrefs = normalizePreferences(
        safeParseJson(window.localStorage.getItem(STORAGE_KEYS.preferences), DEFAULT_PREFERENCES)
      );
      if (initialCourse && VALID_COURSES.has(initialCourse)) {
        localPrefs = { ...localPrefs, activeCourse: initialCourse };
      }
      localMastery = sanitizeRecordMap<Record<string, MasteryRecord>>(
        safeParseJson(window.localStorage.getItem(STORAGE_KEYS.masteryMap), {})
      );
      localCards = sanitizeRecordMap<Record<string, FsrsCard>>(
        safeParseJson(window.localStorage.getItem(STORAGE_KEYS.reviewCards), {})
      );
      localLessons = sanitizeArray<string>(
        safeParseJson(window.localStorage.getItem(STORAGE_KEYS.completedLessons), [])
      ).filter((id): id is string => typeof id === "string");
      localMistakes = sanitizeArray<MistakeRecord>(
        safeParseJson(window.localStorage.getItem(STORAGE_KEYS.mistakes), [])
      );
      localBookmarks = sanitizeArray<BookmarkItem>(
        safeParseJson(window.localStorage.getItem(STORAGE_KEYS.bookmarks), [])
      );
      localExams = sanitizeArray<ExamAttemptSummary>(
        safeParseJson(window.localStorage.getItem(STORAGE_KEYS.examHistory), [])
      );
      localSessions = sanitizeArray<StudySessionSummary>(
        safeParseJson(window.localStorage.getItem(STORAGE_KEYS.studySessions), [])
      );
    } catch {
      // localStorage blocked or unavailable
    }

    setPreferences(localPrefs);
    setMasteryMap(localMastery);
    setReviewCards(localCards);
    setCompletedLessons(localLessons);
    setMistakes(localMistakes);
    setBookmarks(localBookmarks);
    setExamHistory(localExams);
    setStudySessions(localSessions);
    setHydrated(true);

    // 2. Opportunistically sync with /api/jp/learner (silently tolerates client-only mode)
    let cancelled = false;
    fetch("/api/jp/learner", { method: "GET", cache: "no-store" })
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          persistence?: string;
          snapshot?: Partial<LearnerBackupPayload>;
          preferences?: unknown;
          masteryMap?: unknown;
          reviewCards?: unknown;
          completedLessons?: unknown;
          mistakes?: unknown;
          bookmarks?: unknown;
          examHistory?: unknown;
          studySessions?: unknown;
        };
        if (cancelled) return;
        if (data.persistence === "client-only") {
          serverWritableRef.current = false;
          setSyncStatus("local-only");
          return;
        }
        serverWritableRef.current = true;
        setSyncStatus("synced");

        const snap = data.snapshot ?? data;
        if (snap.masteryMap && typeof snap.masteryMap === "object") {
          setMasteryMap((prev) =>
            mergeMasteryRecords(prev, sanitizeRecordMap<Record<string, MasteryRecord>>(snap.masteryMap))
          );
        }
        if (snap.reviewCards && typeof snap.reviewCards === "object") {
          setReviewCards((prev) =>
            mergeReviewCards(prev, sanitizeRecordMap<Record<string, FsrsCard>>(snap.reviewCards))
          );
        }
        if (Array.isArray(snap.completedLessons)) {
          const remoteLessons = snap.completedLessons.filter((v): v is string => typeof v === "string");
          setCompletedLessons((prev) => Array.from(new Set([...prev, ...remoteLessons])));
        }
        if (Array.isArray(snap.bookmarks)) {
          setBookmarks((prev) => {
            const byKey = new Map<string, BookmarkItem>();
            for (const b of prev) byKey.set(`${b.entityType}:${b.entityId}`, b);
            for (const b of snap.bookmarks as BookmarkItem[]) {
              if (b && b.entityType && b.entityId && !byKey.has(`${b.entityType}:${b.entityId}`)) {
                byKey.set(`${b.entityType}:${b.entityId}`, b);
              }
            }
            return Array.from(byKey.values());
          });
        }
        if (Array.isArray(snap.mistakes)) {
          setMistakes((prev) => {
            const byId = new Map<string, MistakeRecord>();
            for (const m of prev) byId.set(m.id, m);
            for (const m of snap.mistakes as MistakeRecord[]) {
              if (m && m.id && !byId.has(m.id)) byId.set(m.id, m);
            }
            return Array.from(byId.values());
          });
        }
        if (Array.isArray(snap.examHistory)) {
          setExamHistory((prev) => {
            const byId = new Map<string, ExamAttemptSummary>();
            for (const e of prev) byId.set(e.id, e);
            for (const e of snap.examHistory as ExamAttemptSummary[]) {
              if (e && e.id && !byId.has(e.id)) byId.set(e.id, e);
            }
            return Array.from(byId.values()).sort((a, b) =>
              b.completedAt.localeCompare(a.completedAt)
            );
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          serverWritableRef.current = false;
          setSyncStatus("local-only");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialCourse]);

  // Keep localStorage mirrored cleanly whenever hydrated state updates
  useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(STORAGE_KEYS.preferences, preferences);
  }, [preferences, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(STORAGE_KEYS.masteryMap, masteryMap);
  }, [masteryMap, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(STORAGE_KEYS.reviewCards, reviewCards);
  }, [reviewCards, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(STORAGE_KEYS.completedLessons, completedLessons);
  }, [completedLessons, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(STORAGE_KEYS.mistakes, mistakes);
  }, [mistakes, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(STORAGE_KEYS.bookmarks, bookmarks);
  }, [bookmarks, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(STORAGE_KEYS.examHistory, examHistory);
  }, [examHistory, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(STORAGE_KEYS.studySessions, studySessions);
  }, [studySessions, hydrated]);

  // Debounced optional sync to /api/jp/learner when server persistence is active
  useEffect(() => {
    if (!hydrated || !serverWritableRef.current) return;
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);

    syncTimerRef.current = setTimeout(() => {
      setSyncStatus("syncing");
      fetch("/api/jp/learner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildBackupPayload()),
      })
        .then(async (res) => {
          if (!res.ok) {
            setSyncStatus("offline");
            return;
          }
          const data = (await res.json()) as { persistence?: string };
          if (data.persistence === "client-only") {
            serverWritableRef.current = false;
            setSyncStatus("local-only");
          } else {
            setSyncStatus("synced");
          }
        })
        .catch(() => {
          setSyncStatus("offline");
        });
    }, 900);

    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [
    hydrated,
    preferences,
    masteryMap,
    reviewCards,
    completedLessons,
    mistakes,
    bookmarks,
    examHistory,
    studySessions,
    buildBackupPayload,
  ]);

  // -------------------------------------------------------------------------
  // Preference Mutators (NEVER clear mastery/FSRS history!)
  // -------------------------------------------------------------------------

  const setActiveCourse = useCallback((courseId: CourseId) => {
    if (!VALID_COURSES.has(courseId)) return;
    setPreferences((prev) => (prev.activeCourse === courseId ? prev : { ...prev, activeCourse: courseId }));
  }, []);

  const setShowFurigana = useCallback((value: boolean) => {
    setPreferences((prev) => ({ ...prev, showFurigana: value }));
  }, []);

  const toggleFurigana = useCallback(() => {
    setPreferences((prev) => ({ ...prev, showFurigana: !prev.showFurigana }));
  }, []);

  const setShowRomaji = useCallback((value: boolean) => {
    setPreferences((prev) => ({ ...prev, showRomaji: value }));
  }, []);

  const toggleRomaji = useCallback(() => {
    setPreferences((prev) => ({ ...prev, showRomaji: !prev.showRomaji }));
  }, []);

  const setReadingFontSize = useCallback((readingFontSize: ReadingFontSize) => {
    setPreferences((prev) => ({ ...prev, readingFontSize }));
  }, []);

  const setTheme = useCallback((theme: PlatformTheme) => {
    setPreferences((prev) => ({ ...prev, theme }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPreferences((prev) => ({ ...prev, theme: prev.theme === "night" ? "day" : "night" }));
  }, []);

  const setDailyGoal = useCallback((goal: number) => {
    const safe = Math.min(200, Math.max(5, Math.round(goal)));
    setPreferences((prev) => ({ ...prev, dailyGoal: safe }));
  }, []);

  const setPreferredGlossLang = useCallback((preferredGlossLang: GlossLanguage) => {
    setPreferences((prev) => ({ ...prev, preferredGlossLang }));
  }, []);

  // -------------------------------------------------------------------------
  // Derived Helpers
  // -------------------------------------------------------------------------

  const getDueQueue = useCallback(
    (courseId?: CourseId, options?: { includeNew?: boolean; limit?: number }) => {
      const cards = Object.values(reviewCards);
      return getDueCards(cards, new Date(), {
        courseId: courseId as FsrsCourseId | undefined,
        includeNew: options?.includeNew ?? false,
        limit: options?.limit,
      });
    },
    [reviewCards]
  );

  const getDueCount = useCallback(
    (courseId?: CourseId, options?: { includeNew?: boolean }) => {
      return getDueQueue(courseId, options).length;
    },
    [getDueQueue]
  );

  const getUnresolvedMistakeCount = useCallback(
    (courseId?: CourseId) => {
      return mistakes.filter((m) => !m.resolved && (!courseId || m.courseId === courseId)).length;
    },
    [mistakes]
  );

  const isLessonCompleted = useCallback(
    (lessonId: string) => completedLessons.includes(lessonId),
    [completedLessons]
  );

  const isBookmarked = useCallback(
    (entityType: TargetType | "lesson", entityId: string) =>
      bookmarks.some((b) => b.entityType === entityType && b.entityId === entityId),
    [bookmarks]
  );

  const getTodayReviewedCount = useCallback(() => {
    const today = getLocalDateKey();
    return studySessions
      .filter((s) => s.dateKey === today)
      .reduce((acc, s) => acc + s.itemsReviewed, 0);
  }, [studySessions]);

  const getRecommendations = useCallback(
    (nextLesson?: { lessonId: string; title: string; courseId?: string }) => {
      const dueActive = getDueCount(preferences.activeCourse);
      const dueGlobal = getDueCount();
      const openMistakes = mistakes.filter((m) => !m.resolved);
      const grouped = groupMistakes(openMistakes).map((g) => ({
        category: g.category,
        label: g.label,
        count: g.count,
      }));
      return buildRecommendations({
        activeCourse: preferences.activeCourse,
        dueCardsActiveCourse: dueActive,
        dueCardsGlobal: dueGlobal,
        recentMistakes: grouped,
        nextLesson,
        dailyGoal: {
          completed: getTodayReviewedCount(),
          target: preferences.dailyGoal,
          unit: "items",
        },
      });
    },
    [getDueCount, getTodayReviewedCount, mistakes, preferences.activeCourse, preferences.dailyGoal]
  );

  // -------------------------------------------------------------------------
  // Learning Actions (delegating state transitions to @/lib/jp/engine)
  // -------------------------------------------------------------------------

  const ensureReviewCard = useCallback(
    (
      cardId: string,
      meta?: Pick<FsrsCard, "targetId" | "targetType" | "courseId" | "jlptLevel" | "direction">
    ): FsrsCard => {
      const existing = reviewCards[cardId];
      if (existing) return existing;
      const created = createInitialCard(cardId, meta);
      setReviewCards((prev) => (prev[cardId] ? prev : { ...prev, [cardId]: created }));
      return created;
    },
    [reviewCards]
  );

  const recordLessonComplete = useCallback(
    (
      lessonId: string,
      targets: ReadonlyArray<string | LessonTargetInput> = [],
      courseId?: CourseId
    ) => {
      const effectiveCourse = courseId ?? preferences.activeCourse;
      const nowIso = new Date().toISOString();

      setCompletedLessons((prev) =>
        prev.includes(lessonId) ? prev : [...prev, lessonId]
      );

      if (targets.length > 0) {
        setMasteryMap((prev) => {
          const next = { ...prev };
          for (const entry of targets) {
            const targetId = typeof entry === "string" ? entry : entry.targetId;
            if (!targetId) continue;
            const current = next[targetId] ?? createInitialMasteryRecord(targetId);
            next[targetId] = updateMasteryRecord(current, {
              type: "exposure",
              timestamp: nowIso,
            });
          }
          return next;
        });

        setReviewCards((prev) => {
          const next = { ...prev };
          for (const entry of targets) {
            const targetId = typeof entry === "string" ? entry : entry.targetId;
            if (!targetId) continue;
            const cardId = `card:${targetId}:recognition`;
            if (!next[cardId]) {
              const entryCourse =
                typeof entry === "string" ? effectiveCourse : entry.courseId ?? effectiveCourse;
              next[cardId] = createInitialCard(
                cardId,
                {
                  targetId,
                  targetType: typeof entry === "string" ? undefined : entry.targetType,
                  courseId: entryCourse as FsrsCourseId,
                  jlptLevel:
                    typeof entry === "string"
                      ? courseToJlpt(entryCourse)
                      : entry.jlptLevel ?? courseToJlpt(entryCourse),
                  direction: typeof entry === "string" ? "recognition" : entry.direction ?? "recognition",
                },
                nowIso
              );
            }
          }
          return next;
        });
      }

      setStudySessions((prev) =>
        upsertTodaySession(prev, effectiveCourse, "guided", Math.max(1, targets.length), 0, 120)
      );
    },
    [preferences.activeCourse]
  );

  const recordExerciseAttempt = useCallback(
    (input: ExerciseAttemptInput) => {
      const nowIso = new Date().toISOString();
      const effectiveCourse = input.courseId ?? preferences.activeCourse;
      const dimension: MasteryDimension = input.dimension ?? "recognition";

      if (input.targetId) {
        const tid = input.targetId;
        setMasteryMap((prev) => {
          const current = prev[tid] ?? createInitialMasteryRecord(tid);
          return {
            ...prev,
            [tid]: updateMasteryRecord(current, {
              type: "attempt",
              dimension,
              correct: input.correct,
              timestamp: nowIso,
            }),
          };
        });
      }

      if (!input.correct && input.expectedAnswer !== undefined) {
        const userAns = normalizeMistakeText(input.userAnswer ?? "");
        const expAns = normalizeMistakeText(input.expectedAnswer);
        const category = classifyMistakeCategory({
          id: "tmp",
          targetId: input.targetId,
          exerciseType: input.exerciseType,
          userAnswer: userAns,
          expectedAnswer: expAns,
          prompt: input.prompt,
          mismatchHint: input.mismatchHint,
          tags: input.tags,
          timestamp: nowIso,
        });

        setMistakes((prev) => {
          const existingIdx = prev.findIndex(
            (m) =>
              m.category === category &&
              normalizeMistakeText(m.expectedAnswer) === expAns &&
              normalizeMistakeText(m.userAnswer) === userAns &&
              m.targetId === input.targetId
          );
          if (existingIdx >= 0) {
            const current = prev[existingIdx];
            const next = prev.slice();
            next[existingIdx] = {
              ...current,
              occurrenceCount: current.occurrenceCount + 1,
              resolved: false,
              lastSeenAt: nowIso,
              timestamp: nowIso,
              mismatchHint: input.mismatchHint ?? current.mismatchHint,
            };
            return next;
          }
          const created: MistakeRecord = {
            id: makeId("mistake"),
            targetId: input.targetId,
            targetType: input.targetType,
            courseId: effectiveCourse,
            exerciseType: input.exerciseType,
            category,
            userAnswer: userAns,
            expectedAnswer: expAns,
            prompt: input.prompt,
            mismatchHint: input.mismatchHint,
            tags: input.tags,
            occurrenceCount: 1,
            resolved: false,
            timestamp: nowIso,
            firstSeenAt: nowIso,
            lastSeenAt: nowIso,
          };
          return [created, ...prev].slice(0, 500);
        });
      }

      setStudySessions((prev) =>
        upsertTodaySession(
          prev,
          effectiveCourse,
          "practice",
          1,
          input.correct ? 1 : 0,
          input.durationSeconds ?? 15
        )
      );
    },
    [preferences.activeCourse]
  );

  const submitFsrsReview = useCallback(
    (
      cardId: string,
      rating: FsrsRating,
      meta?: Pick<FsrsCard, "targetId" | "targetType" | "courseId" | "jlptLevel" | "direction">
    ): FsrsCard => {
      const nowIso = new Date().toISOString();
      const currentCard = reviewCards[cardId] ?? createInitialCard(cardId, meta, nowIso);
      const result = reviewCard(currentCard, rating, nowIso);
      const nextCard = result.card;

      setReviewCards((prev) => ({
        ...prev,
        [cardId]: nextCard,
      }));

      const targetId = nextCard.targetId ?? meta?.targetId;
      if (targetId) {
        const direction = nextCard.direction ?? meta?.direction ?? "recognition";
        const dimension: MasteryDimension =
          direction === "context"
            ? "context"
            : direction === "recall" || direction === "conjugation"
              ? "recall"
              : "recognition";

        setMasteryMap((prev) => {
          const currentMastery = prev[targetId] ?? createInitialMasteryRecord(targetId);
          return {
            ...prev,
            [targetId]: updateMasteryRecord(currentMastery, {
              type: "attempt",
              dimension,
              correct: rating >= Rating.Good,
              fsrsStability: nextCard.stability,
              fsrsReps: nextCard.reps,
              lapsed: result.lapsed,
              timestamp: nowIso,
            }),
          };
        });
      }

      const courseId = (nextCard.courseId ?? meta?.courseId ?? preferences.activeCourse) as CourseId;
      setStudySessions((prev) =>
        upsertTodaySession(prev, courseId, "review", 1, rating >= Rating.Good ? 1 : 0, 12)
      );

      return nextCard;
    },
    [reviewCards, preferences.activeCourse]
  );

  const toggleBookmark = useCallback((item: ToggleBookmarkInput) => {
    setBookmarks((prev) => {
      const exists = prev.some(
        (b) => b.entityType === item.entityType && b.entityId === item.entityId
      );
      if (exists) {
        return prev.filter(
          (b) => !(b.entityType === item.entityType && b.entityId === item.entityId)
        );
      }
      const created: BookmarkItem = {
        id: makeId("bm"),
        entityType: item.entityType,
        entityId: item.entityId,
        label: item.label,
        reading: item.reading,
        gloss: item.gloss,
        courseId: item.courseId,
        note: item.note,
        createdAt: new Date().toISOString(),
      };
      return [created, ...prev];
    });
  }, []);

  const recordExamResult = useCallback(
    (result: RecordExamResultInput): ExamAttemptSummary => {
      const accuracyPct =
        result.totalQuestions > 0
          ? Math.round((result.totalCorrect / result.totalQuestions) * 1000) / 10
          : 0;
      const summary: ExamAttemptSummary = {
        id: makeId("exam"),
        assessmentId: result.assessmentId,
        courseId: result.courseId,
        title: result.title,
        totalCorrect: result.totalCorrect,
        totalQuestions: result.totalQuestions,
        accuracyPct,
        readinessBand: result.readinessBand ?? computeReadinessBand(accuracyPct),
        elapsedSeconds: Math.max(0, Math.round(result.elapsedSeconds)),
        sectionScores: result.sectionScores,
        completedAt: new Date().toISOString(),
      };
      setExamHistory((prev) => [summary, ...prev].slice(0, 100));
      setStudySessions((prev) =>
        upsertTodaySession(
          prev,
          result.courseId,
          "exam",
          result.totalQuestions,
          result.totalCorrect,
          result.elapsedSeconds
        )
      );
      return summary;
    },
    []
  );

  const resolveMistake = useCallback((mistakeId: string, resolved = true) => {
    setMistakes((prev) =>
      prev.map((m) => (m.id === mistakeId ? { ...m, resolved } : m))
    );
  }, []);

  const deleteMistake = useCallback((mistakeId: string) => {
    setMistakes((prev) => prev.filter((m) => m.id !== mistakeId));
  }, []);

  // -------------------------------------------------------------------------
  // Export / Import / Reset
  // -------------------------------------------------------------------------

  const exportBackupJson = useCallback((): string => {
    return JSON.stringify(buildBackupPayload(), null, 2);
  }, [buildBackupPayload]);

  const importBackupJson = useCallback(
    (raw: string, mode: "merge" | "replace" = "merge"): ImportBackupResult => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return { ok: false, error: "Invalid JSON file. Could not parse backup payload." };
      }

      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return { ok: false, error: "Backup root must be a JSON object." };
      }

      const data = parsed as Partial<LearnerBackupPayload>;
      const nextPrefs = data.preferences
        ? normalizePreferences(data.preferences)
        : preferences;
      const incomingMastery = sanitizeRecordMap<Record<string, MasteryRecord>>(data.masteryMap);
      const incomingCards = sanitizeRecordMap<Record<string, FsrsCard>>(data.reviewCards);
      const incomingLessons = sanitizeArray<string>(data.completedLessons).filter(
        (id): id is string => typeof id === "string"
      );
      const incomingMistakes = sanitizeArray<MistakeRecord>(data.mistakes).filter(
        (m) => m && typeof m.id === "string"
      );
      const incomingBookmarks = sanitizeArray<BookmarkItem>(data.bookmarks).filter(
        (b) => b && typeof b.entityId === "string" && typeof b.entityType === "string"
      );
      const incomingExams = sanitizeArray<ExamAttemptSummary>(data.examHistory).filter(
        (e) => e && typeof e.id === "string"
      );
      const incomingSessions = sanitizeArray<StudySessionSummary>(data.studySessions).filter(
        (s) => s && typeof s.id === "string"
      );

      if (mode === "replace") {
        setPreferences(nextPrefs);
        setMasteryMap(incomingMastery);
        setReviewCards(incomingCards);
        setCompletedLessons(Array.from(new Set(incomingLessons)));
        setMistakes(incomingMistakes);
        setBookmarks(incomingBookmarks);
        setExamHistory(incomingExams);
        setStudySessions(incomingSessions);
        return {
          ok: true,
          stats: {
            mastery: Object.keys(incomingMastery).length,
            cards: Object.keys(incomingCards).length,
            lessons: new Set(incomingLessons).size,
            mistakes: incomingMistakes.length,
            bookmarks: incomingBookmarks.length,
            exams: incomingExams.length,
          },
        };
      }

      const mergedMastery = mergeMasteryRecords(masteryMap, incomingMastery);
      const mergedCards = mergeReviewCards(reviewCards, incomingCards);
      const mergedLessons = Array.from(new Set([...completedLessons, ...incomingLessons]));

      const mistakeById = new Map<string, MistakeRecord>();
      for (const m of mistakes) mistakeById.set(m.id, m);
      for (const m of incomingMistakes) {
        if (!mistakeById.has(m.id)) mistakeById.set(m.id, m);
      }
      const mergedMistakes = Array.from(mistakeById.values());

      const bmByKey = new Map<string, BookmarkItem>();
      for (const b of bookmarks) bmByKey.set(`${b.entityType}:${b.entityId}`, b);
      for (const b of incomingBookmarks) {
        const key = `${b.entityType}:${b.entityId}`;
        if (!bmByKey.has(key)) bmByKey.set(key, b);
      }
      const mergedBookmarks = Array.from(bmByKey.values());

      const examById = new Map<string, ExamAttemptSummary>();
      for (const e of examHistory) examById.set(e.id, e);
      for (const e of incomingExams) {
        if (!examById.has(e.id)) examById.set(e.id, e);
      }
      const mergedExams = Array.from(examById.values()).sort((a, b) =>
        b.completedAt.localeCompare(a.completedAt)
      );

      const sessionById = new Map<string, StudySessionSummary>();
      for (const s of studySessions) sessionById.set(s.id, s);
      for (const s of incomingSessions) {
        if (!sessionById.has(s.id)) sessionById.set(s.id, s);
      }
      const mergedSessions = Array.from(sessionById.values()).sort((a, b) =>
        b.startedAt.localeCompare(a.startedAt)
      );

      setPreferences(nextPrefs);
      setMasteryMap(mergedMastery);
      setReviewCards(mergedCards);
      setCompletedLessons(mergedLessons);
      setMistakes(mergedMistakes);
      setBookmarks(mergedBookmarks);
      setExamHistory(mergedExams);
      setStudySessions(mergedSessions);

      return {
        ok: true,
        stats: {
          mastery: Object.keys(mergedMastery).length,
          cards: Object.keys(mergedCards).length,
          lessons: mergedLessons.length,
          mistakes: mergedMistakes.length,
          bookmarks: mergedBookmarks.length,
          exams: mergedExams.length,
        },
      };
    },
    [
      preferences,
      masteryMap,
      reviewCards,
      completedLessons,
      mistakes,
      bookmarks,
      examHistory,
      studySessions,
    ]
  );

  const resetAllLearnerData = useCallback(() => {
    setMasteryMap({});
    setReviewCards({});
    setCompletedLessons([]);
    setMistakes([]);
    setBookmarks([]);
    setExamHistory([]);
    setStudySessions([]);
    Object.values(STORAGE_KEYS).forEach((key) => {
      if (key === STORAGE_KEYS.preferences) return;
      try {
        window.localStorage.removeItem(key);
      } catch {
        // ignore
      }
    });
  }, []);

  const value = useMemo<JpPlatformContextValue>(
    () => ({
      hydrated,
      basePath,
      jpHref,
      syncStatus,

      activeCourse: preferences.activeCourse,
      showFurigana: preferences.showFurigana,
      showRomaji: preferences.showRomaji,
      readingFontSize: preferences.readingFontSize,
      theme: preferences.theme,
      dailyGoal: preferences.dailyGoal,
      preferredGlossLang: preferences.preferredGlossLang,

      setActiveCourse,
      setShowFurigana,
      toggleFurigana,
      setShowRomaji,
      toggleRomaji,
      setReadingFontSize,
      setTheme,
      toggleTheme,
      setDailyGoal,
      setPreferredGlossLang,

      masteryMap,
      reviewCards,
      completedLessons,
      mistakes,
      bookmarks,
      examHistory,
      studySessions,

      getDueCount,
      getDueQueue,
      getUnresolvedMistakeCount,
      isLessonCompleted,
      isBookmarked,
      getTodayReviewedCount,
      getRecommendations,

      recordLessonComplete,
      recordExerciseAttempt,
      submitFsrsReview,
      ensureReviewCard,
      toggleBookmark,
      recordExamResult,
      resolveMistake,
      deleteMistake,

      exportBackupJson,
      importBackupJson,
      resetAllLearnerData,
    }),
    [
      hydrated,
      basePath,
      jpHref,
      syncStatus,
      preferences,
      setActiveCourse,
      setShowFurigana,
      toggleFurigana,
      setShowRomaji,
      toggleRomaji,
      setReadingFontSize,
      setTheme,
      toggleTheme,
      setDailyGoal,
      setPreferredGlossLang,
      masteryMap,
      reviewCards,
      completedLessons,
      mistakes,
      bookmarks,
      examHistory,
      studySessions,
      getDueCount,
      getDueQueue,
      getUnresolvedMistakeCount,
      isLessonCompleted,
      isBookmarked,
      getTodayReviewedCount,
      getRecommendations,
      recordLessonComplete,
      recordExerciseAttempt,
      submitFsrsReview,
      ensureReviewCard,
      toggleBookmark,
      recordExamResult,
      resolveMistake,
      deleteMistake,
      exportBackupJson,
      importBackupJson,
      resetAllLearnerData,
    ]
  );

  return (
    <JpPlatformContext.Provider value={value}>
      {children}
    </JpPlatformContext.Provider>
  );
}

export function useJpPlatform(): JpPlatformContextValue {
  const ctx = useContext(JpPlatformContext);
  if (!ctx) {
    throw new Error("useJpPlatform must be used within a JpPlatformProvider");
  }
  return ctx;
}

export function useJpPlatformOptional(): JpPlatformContextValue | null {
  return useContext(JpPlatformContext);
}

export function useJpHref(): (path: string) => string {
  const ctx = useContext(JpPlatformContext);
  const basePath = useStudyBasePath();
  const fallback = useCallback((path: string) => joinJpHref(basePath, path), [basePath]);
  return ctx?.jpHref ?? fallback;
}
