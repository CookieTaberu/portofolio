/**
 * Explainable Adaptive Recommendation Builder.
 *
 * Ranks actionable next study steps with explicit human-readable reasons derived
 * from active course, overdue FSRS cards (including cross-course carry-over),
 * recurring mistake patterns, missing prerequisites, and daily goal status.
 */

export type RecommendationType =
  | 'fsrs_due'
  | 'mistake_drill'
  | 'prerequisite_remediation'
  | 'next_lesson'
  | 'daily_goal'
  | 'mock_exam_check';

export interface Recommendation {
  id: string;
  type: RecommendationType;
  title: string;
  reason: string;
  targetRoute: string;
  priority: number;
  metadata?: Record<string, string | number>;
}

export interface MistakeSummaryInput {
  category: string;
  label: string;
  count: number;
  route?: string;
}

export interface MissingPrereqInput {
  prerequisiteId: string;
  title?: string;
  blockedCount: number;
  route?: string;
}

export interface RecommendationContext {
  activeCourse: 'foundations' | 'n5' | 'n4' | 'n3' | 'n2' | 'n1';
  /** Overdue FSRS cards belonging to the active course. */
  dueCardsActiveCourse: number;
  /** Overdue FSRS cards across ALL courses (so switching courses never hides earlier debt). */
  dueCardsGlobal: number;
  /** Recent grouped mistake patterns sorted by frequency. */
  recentMistakes?: MistakeSummaryInput[];
  /** Missing prerequisites blocking active targets. */
  missingPrerequisites?: MissingPrereqInput[];
  /** Next incomplete lesson in the active course, if any. */
  nextLesson?: {
    lessonId: string;
    title: string;
    courseId?: string;
  };
  /** Daily goal progress (items or minutes). */
  dailyGoal?: {
    completed: number;
    target: number;
    unit: 'items' | 'minutes';
  };
  /** Optional readiness indicator for suggesting a section-timed text mock exam. */
  courseCompletionPct?: number;
}

/** Build a deterministic, priority-ranked list of explainable recommendations. */
export function buildRecommendations(ctx: RecommendationContext): Recommendation[] {
  const recs: Recommendation[] = [];
  const otherCourseDue = Math.max(0, ctx.dueCardsGlobal - ctx.dueCardsActiveCourse);

  // 1. Overdue FSRS reviews (active course first, then cross-course carry-over).
  if (ctx.dueCardsActiveCourse > 0) {
    recs.push({
      id: `rec-fsrs-${ctx.activeCourse}`,
      type: 'fsrs_due',
      title: `Review ${ctx.dueCardsActiveCourse} due ${ctx.activeCourse.toUpperCase()} card${ctx.dueCardsActiveCourse === 1 ? '' : 's'}`,
      reason: `FSRS estimates recall probability is approaching your target retention threshold for ${ctx.dueCardsActiveCourse} item${ctx.dueCardsActiveCourse === 1 ? '' : 's'} in ${ctx.activeCourse.toUpperCase()}.`,
      targetRoute: `/review?course=${ctx.activeCourse}`,
      priority: Math.min(100, 82 + Math.min(18, ctx.dueCardsActiveCourse)),
      metadata: { count: ctx.dueCardsActiveCourse, scope: ctx.activeCourse },
    });
  }

  if (otherCourseDue > 0) {
    recs.push({
      id: 'rec-fsrs-global',
      type: 'fsrs_due',
      title: `Clear ${otherCourseDue} earlier-course review${otherCourseDue === 1 ? '' : 's'}`,
      reason: `Switching courses never drops prior reviews — ${otherCourseDue} due card${otherCourseDue === 1 ? '' : 's'} from earlier levels remain in your global queue.`,
      targetRoute: '/review',
      priority: Math.min(95, 76 + Math.min(16, otherCourseDue)),
      metadata: { count: otherCourseDue, scope: 'global' },
    });
  }

  // 2. Missing prerequisites blocking downstream progress.
  if (ctx.missingPrerequisites && ctx.missingPrerequisites.length > 0) {
    const top = [...ctx.missingPrerequisites].sort((a, b) => b.blockedCount - a.blockedCount)[0];
    recs.push({
      id: `rec-prereq-${top.prerequisiteId}`,
      type: 'prerequisite_remediation',
      title: `Reinforce prerequisite: ${top.title ?? top.prerequisiteId}`,
      reason: `This prerequisite is below developing mastery and blocks ${top.blockedCount} downstream item${top.blockedCount === 1 ? '' : 's'}.`,
      targetRoute:
        top.route ??
        (ctx.activeCourse === 'foundations'
          ? '/foundations/practice'
          : `/learn/${ctx.activeCourse}/path`),
      priority: Math.min(92, 74 + Math.min(15, top.blockedCount * 3)),
      metadata: { blockedCount: top.blockedCount, prerequisiteId: top.prerequisiteId },
    });
  }

  // 3. Recurring mistake notebook pattern.
  if (ctx.recentMistakes && ctx.recentMistakes.length > 0) {
    const topMistake = [...ctx.recentMistakes].sort((a, b) => b.count - a.count)[0];
    if (topMistake.count >= 2) {
      recs.push({
        id: `rec-mistake-${topMistake.category}`,
        type: 'mistake_drill',
        title: `Target recurring ${topMistake.label} errors`,
        reason: `You logged ${topMistake.count} recent misses in "${topMistake.label}". Focused contrast drills reduce repeat lapses.`,
        targetRoute: topMistake.route ?? `/mistakes?category=${encodeURIComponent(topMistake.category)}`,
        priority: Math.min(90, 68 + Math.min(18, topMistake.count * 3)),
        metadata: { count: topMistake.count, category: topMistake.category },
      });
    }
  }

  // 4. Next sequential lesson in active course.
  if (ctx.nextLesson) {
    const course = ctx.nextLesson.courseId ?? ctx.activeCourse;
    const route =
      course === 'foundations'
        ? `/foundations/${ctx.nextLesson.lessonId}`
        : `/learn/${course}/lesson/${encodeURIComponent(ctx.nextLesson.lessonId)}`;
    recs.push({
      id: `rec-lesson-${ctx.nextLesson.lessonId}`,
      type: 'next_lesson',
      title: `Continue: ${ctx.nextLesson.title}`,
      reason: `Next structured lesson along your ${course.toUpperCase()} study path.`,
      targetRoute: route,
      priority: 65,
      metadata: { courseId: course, lessonId: ctx.nextLesson.lessonId },
    });
  }

  // 5. Daily study goal reminder.
  if (ctx.dailyGoal && ctx.dailyGoal.target > 0) {
    const remaining = Math.max(0, ctx.dailyGoal.target - ctx.dailyGoal.completed);
    if (remaining > 0) {
      recs.push({
        id: 'rec-daily-goal',
        type: 'daily_goal',
        title: `Finish daily goal (${remaining} ${ctx.dailyGoal.unit} left)`,
        reason: `You have completed ${ctx.dailyGoal.completed} of ${ctx.dailyGoal.target} ${ctx.dailyGoal.unit} today.`,
        targetRoute: ctx.dueCardsGlobal > 0 ? '/review' : '/practice',
        priority: 58,
        metadata: {
          completed: ctx.dailyGoal.completed,
          target: ctx.dailyGoal.target,
          remaining,
        },
      });
    }
  }

  // 6. Text-section timed mock exam checkpoint.
  if (
    ctx.activeCourse !== 'foundations' &&
    typeof ctx.courseCompletionPct === 'number' &&
    ctx.courseCompletionPct >= 70
  ) {
    recs.push({
      id: `rec-exam-${ctx.activeCourse}`,
      type: 'mock_exam_check',
      title: `Try a ${ctx.activeCourse.toUpperCase()} text-section mock exam`,
      reason: `You have covered ${Math.round(ctx.courseCompletionPct)}% of ${ctx.activeCourse.toUpperCase()}. A timed written mock checks reading pacing and stamina (no listening section).`,
      targetRoute: `/learn/${ctx.activeCourse}/exam`,
      priority: 54,
      metadata: { courseCompletionPct: Math.round(ctx.courseCompletionPct) },
    });
  }

  return recs.sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
}
