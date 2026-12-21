import type { CourseId, JlptLevel, MasteryState } from "@/lib/jp/db/types";
import type { MasteryRecord } from "@/lib/jp/engine";

export type JlptCourseSlug = "n5" | "n4" | "n3" | "n2" | "n1";

export const VALID_LEVEL_SLUGS: readonly JlptCourseSlug[] = [
  "n5",
  "n4",
  "n3",
  "n2",
  "n1",
] as const;

export interface CourseThemeMeta {
  slug: JlptCourseSlug;
  level: JlptLevel;
  title: string;
  tagline: string;
  jpLabel: string;
  jpMood: string;
  description: string;
  accentVar: string;
  accentHex: string;
  prevCourse: CourseId;
  nextCourse: CourseId | null;
  officialTimingSummary: string;
  sectionTimings: Array<{ label: string; minutes: number }>;
  totalTextMinutes: number;
  expectedUnits: number;
  transitionNote: string;
}

export const COURSE_THEMES: Record<JlptCourseSlug, CourseThemeMeta> = {
  n5: {
    slug: "n5",
    level: "N5",
    title: "JLPT N5",
    tagline: "First steps",
    jpLabel: "入門",
    jpMood: "最初の一歩",
    description:
      "Core everyday words, foundational particles, present/past/te-form conjugations, your first 80+ kanji, and short readable notices and diaries.",
    accentVar: "var(--jp-course-n5)",
    accentHex: "#8AB8E6",
    prevCourse: "foundations",
    nextCourse: "n4",
    officialTimingSummary: "20m Vocab + 40m Grammar & Reading = 60m",
    sectionTimings: [
      { label: "Language Knowledge (Vocabulary)", minutes: 20 },
      { label: "Grammar & Reading", minutes: 40 },
    ],
    totalTextMinutes: 60,
    expectedUnits: 15,
    transitionNote:
      "Build steady recall on core particles, plain/polite forms, and N5 kanji before moving into N4 verb extensions and complex clauses.",
  },
  n4: {
    slug: "n4",
    level: "N4",
    title: "JLPT N4",
    tagline: "Finding rhythm",
    jpLabel: "初級",
    jpMood: "リズムを見つける",
    description:
      "Transitive/intransitive pairs, potential/passive/causative forms, giving & receiving verbs, conditionals, and connected daily narratives.",
    accentVar: "var(--jp-course-n4)",
    accentHex: "#7E8CE0",
    prevCourse: "n5",
    nextCourse: "n3",
    officialTimingSummary: "25m Vocab + 55m Grammar & Reading = 80m",
    sectionTimings: [
      { label: "Language Knowledge (Vocabulary)", minutes: 25 },
      { label: "Grammar & Reading", minutes: 55 },
    ],
    totalTextMinutes: 80,
    expectedUnits: 15,
    transitionNote:
      "Once te-form extensions, conditionals, and ~250 cumulative kanji feel comfortable, you are ready to bridge into intermediate N3 prose.",
  },
  n3: {
    slug: "n3",
    level: "N3",
    title: "JLPT N3",
    tagline: "A changing perspective",
    jpLabel: "中級",
    jpMood: "変わりゆく視点",
    description:
      "The bridge between textbook Japanese and real-world writing: nuanced cause/effect grammar, hearsay/appearance contrasts, and multi-paragraph essays.",
    accentVar: "var(--jp-course-n3)",
    accentHex: "#C997B1",
    prevCourse: "n4",
    nextCourse: "n2",
    officialTimingSummary: "30m Vocab + 70m Grammar & Reading = 100m",
    sectionTimings: [
      { label: "Language Knowledge (Vocabulary)", minutes: 30 },
      { label: "Grammar & Reading", minutes: 70 },
    ],
    totalTextMinutes: 100,
    expectedUnits: 18,
    transitionNote:
      "N3 connects basic syntax with natural written discourse. Focus on comparing near-synonym grammar patterns before stepping into N2 essays.",
  },
  n2: {
    slug: "n2",
    level: "N2",
    title: "JLPT N2",
    tagline: "Clarity through uncertainty",
    jpLabel: "中上級",
    jpMood: "迷いの先の輪郭",
    description:
      "Formal journalistic vocabulary, compound verbs, discourse connectors, comparative reading, and dense informational notices under sustained timing.",
    accentVar: "var(--jp-course-n2)",
    accentHex: "#7AB3AD",
    prevCourse: "n3",
    nextCourse: "n1",
    officialTimingSummary: "105m combined Language Knowledge & Reading",
    sectionTimings: [
      { label: "Language Knowledge & Reading (Combined)", minutes: 105 },
    ],
    totalTextMinutes: 105,
    expectedUnits: 20,
    transitionNote:
      "N2 requires steady reading stamina and precision with subtle formal connectors. Practice cumulative drills regularly to solidify retention.",
  },
  n1: {
    slug: "n1",
    level: "N1",
    title: "JLPT N1",
    tagline: "Moving forward",
    jpLabel: "上級",
    jpMood: "その先へ進む",
    description:
      "Literary and argumentative expressions, rare kanji compounds, subtle epistemic hedges, integrated multi-text reading, and editorial synthesis.",
    accentVar: "var(--jp-course-n1)",
    accentHex: "#9A86D9",
    prevCourse: "n2",
    nextCourse: null,
    officialTimingSummary: "110m combined Language Knowledge & Reading",
    sectionTimings: [
      { label: "Language Knowledge & Reading (Combined)", minutes: 110 },
    ],
    totalTextMinutes: 110,
    expectedUnits: 25,
    transitionNote:
      "At N1, long-term mastery is ongoing reading rather than a finish line. Use cumulative reviews and authentic essays to keep nuance sharp.",
  },
};

export function parseLevelSlug(raw: string): JlptCourseSlug | null {
  const lower = (raw ?? "").toLowerCase();
  if ((VALID_LEVEL_SLUGS as readonly string[]).includes(lower)) {
    return lower as JlptCourseSlug;
  }
  return null;
}

export function isJlptCourseSlug(raw: string): raw is JlptCourseSlug {
  return parseLevelSlug(raw) !== null;
}

export function getMasteryState(
  masteryMap: Record<string, MasteryRecord>,
  targetId: string
): MasteryState {
  return masteryMap[targetId]?.state ?? "not_started";
}

/**
 * Safely parse a JSON payload from /api/jp/* and throw a clean readable error on non-OK status.
 */
export async function fetchJpJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal, cache: "no-store" });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string; message?: string };
      if (body?.error) message = body.error;
      else if (body?.message) message = body.message;
    } catch {
      // keep default status error
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

/**
 * Defensive helper to read arrays out of API responses while preserving element types.
 */
export function asArray<T>(value: T[] | readonly T[] | null | undefined): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

/** Format seconds as MM:SS or H:MM:SS cleanly. */
export function formatTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Convert legacy or API question objects into the unified ExerciseItem shape for grading.
 */
export const COURSE_NAV_ITEMS = [
  { key: "overview", label: "Overview", suffix: "" },
  { key: "path", label: "Path", suffix: "/path" },
  { key: "kanji", label: "Kanji", suffix: "/kanji" },
  { key: "vocabulary", label: "Vocabulary", suffix: "/vocabulary" },
  { key: "grammar", label: "Grammar", suffix: "/grammar" },
  { key: "reading", label: "Reading", suffix: "/reading" },
  { key: "practice", label: "Practice", suffix: "/practice" },
  { key: "exam", label: "Mock Exam", suffix: "/exam" },
  { key: "progress", label: "Progress", suffix: "/progress" },
] as const;

export type CourseNavKey = (typeof COURSE_NAV_ITEMS)[number]["key"];

export const READING_FONT_CLASSES: Record<"sm" | "md" | "lg" | "xl", string> = {
  sm: "text-[15px] leading-[2.1]",
  md: "text-[17px] leading-[2.2]",
  lg: "text-[20px] leading-[2.25]",
  xl: "text-[23px] leading-[2.3]",
};

export const PART_OF_SPEECH_PRESETS = [
  { value: "", label: "All Parts of Speech" },
  { value: "v", label: "Verbs" },
  { value: "v1", label: "Ichidan Verbs" },
  { value: "v5", label: "Godan Verbs" },
  { value: "vs", label: "Suru Verbs" },
  { value: "adj-i", label: "i-Adjectives" },
  { value: "adj-na", label: "na-Adjectives" },
  { value: "n", label: "Nouns" },
  { value: "adv", label: "Adverbs" },
  { value: "prt", label: "Particles" },
  { value: "exp", label: "Expressions" },
] as const;

export const MASTERY_BREAKDOWN_ORDER: readonly MasteryState[] = [
  "mastered",
  "proficient",
  "developing",
  "learning",
  "introduced",
  "needs_review",
  "not_started",
] as const;
