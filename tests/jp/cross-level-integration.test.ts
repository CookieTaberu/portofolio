import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Isolate learner DB to a temp file so tests NEVER pollute data/processed/learner.sqlite.
const tmpLearnerDb = path.join(
  os.tmpdir(),
  `jp-cross-level-test-${process.pid}-${Date.now()}.sqlite`
);
process.env.JP_LEARNER_DB_PATH = tmpLearnerDb;

import { closeAllDbs, getCanonicalDb } from "../../src/lib/jp/db/sqlite";
import {
  updateUserPreferences,
  getUserPreferences,
  upsertLessonProgress,
  listLessonProgress,
  upsertUserMastery,
  listUserMastery,
  upsertReviewCard,
} from "../../src/lib/jp/db/learner-store";
import {
  getLessonDetail,
  getKanjiDetail,
  listVocabulary,
} from "../../src/lib/jp/queries";
import {
  Rating,
  createInitialCard,
  reviewCard,
  getDueCards,
  createInitialMasteryRecord,
  updateMasteryRecord,
  computeGlobalDeduplicatedProgress,
  type FsrsCard,
  type MasteryRecord,
} from "../../src/lib/jp/engine";

describe("cross-level-integration: Section 69 10-step cross-level verification", () => {
  after(() => {
    closeAllDbs();
    for (const suffix of ["", "-wal", "-shm"]) {
      const p = `${tmpLearnerDb}${suffix}`;
      if (fs.existsSync(p)) {
        try {
          fs.unlinkSync(p);
        } catch {
          // ignore cleanup lock on Windows
        }
      }
    }
  });

  it("preserves N5 mastery & reviews across N5 -> N4 -> N3 -> N2 -> N1 -> N5 with zero duplication", () => {
    const userId = "section-69-learner";
    const db = getCanonicalDb();

    // -----------------------------------------------------------------------
    // Step 1: Learner completes an N5 lesson containing kanji 日 / 食
    // -----------------------------------------------------------------------
    const n5Lesson = getLessonDetail("n5_u01_l01");
    assert.ok(n5Lesson, "Expected lesson n5_u01_l01 to exist");
    assert.equal(n5Lesson.courseId, "n5");

    const n5Kanji = n5Lesson.items.kanji as Array<{ targetId: string; id: string; character: string }>;
    assert.ok(n5Kanji.length > 0, "Expected kanji items in n5_u01_l01");
    assert.ok(
      n5Kanji.some((k) => k.character === "日"),
      "Expected n5_u01_l01 to include kanji 日"
    );

    const n5LessonEat = getLessonDetail("n5_u11_l01");
    assert.ok(n5LessonEat, "Expected lesson n5_u11_l01 containing 食 to exist");
    const eatTarget = (n5LessonEat.items.kanji as Array<{ targetId: string; character: string }>).find(
      (k) => k.character === "食"
    );
    assert.ok(eatTarget, "Expected n5_u11_l01 to include kanji 食");

    updateUserPreferences({ active_course_id: "n5" }, userId);
    upsertLessonProgress(
      { lessonId: n5Lesson.id, courseId: "n5", status: "completed", scorePct: 95 },
      userId
    );
    upsertLessonProgress(
      { lessonId: n5LessonEat.id, courseId: "n5", status: "completed", scorePct: 100 },
      userId
    );

    // -----------------------------------------------------------------------
    // Step 2: Mastery & FSRS review cards are recorded and scheduled
    // -----------------------------------------------------------------------
    const startTime = new Date("2026-02-01T09:00:00.000Z");
    const n5Targets = [
      ...n5Kanji.map((k) => k.targetId),
      eatTarget.targetId,
    ];
    const uniqueN5Targets = Array.from(new Set(n5Targets));

    const masteryMap = new Map<string, MasteryRecord>();
    const allCards: FsrsCard[] = [];

    for (const targetId of uniqueN5Targets) {
      let rec = createInitialMasteryRecord(targetId);
      rec = updateMasteryRecord(rec, {
        type: "attempt",
        dimension: "recognition",
        correct: true,
        fsrsStability: 22,
        fsrsReps: 2,
        timestamp: startTime,
      });
      rec = updateMasteryRecord(rec, {
        type: "attempt",
        dimension: "recall",
        correct: true,
        fsrsStability: 24,
        fsrsReps: 4,
        timestamp: "2026-02-02T09:00:00.000Z",
      });
      rec = updateMasteryRecord(rec, {
        type: "attempt",
        dimension: "context",
        correct: true,
        fsrsStability: 25,
        fsrsReps: 5,
        timestamp: "2026-02-03T09:00:00.000Z",
      });
      rec = updateMasteryRecord(rec, {
        type: "attempt",
        dimension: "recall",
        correct: true,
        fsrsStability: 26,
        fsrsReps: 6,
        timestamp: "2026-02-04T09:00:00.000Z",
      });
      assert.equal(rec.state, "mastered");
      masteryMap.set(targetId, rec);

      upsertUserMastery(
        {
          target_id: targetId,
          target_type: "kanji",
          state: rec.state,
          exposure_count: rec.exposureCount,
          recognition_correct: rec.recognitionCorrect,
          recognition_total: rec.recognitionTotal,
          recall_correct: rec.recallCorrect,
          recall_total: rec.recallTotal,
          context_correct: rec.contextCorrect,
          context_total: rec.contextTotal,
          consecutive_correct: 4,
          consecutive_incorrect: 0,
          fsrs_stability: rec.fsrsStability,
          lapses: rec.lapses,
          last_reviewed_at: rec.lastReviewedAt,
        },
        userId
      );

      // Schedule FSRS card due shortly after startTime (learning step: +10m on Good)
      const initialCard = createInitialCard(
        `card_${targetId}`,
        { targetId, targetType: "kanji", courseId: "n5", jlptLevel: "N5", direction: "recognition" },
        startTime
      );
      const reviewed = reviewCard(initialCard, Rating.Good, startTime).card;
      allCards.push(reviewed);

      upsertReviewCard(
        {
          id: reviewed.id,
          target_id: targetId,
          target_type: "kanji",
          course_id: "n5",
          direction: "recognition",
          state: reviewed.state,
          stability: reviewed.stability,
          difficulty: reviewed.difficulty,
          elapsed_days: reviewed.elapsedDays,
          scheduled_days: reviewed.scheduledDays,
          reps: reviewed.reps,
          lapses: reviewed.lapses,
          is_suspended: 0,
          last_review: reviewed.lastReview,
          due: reviewed.due,
        },
        userId
      );
    }

    const savedMasteryBeforeSwitch = listUserMastery(userId).data;
    assert.equal(savedMasteryBeforeSwitch.length, uniqueN5Targets.length);

    // -----------------------------------------------------------------------
    // Step 3: Learner switches active course to n4
    // -----------------------------------------------------------------------
    updateUserPreferences({ active_course_id: "n4" }, userId);
    assert.equal(getUserPreferences(userId).data.active_course_id, "n4");

    // -----------------------------------------------------------------------
    // Step 4: N5 mastery records remain 100% intact
    // -----------------------------------------------------------------------
    const masteryAfterSwitch = listUserMastery(userId).data;
    assert.equal(masteryAfterSwitch.length, savedMasteryBeforeSwitch.length);
    for (const before of savedMasteryBeforeSwitch) {
      const afterRow = masteryAfterSwitch.find((r) => r.target_id === before.target_id);
      assert.ok(afterRow, `Lost mastery record for ${before.target_id}`);
      assert.equal(afterRow.state, before.state);
      assert.equal(afterRow.fsrs_stability, before.fsrs_stability);
    }

    // -----------------------------------------------------------------------
    // Step 5: Earlier N5 review cards remain scheduled in global getDueCards()
    // -----------------------------------------------------------------------
    const oneHourLater = new Date("2026-02-01T10:00:00.000Z");
    const globalDue = getDueCards(allCards, oneHourLater);
    assert.equal(globalDue.length, uniqueN5Targets.length);
    assert.ok(globalDue.every((c) => c.courseId === "n5"));

    // -----------------------------------------------------------------------
    // Step 6: N4 vocabulary mode=current contains only newly introduced N4 items
    // -----------------------------------------------------------------------
    const n4Current = listVocabulary({ level: "N4", mode: "current", limit: 100 });
    assert.ok(n4Current.total > 0);
    assert.ok(
      n4Current.items.every((v) => v.jlptLevel === "N4"),
      "N4 mode=current must only contain N4 items"
    );

    const n5Vocab = listVocabulary({ level: "N5", mode: "current", limit: 100 });
    assert.ok(n5Vocab.total > 0);
    const n5IdSet = new Set(n5Vocab.items.map((v) => v.id));
    assert.ok(
      n4Current.items.every((v) => !n5IdSet.has(v.id)),
      "N4 mode=current items must be distinct from N5 items"
    );

    // -----------------------------------------------------------------------
    // Step 7: N4 vocabulary mode=cumulative includes both N5 AND N4 items
    // -----------------------------------------------------------------------
    const n4Cumulative = listVocabulary({ level: "N4", mode: "cumulative", limit: 100 });
    assert.equal(n4Cumulative.total, n5Vocab.total + n4Current.total);
    assert.ok(n4Cumulative.total > n4Current.total);

    const n4CumN5Sample = listVocabulary({
      level: "N4",
      mode: "cumulative",
      q: n5Vocab.items[0].headword,
      limit: 50,
    });
    assert.ok(
      n4CumN5Sample.items.some((v) => v.jlptLevel === "N5"),
      "N4 mode=cumulative must include N5 vocabulary"
    );

    // -----------------------------------------------------------------------
    // Step 8: Canonical kanji 食 introduced in N5 is linked across N4–N1
    //         vocabulary with ZERO duplicate canonical kanji records
    // -----------------------------------------------------------------------
    const eatKanjiCount = (
      db.prepare("SELECT COUNT(*) AS c FROM kanji_entries WHERE character = '食'").get() as {
        c: number;
      }
    ).c;
    assert.equal(eatKanjiCount, 1, "Must have strictly 1 canonical kanji row for 食");

    const eatDetail = getKanjiDetail("食");
    assert.ok(eatDetail);
    assert.equal(eatDetail.jlptLevel, "N5");
    assert.ok(eatDetail.linkedVocabulary.length > 0);

    const linkedLevelsInDb = new Set(
      (
        db
          .prepare(
            `SELECT DISTINCT v.jlpt_level
             FROM vocabulary_kanji_relations vkr
             JOIN kanji_entries k ON k.id = vkr.kanji_id
             JOIN vocabulary_entries v ON v.id = vkr.vocab_id
             WHERE k.character = '食' AND v.is_jlpt_core = 1 AND v.jlpt_level IS NOT NULL`
          )
          .all() as Array<{ jlpt_level: string }>
      ).map((r) => r.jlpt_level)
    );
    for (const lvl of ["N5", "N4", "N3", "N2", "N1"]) {
      assert.ok(
        linkedLevelsInDb.has(lvl),
        `Expected canonical kanji 食 to link to ${lvl} vocabulary`
      );
    }

    // -----------------------------------------------------------------------
    // Step 9: computeGlobalDeduplicatedProgress never double-counts reused
    //         targets and never averages 5 level percentages
    // -----------------------------------------------------------------------
    const sharedEat = eatTarget.targetId;
    const levelTargets: Record<string, string[]> = {
      n5: [sharedEat, "tgt_n5_only_a", "tgt_n5_only_b"],
      n4: [sharedEat, "tgt_n4_only_a"],
      n3: [sharedEat, "tgt_n3_only_a"],
      n2: [sharedEat, "tgt_n2_only_a"],
      n1: [sharedEat, "tgt_n1_only_a"],
    };
    const progress = computeGlobalDeduplicatedProgress(levelTargets, masteryMap);

    // 7 unique targets (1 shared + 2 n5 + 1 each n4/n3/n2/n1), NOT 11 raw assignments
    assert.equal(progress.rawAssignmentCount, 11);
    assert.equal(progress.uniqueTargetCount, 7);
    assert.equal(progress.duplicateAssignmentCount, 4);
    assert.equal(progress.masteredCount, 1);

    // Exact global mastery = 1/7 = 14.3% (naive average of 5 level % would be
    // (33.3 + 50 + 50 + 50 + 50) / 5 = 46.66%!)
    assert.equal(progress.overallMasteryPct, 14.3);
    const naiveAverage =
      Object.values(progress.byLevel).reduce((s, l) => s + l.masteryPct, 0) / 5;
    assert.notEqual(progress.overallMasteryPct, Math.round(naiveAverage * 10) / 10);

    // -----------------------------------------------------------------------
    // Step 10: Switching through n3 -> n2 -> n1 -> n5 restores full N5 progress
    // -----------------------------------------------------------------------
    for (const course of ["n3", "n2", "n1", "n5"] as const) {
      updateUserPreferences({ active_course_id: course }, userId);
      assert.equal(getUserPreferences(userId).data.active_course_id, course);
    }

    const restoredLessons = listLessonProgress(userId, "n5").data;
    assert.equal(restoredLessons.length, 2);
    assert.ok(restoredLessons.every((l) => l.status === "completed"));
    assert.ok(restoredLessons.some((l) => l.lesson_id === n5Lesson.id));
    assert.ok(restoredLessons.some((l) => l.lesson_id === n5LessonEat.id));

    const restoredMastery = listUserMastery(userId).data;
    assert.equal(restoredMastery.length, uniqueN5Targets.length);
    assert.ok(restoredMastery.every((m) => m.state === "mastered"));
  });
});
