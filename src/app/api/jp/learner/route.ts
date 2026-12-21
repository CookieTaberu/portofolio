import { NextResponse } from "next/server";
import {
  createAssessmentAttempt,
  ensureLearnerUser,
  getDueReviewCards,
  getLearnerStoreStatus,
  getLatestReadinessReport,
  getUserPreferences,
  listAssessmentResults,
  listBookmarks,
  listCourseProgress,
  listLessonProgress,
  listMistakes,
  listUserMastery,
  recordMistake,
  recordReviewTransaction,
  recordStudySession,
  resolveMistake,
  saveAssessmentResult,
  saveReadinessReport,
  toggleBookmark,
  updateUserPreferences,
  upsertCourseProgress,
  upsertLessonProgress,
  upsertReviewCard,
  upsertUserMastery,
} from "@/lib/jp/db/learner-store";
import type { CourseId, MasteryState, MistakeCategory, TargetType } from "@/lib/jp/db/types";
import { normalizeCourseId } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function resolvePersistenceLabel(writable: boolean): "sqlite" | "client-only" {
  return writable ? "sqlite" : "client-only";
}

export async function GET(request: Request) {
  try {
    const status = getLearnerStoreStatus();
    if (!status.writable) {
      return NextResponse.json({
        persistence: "client-only",
        mode: status.mode,
        writable: false,
        message:
          "Local SQLite learner store is unavailable on this filesystem. Persist learner state in client IndexedDB/localStorage.",
      });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId")?.trim() || undefined;
    const courseId = normalizeCourseId(searchParams.get("courseId")) ?? undefined;
    const scope = searchParams.get("scope")?.trim().toLowerCase() || "summary";

    ensureLearnerUser(userId);

    if (scope === "preferences") {
      const prefs = getUserPreferences(userId);
      return NextResponse.json({ persistence: "sqlite", mode: prefs.mode, data: prefs.data });
    }
    if (scope === "mastery") {
      const targetType = (searchParams.get("targetType") || undefined) as TargetType | undefined;
      const state = (searchParams.get("state") || undefined) as MasteryState | undefined;
      const mastery = listUserMastery(userId, { targetType, state });
      return NextResponse.json({ persistence: "sqlite", mode: mastery.mode, data: mastery.data });
    }
    if (scope === "due") {
      const limit = Number.parseInt(searchParams.get("limit") ?? "50", 10);
      const due = getDueReviewCards(userId, {
        courseId,
        limit: Number.isFinite(limit) ? Math.max(1, Math.min(200, limit)) : 50,
      });
      return NextResponse.json({ persistence: "sqlite", mode: due.mode, data: due.data });
    }
    if (scope === "mistakes") {
      const resolvedParam = searchParams.get("resolved");
      const category = (searchParams.get("category") || undefined) as MistakeCategory | undefined;
      const mistakes = listMistakes(userId, {
        resolved: resolvedParam === null ? undefined : resolvedParam === "1" || resolvedParam === "true",
        category,
      });
      return NextResponse.json({ persistence: "sqlite", mode: mistakes.mode, data: mistakes.data });
    }
    if (scope === "bookmarks") {
      const bookmarks = listBookmarks(userId);
      return NextResponse.json({ persistence: "sqlite", mode: bookmarks.mode, data: bookmarks.data });
    }
    if (scope === "results") {
      const assessmentId = searchParams.get("assessmentId") || undefined;
      const results = listAssessmentResults(userId, assessmentId);
      return NextResponse.json({ persistence: "sqlite", mode: results.mode, data: results.data });
    }
    if (scope === "readiness" && courseId) {
      const report = getLatestReadinessReport(courseId, userId);
      return NextResponse.json({ persistence: "sqlite", mode: report.mode, data: report.data });
    }

    // Default full snapshot for initial hydration
    return NextResponse.json({
      persistence: resolvePersistenceLabel(status.writable),
      mode: status.mode,
      writable: status.writable,
      preferences: getUserPreferences(userId).data,
      courseProgress: listCourseProgress(userId).data,
      lessonProgress: listLessonProgress(userId, courseId).data,
      mastery: listUserMastery(userId).data,
      dueCards: getDueReviewCards(userId, { courseId, limit: 100 }).data,
      mistakes: listMistakes(userId, { resolved: false, limit: 100 }).data,
      bookmarks: listBookmarks(userId).data,
      assessmentResults: listAssessmentResults(userId).data,
    });
  } catch (err) {
    console.error("[GET /api/jp/learner]", err);
    return NextResponse.json(
      {
        persistence: "client-only",
        writable: false,
        error: err instanceof Error ? err.message : "Learner store unavailable.",
      },
      { status: 500 }
    );
  }
}

interface LearnerActionBody {
  action?: string;
  userId?: string;
  payload?: Record<string, unknown>;
}

export async function POST(request: Request) {
  try {
    const status = getLearnerStoreStatus();
    if (!status.writable) {
      return NextResponse.json({
        persistence: "client-only",
        persisted: false,
        mode: status.mode,
        writable: false,
        message:
          "Local SQLite learner store is unavailable on this filesystem. Keep changes in client IndexedDB/localStorage.",
      });
    }

    const body = (await request.json().catch(() => null)) as LearnerActionBody | null;
    if (!body || typeof body.action !== "string") {
      return NextResponse.json(
        { error: 'Request body must include a string "action" field.' },
        { status: 400 }
      );
    }

    const userId = typeof body.userId === "string" && body.userId.trim() ? body.userId.trim() : undefined;
    const p = (body.payload ?? {}) as Record<string, unknown>;

    switch (body.action) {
      case "updatePreferences": {
        const res = updateUserPreferences(p as Parameters<typeof updateUserPreferences>[0], userId);
        return NextResponse.json({ persistence: resolvePersistenceLabel(res.persisted), ...res });
      }
      case "upsertCourseProgress": {
        const res = upsertCourseProgress(p as unknown as Parameters<typeof upsertCourseProgress>[0], userId);
        return NextResponse.json({ persistence: resolvePersistenceLabel(res.persisted), ...res });
      }
      case "upsertLessonProgress": {
        const res = upsertLessonProgress(p as unknown as Parameters<typeof upsertLessonProgress>[0], userId);
        return NextResponse.json({ persistence: resolvePersistenceLabel(res.persisted), ...res });
      }
      case "upsertMastery": {
        const res = upsertUserMastery(p as unknown as Parameters<typeof upsertUserMastery>[0], userId);
        return NextResponse.json({ persistence: resolvePersistenceLabel(res.persisted), ...res });
      }
      case "upsertReviewCard": {
        const res = upsertReviewCard(p as unknown as Parameters<typeof upsertReviewCard>[0], userId);
        return NextResponse.json({ persistence: resolvePersistenceLabel(res.persisted), ...res });
      }
      case "recordReview": {
        const res = recordReviewTransaction(p as unknown as Parameters<typeof recordReviewTransaction>[0], userId);
        return NextResponse.json({ persistence: resolvePersistenceLabel(res.persisted), ...res });
      }
      case "recordMistake": {
        const res = recordMistake(p as unknown as Parameters<typeof recordMistake>[0], userId);
        return NextResponse.json({ persistence: resolvePersistenceLabel(res.persisted), ...res });
      }
      case "resolveMistake": {
        const mistakeId = typeof p.mistakeId === "string" ? p.mistakeId : "";
        if (!mistakeId) {
          return NextResponse.json({ error: "mistakeId is required." }, { status: 400 });
        }
        const res = resolveMistake(mistakeId, userId);
        return NextResponse.json({ persistence: resolvePersistenceLabel(res.persisted), ...res });
      }
      case "toggleBookmark": {
        const entityType = p.entityType as Parameters<typeof toggleBookmark>[0];
        const entityId = typeof p.entityId === "string" ? p.entityId : "";
        const note = typeof p.note === "string" ? p.note : null;
        if (!entityType || !entityId) {
          return NextResponse.json({ error: "entityType and entityId are required." }, { status: 400 });
        }
        const res = toggleBookmark(entityType, entityId, note, userId);
        return NextResponse.json({ persistence: resolvePersistenceLabel(res.persisted), ...res });
      }
      case "recordStudySession": {
        const res = recordStudySession(p as unknown as Parameters<typeof recordStudySession>[0], userId);
        return NextResponse.json({ persistence: resolvePersistenceLabel(res.persisted), ...res });
      }
      case "createAssessmentAttempt": {
        const res = createAssessmentAttempt(p as unknown as Parameters<typeof createAssessmentAttempt>[0], userId);
        return NextResponse.json({ persistence: resolvePersistenceLabel(res.persisted), ...res });
      }
      case "saveAssessmentResult": {
        const res = saveAssessmentResult(p as unknown as Parameters<typeof saveAssessmentResult>[0], userId);
        return NextResponse.json({ persistence: resolvePersistenceLabel(res.persisted), ...res });
      }
      case "saveReadinessReport": {
        const courseId = normalizeCourseId(typeof p.course_id === "string" ? p.course_id : undefined);
        if (!courseId) {
          return NextResponse.json({ error: "Valid course_id is required." }, { status: 400 });
        }
        const res = saveReadinessReport(
          { ...(p as unknown as Parameters<typeof saveReadinessReport>[0]), course_id: courseId as CourseId },
          userId
        );
        return NextResponse.json({ persistence: resolvePersistenceLabel(res.persisted), ...res });
      }
      default:
        return NextResponse.json({ error: `Unsupported action "${body.action}".` }, { status: 400 });
    }
  } catch (err) {
    console.error("[POST /api/jp/learner]", err);
    return NextResponse.json(
      {
        persistence: "client-only",
        persisted: false,
        error: err instanceof Error ? err.message : "Failed to persist learner action.",
      },
      { status: 500 }
    );
  }
}
