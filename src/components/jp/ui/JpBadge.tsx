import React from "react";
import type { CourseId, MasteryState } from "@/lib/jp/db/types";

export type JpBadgeTone =
  | "neutral"
  | "blue"
  | "pink"
  | "success"
  | "warn"
  | "error"
  | "course";

export interface JpBadgeProps {
  tone?: JpBadgeTone;
  size?: "xs" | "sm";
  mono?: boolean;
  className?: string;
  children: React.ReactNode;
}

const BADGE_STYLES: Record<JpBadgeTone, React.CSSProperties> = {
  neutral: {
    backgroundColor: "color-mix(in srgb, var(--jp-text-muted) 12%, transparent)",
    color: "var(--jp-text-muted)",
    borderColor: "var(--jp-border)",
  },
  blue: {
    backgroundColor: "var(--jp-blue-soft)",
    color: "var(--jp-blue-hi)",
    borderColor: "color-mix(in srgb, var(--jp-blue-hi) 28%, transparent)",
  },
  pink: {
    backgroundColor: "var(--jp-pink-soft)",
    color: "var(--jp-pink)",
    borderColor: "color-mix(in srgb, var(--jp-pink) 30%, transparent)",
  },
  success: {
    backgroundColor: "var(--jp-success-soft)",
    color: "var(--jp-success)",
    borderColor: "color-mix(in srgb, var(--jp-success) 30%, transparent)",
  },
  warn: {
    backgroundColor: "var(--jp-warn-soft)",
    color: "var(--jp-warn)",
    borderColor: "color-mix(in srgb, var(--jp-warn) 32%, transparent)",
  },
  error: {
    backgroundColor: "var(--jp-error-soft)",
    color: "var(--jp-error)",
    borderColor: "color-mix(in srgb, var(--jp-error) 32%, transparent)",
  },
  course: {
    backgroundColor: "color-mix(in srgb, var(--jp-accent) 14%, transparent)",
    color: "var(--jp-accent)",
    borderColor: "color-mix(in srgb, var(--jp-accent) 32%, transparent)",
  },
};

export function JpBadge({
  tone = "neutral",
  size = "xs",
  mono = false,
  className = "",
  children,
}: JpBadgeProps) {
  const sizeClass = size === "xs" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[4px] border font-medium leading-tight whitespace-nowrap ${sizeClass} ${mono ? "font-mono tracking-wide" : ""} ${className}`}
      style={BADGE_STYLES[tone]}
    >
      {children}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Course Tag Metadata & Component
// ---------------------------------------------------------------------------

export interface CourseMeta {
  id: CourseId;
  shortLabel: string;
  label: string;
  japaneseLabel: string;
  subtitle: string;
  cssVar: string;
  href: string;
}

export const COURSE_ORDER: readonly CourseId[] = [
  "foundations",
  "n5",
  "n4",
  "n3",
  "n2",
  "n1",
] as const;

export const COURSE_META: Record<CourseId, CourseMeta> = {
  foundations: {
    id: "foundations",
    shortLabel: "00",
    label: "Foundations",
    japaneseLabel: "基礎",
    subtitle: "Kana & Radicals",
    cssVar: "var(--jp-course-foundations)",
    href: "/foundations",
  },
  n5: {
    id: "n5",
    shortLabel: "N5",
    label: "JLPT N5",
    japaneseLabel: "入門",
    subtitle: "Basic Japanese",
    cssVar: "var(--jp-course-n5)",
    href: "/learn/n5",
  },
  n4: {
    id: "n4",
    shortLabel: "N4",
    label: "JLPT N4",
    japaneseLabel: "初級",
    subtitle: "Elementary",
    cssVar: "var(--jp-course-n4)",
    href: "/learn/n4",
  },
  n3: {
    id: "n3",
    shortLabel: "N3",
    label: "JLPT N3",
    japaneseLabel: "中級",
    subtitle: "Intermediate",
    cssVar: "var(--jp-course-n3)",
    href: "/learn/n3",
  },
  n2: {
    id: "n2",
    shortLabel: "N2",
    label: "JLPT N2",
    japaneseLabel: "中上級",
    subtitle: "Pre-Advanced",
    cssVar: "var(--jp-course-n2)",
    href: "/learn/n2",
  },
  n1: {
    id: "n1",
    shortLabel: "N1",
    label: "JLPT N1",
    japaneseLabel: "上級",
    subtitle: "Advanced",
    cssVar: "var(--jp-course-n1)",
    href: "/learn/n1",
  },
};

export interface CourseTagProps {
  courseId: CourseId;
  compact?: boolean;
  showJapanese?: boolean;
  className?: string;
}

export function CourseTag({
  courseId,
  compact = false,
  showJapanese = false,
  className = "",
}: CourseTagProps) {
  const meta = COURSE_META[courseId];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono text-[11px] font-medium tracking-wide whitespace-nowrap ${className}`}
      style={{
        color: meta.cssVar,
        backgroundColor: `color-mix(in srgb, ${meta.cssVar} 12%, transparent)`,
        borderColor: `color-mix(in srgb, ${meta.cssVar} 30%, transparent)`,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.cssVar }}
        aria-hidden="true"
      />
      <span>{compact ? meta.shortLabel : meta.label}</span>
      {showJapanese && (
        <span className="font-sans opacity-75" lang="ja">
          {meta.japaneseLabel}
        </span>
      )}
    </span>
  );
}

// ---------------------------------------------------------------------------
// 7-State Mastery Badge
// ---------------------------------------------------------------------------

export interface MasteryMeta {
  label: string;
  description: string;
  colorVar: string;
  bgVar: string;
}

export const MASTERY_META: Record<MasteryState, MasteryMeta> = {
  not_started: {
    label: "Not started",
    description: "No exposure or practice logged yet",
    colorVar: "var(--jp-text-subtle)",
    bgVar: "color-mix(in srgb, var(--jp-text-subtle) 12%, transparent)",
  },
  introduced: {
    label: "Introduced",
    description: "Viewed in a lesson, awaiting recall checks",
    colorVar: "var(--jp-text-muted)",
    bgVar: "color-mix(in srgb, var(--jp-text-muted) 14%, transparent)",
  },
  learning: {
    label: "Learning",
    description: "Initial practice started",
    colorVar: "var(--jp-blue-hi)",
    bgVar: "var(--jp-blue-soft)",
  },
  developing: {
    label: "Developing",
    description: "Building stability across attempts",
    colorVar: "#7E8CE0",
    bgVar: "color-mix(in srgb, #7E8CE0 15%, transparent)",
  },
  proficient: {
    label: "Proficient",
    description: "Reliable recall with ≥7d FSRS stability",
    colorVar: "#7AB3AD",
    bgVar: "color-mix(in srgb, #7AB3AD 15%, transparent)",
  },
  mastered: {
    label: "Mastered",
    description: "Long-term retention verified across dimensions",
    colorVar: "var(--jp-success)",
    bgVar: "var(--jp-success-soft)",
  },
  needs_review: {
    label: "Needs review",
    description: "Lapsed or missed recently — prioritize review",
    colorVar: "var(--jp-warn)",
    bgVar: "var(--jp-warn-soft)",
  },
};

export interface MasteryBadgeProps {
  state: MasteryState;
  compact?: boolean;
  className?: string;
}

export function MasteryBadge({ state, compact = false, className = "" }: MasteryBadgeProps) {
  const meta = MASTERY_META[state];
  return (
    <span
      title={meta.description}
      className={`inline-flex items-center gap-1.5 rounded-[4px] border font-medium whitespace-nowrap ${
        compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]"
      } ${className}`}
      style={{
        color: meta.colorVar,
        backgroundColor: meta.bgVar,
        borderColor: `color-mix(in srgb, ${meta.colorVar} 30%, transparent)`,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.colorVar }}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  );
}
