"use client";

import React from "react";
import {
  Button,
  ChoiceButton,
  DisclosurePanel,
  MasteryButton,
  ModuleTabs,
  RubyText,
  SectionHeader,
  SpecTag,
} from "@/components/jp/ui";
import type { ChoiceState, ModuleTabItem, SpecTagTone } from "@/components/jp/ui";
import { useStudySettings } from "@/context/StudySettingsContext";
import type {
  DrillQuestion,
  ExampleSentence,
  GrammarTrapItem,
  JlptLevelData,
  KanjiTrapItem,
  ReadingPassage,
  StudyModuleId,
  VocabTrapItem,
} from "@/data/jlpt/types";

export interface LevelStudyWorkspaceProps {
  data: JlptLevelData;
}

type MasteryFilter = "all" | "lost" | "cleared";
type DrillFilter = "all" | DrillQuestion["kind"];

const CHOICE_LABELS = ["A", "B", "C", "D"];

const KANJI_CATEGORY_LABEL: Record<KanjiTrapItem["category"], string> = {
  "irregular-reading": "Irregular",
  counter: "Counter",
  lookalike: "Lookalike",
  ateji: "Ateji",
};

const VOCAB_GROUP_LABEL: Record<VocabTrapItem["pairOrGroup"], string> = {
  pair: "Confusable Pair",
  counter: "Counter",
  adverb: "Adverb Nuance",
  "verb-usage": "Verb Usage",
};

const READING_FORMAT_LABEL: Record<ReadingPassage["format"], string> = {
  notice: "Notice",
  email: "Email",
  essay: "Essay",
  diary: "Diary",
};

const DRILL_KIND_LABEL: Record<DrillQuestion["kind"], string> = {
  kanji: "Kanji",
  vocab: "Vocab",
  grammar: "Grammar",
  "star-order": "Star Order ★",
};

const DRILL_KIND_TONE: Record<DrillQuestion["kind"], SpecTagTone> = {
  kanji: "kanji",
  vocab: "vocab",
  grammar: "grammar",
  "star-order": "rose",
};

function ExampleList({ examples }: { examples: ExampleSentence[] }) {
  return (
    <div className="space-y-2.5 border-t border-line pt-3">
      {examples.map((ex, idx) => (
        <div
          key={idx}
          className="rounded-[4px] bg-surface/65 px-3 py-2.5 border border-line/60"
        >
          <p className="font-jp jp-prose text-[15px] text-ink break-words" lang="ja">
            <RubyText text={ex.jp} />
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">{ex.en}</p>
          {ex.note ? (
            <p className="mt-1 text-[11px] leading-relaxed text-subtle">
              Note: {ex.note}
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function KanjiCard({
  item,
  level,
  showFurigana,
}: {
  item: KanjiTrapItem;
  level: JlptLevelData["level"];
  showFurigana: boolean;
}) {
  return (
    <article className="flex h-full min-w-0 flex-col justify-between gap-4 rounded-[4px] border border-line bg-card p-5">
      <div className="space-y-3.5 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <SpecTag tone="kanji">{KANJI_CATEGORY_LABEL[item.category]}</SpecTag>
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
            {item.id.toUpperCase()}
          </span>
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line/70 pb-3">
          <h3 className="font-jp text-3xl sm:text-4xl font-medium leading-[1.6] text-ink break-words" lang="ja">
            <RubyText text={item.target} />
          </h3>
          {showFurigana ? (
            <span className="rounded-[3px] border border-kanji/30 bg-kanji/10 px-2 py-0.5 font-jp text-sm text-kanji" lang="ja">
              {item.reading}
            </span>
          ) : null}
        </div>

        <p className="text-sm font-semibold text-ink">{item.meaning}</p>

        <div className="rounded-[4px] border border-rose/25 bg-rose-soft/60 px-3 py-2 text-xs leading-relaxed text-ink">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-rose mr-1.5">
            Trap
          </span>
          {item.trapWarning}
        </div>

        <DisclosurePanel
          triggerLabel="Check reading & trap"
          expandedLabel="Hide reading & trap"
          variant="ghost"
          panelClassName="space-y-2"
        >
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
              Reading
            </span>
            <span className="font-jp text-base font-medium text-kanji" lang="ja">
              {item.reading}
            </span>
          </div>
          {item.lookalike ? (
            <div className="text-xs leading-relaxed text-muted">
              <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle mr-1.5">
                Lookalike
              </span>
              <RubyText text={item.lookalike} />
            </div>
          ) : null}
          <div className="text-xs leading-relaxed text-ink">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle mr-1.5">
              Mnemonic
            </span>
            {item.mnemonic}
          </div>
        </DisclosurePanel>

        <ExampleList examples={item.examples} />
      </div>

      <div className="flex items-center justify-end border-t border-line/60 pt-3">
        <MasteryButton level={level} itemId={item.id} />
      </div>
    </article>
  );
}

function VocabCard({
  item,
  level,
  showFurigana,
}: {
  item: VocabTrapItem;
  level: JlptLevelData["level"];
  showFurigana: boolean;
}) {
  return (
    <article className="flex h-full min-w-0 flex-col justify-between gap-4 rounded-[4px] border border-line bg-card p-5">
      <div className="space-y-3.5 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <SpecTag tone="vocab">{VOCAB_GROUP_LABEL[item.pairOrGroup]}</SpecTag>
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
            {item.id.toUpperCase()}
          </span>
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line/70 pb-3">
          <h3 className="font-jp text-2xl sm:text-[26px] font-medium leading-[1.7] text-ink break-words" lang="ja">
            <RubyText text={item.term} />
          </h3>
          {showFurigana ? (
            <span className="font-jp text-xs text-vocab" lang="ja">
              {item.reading}
            </span>
          ) : null}
        </div>

        <p className="text-sm font-semibold text-ink">{item.meaning}</p>

        <div className="rounded-[4px] border border-vocab/30 bg-vocab/8 px-3 py-2 text-xs leading-relaxed text-ink">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-vocab mr-1.5">
            Trap
          </span>
          {item.trapWarning}
        </div>

        {item.contrast ? (
          <div className="text-xs leading-relaxed text-muted">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle mr-1.5">
              Contrast
            </span>
            <RubyText text={item.contrast} />
          </div>
        ) : null}

        {!showFurigana ? (
          <DisclosurePanel
            triggerLabel="Check reading"
            expandedLabel="Hide reading"
            variant="ghost"
          >
            <span className="font-jp text-base font-medium text-vocab" lang="ja">
              {item.reading}
            </span>
          </DisclosurePanel>
        ) : null}

        <ExampleList examples={item.examples} />
      </div>

      <div className="flex items-center justify-end border-t border-line/60 pt-3">
        <MasteryButton level={level} itemId={item.id} />
      </div>
    </article>
  );
}

function GrammarCard({
  item,
  level,
}: {
  item: GrammarTrapItem;
  level: JlptLevelData["level"];
}) {
  return (
    <article className="flex h-full min-w-0 flex-col justify-between gap-4 rounded-[4px] border border-line bg-card p-5">
      <div className="space-y-3.5 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <SpecTag tone="grammar">Grammar Trap</SpecTag>
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
            {item.id.toUpperCase()}
          </span>
        </div>

        <div className="space-y-1.5 border-b border-line/70 pb-3">
          <h3 className="font-jp text-xl sm:text-2xl font-medium leading-[1.7] text-ink break-words" lang="ja">
            <RubyText text={item.pattern} />
          </h3>
          <p className="text-sm font-semibold text-ink">{item.meaning}</p>
        </div>

        <div className="rounded-[4px] border border-line bg-surface px-3 py-2 font-mono text-xs text-ink break-words">
          <span className="text-[10px] uppercase tracking-[0.08em] text-subtle mr-2">
            Form
          </span>
          <RubyText text={item.formation} />
        </div>

        <div className="space-y-2 text-xs leading-relaxed text-ink">
          <p>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-rose mr-1.5">
              Why Hard
            </span>
            <RubyText text={item.whyHard} />
          </p>
          <p className="text-muted">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-grammar mr-1.5">
              Contrast
            </span>
            <RubyText text={item.contrastPoint} />
          </p>
        </div>

        <ExampleList examples={item.examples} />
      </div>

      <div className="flex items-center justify-end border-t border-line/60 pt-3">
        <MasteryButton level={level} itemId={item.id} />
      </div>
    </article>
  );
}

function ReadingCard({
  passage,
  level,
  answers,
  onAnswer,
}: {
  passage: ReadingPassage;
  level: JlptLevelData["level"];
  answers: Record<string, number>;
  onAnswer: (questionId: string, optionIndex: number) => void;
}) {
  return (
    <article className="flex h-full min-w-0 flex-col justify-between gap-5 rounded-[4px] border border-line bg-card p-5 sm:p-6">
      <div className="space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SpecTag tone="reading">{READING_FORMAT_LABEL[passage.format]}</SpecTag>
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
              {passage.id.toUpperCase()}
            </span>
          </div>
          <MasteryButton level={level} itemId={passage.id} />
        </div>

        <h3 className="font-serif text-xl sm:text-2xl font-medium text-ink break-words">
          <RubyText text={passage.title} />
        </h3>

        <div className="rounded-[4px] border border-line bg-surface/60 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-reading mr-1.5">
            Strategy
          </span>
          {passage.strategyTip}
        </div>

        {/* Tomori notebook-lines Japanese passage */}
        <div className="notebook-lines rounded-[4px] border border-line bg-card px-4 py-4 sm:px-5 sm:py-5 space-y-3">
          {passage.paragraphs.map((paragraph, idx) => (
            <p
              key={idx}
              className="font-jp jp-prose text-[15px] sm:text-base text-ink break-words"
              lang="ja"
            >
              <RubyText text={paragraph} />
            </p>
          ))}
        </div>

        <DisclosurePanel
          triggerLabel="Show English translation"
          expandedLabel="Hide English translation"
        >
          <p className="text-sm leading-relaxed text-muted whitespace-pre-line">
            {passage.translation}
          </p>
        </DisclosurePanel>

        {/* Comprehension MCQs */}
        <div className="space-y-4 border-t border-line pt-4">
          {passage.questions.map((q, qIdx) => {
            const chosen = answers[q.id];
            const isAnswered = typeof chosen === "number";
            return (
              <div key={q.id} className="space-y-2.5">
                <p className="text-sm font-medium text-ink leading-[1.8] break-words">
                  <span className="font-mono text-xs text-reading mr-2">
                    Q{qIdx + 1}
                  </span>
                  <RubyText text={q.prompt} />
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {q.options.map((opt, optIdx) => {
                    let state: ChoiceState = "idle";
                    if (isAnswered) {
                      if (optIdx === chosen && optIdx === q.correctIndex) {
                        state = "correct";
                      } else if (optIdx === chosen && optIdx !== q.correctIndex) {
                        state = "wrong";
                      } else if (optIdx === q.correctIndex) {
                        state = "revealed";
                      }
                    }
                    return (
                      <ChoiceButton
                        key={`${q.id}-${optIdx}`}
                        state={state}
                        label={CHOICE_LABELS[optIdx] ?? String(optIdx + 1)}
                        text={opt}
                        disabled={isAnswered}
                        onClick={() => onAnswer(q.id, optIdx)}
                      />
                    );
                  })}
                </div>
                {isAnswered ? (
                  <div
                    className={`rounded-[4px] border px-3.5 py-2.5 text-xs leading-relaxed ${
                      chosen === q.correctIndex
                        ? "border-mastery/40 bg-mastery/8 text-ink"
                        : "border-rose/40 bg-rose-soft/70 text-ink"
                    }`}
                  >
                    <span
                      className={`font-mono text-[10px] font-semibold uppercase tracking-[0.08em] mr-1.5 ${
                        chosen === q.correctIndex ? "text-mastery" : "text-rose"
                      }`}
                    >
                      {chosen === q.correctIndex ? "Correct" : "Trap Caught"}
                    </span>
                    <RubyText text={q.explanation} />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </article>
  );
}

export function LevelStudyWorkspace({ data }: LevelStudyWorkspaceProps) {
  const { showFurigana, isMastered, getMasteredCount, resetLevelProgress } =
    useStudySettings();

  const [activeModule, setActiveModule] = React.useState<StudyModuleId>("kanji");
  const [masteryFilter, setMasteryFilter] = React.useState<MasteryFilter>("all");
  const [drillFilter, setDrillFilter] = React.useState<DrillFilter>("all");
  const [confirmReset, setConfirmReset] = React.useState(false);

  const [readingAnswers, setReadingAnswers] = React.useState<Record<string, number>>({});
  const [drillAnswers, setDrillAnswers] = React.useState<Record<string, number>>({});

  const masteredCount = getMasteredCount(data.level);
  const progressPct =
    data.totalStudyItems > 0
      ? Math.min(100, Math.round((masteredCount / data.totalStudyItems) * 100))
      : 0;

  const filterItems = <T extends { id: string }>(items: T[]): T[] => {
    if (masteryFilter === "all") return items;
    return items.filter((item) =>
      masteryFilter === "cleared"
        ? isMastered(data.level, item.id)
        : !isMastered(data.level, item.id)
    );
  };

  const filteredKanji = filterItems(data.kanjiTraps);
  const filteredVocab = filterItems(data.vocabTraps);
  const filteredGrammar = filterItems(data.grammarTraps);
  const filteredReadings = filterItems(data.readings);

  const filteredDrills =
    drillFilter === "all"
      ? data.drills
      : data.drills.filter((q) => q.kind === drillFilter);

  const drillAnsweredCount = data.drills.filter(
    (q) => typeof drillAnswers[q.id] === "number"
  ).length;
  const drillCorrectCount = data.drills.filter(
    (q) => drillAnswers[q.id] === q.correctIndex
  ).length;

  const tabs: ModuleTabItem<StudyModuleId>[] = [
    {
      id: "kanji",
      label: "Kanji Traps",
      jpLabel: "漢字",
      count: filteredKanji.length,
      accentVar: "var(--pillar-kanji)",
    },
    {
      id: "vocab",
      label: "Vocab & Pairs",
      jpLabel: "語彙",
      count: filteredVocab.length,
      accentVar: "var(--pillar-vocab)",
    },
    {
      id: "grammar",
      label: "Grammar Traps",
      jpLabel: "文法",
      count: filteredGrammar.length,
      accentVar: "var(--pillar-grammar)",
    },
    {
      id: "reading",
      label: "Reading",
      jpLabel: "読解",
      count: filteredReadings.length,
      accentVar: "var(--pillar-reading)",
    },
    {
      id: "drills",
      label: "Mock Drills",
      jpLabel: "演習",
      count: data.drills.length,
      accentVar: "var(--bandori-rose)",
    },
  ];

  const handleResetLevel = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetLevelProgress(data.level);
    setConfirmReset(false);
  };

  const handleReadingAnswer = (questionId: string, optionIndex: number) => {
    setReadingAnswers((prev) =>
      typeof prev[questionId] === "number" ? prev : { ...prev, [questionId]: optionIndex }
    );
  };

  const handleDrillAnswer = (questionId: string, optionIndex: number) => {
    setDrillAnswers((prev) =>
      typeof prev[questionId] === "number" ? prev : { ...prev, [questionId]: optionIndex }
    );
  };

  const accentTone = data.level === "n4" ? "rose" : "mygo";

  return (
    <main className="w-full min-h-[calc(100vh-4rem)]">
      {/* Top Level Header Band */}
      <section className="w-full bg-surface/40 border-b border-line">
        <div className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-8 sm:py-10 lg:px-12 2xl:px-16">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <SpecTag tone={accentTone}>JLPT {data.code}</SpecTag>
                <SpecTag tone="default">Written Only</SpecTag>
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
                  Isolated Stage Progress
                </span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium tracking-[-0.025em] text-ink">
                {data.stageTitle}
              </h1>
              <p className="font-jp text-sm sm:text-base text-muted" lang="ja">
                {data.jpSubtitle}
              </p>
              <p className="max-w-2xl text-sm sm:text-[15px] leading-relaxed text-muted">
                {data.description}
              </p>
            </div>

            {/* Live per-level progress box */}
            <div className="lg:col-span-5 rounded-[4px] border border-line bg-card p-5 space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
                  {data.code} Mastery
                </span>
                <span className="font-mono text-sm font-semibold text-ink">
                  {masteredCount} / {data.totalStudyItems}{" "}
                  <span className="text-muted font-normal">({progressPct}%)</span>
                </span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-[2px] bg-surface border border-line/70"
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${data.code} mastery progress`}
              >
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${progressPct}%`,
                    backgroundColor:
                      data.level === "n4" ? "var(--bandori-rose)" : "var(--mygo-blue)",
                  }}
                />
              </div>
              <p className="text-xs leading-relaxed text-muted">
                {data.focusSummary}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter items by mastery">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "lost", label: "Still Lost" },
                      { id: "cleared", label: "Cleared" },
                    ] as const
                  ).map((opt) => (
                    <Button
                      key={opt.id}
                      size="sm"
                      variant={masteryFilter === opt.id ? "primary" : "secondary"}
                      ariaPressed={masteryFilter === opt.id}
                      onClick={() => setMasteryFilter(opt.id)}
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  {confirmReset ? (
                    <>
                      <Button
                        size="sm"
                        variant="rose"
                        onClick={handleResetLevel}
                      >
                        Confirm Reset
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmReset(false)}
                      >
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleResetLevel}
                      disabled={masteredCount === 0}
                    >
                      Reset {data.code}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Module Tab Bar */}
      <div className="sticky top-[108px] lg:top-16 z-30 w-full bg-paper border-b border-line">
        <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-12 2xl:px-16">
          <ModuleTabs<StudyModuleId>
            tabs={tabs}
            activeId={activeModule}
            onSelect={setActiveModule}
            ariaLabel={`${data.code} written modules`}
            className="shadow-none"
          />
        </div>
      </div>

      {/* Active Module Panel */}
      <section className="w-full py-8 sm:py-12">
        <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-12 2xl:px-16">
          {activeModule === "kanji" ? (
            <div role="tabpanel" id="panel-kanji" aria-labelledby="tab-kanji" className="space-y-6">
              <SectionHeader
                index="01"
                eyebrow="Kanji Traps"
                jpSubtitle="漢字の落とし穴"
                title="Irregular Readings, Counters & Lookalikes"
                subtitle="Toggle 振り仮名 OFF in the header to test yourself before opening each reading check."
                accent="kanji"
              />
              {filteredKanji.length === 0 ? (
                <div className="rounded-[4px] border border-line bg-surface/50 p-8 text-center text-sm text-muted">
                  No kanji traps match the current filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
                  {filteredKanji.map((item) => (
                    <KanjiCard
                      key={item.id}
                      item={item}
                      level={data.level}
                      showFurigana={showFurigana}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {activeModule === "vocab" ? (
            <div role="tabpanel" id="panel-vocab" aria-labelledby="tab-vocab" className="space-y-6">
              <SectionHeader
                index="02"
                eyebrow="Vocab & Pairs"
                jpSubtitle="語彙・ペア表現"
                title="Sound Changes, Pairs & Adverb Rules"
                subtitle="High-frequency N-level words that trip learners up in reading and usage choices."
                accent="vocab"
              />
              {filteredVocab.length === 0 ? (
                <div className="rounded-[4px] border border-line bg-surface/50 p-8 text-center text-sm text-muted">
                  No vocabulary items match the current filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
                  {filteredVocab.map((item) => (
                    <VocabCard
                      key={item.id}
                      item={item}
                      level={data.level}
                      showFurigana={showFurigana}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {activeModule === "grammar" ? (
            <div role="tabpanel" id="panel-grammar" aria-labelledby="tab-grammar" className="space-y-6">
              <SectionHeader
                index="03"
                eyebrow="Grammar Traps"
                jpSubtitle="文法の急所"
                title="Particle Nuance & Structural Contrasts"
                subtitle="Why two similar patterns diverge, and which formation rule actually wins on exam day."
                accent="grammar"
              />
              {filteredGrammar.length === 0 ? (
                <div className="rounded-[4px] border border-line bg-surface/50 p-8 text-center text-sm text-muted">
                  No grammar traps match the current filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
                  {filteredGrammar.map((item) => (
                    <GrammarCard key={item.id} item={item} level={data.level} />
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {activeModule === "reading" ? (
            <div role="tabpanel" id="panel-reading" aria-labelledby="tab-reading" className="space-y-6">
              <SectionHeader
                index="04"
                eyebrow="Reading"
                jpSubtitle="読解ノート"
                title="Short Passages & Comprehension Traps"
                subtitle="Scan the format, watch for pivot words, answer both MCQs, then reveal the translation."
                accent="reading"
              />
              {filteredReadings.length === 0 ? (
                <div className="rounded-[4px] border border-line bg-surface/50 p-8 text-center text-sm text-muted">
                  No reading passages match the current filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                  {filteredReadings.map((passage) => (
                    <ReadingCard
                      key={passage.id}
                      passage={passage}
                      level={data.level}
                      answers={readingAnswers}
                      onAnswer={handleReadingAnswer}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {activeModule === "drills" ? (
            <div role="tabpanel" id="panel-drills" aria-labelledby="tab-drills" className="space-y-6">
              <SectionHeader
                index="05"
                eyebrow="Mock Drills"
                jpSubtitle="実戦演習"
                title="Written & Star-Order Practice"
                subtitle="Instant trap breakdowns right after each choice. Zero listening — pure written accuracy."
                accent="rose"
              />

              {/* Score tracker & filter bar */}
              <div className="flex flex-col gap-4 rounded-[4px] border border-line bg-surface/50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter drills by category">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "kanji", label: "Kanji" },
                      { id: "vocab", label: "Vocab" },
                      { id: "grammar", label: "Grammar" },
                      { id: "star-order", label: "Star Order ★" },
                    ] as const
                  ).map((cat) => (
                    <Button
                      key={cat.id}
                      size="sm"
                      variant={drillFilter === cat.id ? "primary" : "secondary"}
                      ariaPressed={drillFilter === cat.id}
                      onClick={() => setDrillFilter(cat.id)}
                    >
                      {cat.label}
                    </Button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-3 font-mono text-xs text-ink">
                    <span>
                      Answered:{" "}
                      <strong>
                        {drillAnsweredCount}/{data.drills.length}
                      </strong>
                    </span>
                    <span className="text-line" aria-hidden="true">
                      |
                    </span>
                    <span className="text-mastery">
                      Correct: <strong>{drillCorrectCount}</strong>
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={drillAnsweredCount === 0}
                    onClick={() => setDrillAnswers({})}
                  >
                    Reset Drills
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                {filteredDrills.map((q, index) => {
                  const chosen = drillAnswers[q.id];
                  const isAnswered = typeof chosen === "number";
                  return (
                    <article
                      key={q.id}
                      className="flex min-w-0 flex-col gap-4 rounded-[4px] border border-line bg-card p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <SpecTag tone={DRILL_KIND_TONE[q.kind]}>
                          {DRILL_KIND_LABEL[q.kind]}
                        </SpecTag>
                        <span className="font-mono text-[11px] text-subtle">
                          #{String(index + 1).padStart(2, "0")}
                        </span>
                      </div>

                      <p className="text-sm sm:text-[15px] font-medium text-ink leading-[1.8] break-words">
                        <RubyText text={q.prompt} />
                      </p>

                      {q.sentence ? (
                        <div className="notebook-lines rounded-[4px] border border-line bg-surface/50 px-4 py-3 font-jp jp-prose text-base text-ink break-words" lang="ja">
                          <RubyText text={q.sentence} />
                        </div>
                      ) : null}

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {q.options.map((opt, optIdx) => {
                          let state: ChoiceState = "idle";
                          if (isAnswered) {
                            if (optIdx === chosen && optIdx === q.correctIndex) {
                              state = "correct";
                            } else if (optIdx === chosen && optIdx !== q.correctIndex) {
                              state = "wrong";
                            } else if (optIdx === q.correctIndex) {
                              state = "revealed";
                            }
                          }
                          return (
                            <ChoiceButton
                              key={`${q.id}-${optIdx}`}
                              state={state}
                              label={CHOICE_LABELS[optIdx] ?? String(optIdx + 1)}
                              text={opt}
                              disabled={isAnswered}
                              onClick={() => handleDrillAnswer(q.id, optIdx)}
                            />
                          );
                        })}
                      </div>

                      {isAnswered ? (
                        <div
                          className={`rounded-[4px] border px-3.5 py-2.5 text-xs leading-relaxed ${
                            chosen === q.correctIndex
                              ? "border-mastery/40 bg-mastery/8 text-ink"
                              : "border-rose/40 bg-rose-soft/70 text-ink"
                          }`}
                        >
                          <span
                            className={`font-mono text-[10px] font-semibold uppercase tracking-[0.08em] mr-1.5 ${
                              chosen === q.correctIndex ? "text-mastery" : "text-rose"
                            }`}
                          >
                            {chosen === q.correctIndex ? "Cleared" : "Trap"}
                          </span>
                          <RubyText text={q.explanation} />
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
