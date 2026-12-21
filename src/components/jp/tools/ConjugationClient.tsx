"use client";

import React, { useMemo, useState } from "react";
import {
  ALL_CONJUGATION_FORMS,
  conjugate,
  CONJUGATION_FORM_LABELS,
  gradeAnswer,
  type ConjugationForm,
  type VerbClass,
} from "@/lib/jp/engine";
import {
  IconCheckSquare,
  IconRepeat,
  IconSearch,
  JpBadge,
  JpButton,
  JpSurface,
} from "@/components/jp/ui";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { ToolPageHeader } from "./ToolPageHeader";

interface PresetWord {
  surface: string;
  reading: string;
  meaning: string;
  verbClass: VerbClass;
  note?: string;
}

const PRESET_WORDS: readonly PresetWord[] = [
  { surface: "食べる", reading: "たべる", meaning: "to eat", verbClass: "ichidan" },
  {
    surface: "行く",
    reading: "いく",
    meaning: "to go",
    verbClass: "godan-iku",
    note: "Exception: 行って / 行った",
  },
  {
    surface: "する",
    reading: "する",
    meaning: "to do",
    verbClass: "suru",
    note: "Irregular Group 3",
  },
  {
    surface: "来る",
    reading: "くる",
    meaning: "to come",
    verbClass: "kuru",
    note: "Irregular kanji reading く / き / こ",
  },
  {
    surface: "いい",
    reading: "いい",
    meaning: "good",
    verbClass: "adj-i",
    note: "Exception: よくない / よかった / よくて",
  },
  { surface: "書く", reading: "かく", meaning: "to write", verbClass: "godan-ku" },
  { surface: "泳ぐ", reading: "およぐ", meaning: "to swim", verbClass: "godan-gu" },
  { surface: "話す", reading: "はなす", meaning: "to speak", verbClass: "godan-su" },
  { surface: "待つ", reading: "まつ", meaning: "to wait", verbClass: "godan-tsu" },
  { surface: "読む", reading: "よむ", meaning: "to read", verbClass: "godan-mu" },
  { surface: "遊ぶ", reading: "あそぶ", meaning: "to play", verbClass: "godan-bu" },
  { surface: "買う", reading: "かう", meaning: "to buy", verbClass: "godan-u" },
  { surface: "死ぬ", reading: "しぬ", meaning: "to die", verbClass: "godan-nu" },
  { surface: "走る", reading: "はしる", meaning: "to run", verbClass: "godan-ru" },
  { surface: "静か", reading: "しずか", meaning: "quiet", verbClass: "adj-na" },
  { surface: "高い", reading: "たかい", meaning: "tall / expensive", verbClass: "adj-i" },
];

const DRILLABLE_FORMS: readonly ConjugationForm[] = [
  "polite",
  "negative",
  "past",
  "negative_past",
  "te",
  "potential",
  "passive",
  "causative",
  "conditional_ba",
  "volitional",
  "desire_tai",
];

const CONJUGATABLE_SET = new Set<string>([
  "ichidan",
  "godan-u",
  "godan-ku",
  "godan-gu",
  "godan-su",
  "godan-tsu",
  "godan-nu",
  "godan-bu",
  "godan-mu",
  "godan-ru",
  "godan-iku",
  "suru",
  "kuru",
  "adj-i",
  "adj-na",
  "copula",
]);

interface SearchResultHit {
  id: string;
  headword: string;
  primaryReading: string;
  primaryGlossEn: string;
  verbClass: string | null;
}

export function ConjugationClient() {
  const { recordExerciseAttempt } = useJpPlatform();

  const [mode, setMode] = useState<"explorer" | "drill">("explorer");
  const [selectedWord, setSelectedWord] = useState<PresetWord>(PRESET_WORDS[0]);

  // JMdict search inside Explorer
  const [searchQuery, setSearchQuery] = useState("");
  const [searchHits, setSearchHits] = useState<SearchResultHit[]>([]);
  const [searching, setSearching] = useState(false);

  // Drill Trainer state
  const [selectedForms, setSelectedForms] = useState<ConjugationForm[]>([
    "polite",
    "negative",
    "past",
    "te",
    "potential",
  ]);
  const [classFilter, setClassFilter] = useState<"all" | "godan" | "ichidan" | "irregular" | "adj">("all");
  const [drillWord, setDrillWord] = useState<PresetWord>(PRESET_WORDS[1]);
  const [drillForm, setDrillForm] = useState<ConjugationForm>("te");
  const [drillInput, setDrillInput] = useState("");
  const [drillFeedback, setDrillFeedback] = useState<{
    isCorrect: boolean;
    message: string;
    hint?: string;
    expectedSurface: string;
    expectedReading: string;
    ruleSteps: string[];
    exceptionNote?: string;
  } | null>(null);
  const [drillStats, setDrillStats] = useState({ correct: 0, total: 0 });

  const forms = useMemo(
    () => conjugate(selectedWord.surface, selectedWord.reading, selectedWord.verbClass),
    [selectedWord]
  );

  const handleDictionarySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const sp = new URLSearchParams({
        q: searchQuery.trim(),
        type: "vocab",
        pageSize: "12",
      });
      const res = await fetch(`/api/jp/dictionary?${sp.toString()}`, { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as { vocab?: SearchResultHit[] };
      const conjugatable = (json.vocab ?? []).filter(
        (v) => v.verbClass && CONJUGATABLE_SET.has(v.verbClass === "adj-ix" ? "adj-i" : v.verbClass)
      );
      setSearchHits(conjugatable);
    } finally {
      setSearching(false);
    }
  };

  const drillPool = useMemo(() => {
    return PRESET_WORDS.filter((w) => {
      if (classFilter === "all") return true;
      if (classFilter === "ichidan") return w.verbClass === "ichidan";
      if (classFilter === "godan") return w.verbClass.startsWith("godan");
      if (classFilter === "irregular") return w.verbClass === "suru" || w.verbClass === "kuru" || w.verbClass === "godan-iku";
      if (classFilter === "adj") return w.verbClass === "adj-i" || w.verbClass === "adj-na";
      return true;
    });
  }, [classFilter]);

  const pickNextDrill = () => {
    const pool = drillPool.length > 0 ? drillPool : PRESET_WORDS;
    const formPool = selectedForms.length > 0 ? selectedForms : DRILLABLE_FORMS;
    const nextW = pool[Math.floor(Math.random() * pool.length)];
    const nextF = formPool[Math.floor(Math.random() * formPool.length)];
    setDrillWord(nextW);
    setDrillForm(nextF);
    setDrillInput("");
    setDrillFeedback(null);
  };

  const handleGradeDrill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!drillInput.trim()) return;
    const all = conjugate(drillWord.surface, drillWord.reading, drillWord.verbClass);
    const target = all.find((c) => c.form === drillForm);
    if (!target) return;

    const accepted = Array.from(new Set([target.surface, target.reading]));
    const graded = gradeAnswer(drillInput, accepted, {
      mode: "japanese",
      allowKanaScriptSwap: false,
    });

    setDrillStats((prev) => ({
      correct: prev.correct + (graded.isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));

    setDrillFeedback({
      isCorrect: graded.isCorrect,
      message: graded.feedback,
      hint: graded.mismatchHint,
      expectedSurface: target.surface,
      expectedReading: target.reading,
      ruleSteps: target.ruleSteps,
      exceptionNote: target.exceptionNote,
    });

    recordExerciseAttempt({
      targetId: `conj:${drillWord.surface}`,
      targetType: "vocab",
      courseId: "n5",
      jlptLevel: "N5",
      exerciseType: "verb_conjugation",
      dimension: "recall",
      correct: graded.isCorrect,
      userAnswer: drillInput.trim(),
      expectedAnswer: target.surface,
      prompt: `Conjugate ${drillWord.surface} (${drillWord.reading}) to ${CONJUGATION_FORM_LABELS[drillForm]}`,
      mismatchHint: graded.mismatchHint,
      tags: ["conjugation", drillWord.verbClass, drillForm],
    });
  };

  const toggleFormSelection = (form: ConjugationForm) => {
    setSelectedForms((prev) =>
      prev.includes(form)
        ? prev.length > 1
          ? prev.filter((f) => f !== form)
          : prev
        : [...prev, form]
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <ToolPageHeader
        eyebrow="Morphology Tool"
        japaneseLabel="活用"
        title="Conjugation Explorer & Trainer"
        description="Inspect all 16 verb and adjective inflections with step-by-step rule chains, search any conjugatable JMdict entry, and drill strict kana/kanji answers."
        actions={
          <div className="flex gap-1.5 rounded-[6px] border p-1" style={{ borderColor: "var(--jp-border)", backgroundColor: "var(--jp-surface-deep)" }}>
            <JpButton
              size="sm"
              variant={mode === "explorer" ? "primary" : "ghost"}
              ariaPressed={mode === "explorer"}
              onClick={() => setMode("explorer")}
            >
              <IconRepeat className="h-3.5 w-3.5" />
              Explorer
            </JpButton>
            <JpButton
              size="sm"
              variant={mode === "drill" ? "primary" : "ghost"}
              ariaPressed={mode === "drill"}
              onClick={() => setMode("drill")}
            >
              <IconCheckSquare className="h-3.5 w-3.5" />
              Drill Trainer
            </JpButton>
          </div>
        }
      />

      {mode === "explorer" ? (
        <div className="space-y-6">
          {/* Presets & JMdict Search */}
          <JpSurface padding="md" className="space-y-4">
            <form onSubmit={handleDictionarySearch} className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search any JMdict verb or adjective (e.g. 飲む, 忘れる, 嬉しい)..."
                  aria-label="Search conjugatable JMdict word"
                  className="min-h-[42px] w-full rounded-[6px] border py-2 pl-10 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--jp-blue-hi)]"
                  style={{
                    backgroundColor: "var(--jp-surface-deep)",
                    borderColor: "var(--jp-border)",
                    color: "var(--jp-text)",
                  }}
                />
              </div>
              <JpButton type="submit" variant="secondary" size="md" disabled={searching}>
                {searching ? "Searching..." : "Search JMdict"}
              </JpButton>
            </form>

            {searchHits.length > 0 && (
              <div className="flex flex-wrap gap-2 border-t pt-3" style={{ borderColor: "var(--jp-border)" }}>
                <span className="w-full font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                  JMdict matches (click to inspect):
                </span>
                {searchHits.map((hit) => {
                  const vc = (hit.verbClass === "adj-ix" ? "adj-i" : hit.verbClass) as VerbClass;
                  return (
                    <button
                      key={hit.id}
                      type="button"
                      onClick={() =>
                        setSelectedWord({
                          surface: hit.headword,
                          reading: hit.primaryReading,
                          meaning: hit.primaryGlossEn,
                          verbClass: vc,
                        })
                      }
                      className="rounded-[6px] border px-2.5 py-1.5 text-left text-xs transition-colors hover:border-[var(--jp-border-strong)] cursor-pointer"
                      style={{
                        backgroundColor: "var(--jp-surface-deep)",
                        borderColor: "var(--jp-border)",
                        color: "var(--jp-text)",
                      }}
                    >
                      <span className="jp-font-mincho font-semibold mr-1.5" lang="ja">{hit.headword}</span>
                      <span style={{ color: "var(--jp-text-subtle)" }}>{hit.verbClass}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div>
              <div className="mb-2 font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                Common Presets (including key exceptions)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_WORDS.map((w) => {
                  const active = selectedWord.surface === w.surface && selectedWord.verbClass === w.verbClass;
                  return (
                    <button
                      key={`${w.surface}-${w.verbClass}`}
                      type="button"
                      onClick={() => setSelectedWord(w)}
                      className="inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1.5 text-xs transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? "var(--jp-blue-soft)" : "var(--jp-surface-deep)",
                        borderColor: active ? "var(--jp-blue-hi)" : "var(--jp-border)",
                        color: active ? "var(--jp-text)" : "var(--jp-text-muted)",
                      }}
                    >
                      <span className="jp-font-mincho text-sm font-medium" lang="ja">
                        {w.surface}
                      </span>
                      <span className="font-mono text-[10px] opacity-65">{w.verbClass}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </JpSurface>

          {/* Active Word Banner + 16-Form Table */}
          <JpSurface padding="lg">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: "var(--jp-border)" }}>
              <div className="space-y-1">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="jp-font-mincho text-4xl font-semibold" style={{ color: "var(--jp-text)" }} lang="ja">
                    {selectedWord.surface}
                  </span>
                  <span className="text-lg" style={{ color: "var(--jp-blue-hi)" }} lang="ja">
                    {selectedWord.reading}
                  </span>
                  <JpBadge tone="pink" mono>
                    {selectedWord.verbClass}
                  </JpBadge>
                </div>
                <p className="text-sm" style={{ color: "var(--jp-text-muted)" }}>
                  {selectedWord.meaning}
                  {selectedWord.note && (
                    <span className="ml-2 font-medium" style={{ color: "var(--jp-warn)" }}>
                      · {selectedWord.note}
                    </span>
                  )}
                </p>
              </div>
              <span className="font-mono text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                {ALL_CONJUGATION_FORMS.length} forms
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {forms.map((f) => (
                <div
                  key={f.form}
                  className="rounded-[6px] border p-3.5 space-y-1.5"
                  style={{
                    backgroundColor: "var(--jp-surface-deep)",
                    borderColor: f.exceptionNote
                      ? "color-mix(in srgb, var(--jp-warn) 38%, transparent)"
                      : "var(--jp-border)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium" style={{ color: "var(--jp-text-subtle)" }}>
                      {f.label}
                    </span>
                    {f.exceptionNote && <JpBadge tone="warn">Exception</JpBadge>}
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="jp-font-mincho text-xl font-semibold" style={{ color: "var(--jp-text)" }} lang="ja">
                      {f.surface}
                    </span>
                    <span className="text-xs" style={{ color: "var(--jp-blue-hi)" }} lang="ja">
                      {f.reading}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                    {f.ruleSteps.join(" → ")}
                  </div>
                  {f.exceptionNote && (
                    <p className="text-[11px] font-medium" style={{ color: "var(--jp-warn)" }}>
                      {f.exceptionNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </JpSurface>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Drill Config Sidebar */}
          <JpSurface tone="sidebar" padding="md" className="lg:col-span-4 space-y-4">
            <div>
              <div className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                Word Group
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "godan", label: "Godan" },
                    { id: "ichidan", label: "Ichidan" },
                    { id: "irregular", label: "Irregular" },
                    { id: "adj", label: "Adjectives" },
                  ] as const
                ).map((g) => (
                  <JpButton
                    key={g.id}
                    size="sm"
                    variant={classFilter === g.id ? "subtle" : "secondary"}
                    ariaPressed={classFilter === g.id}
                    onClick={() => setClassFilter(g.id)}
                  >
                    {g.label}
                  </JpButton>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                Target Forms ({selectedForms.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DRILLABLE_FORMS.map((f) => {
                  const active = selectedForms.includes(f);
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => toggleFormSelection(f)}
                      className="rounded-[4px] border px-2 py-1 text-[11px] transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? "var(--jp-blue-soft)" : "transparent",
                        borderColor: active ? "var(--jp-blue-hi)" : "var(--jp-border)",
                        color: active ? "var(--jp-blue-hi)" : "var(--jp-text-subtle)",
                      }}
                    >
                      {CONJUGATION_FORM_LABELS[f].split(" (")[0]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t pt-3 flex items-center justify-between text-xs" style={{ borderColor: "var(--jp-border)" }}>
              <span style={{ color: "var(--jp-text-muted)" }}>Session score</span>
              <span className="font-mono font-semibold tabular-nums" style={{ color: "var(--jp-text)" }}>
                {drillStats.correct} / {drillStats.total}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed" style={{ color: "var(--jp-text-subtle)" }}>
              Missed conjugations are automatically saved to your Mistake Notebook with strict
              orthographic hints.
            </p>
          </JpSurface>

          {/* Active Drill Card */}
          <JpSurface padding="lg" className="lg:col-span-8 flex flex-col justify-between gap-5">
            <div className="space-y-2 text-center py-4">
              <div className="flex items-center justify-center gap-2">
                <JpBadge tone="pink" mono>
                  {drillWord.verbClass}
                </JpBadge>
                <JpBadge tone="blue">{CONJUGATION_FORM_LABELS[drillForm]}</JpBadge>
              </div>
              <div className="jp-font-mincho text-5xl font-semibold pt-2" style={{ color: "var(--jp-text)" }} lang="ja">
                {drillWord.surface}
              </div>
              <div className="text-sm" style={{ color: "var(--jp-text-muted)" }}>
                <span lang="ja">{drillWord.reading}</span> · {drillWord.meaning}
              </div>
            </div>

            <form onSubmit={handleGradeDrill} className="space-y-3">
              <input
                type="text"
                value={drillInput}
                onChange={(e) => setDrillInput(e.target.value)}
                disabled={Boolean(drillFeedback)}
                placeholder="Type kanji or hiragana form (strict small っ / dakuten)..."
                lang="ja"
                aria-label="Conjugated form answer"
                className="min-h-[48px] w-full rounded-[6px] border px-4 text-center text-lg focus:outline-none focus:ring-2 focus:ring-[var(--jp-blue-hi)]"
                style={{
                  backgroundColor: "var(--jp-surface-deep)",
                  borderColor: "var(--jp-border)",
                  color: "var(--jp-text)",
                }}
              />
              <div className="flex flex-wrap items-center justify-center gap-2">
                {!drillFeedback ? (
                  <JpButton type="submit" variant="primary" size="md" disabled={!drillInput.trim()}>
                    Grade Answer
                  </JpButton>
                ) : (
                  <JpButton type="button" variant="primary" size="md" onClick={pickNextDrill}>
                    Next Verb →
                  </JpButton>
                )}
                <JpButton type="button" variant="secondary" size="md" onClick={pickNextDrill}>
                  Skip
                </JpButton>
              </div>
            </form>

            {drillFeedback && (
              <div
                className="rounded-[8px] border p-4 space-y-1.5 text-sm"
                style={{
                  backgroundColor: drillFeedback.isCorrect
                    ? "var(--jp-success-soft)"
                    : "var(--jp-error-soft)",
                  borderColor: drillFeedback.isCorrect
                    ? "color-mix(in srgb, var(--jp-success) 38%, transparent)"
                    : "color-mix(in srgb, var(--jp-error) 38%, transparent)",
                }}
              >
                <div
                  className="font-semibold"
                  style={{ color: drillFeedback.isCorrect ? "var(--jp-success)" : "var(--jp-error)" }}
                >
                  {drillFeedback.isCorrect ? "Correct!" : "Not quite"}
                </div>
                <p style={{ color: "var(--jp-text)" }}>
                  Expected:{" "}
                  <strong className="jp-font-mincho" lang="ja">
                    {drillFeedback.expectedSurface}
                  </strong>{" "}
                  (<span lang="ja">{drillFeedback.expectedReading}</span>)
                </p>
                {drillFeedback.hint && (
                  <p className="text-xs" style={{ color: "var(--jp-warn)" }}>
                    Hint: {drillFeedback.hint}
                  </p>
                )}
                <p className="font-mono text-[11px]" style={{ color: "var(--jp-text-muted)" }}>
                  Rule: {drillFeedback.ruleSteps.join(" → ")}
                </p>
                {drillFeedback.exceptionNote && (
                  <p className="text-xs font-medium" style={{ color: "var(--jp-warn)" }}>
                    {drillFeedback.exceptionNote}
                  </p>
                )}
              </div>
            )}
          </JpSurface>
        </div>
      )}
    </div>
  );
}
