"use client";

import React, { useMemo, useState } from "react";
import {
  CONFUSABLE_PAIRS,
  CORE_RADICALS,
  HIRAGANA_ENTRIES,
  KATAKANA_ENTRIES,
} from "../../../../data/curriculum/foundations";
import { useJpPlatform, type ExamSectionScore } from "@/context/JpPlatformContext";
import { JpBadge, JpButton, JpProgressBar, JpSurface } from "@/components/jp/ui";

interface AssessmentItem {
  id: string;
  sectionId: string;
  sectionTitle: string;
  promptChar: string;
  promptText: string;
  options: string[];
  correct: string;
  explanation: string;
}

function shuffle<T>(arr: readonly T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const MORA_QUESTIONS: Omit<AssessmentItem, "id" | "sectionId" | "sectionTitle">[] = [
  {
    promptChar: "きって",
    promptText: "How many morae (rhythmic beats) are in きって (stamp)?",
    options: ["2 morae", "3 morae", "4 morae", "1 mora"],
    correct: "3 morae",
    explanation: "き・っ・て = 3 morae. Small っ occupies 1 full rhythmic beat.",
  },
  {
    promptChar: "きょう",
    promptText: "How many morae are in きょう (today)?",
    options: ["1 mora", "2 morae", "3 morae", "4 morae"],
    correct: "2 morae",
    explanation: "きょ・う = 2 morae. Yōon digraph きょ merges into 1 mora, and う adds 1 mora.",
  },
  {
    promptChar: "びょういん vs びよういん",
    promptText: "Which spelling means \"hospital\"?",
    options: ["びょういん (small ょ)", "びよういん (full よ)", "びょいん", "びゅういん"],
    correct: "びょういん (small ょ)",
    explanation: "びょういん (4 morae) = hospital; びよういん (5 morae) = beauty salon.",
  },
  {
    promptChar: "わたし＿ がっこう＿ いきます",
    promptText: "Which kana correctly spell the topic and direction particles?",
    options: ["は / へ", "わ / え", "は / え", "わ / へ"],
    correct: "は / へ",
    explanation: "Historical particle spelling keeps は (read wa) for topic and へ (read e) for direction.",
  },
  {
    promptChar: "おばさん vs おばあさん",
    promptText: "What does the extra あ in おばあさん change?",
    options: ["aunt → grandmother", "mother → aunt", "sister → grandmother", "No meaning change"],
    correct: "aunt → grandmother",
    explanation: "Vowel length is phonemic in Japanese: おばさん (aunt) vs おばあさん (grandmother).",
  },
  {
    promptChar: "ビル vs ビール",
    promptText: "What is the role of ー in ビール?",
    options: ["Doubles the consonant", "Lengthens the vowel by 1 mora (beer vs building)", "Marks foreign stress", "Silent decoration"],
    correct: "Lengthens the vowel by 1 mora (beer vs building)",
    explanation: "The chōonpu bar ー extends the preceding vowel by 1 mora: ビル (building) vs ビール (beer).",
  },
];

function buildAssessmentItems(): AssessmentItem[] {
  const items: AssessmentItem[] = [];

  // 1. Hiragana (4)
  const hiraPool = HIRAGANA_ENTRIES.filter((e) => e.category === "basic" || e.category === "dakuten" || e.category === "yoon");
  shuffle(hiraPool)
    .slice(0, 4)
    .forEach((e, i) => {
      const distractors = shuffle(hiraPool.filter((x) => x.romajiHepburn !== e.romajiHepburn))
        .map((x) => x.romajiHepburn)
        .filter((v, idx, a) => a.indexOf(v) === idx)
        .slice(0, 3);
      items.push({
        id: `a-hira-${i}`,
        sectionId: "hiragana",
        sectionTitle: "Hiragana Core & Yōon",
        promptChar: e.character,
        promptText: "Select the Hepburn reading of this hiragana.",
        options: shuffle([e.romajiHepburn, ...distractors]),
        correct: e.romajiHepburn,
        explanation: `${e.character} = "${e.romajiHepburn}" (${e.exampleWord} — ${e.exampleMeaning}).`,
      });
    });

  // 2. Katakana (4)
  const kataPool = KATAKANA_ENTRIES.filter((e) => e.category === "basic" || e.category === "dakuten" || e.category === "yoon");
  shuffle(kataPool)
    .slice(0, 4)
    .forEach((e, i) => {
      const distractors = shuffle(kataPool.filter((x) => x.romajiHepburn !== e.romajiHepburn))
        .map((x) => x.romajiHepburn)
        .filter((v, idx, a) => a.indexOf(v) === idx)
        .slice(0, 3);
      items.push({
        id: `a-kata-${i}`,
        sectionId: "katakana",
        sectionTitle: "Katakana Core & Voiced",
        promptChar: e.character,
        promptText: "Select the Hepburn reading of this katakana.",
        options: shuffle([e.romajiHepburn, ...distractors]),
        correct: e.romajiHepburn,
        explanation: `${e.character} = "${e.romajiHepburn}" (${e.exampleWord} — ${e.exampleMeaning}).`,
      });
    });

  // 3. Extended Katakana (4)
  const extPool = KATAKANA_ENTRIES.filter((e) => e.category === "extended");
  shuffle(extPool)
    .slice(0, 4)
    .forEach((e, i) => {
      const distractors = shuffle(extPool.filter((x) => x.romajiHepburn !== e.romajiHepburn))
        .map((x) => x.romajiHepburn)
        .slice(0, 3);
      items.push({
        id: `a-ext-${i}`,
        sectionId: "extended",
        sectionTitle: "Extended Foreign Katakana",
        promptChar: e.character,
        promptText: "Identify this extended loanword katakana combination.",
        options: shuffle([e.romajiHepburn, ...distractors]),
        correct: e.romajiHepburn,
        explanation: `${e.character} = "${e.romajiHepburn}", used in ${e.exampleWord} (${e.exampleMeaning}).`,
      });
    });

  // 4. Confusable Pairs (4)
  shuffle(CONFUSABLE_PAIRS)
    .slice(0, 4)
    .forEach((pair, i) => {
      const targetChar = pair.characters[Math.floor(Math.random() * pair.characters.length)];
      const entryPool = pair.script === "hiragana" ? HIRAGANA_ENTRIES : KATAKANA_ENTRIES;
      const targetEntry = entryPool.find((e) => e.character === targetChar);
      const correct = targetEntry?.romajiHepburn ?? targetChar;
      const opts = Array.from(
        new Set(
          pair.characters.map((ch) => entryPool.find((e) => e.character === ch)?.romajiHepburn ?? ch)
        )
      );
      if (opts.length < 4) {
        opts.push(
          ...shuffle(entryPool.filter((e) => e.category === "basic" && !opts.includes(e.romajiHepburn)))
            .map((e) => e.romajiHepburn)
            .slice(0, 4 - opts.length)
        );
      }
      items.push({
        id: `a-conf-${i}`,
        sectionId: "confusables",
        sectionTitle: "Confusable Character Pairs",
        promptChar: targetChar,
        promptText: `From look-alike group (${pair.label}), which reading is this?`,
        options: shuffle(opts),
        correct,
        explanation: pair.distinguishingRule,
      });
    });

  // 5. Core Radicals (4)
  shuffle(CORE_RADICALS)
    .slice(0, 4)
    .forEach((r, i) => {
      const distractors = shuffle(CORE_RADICALS.filter((x) => x.id !== r.id))
        .map((x) => x.nameEn)
        .slice(0, 3);
      items.push({
        id: `a-rad-${i}`,
        sectionId: "radicals",
        sectionTitle: "Core Radicals & Components",
        promptChar: r.character,
        promptText: "Select the core meaning of this kanji component.",
        options: shuffle([r.nameEn, ...distractors]),
        correct: r.nameEn,
        explanation: `${r.character} (${r.nameJa}) = ${r.meaning}. Seen in ${r.exampleKanji.join("・")}.`,
      });
    });

  // 6. Mora & Long-Vowel Rules (4)
  shuffle(MORA_QUESTIONS)
    .slice(0, 4)
    .forEach((q, i) => {
      items.push({
        ...q,
        id: `a-mora-${i}`,
        sectionId: "mora",
        sectionTitle: "Mora & Long-Vowel Rules",
        options: shuffle(q.options),
      });
    });

  return items;
}

export function FoundationsAssessmentClient() {
  const { recordExamResult, setActiveCourse, jpHref } = useJpPlatform();
  const [phase, setPhase] = useState<"intro" | "testing" | "results">("intro");
  const [items, setItems] = useState<AssessmentItem[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [startedAt, setStartedAt] = useState<number>(0);
  const [sectionScores, setSectionScores] = useState<ExamSectionScore[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const startAssessment = () => {
    setItems(buildAssessmentItems());
    setAnswers({});
    setIndex(0);
    setStartedAt(Date.now());
    setSectionScores([]);
    setPhase("testing");
  };

  const finishAssessment = (finalAnswers: Record<string, string>) => {
    const elapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    setElapsedSeconds(elapsed);

    const bySection = new Map<string, { title: string; correct: number; total: number }>();
    let totalCorrect = 0;
    for (const item of items) {
      const ok = finalAnswers[item.id] === item.correct;
      if (ok) totalCorrect += 1;
      const cur = bySection.get(item.sectionId) ?? {
        title: item.sectionTitle,
        correct: 0,
        total: 0,
      };
      cur.total += 1;
      if (ok) cur.correct += 1;
      bySection.set(item.sectionId, cur);
    }

    const scores: ExamSectionScore[] = Array.from(bySection.entries()).map(([sectionId, s]) => ({
      sectionId,
      title: s.title,
      correct: s.correct,
      total: s.total,
      accuracyPct: Math.round((s.correct / s.total) * 100),
    }));
    setSectionScores(scores);

    recordExamResult({
      assessmentId: "foundations-exit",
      courseId: "foundations",
      title: "Foundations → N5 Transition Check",
      totalCorrect,
      totalQuestions: items.length,
      elapsedSeconds: elapsed,
      sectionScores: scores,
    });
    setPhase("results");
  };

  const current = items[index];
  const totalCorrect = useMemo(
    () => items.filter((it) => answers[it.id] === it.correct).length,
    [items, answers]
  );
  const overallPct = items.length > 0 ? Math.round((totalCorrect / items.length) * 100) : 0;

  if (phase === "intro") {
    return (
      <JpSurface tone="notebook" padding="lg" className="mx-auto max-w-2xl space-y-6">
        <div className="space-y-2">
          <JpBadge tone="blue" mono>Written Readiness Check · 24 Items</JpBadge>
          <h2 className="text-xl font-semibold" style={{ color: "var(--jp-text)" }}>
            Foundations → JLPT N5 Transition Assessment
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
            Check your comfort with Hiragana, Katakana, extended loanword pairs, confusable shapes,
            50 core radicals, and mora/long-vowel rules before beginning JLPT N5. Strictly
            text-only — zero listening items.
          </p>
        </div>

        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs" style={{ color: "var(--jp-text-muted)" }}>
          <li>• Hiragana Core &amp; Yōon (4 items)</li>
          <li>• Katakana Core &amp; Voiced (4 items)</li>
          <li>• Extended Foreign Katakana (4 items)</li>
          <li>• Confusable Character Pairs (4 items)</li>
          <li>• Core Radicals &amp; Components (4 items)</li>
          <li>• Mora &amp; Long-Vowel Rules (4 items)</li>
        </ul>

        <p className="text-xs leading-relaxed border-t pt-4" style={{ borderColor: "var(--jp-border)", color: "var(--jp-text-subtle)" }}>
          Note: This check is purely advisory. JLPT N5 is never locked regardless of your score — you are always free to jump forward or revisit specific Foundations charts.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <JpButton variant="primary" size="lg" onClick={startAssessment}>
            Begin Assessment →
          </JpButton>
          <JpButton href={jpHref("/foundations/practice")} variant="secondary" size="lg">
            Practice First
          </JpButton>
        </div>
      </JpSurface>
    );
  }

  if (phase === "testing" && current) {
    const picked = answers[current.id];
    return (
      <JpSurface padding="lg" className="mx-auto max-w-2xl space-y-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <JpBadge tone="blue" mono>{current.sectionTitle}</JpBadge>
            <span className="font-mono text-xs" style={{ color: "var(--jp-text-subtle)" }}>
              Question {index + 1} / {items.length}
            </span>
          </div>
          <JpProgressBar value={((index + 1) / items.length) * 100} accentColor="var(--jp-course-foundations)" />
        </div>

        <div className="py-4 text-center space-y-3">
          <div
            className="jp-font-mincho text-5xl sm:text-6xl leading-snug"
            style={{ color: "var(--jp-text)" }}
            lang="ja"
          >
            {current.promptChar}
          </div>
          <p className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
            {current.promptText}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {current.options.map((opt) => {
            const selected = picked === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  const next = { ...answers, [current.id]: opt };
                  setAnswers(next);
                  if (index + 1 < items.length) {
                    setTimeout(() => setIndex(index + 1), 160);
                  } else {
                    finishAssessment(next);
                  }
                }}
                className="min-h-[52px] rounded-[8px] border px-4 py-3 text-sm font-medium transition-colors cursor-pointer hover:bg-[var(--jp-surface-hover)] hover:border-[var(--jp-border-strong)]"
                style={{
                  backgroundColor: selected ? "var(--jp-blue-soft)" : "var(--jp-surface-deep)",
                  borderColor: selected ? "var(--jp-blue-hi)" : "var(--jp-border)",
                  color: selected ? "var(--jp-blue-hi)" : "var(--jp-text)",
                }}
              >
                {opt}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2">
          <JpButton
            variant="ghost"
            size="sm"
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
          >
            ← Back
          </JpButton>
          <JpButton
            variant="ghost"
            size="sm"
            onClick={() => finishAssessment(answers)}
          >
            Finish Early
          </JpButton>
        </div>
      </JpSurface>
    );
  }

  const readyForN5 = overallPct >= 75;
  const strengths = sectionScores.filter((s) => s.accuracyPct >= 75);
  const weaknesses = sectionScores.filter((s) => s.accuracyPct < 75);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <JpSurface tone="notebook" padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <JpBadge tone={readyForN5 ? "success" : "warn"} mono>
            {readyForN5 ? "Recommended: Transition to N5" : "Recommended: Targeted Revision"}
          </JpBadge>
          <span className="font-mono text-xs" style={{ color: "var(--jp-text-subtle)" }}>
            Completed in {elapsedSeconds}s
          </span>
        </div>

        <div className="space-y-1">
          <h2 className="text-2xl font-semibold" style={{ color: "var(--jp-text)" }}>
            {totalCorrect} / {items.length} ({overallPct}%)
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
            {readyForN5
              ? "Your Foundations recognition across kana, confusable pairs, radicals, and mora rules is steady. You are well prepared to start JLPT N5 — and you can revisit any chart anytime."
              : "You have a good starting picture, with a few sections worth reinforcing before diving into N5 kanji and grammar. N5 remains completely unlocked if you prefer to proceed now."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <JpButton
            href={jpHref("/learn/n5")}
            variant={readyForN5 ? "primary" : "secondary"}
            onClick={() => setActiveCourse("n5")}
          >
            {readyForN5 ? "Start JLPT N5 →" : "Continue to N5 Anyway →"}
          </JpButton>
          <JpButton href={jpHref("/foundations/practice")} variant={readyForN5 ? "secondary" : "primary"}>
            Practice Weak Areas
          </JpButton>
          <JpButton variant="ghost" onClick={startAssessment}>
            Retake Assessment
          </JpButton>
        </div>
      </JpSurface>

      {/* Section Breakdown */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {sectionScores.map((s) => (
          <JpSurface key={s.sectionId} padding="md" className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold" style={{ color: "var(--jp-text)" }}>
                {s.title}
              </span>
              <span
                className="font-mono text-xs tabular-nums"
                style={{ color: s.accuracyPct >= 75 ? "var(--jp-success)" : "var(--jp-warn)" }}
              >
                {s.correct}/{s.total} ({s.accuracyPct}%)
              </span>
            </div>
            <JpProgressBar
              value={s.accuracyPct}
              accentColor={s.accuracyPct >= 75 ? "var(--jp-success)" : "var(--jp-warn)"}
            />
          </JpSurface>
        ))}
      </div>

      {/* Strengths / Weaknesses summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <JpSurface padding="md" className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-[0.06em]" style={{ color: "var(--jp-success)" }}>
            Strengths (≥75%)
          </h3>
          {strengths.length > 0 ? (
            <ul className="space-y-1 text-xs" style={{ color: "var(--jp-text-muted)" }}>
              {strengths.map((s) => (
                <li key={s.sectionId}>• {s.title} ({s.accuracyPct}%)</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
              Spend a few short sessions in Practice to build your first steady sections.
            </p>
          )}
        </JpSurface>
        <JpSurface padding="md" className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-[0.06em]" style={{ color: "var(--jp-warn)" }}>
            Focus Areas (&lt;75%)
          </h3>
          {weaknesses.length > 0 ? (
            <ul className="space-y-1 text-xs" style={{ color: "var(--jp-text-muted)" }}>
              {weaknesses.map((s) => (
                <li key={s.sectionId}>• {s.title} ({s.accuracyPct}%)</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
              No major weak sections detected in this check.
            </p>
          )}
        </JpSurface>
      </div>

      {/* Item Review */}
      <section className="space-y-3">
        <h3 className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: "var(--jp-text-subtle)" }}>
          Answer Explanations
        </h3>
        <JpSurface padding="none">
          <ul className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
            {items.map((item) => {
              const userAns = answers[item.id] ?? "(skipped)";
              const ok = userAns === item.correct;
              return (
                <li key={item.id} className="p-3.5 text-xs space-y-1" style={{ borderColor: "var(--jp-border)" }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="jp-font-mincho text-base" style={{ color: "var(--jp-text)" }} lang="ja">
                        {item.promptChar}
                      </span>
                      <span style={{ color: "var(--jp-text-subtle)" }}>{item.sectionTitle}</span>
                    </div>
                    <JpBadge tone={ok ? "success" : "error"} mono>
                      {ok ? "Correct" : `You: ${userAns} → ${item.correct}`}
                    </JpBadge>
                  </div>
                  <p style={{ color: "var(--jp-text-muted)" }}>{item.explanation}</p>
                </li>
              );
            })}
          </ul>
        </JpSurface>
      </section>
    </div>
  );
}
