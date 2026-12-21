"use client";

import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  COURSE_META,
  CourseTag,
  IconCheckSquare,
  IconEdit,
  JpBadge,
  JpButton,
  JpProgressBar,
  JpSurface,
  RubyText,
} from "@/components/jp/ui";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { gradeAnswer } from "@/lib/jp/engine";
import { ToolPageHeader } from "./ToolPageHeader";
import { JLPT_LEVELS } from "./tool-utils";
import type { CourseId, JlptLevel } from "@/lib/jp/db/types";

type PracticeMode = "custom" | "placement";
type PlacementSkill = "kana" | "kanji" | "vocab" | "grammar" | "reading";

interface PlacementQuestion {
  id: string;
  skill: PlacementSkill;
  levelWeight: CourseId;
  rank: number; // 0..5
  prompt: string;
  context?: string;
  options: Array<{ id: string; text: string }>;
  correctId: string;
  explanation: string;
}

const PLACEMENT_QUESTIONS: readonly PlacementQuestion[] = [
  {
    id: "pl-kana-1",
    skill: "kana",
    levelWeight: "foundations",
    rank: 0,
    prompt: "Which reading matches the katakana word 「カフェ」?",
    options: [
      { id: "a", text: "kafe (cafe)" },
      { id: "b", text: "kake" },
      { id: "c", text: "safe" },
      { id: "d", text: "tafe" },
    ],
    correctId: "a",
    explanation: "カ = ka, フ + ェ (small e) = fe.",
  },
  {
    id: "pl-kana-2",
    skill: "kana",
    levelWeight: "foundations",
    rank: 0,
    prompt: "Choose the correct hiragana spelling for 'kitte' (postage stamp):",
    options: [
      { id: "a", text: "きて" },
      { id: "b", text: "きって" },
      { id: "c", text: "きつえて" },
      { id: "d", text: "ぎって" },
    ],
    correctId: "b",
    explanation: "Double consonant uses small っ (sokuon): きって.",
  },
  {
    id: "pl-kanji-1",
    skill: "kanji",
    levelWeight: "n5",
    rank: 1,
    prompt: "Select the reading of the underlined kanji: 毎日「学校」へ行きます。",
    options: [
      { id: "a", text: "がくこう" },
      { id: "b", text: "がっこう" },
      { id: "c", text: "かっこう" },
      { id: "d", text: "がこ" },
    ],
    correctId: "b",
    explanation: "学校 (school) is read がっこう with a geminate consonant.",
  },
  {
    id: "pl-kanji-2",
    skill: "kanji",
    levelWeight: "n3",
    rank: 3,
    prompt: "Select the reading of 「経験」:",
    options: [
      { id: "a", text: "けいけん (experience)" },
      { id: "b", text: "きょうけん" },
      { id: "c", text: "けいげん" },
      { id: "d", text: "きょうげん" },
    ],
    correctId: "a",
    explanation: "経 (けい) + 験 (けん) = けいけん (experience).",
  },
  {
    id: "pl-vocab-1",
    skill: "vocab",
    levelWeight: "n4",
    rank: 2,
    prompt: "What does 「予定」 (よてい) mean?",
    options: [
      { id: "a", text: "weather" },
      { id: "b", text: "plan / schedule" },
      { id: "c", text: "reservation" },
      { id: "d", text: "promise" },
    ],
    correctId: "b",
    explanation: "予定 (よてい) means plan or schedule (reservation is 予約).",
  },
  {
    id: "pl-vocab-2",
    skill: "vocab",
    levelWeight: "n2",
    rank: 4,
    prompt: "Which word best fits: 新しい規則を＿＿＿する (to implement / enforce).",
    options: [
      { id: "a", text: "実施 (じっし)" },
      { id: "b", text: "実家 (じっか)" },
      { id: "c", text: "実感 (じっかん)" },
      { id: "d", text: "実験 (じっけん)" },
    ],
    correctId: "a",
    explanation: "実施する means to enforce, carry out, or implement a policy/rule.",
  },
  {
    id: "pl-gram-1",
    skill: "grammar",
    levelWeight: "n5",
    rank: 1,
    prompt: "Choose the natural particle: 図書館＿＿本を読みます。",
    options: [
      { id: "a", text: "に" },
      { id: "b", text: "で" },
      { id: "c", text: "を" },
      { id: "d", text: "へ" },
    ],
    correctId: "b",
    explanation: "で marks the location where an active action (読みます) takes place.",
  },
  {
    id: "pl-gram-2",
    skill: "grammar",
    levelWeight: "n3",
    rank: 3,
    prompt: "Choose the best completion: 雨が降る＿＿、試合は予定通り行われた。",
    options: [
      { id: "a", text: "にもかかわらず" },
      { id: "b", text: "おかげで" },
      { id: "c", text: "ために" },
      { id: "d", text: "うちに" },
    ],
    correctId: "a",
    explanation: "にもかかわらず expresses contrast ('despite / in spite of').",
  },
  {
    id: "pl-read-1",
    skill: "reading",
    levelWeight: "n4",
    rank: 2,
    context: "{来週|らいしゅう}の{火曜日|かようび}は{会議|かいぎ}がありますので、{朝|あさ}9{時|じ}までに{資料|しりょう}を{準備|じゅんび}してください。",
    prompt: "When should the materials be ready?",
    options: [
      { id: "a", text: "By 9:00 AM next Tuesday" },
      { id: "b", text: "After the meeting next Tuesday" },
      { id: "c", text: "By 9:00 PM this Friday" },
      { id: "d", text: "Before tomorrow morning" },
    ],
    correctId: "a",
    explanation: "来週の火曜日 (next Tuesday) + 朝9時までに (by 9:00 AM).",
  },
  {
    id: "pl-read-2",
    skill: "reading",
    levelWeight: "n1",
    rank: 5,
    context: "{効率性|こうりつせい}のみを{追求|ついきゅう}した{結果|けっか}、{本来|ほんらい}{守|まも}るべき{丁寧|ていねい}さが{損|そこ}なわれかねないという{懸念|けねん}が{示|しめ}されている。",
    prompt: "What concern is expressed in this sentence?",
    options: [
      { id: "a", text: "Pursuing efficiency alone could undermine the care that ought to be preserved." },
      { id: "b", text: "Efficiency has already made every process more polite and careful." },
      { id: "c", text: "Carefulness should be abandoned entirely to speed up production." },
      { id: "d", text: "There is no concern about current standards." },
    ],
    correctId: "a",
    explanation: "損なわれかねない means 'runs the risk of being damaged/undermined'.",
  },
];

interface ApiExercise {
  id: string;
  type: string;
  prompt: string;
  context?: string;
  jlptLevel?: JlptLevel;
  options?: Array<{ id: string; label?: string; text: string; isCorrect?: boolean }>;
  correctOptionId?: string;
  acceptedAnswers?: string[];
  explanation?: string;
  tags?: string[];
}

const CUSTOM_FALLBACK_EXERCISES: readonly ApiExercise[] = [
  {
    id: "fb-p1",
    type: "particle_selection",
    prompt: "駅＿＿電車に乗ります。(I get on the train at the station.)",
    options: [
      { id: "a", text: "で" },
      { id: "b", text: "を" },
      { id: "c", text: "が" },
      { id: "d", text: "は" },
    ],
    correctOptionId: "a",
    jlptLevel: "N5",
    explanation: "で marks the place of action (駅で), while に marks the vehicle boarded (電車に乗ります).",
    tags: ["particle"],
  },
  {
    id: "fb-c1",
    type: "verb_conjugation",
    prompt: "Type the plain negative (ない形) of 書く (かく · to write):",
    acceptedAnswers: ["書かない", "かかない"],
    jlptLevel: "N5",
    explanation: "Godan-ku shifts く → か and attaches ない → 書かない.",
    tags: ["conjugation", "godan-ku"],
  },
  {
    id: "fb-v1",
    type: "kanji_reading",
    prompt: "Type the hiragana reading for 「図書館」:",
    acceptedAnswers: ["としょかん"],
    jlptLevel: "N5",
    explanation: "図書館 (library) is read としょかん.",
    tags: ["kanji_reading"],
  },
  {
    id: "fb-g1",
    type: "grammar_completion",
    prompt: "音楽を聞き＿＿勉強します。(I study while listening to music.)",
    options: [
      { id: "a", text: "ながら" },
      { id: "b", text: "てから" },
      { id: "c", text: "たあとで" },
      { id: "d", text: "まえに" },
    ],
    correctOptionId: "a",
    jlptLevel: "N4",
    explanation: "V-ます stem + ながら denotes two simultaneous actions.",
    tags: ["grammar"],
  },
];

export function PracticeClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { jpHref, setActiveCourse, recordExerciseAttempt, recordExamResult } = useJpPlatform();

  const initialMode: PracticeMode =
    searchParams.get("mode") === "placement" ? "placement" : "custom";
  const initialCategory = searchParams.get("category") ?? "all";

  const [mode, setMode] = useState<PracticeMode>(initialMode);

  // Custom Practice Config
  const [selectedLevel, setSelectedLevel] = useState<string>("N5");
  const [category, setCategory] = useState<string>(initialCategory);
  const [questionCount, setQuestionCount] = useState<number>(8);
  const [customExercises, setCustomExercises] = useState<ApiExercise[]>([]);
  const [customIdx, setCustomIdx] = useState<number>(0);
  const [customLoading, setCustomLoading] = useState(false);
  const [customStarted, setCustomStarted] = useState(false);
  const [customAnswerText, setCustomAnswerText] = useState("");
  const [customFeedback, setCustomFeedback] = useState<{
    correct: boolean;
    message: string;
    expected: string;
    explanation?: string;
  } | null>(null);
  const [customScore, setCustomScore] = useState({ correct: 0, total: 0 });
  const [usedFallback, setUsedFallback] = useState(false);

  // Placement State
  const [plIdx, setPlIdx] = useState(0);
  const [plAnswers, setPlAnswers] = useState<Record<string, string>>({});
  const [plFinished, setPlFinished] = useState(false);
  const [plStartedAt, setPlStartedAt] = useState<number>(() => Date.now());
  const [overrideNotice, setOverrideNotice] = useState<string | null>(null);

  const startCustomPractice = async () => {
    setCustomLoading(true);
    setUsedFallback(false);
    setCustomIdx(0);
    setCustomScore({ correct: 0, total: 0 });
    setCustomFeedback(null);
    setCustomAnswerText("");

    try {
      const sp = new URLSearchParams({
        mode: searchParams.get("mode") === "weakness" ? "weakness" : "custom",
        level: selectedLevel,
        category,
        count: String(questionCount),
      });
      const res = await fetch(`/api/jp/exercises?${sp.toString()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { exercises?: ApiExercise[]; items?: ApiExercise[] };
      const list = json.exercises ?? json.items ?? [];
      if (list.length > 0) {
        setCustomExercises(list);
      } else {
        setCustomExercises([...CUSTOM_FALLBACK_EXERCISES]);
        setUsedFallback(true);
      }
    } catch {
      setCustomExercises([...CUSTOM_FALLBACK_EXERCISES]);
      setUsedFallback(true);
    } finally {
      setCustomLoading(false);
      setCustomStarted(true);
    }
  };

  const currentCustom = customExercises[customIdx] ?? null;

  const gradeCustomOption = (optionId: string) => {
    if (!currentCustom || customFeedback) return;
    const correctId =
      currentCustom.correctOptionId ??
      currentCustom.options?.find((o) => o.isCorrect)?.id;
    const isCorrect = optionId === correctId;
    const expectedText =
      currentCustom.options?.find((o) => o.id === correctId)?.text ?? String(correctId ?? "");
    const userText = currentCustom.options?.find((o) => o.id === optionId)?.text ?? optionId;

    setCustomFeedback({
      correct: isCorrect,
      message: isCorrect ? "Correct!" : "Not quite.",
      expected: expectedText,
      explanation: currentCustom.explanation,
    });
    setCustomScore((prev) => ({ correct: prev.correct + (isCorrect ? 1 : 0), total: prev.total + 1 }));

    recordExerciseAttempt({
      targetId: currentCustom.id,
      courseId: (currentCustom.jlptLevel?.toLowerCase() ?? "n5") as CourseId,
      jlptLevel: currentCustom.jlptLevel ?? null,
      exerciseType: currentCustom.type as Parameters<typeof recordExerciseAttempt>[0]["exerciseType"],
      dimension: "recognition",
      correct: isCorrect,
      userAnswer: userText,
      expectedAnswer: expectedText,
      prompt: currentCustom.prompt,
      mismatchHint: currentCustom.explanation,
      tags: currentCustom.tags,
    });
  };

  const gradeCustomTyped = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCustom || customFeedback || !customAnswerText.trim()) return;
    const accepted = currentCustom.acceptedAnswers ?? [];
    const res = gradeAnswer(customAnswerText, accepted, { allowKanaScriptSwap: false });
    setCustomFeedback({
      correct: res.isCorrect,
      message: res.feedback,
      expected: accepted[0] ?? "",
      explanation: currentCustom.explanation ?? res.mismatchHint,
    });
    setCustomScore((prev) => ({ correct: prev.correct + (res.isCorrect ? 1 : 0), total: prev.total + 1 }));

    recordExerciseAttempt({
      targetId: currentCustom.id,
      courseId: (currentCustom.jlptLevel?.toLowerCase() ?? "n5") as CourseId,
      jlptLevel: currentCustom.jlptLevel ?? null,
      exerciseType: currentCustom.type as Parameters<typeof recordExerciseAttempt>[0]["exerciseType"],
      dimension: "recall",
      correct: res.isCorrect,
      userAnswer: customAnswerText.trim(),
      expectedAnswer: accepted[0] ?? "",
      prompt: currentCustom.prompt,
      mismatchHint: res.mismatchHint ?? currentCustom.explanation,
      tags: currentCustom.tags,
    });
  };

  // Placement summary computation
  const placementReport = useMemo(() => {
    const skills: PlacementSkill[] = ["kana", "kanji", "vocab", "grammar", "reading"];
    const bySkill = skills.map((skill) => {
      const qs = PLACEMENT_QUESTIONS.filter((q) => q.skill === skill);
      const correct = qs.filter((q) => plAnswers[q.id] === q.correctId).length;
      const pct = qs.length > 0 ? Math.round((correct / qs.length) * 100) : 0;
      return { skill, correct, total: qs.length, pct };
    });

    const totalCorrect = PLACEMENT_QUESTIONS.filter((q) => plAnswers[q.id] === q.correctId).length;
    const total = PLACEMENT_QUESTIONS.length;
    const pct = Math.round((totalCorrect / total) * 100);

    // Recommend starting course conservatively
    let recommended: CourseId = "foundations";
    const kanaScore = bySkill.find((s) => s.skill === "kana")?.pct ?? 0;
    if (kanaScore < 100) recommended = "foundations";
    else if (totalCorrect <= 3) recommended = "n5";
    else if (totalCorrect <= 5) recommended = "n4";
    else if (totalCorrect <= 7) recommended = "n3";
    else if (totalCorrect <= 8) recommended = "n2";
    else recommended = "n1";

    const strengths = bySkill.filter((s) => s.pct >= 75).map((s) => s.skill);
    const weaknesses = bySkill.filter((s) => s.pct < 50).map((s) => s.skill);

    return { bySkill, totalCorrect, total, pct, recommended, strengths, weaknesses };
  }, [plAnswers]);

  const finishPlacement = () => {
    setPlFinished(true);
    const elapsedSeconds = Math.max(1, Math.round((Date.now() - plStartedAt) / 1000));
    recordExamResult({
      assessmentId: "placement-diagnostic-v2",
      courseId: placementReport.recommended,
      title: "Text-Only Placement Assessment",
      totalCorrect: placementReport.totalCorrect,
      totalQuestions: placementReport.total,
      elapsedSeconds,
      sectionScores: placementReport.bySkill.map((s) => ({
        sectionId: s.skill,
        title: s.skill.charAt(0).toUpperCase() + s.skill.slice(1),
        correct: s.correct,
        total: s.total,
        accuracyPct: s.pct,
      })),
    });
  };

  const chooseCourse = (courseId: CourseId) => {
    setActiveCourse(courseId);
    setOverrideNotice(`Active course set to ${COURSE_META[courseId].label}. Redirecting...`);
    window.setTimeout(() => {
      router.push(jpHref(COURSE_META[courseId].href));
    }, 550);
  };

  const currentPl = PLACEMENT_QUESTIONS[plIdx];

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <ToolPageHeader
        eyebrow="Practice & Diagnostics"
        japaneseLabel="練習・判定"
        title={mode === "placement" ? "Placement Assessment" : "Custom Cross-Level Practice"}
        description={
          mode === "placement"
            ? "Evaluate Kana, Kanji, Vocabulary, Grammar, and Reading comprehension (zero listening). You can always override the recommended starting course freely."
            : "Configure focused text-based drills across levels and categories. Wrong answers feed directly into your Mistake Notebook."
        }
        actions={
          <div className="flex gap-1.5 rounded-[6px] border p-1" style={{ borderColor: "var(--jp-border)", backgroundColor: "var(--jp-surface-deep)" }}>
            <JpButton
              size="sm"
              variant={mode === "custom" ? "primary" : "ghost"}
              ariaPressed={mode === "custom"}
              onClick={() => setMode("custom")}
            >
              <IconEdit className="h-3.5 w-3.5" />
              Custom
            </JpButton>
            <JpButton
              size="sm"
              variant={mode === "placement" ? "primary" : "ghost"}
              ariaPressed={mode === "placement"}
              onClick={() => {
                setMode("placement");
                setPlStartedAt(Date.now());
              }}
            >
              <IconCheckSquare className="h-3.5 w-3.5" />
              Placement
            </JpButton>
          </div>
        }
      />

      {mode === "custom" ? (
        !customStarted ? (
          <JpSurface padding="lg" className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="practice-level"
                  className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  Target JLPT Level
                </label>
                <select
                  id="practice-level"
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value)}
                  className="min-h-[40px] w-full rounded-[6px] border px-3 text-sm"
                  style={{
                    backgroundColor: "var(--jp-surface-deep)",
                    borderColor: "var(--jp-border)",
                    color: "var(--jp-text)",
                  }}
                >
                  <option value="all">All Levels (Mixed)</option>
                  {JLPT_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      JLPT {l}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="practice-category"
                  className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  Category
                </label>
                <select
                  id="practice-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="min-h-[40px] w-full rounded-[6px] border px-3 text-sm"
                  style={{
                    backgroundColor: "var(--jp-surface-deep)",
                    borderColor: "var(--jp-border)",
                    color: "var(--jp-text)",
                  }}
                >
                  <option value="all">All Text Categories</option>
                  <option value="kana">Kana &amp; Orthography</option>
                  <option value="kanji">Kanji Meaning &amp; Reading</option>
                  <option value="vocab">Vocabulary Recall</option>
                  <option value="grammar">Grammar &amp; Particles</option>
                  <option value="conjugation">Verb Conjugation</option>
                  <option value="sentence">Sentence Completion</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="practice-count"
                  className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  Questions
                </label>
                <select
                  id="practice-count"
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="min-h-[40px] w-full rounded-[6px] border px-3 text-sm font-mono"
                  style={{
                    backgroundColor: "var(--jp-surface-deep)",
                    borderColor: "var(--jp-border)",
                    color: "var(--jp-text)",
                  }}
                >
                  {[5, 8, 12, 20].map((n) => (
                    <option key={n} value={n}>
                      {n} questions
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
              <span className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                Text-only exercises — zero listening or speaking items.
              </span>
              <JpButton variant="primary" size="md" disabled={customLoading} onClick={startCustomPractice}>
                {customLoading ? "Generating..." : "Start Practice Session →"}
              </JpButton>
            </div>
          </JpSurface>
        ) : currentCustom ? (
          <JpSurface padding="lg" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <JpBadge tone="blue" mono>
                  {customIdx + 1} / {customExercises.length}
                </JpBadge>
                <JpBadge tone="neutral">{currentCustom.type.replace(/_/g, " ")}</JpBadge>
                {currentCustom.jlptLevel && (
                  <CourseTag courseId={currentCustom.jlptLevel.toLowerCase() as CourseId} compact />
                )}
              </div>
              <div className="font-mono text-xs tabular-nums" style={{ color: "var(--jp-text-muted)" }}>
                Score: {customScore.correct}/{customScore.total}
              </div>
            </div>

            {usedFallback && (
              <div className="rounded-[6px] border px-3 py-2 text-[11px]" style={{ borderColor: "var(--jp-border)", color: "var(--jp-text-subtle)", backgroundColor: "var(--jp-surface-deep)" }}>
                Using built-in starter drills while /api/jp/exercises warms up.
              </div>
            )}

            <JpProgressBar value={((customIdx + (customFeedback ? 1 : 0)) / customExercises.length) * 100} size="xs" />

            <div className="space-y-2 py-2">
              {currentCustom.context && (
                <div className="rounded-[6px] border px-4 py-3 text-base" style={{ backgroundColor: "var(--jp-surface-deep)", borderColor: "var(--jp-border)" }}>
                  <RubyText text={currentCustom.context} />
                </div>
              )}
              <h2 className="text-lg font-medium leading-relaxed" style={{ color: "var(--jp-text)" }}>
                {currentCustom.prompt}
              </h2>
            </div>

            {currentCustom.options && currentCustom.options.length > 0 ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {currentCustom.options.map((opt) => {
                  const correctId =
                    currentCustom.correctOptionId ??
                    currentCustom.options?.find((o) => o.isCorrect)?.id;
                  const isCorrectOpt = opt.id === correctId;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(customFeedback)}
                      onClick={() => gradeCustomOption(opt.id)}
                      className="flex min-h-[48px] items-center rounded-[6px] border px-4 py-2.5 text-left text-sm transition-colors cursor-pointer hover:border-[var(--jp-border-strong)] disabled:cursor-default"
                      style={{
                        backgroundColor: customFeedback
                          ? isCorrectOpt
                            ? "var(--jp-success-soft)"
                            : "var(--jp-surface-deep)"
                          : "var(--jp-surface-deep)",
                        borderColor: customFeedback && isCorrectOpt
                          ? "var(--jp-success)"
                          : "var(--jp-border)",
                        color: "var(--jp-text)",
                      }}
                    >
                      {opt.text}
                    </button>
                  );
                })}
              </div>
            ) : (
              <form onSubmit={gradeCustomTyped} className="space-y-3">
                <input
                  type="text"
                  value={customAnswerText}
                  onChange={(e) => setCustomAnswerText(e.target.value)}
                  disabled={Boolean(customFeedback)}
                  placeholder="Type your answer..."
                  className="min-h-[46px] w-full rounded-[6px] border px-4 text-base"
                  style={{
                    backgroundColor: "var(--jp-surface-deep)",
                    borderColor: "var(--jp-border)",
                    color: "var(--jp-text)",
                  }}
                />
                {!customFeedback && (
                  <JpButton type="submit" variant="primary" size="md" disabled={!customAnswerText.trim()}>
                    Check Answer
                  </JpButton>
                )}
              </form>
            )}

            {customFeedback && (
              <div
                className="rounded-[8px] border p-4 space-y-1.5 text-sm"
                style={{
                  backgroundColor: customFeedback.correct ? "var(--jp-success-soft)" : "var(--jp-error-soft)",
                  borderColor: customFeedback.correct
                    ? "color-mix(in srgb, var(--jp-success) 38%, transparent)"
                    : "color-mix(in srgb, var(--jp-error) 38%, transparent)",
                }}
              >
                <div className="font-semibold" style={{ color: customFeedback.correct ? "var(--jp-success)" : "var(--jp-error)" }}>
                  {customFeedback.correct ? "Correct!" : "Incorrect"}
                </div>
                {!customFeedback.correct && (
                  <p style={{ color: "var(--jp-text)" }}>
                    Expected: <strong>{customFeedback.expected}</strong>
                  </p>
                )}
                {customFeedback.explanation && (
                  <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                    {customFeedback.explanation}
                  </p>
                )}
                <div className="pt-2">
                  <JpButton
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      if (customIdx + 1 >= customExercises.length) {
                        setCustomIdx(customExercises.length);
                      } else {
                        setCustomIdx((i) => i + 1);
                        setCustomAnswerText("");
                        setCustomFeedback(null);
                      }
                    }}
                  >
                    {customIdx + 1 >= customExercises.length ? "Finish Session" : "Next Question →"}
                  </JpButton>
                </div>
              </div>
            )}
          </JpSurface>
        ) : (
          <JpSurface padding="lg" className="text-center space-y-4">
            <div className="jp-font-mincho text-3xl" style={{ color: "var(--jp-text-subtle)" }} lang="ja">
              完了
            </div>
            <h2 className="text-xl font-semibold" style={{ color: "var(--jp-text)" }}>
              Practice complete: {customScore.correct} / {customScore.total}
            </h2>
            <p className="text-sm" style={{ color: "var(--jp-text-muted)" }}>
              Your accuracy and any missed items have been synced to your local learner record.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <JpButton variant="primary" size="sm" onClick={() => setCustomStarted(false)}>
                Configure New Session
              </JpButton>
              <JpButton variant="secondary" size="sm" href={jpHref("/mistakes")}>
                Open Mistake Notebook
              </JpButton>
            </div>
          </JpSurface>
        )
      ) : plFinished ? (
        <JpSurface padding="lg" className="space-y-6">
          <div className="space-y-2 text-center border-b pb-5" style={{ borderColor: "var(--jp-border)" }}>
            <JpBadge tone="blue" mono>
              PLACEMENT COMPLETE
            </JpBadge>
            <h2 className="text-2xl font-semibold" style={{ color: "var(--jp-text)" }}>
              Recommended start: {COURSE_META[placementReport.recommended].label}
            </h2>
            <p className="text-sm" style={{ color: "var(--jp-text-muted)" }}>
              Score: {placementReport.totalCorrect} / {placementReport.total} ({placementReport.pct}%)
              across Kana, Kanji, Vocabulary, Grammar, and Reading. This is a heuristic starting
              guide — choose any course you prefer below.
            </p>
          </div>

          <div className="space-y-3">
            {placementReport.bySkill.map((s) => (
              <div key={s.skill} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="capitalize font-medium" style={{ color: "var(--jp-text)" }}>
                    {s.skill}
                  </span>
                  <span className="font-mono tabular-nums" style={{ color: "var(--jp-text-muted)" }}>
                    {s.correct}/{s.total} ({s.pct}%)
                  </span>
                </div>
                <JpProgressBar
                  value={s.pct}
                  accentColor={
                    s.pct >= 75
                      ? "var(--jp-success)"
                      : s.pct >= 50
                        ? "var(--jp-warn)"
                        : "var(--jp-error)"
                  }
                  size="sm"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded-[6px] border p-3" style={{ backgroundColor: "var(--jp-success-soft)", borderColor: "color-mix(in srgb, var(--jp-success) 32%, transparent)" }}>
              <div className="font-semibold mb-1" style={{ color: "var(--jp-success)" }}>
                Strengths
              </div>
              <p style={{ color: "var(--jp-text)" }}>
                {placementReport.strengths.length > 0
                  ? placementReport.strengths.map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(", ")
                  : "Start building fundamentals steadily from the beginning."}
              </p>
            </div>
            <div className="rounded-[6px] border p-3" style={{ backgroundColor: "var(--jp-warn-soft)", borderColor: "color-mix(in srgb, var(--jp-warn) 32%, transparent)" }}>
              <div className="font-semibold mb-1" style={{ color: "var(--jp-warn)" }}>
                Areas to strengthen
              </div>
              <p style={{ color: "var(--jp-text)" }}>
                {placementReport.weaknesses.length > 0
                  ? placementReport.weaknesses.map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(", ")
                  : "Balanced profile across tested text skills."}
              </p>
            </div>
          </div>

          {overrideNotice && (
            <div className="rounded-[6px] border px-3 py-2 text-xs" style={{ borderColor: "var(--jp-success)", color: "var(--jp-success)", backgroundColor: "var(--jp-success-soft)" }}>
              {overrideNotice}
            </div>
          )}

          <div className="space-y-3 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <JpButton variant="primary" size="md" onClick={() => chooseCourse(placementReport.recommended)}>
                Accept {COURSE_META[placementReport.recommended].label} →
              </JpButton>
              <JpButton
                variant="ghost"
                size="sm"
                onClick={() => {
                  setPlAnswers({});
                  setPlIdx(0);
                  setPlFinished(false);
                  setPlStartedAt(Date.now());
                }}
              >
                Retake Assessment
              </JpButton>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span style={{ color: "var(--jp-text-subtle)" }}>Or override freely:</span>
              {(["foundations", "n5", "n4", "n3", "n2", "n1"] as CourseId[]).map((cid) => (
                <JpButton key={cid} size="sm" variant="secondary" onClick={() => chooseCourse(cid)}>
                  {COURSE_META[cid].label}
                </JpButton>
              ))}
            </div>
          </div>
        </JpSurface>
      ) : (
        <JpSurface padding="lg" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <JpBadge tone="blue" mono>
                Question {plIdx + 1} / {PLACEMENT_QUESTIONS.length}
              </JpBadge>
              <JpBadge tone="pink">{currentPl.skill}</JpBadge>
              <CourseTag courseId={currentPl.levelWeight} compact />
            </div>
            <span className="font-mono text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
              Zero listening · text-only diagnostic
            </span>
          </div>

          <JpProgressBar value={((plIdx + 1) / PLACEMENT_QUESTIONS.length) * 100} size="xs" />

          <div className="space-y-3 py-2">
            {currentPl.context && (
              <div
                className="rounded-[6px] border px-4 py-3 text-base leading-relaxed"
                style={{
                  backgroundColor: "var(--jp-surface-deep)",
                  borderColor: "var(--jp-border)",
                  color: "var(--jp-text)",
                }}
              >
                <RubyText text={currentPl.context} />
              </div>
            )}
            <h2 className="text-lg font-medium leading-relaxed" style={{ color: "var(--jp-text)" }}>
              {currentPl.prompt}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {currentPl.options.map((opt) => {
              const selected = plAnswers[currentPl.id] === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPlAnswers((prev) => ({ ...prev, [currentPl.id]: opt.id }))}
                  className="flex min-h-[48px] items-center rounded-[6px] border px-4 py-2.5 text-left text-sm transition-colors cursor-pointer hover:border-[var(--jp-border-strong)]"
                  style={{
                    backgroundColor: selected ? "var(--jp-blue-soft)" : "var(--jp-surface-deep)",
                    borderColor: selected ? "var(--jp-blue-hi)" : "var(--jp-border)",
                    color: "var(--jp-text)",
                  }}
                >
                  {opt.text}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
            <JpButton
              variant="secondary"
              size="sm"
              disabled={plIdx <= 0}
              onClick={() => setPlIdx((i) => Math.max(0, i - 1))}
            >
              Previous
            </JpButton>
            {plIdx + 1 < PLACEMENT_QUESTIONS.length ? (
              <JpButton
                variant="primary"
                size="sm"
                disabled={!plAnswers[currentPl.id]}
                onClick={() => setPlIdx((i) => i + 1)}
              >
                Next Question →
              </JpButton>
            ) : (
              <JpButton
                variant="primary"
                size="sm"
                disabled={!plAnswers[currentPl.id]}
                onClick={finishPlacement}
              >
                View Recommendation →
              </JpButton>
            )}
          </div>
        </JpSurface>
      )}
    </div>
  );
}
