"use client";

import React, { useMemo, useState } from "react";
import type { CurriculumKanaEntry } from "../../../../data/curriculum/foundations";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { JpBadge, JpModalDrawer, JpSurface } from "@/components/jp/ui";
import { KanaStrokePanel, type StrokePanelTarget } from "./KanaStrokePanel";

type ChartSectionKey =
  | "all"
  | "basic"
  | "dakuten"
  | "handakuten"
  | "yoon"
  | "marks"
  | "extended";

const VOWEL_COLS = ["a", "i", "u", "e", "o"] as const;
const BASIC_ROW_ORDER = ["a", "ka", "sa", "ta", "na", "ha", "ma", "ya", "ra", "wa", "n"] as const;
const DAKUTEN_ROW_ORDER = ["ga", "za", "da", "ba"] as const;
const HANDAKUTEN_ROW_ORDER = ["pa"] as const;
const YOON_COLS = ["ya", "yu", "yo"] as const;
const YOON_ROW_ORDER = ["kya", "sha", "cha", "nya", "hya", "mya", "rya", "gya", "ja", "bya", "pya"] as const;

const ROW_DISPLAY: Record<string, string> = {
  a: "Ø",
  ka: "K",
  sa: "S",
  ta: "T",
  na: "N",
  ha: "H",
  ma: "M",
  ya: "Y",
  ra: "R",
  wa: "W",
  n: "N̂",
  ga: "G",
  za: "Z",
  da: "D",
  ba: "B",
  pa: "P",
  kya: "KY",
  sha: "SH",
  cha: "CH",
  nya: "NY",
  hya: "HY",
  mya: "MY",
  rya: "RY",
  gya: "GY",
  ja: "J",
  bya: "BY",
  pya: "PY",
};

const EXTENDED_GROUP_LABELS: Record<string, string> = {
  fa: "F-series (ファ–フォ)",
  ti: "T/D-series (ティ・ディ・トゥ・ドゥ)",
  wi: "W-series (ウィ・ウェ・ウォ)",
  che: "Palatal E-series (チェ・シェ・ジェ)",
  va: "V-series (ヴァ–ヴォ)",
};

export interface KanaChartViewProps {
  script: "hiragana" | "katakana";
  entries: readonly CurriculumKanaEntry[];
  extraFooter?: React.ReactNode;
}

export function KanaChartView({ script, entries, extraFooter }: KanaChartViewProps) {
  const { showRomaji, toggleRomaji, jpHref } = useJpPlatform();
  const [section, setSection] = useState<ChartSectionKey>("all");
  const [selected, setSelected] = useState<CurriculumKanaEntry | null>(entries[0] ?? null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [playRequest, setPlayRequest] = useState(0);

  const byChar = useMemo(() => {
    const map = new Map<string, CurriculumKanaEntry>();
    for (const e of entries) map.set(e.character, e);
    return map;
  }, [entries]);

  const basic = useMemo(() => entries.filter((e) => e.category === "basic"), [entries]);
  const dakuten = useMemo(() => entries.filter((e) => e.category === "dakuten"), [entries]);
  const handakuten = useMemo(() => entries.filter((e) => e.category === "handakuten"), [entries]);
  const yoon = useMemo(() => entries.filter((e) => e.category === "yoon"), [entries]);
  const marks = useMemo(
    () => entries.filter((e) => e.category === "sokuon" || e.category === "long_vowel"),
    [entries]
  );
  const extended = useMemo(() => entries.filter((e) => e.category === "extended"), [entries]);

  const hasExtended = extended.length > 0;

  const tabs: Array<{ key: ChartSectionKey; label: string; count: number }> = [
    { key: "all", label: "All Charts", count: entries.length },
    { key: "basic", label: "Gojūon", count: basic.length },
    { key: "dakuten", label: "Dakuten", count: dakuten.length },
    { key: "handakuten", label: "Handakuten", count: handakuten.length },
    { key: "yoon", label: "Yōon", count: yoon.length },
    { key: "marks", label: script === "hiragana" ? "Small っ" : "ッ & ー", count: marks.length },
    ...(hasExtended ? [{ key: "extended" as const, label: "Extended Foreign", count: extended.length }] : []),
  ];

  const handleSelect = (entry: CurriculumKanaEntry) => {
    setSelected(entry);
    setPlayRequest((n) => n + 1);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileDrawerOpen(true);
    }
  };

  const panelTarget: StrokePanelTarget | null = selected
    ? {
        character: selected.character,
        subtitle: `${script === "hiragana" ? "Hiragana" : "Katakana"} · ${selected.category.replace("_", " ")}`,
        badges: [
          { label: selected.romajiHepburn, tone: "blue" },
          ...(selected.romajiKunrei !== selected.romajiHepburn
            ? [{ label: `Kunrei: ${selected.romajiKunrei}`, tone: "neutral" as const }]
            : []),
        ],
        meta: [
          { label: "Hepburn", value: selected.romajiHepburn },
          { label: "Kunrei-shiki", value: selected.romajiKunrei },
          { label: "Mora Count", value: `${selected.moraCount}` },
          { label: "Strokes (est.)", value: `${selected.strokeCount}` },
        ],
        note: selected.pronunciationNote,
        examples: [
          {
            primary: selected.exampleWord,
            secondary: selected.exampleReading !== selected.exampleWord ? selected.exampleReading : undefined,
            meaning: selected.exampleMeaning,
          },
        ],
        confusables: selected.confusableWith,
        onSelectConfusable: (ch) => {
          const match = byChar.get(ch);
          if (match) handleSelect(match);
        },
        footerAction: {
          label: `Practice ${script === "hiragana" ? "Hiragana" : "Katakana"} →`,
          href: jpHref(`/foundations/practice?script=${script}`),
        },
      }
    : null;

  const renderCell = (entry?: CurriculumKanaEntry, key?: string) => {
    if (!entry) {
      return (
        <div
          key={key}
          className="h-[64px] rounded-[6px] border border-dashed opacity-25"
          style={{ borderColor: "var(--jp-border)" }}
          aria-hidden="true"
        />
      );
    }
    const active = selected?.id === entry.id;
    return (
      <button
        key={entry.id}
        type="button"
        onClick={() => handleSelect(entry)}
        aria-pressed={active}
        className="group flex h-[64px] flex-col items-center justify-center rounded-[6px] border px-1.5 py-1 transition-colors cursor-pointer hover:bg-[var(--jp-surface-hover)] hover:border-[var(--jp-border-strong)]"
        style={{
          backgroundColor: active ? "var(--jp-blue-soft)" : "var(--jp-surface-deep)",
          borderColor: active ? "var(--jp-blue-hi)" : "var(--jp-border)",
        }}
      >
        <span
          className="jp-font-mincho text-2xl leading-none transition-transform group-hover:scale-105"
          style={{ color: active ? "var(--jp-blue-hi)" : "var(--jp-text)" }}
          lang="ja"
        >
          {entry.character}
        </span>
        {showRomaji && (
          <span
            className="mt-1 font-mono text-[10px] leading-none"
            style={{ color: active ? "var(--jp-blue-hi)" : "var(--jp-text-subtle)" }}
          >
            {entry.romajiHepburn}
          </span>
        )}
      </button>
    );
  };

  const renderRowGrid = (
    items: readonly CurriculumKanaEntry[],
    rowOrder: readonly string[],
    cols: readonly string[]
  ) => {
    const lookup = new Map<string, CurriculumKanaEntry>();
    for (const item of items) {
      lookup.set(`${item.rowLabel}:${item.columnLabel}`, item);
    }
    return (
      <div className="space-y-1.5">
        {/* Column headers */}
        <div
          className="grid gap-1.5 items-center"
          style={{ gridTemplateColumns: `28px repeat(${cols.length}, minmax(0, 1fr))` }}
        >
          <span />
          {cols.map((c) => (
            <span
              key={c}
              className="text-center font-mono text-[10px] uppercase tracking-[0.08em]"
              style={{ color: "var(--jp-text-subtle)" }}
            >
              {c}
            </span>
          ))}
        </div>

        {rowOrder.map((rowKey) => {
          if (rowKey === "n") {
            const nEntry = items.find((e) => e.rowLabel === "n");
            return (
              <div
                key={rowKey}
                className="grid gap-1.5 items-center"
                style={{ gridTemplateColumns: `28px repeat(${cols.length}, minmax(0, 1fr))` }}
              >
                <span
                  className="font-mono text-[10px] text-right pr-1"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  {ROW_DISPLAY[rowKey]}
                </span>
                {renderCell(nEntry, "n-slot")}
                <div className="col-span-4 flex items-center px-3 text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                  Moraic nasal — counts as 1 full beat (mora).
                </div>
              </div>
            );
          }

          return (
            <div
              key={rowKey}
              className="grid gap-1.5 items-center"
              style={{ gridTemplateColumns: `28px repeat(${cols.length}, minmax(0, 1fr))` }}
            >
              <span
                className="font-mono text-[10px] text-right pr-1"
                style={{ color: "var(--jp-text-subtle)" }}
              >
                {ROW_DISPLAY[rowKey] ?? rowKey}
              </span>
              {cols.map((colKey) => renderCell(lookup.get(`${rowKey}:${colKey}`), `${rowKey}-${colKey}`))}
            </div>
          );
        })}
      </div>
    );
  };

  const extendedGroups = useMemo(() => {
    const groups = new Map<string, CurriculumKanaEntry[]>();
    for (const item of extended) {
      const list = groups.get(item.rowLabel) ?? [];
      list.push(item);
      groups.set(item.rowLabel, list);
    }
    return Array.from(groups.entries());
  }, [extended]);

  const showSection = (key: ChartSectionKey) => section === "all" || section === key;

  return (
    <div className="space-y-6">
      {/* Toolbar: Category filter + Romaji toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((tab) => {
            const active = section === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSection(tab.key)}
                aria-pressed={active}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] border px-3 py-1 text-xs font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? "var(--jp-blue-soft)" : "var(--jp-surface)",
                  borderColor: active ? "var(--jp-border-strong)" : "var(--jp-border)",
                  color: active ? "var(--jp-blue-hi)" : "var(--jp-text-muted)",
                }}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[10px] opacity-70">{tab.count}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={toggleRomaji}
          aria-pressed={showRomaji}
          className="inline-flex min-h-[36px] items-center gap-2 rounded-[6px] border px-3 py-1 text-xs font-medium cursor-pointer transition-colors"
          style={{
            backgroundColor: showRomaji ? "var(--jp-blue-soft)" : "var(--jp-surface)",
            borderColor: showRomaji ? "var(--jp-border-strong)" : "var(--jp-border)",
            color: showRomaji ? "var(--jp-blue-hi)" : "var(--jp-text-muted)",
          }}
        >
          <span className="font-mono text-[10px] uppercase tracking-wider">
            Romaji: {showRomaji ? "On" : "Off"}
          </span>
        </button>
      </div>

      {/* Main layout: Charts + Sticky Stroke Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-8 space-y-6">
          {showSection("basic") && (
            <JpSurface as="section" padding="md">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                    Gojūon — Basic Syllabary ({basic.length})
                  </h2>
                  <p className="mt-0.5 text-xs" style={{ color: "var(--jp-text-muted)" }}>
                    Click any character to animate its KanjiVG stroke order and inspect confusable look-alikes.
                  </p>
                </div>
                <JpBadge tone="neutral" mono>46 Core</JpBadge>
              </div>
              {renderRowGrid(basic, BASIC_ROW_ORDER, VOWEL_COLS)}
            </JpSurface>
          )}

          {showSection("dakuten") && (
            <JpSurface as="section" padding="md">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                    Dakuten — Voiced Sounds ({dakuten.length})
                  </h2>
                  <p className="mt-0.5 text-xs" style={{ color: "var(--jp-text-muted)" }}>
                    Two small marks (゛) voice K→G, S→Z, T→D, and H→B.
                  </p>
                </div>
                <JpBadge tone="neutral" mono>20 Voiced</JpBadge>
              </div>
              {renderRowGrid(dakuten, DAKUTEN_ROW_ORDER, VOWEL_COLS)}
            </JpSurface>
          )}

          {showSection("handakuten") && (
            <JpSurface as="section" padding="md">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                    Handakuten — P-Row Sounds ({handakuten.length})
                  </h2>
                  <p className="mt-0.5 text-xs" style={{ color: "var(--jp-text-muted)" }}>
                    Small circle (゜) transforms the H-row into crisp /p/ consonants.
                  </p>
                </div>
                <JpBadge tone="neutral" mono>5 P-row</JpBadge>
              </div>
              {renderRowGrid(handakuten, HANDAKUTEN_ROW_ORDER, VOWEL_COLS)}
            </JpSurface>
          )}

          {showSection("yoon") && (
            <JpSurface as="section" padding="md">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                    Yōon — Palatalized Digraphs ({yoon.length})
                  </h2>
                  <p className="mt-0.5 text-xs" style={{ color: "var(--jp-text-muted)" }}>
                    An /i/-row kana paired with small {script === "hiragana" ? "ゃ/ゅ/ょ" : "ャ/ュ/ョ"} merges into 1 single mora.
                  </p>
                </div>
                <JpBadge tone="neutral" mono>33 Digraphs</JpBadge>
              </div>
              {renderRowGrid(yoon, YOON_ROW_ORDER, YOON_COLS)}
            </JpSurface>
          )}

          {showSection("marks") && (
            <JpSurface as="section" padding="md">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                    {script === "hiragana"
                      ? "Small っ (Sokuon) & Timing Marks"
                      : "Small ッ (Sokuon) & ー (Chōonpu Bar)"}
                  </h2>
                  <p className="mt-0.5 text-xs" style={{ color: "var(--jp-text-muted)" }}>
                    {script === "hiragana"
                      ? "Small っ occupies 1 full mora by doubling the following consonant."
                      : "Small ッ doubles consonants; the chōonpu bar ー extends the preceding vowel by 1 mora."}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {marks.map((entry) => {
                  const active = selected?.id === entry.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => handleSelect(entry)}
                      className="flex items-start gap-3.5 rounded-[8px] border p-3.5 text-left transition-colors cursor-pointer hover:bg-[var(--jp-surface-hover)]"
                      style={{
                        backgroundColor: active ? "var(--jp-blue-soft)" : "var(--jp-surface-deep)",
                        borderColor: active ? "var(--jp-blue-hi)" : "var(--jp-border)",
                      }}
                    >
                      <span
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[6px] border jp-font-mincho text-2xl"
                        style={{
                          backgroundColor: "var(--jp-surface)",
                          borderColor: "var(--jp-border)",
                          color: active ? "var(--jp-blue-hi)" : "var(--jp-text)",
                        }}
                        lang="ja"
                      >
                        {entry.character}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold" style={{ color: "var(--jp-text)" }}>
                            {entry.category === "sokuon" ? "Sokuon (Double Consonant)" : "Chōonpu (Long Vowel Bar)"}
                          </span>
                          <span className="font-mono text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                            1 mora
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                          {entry.exampleWord} ({entry.exampleReading}) — {entry.exampleMeaning}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </JpSurface>
          )}

          {hasExtended && showSection("extended") && (
            <JpSurface as="section" padding="md">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                    Extended Foreign Combinations ({extended.length})
                  </h2>
                  <p className="mt-0.5 text-xs" style={{ color: "var(--jp-text-muted)" }}>
                    Modern katakana pairings used to spell loanwords, names, and technical terms.
                  </p>
                </div>
                <JpBadge tone="pink" mono>19 Loanword Pairs</JpBadge>
              </div>
              <div className="space-y-4">
                {extendedGroups.map(([groupKey, items]) => (
                  <div key={groupKey}>
                    <h3
                      className="mb-2 text-[11px] font-medium uppercase tracking-[0.06em]"
                      style={{ color: "var(--jp-text-subtle)" }}
                    >
                      {EXTENDED_GROUP_LABELS[groupKey] ?? groupKey}
                    </h3>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                      {items.map((item) => {
                        const active = selected?.id === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelect(item)}
                            aria-pressed={active}
                            className="flex flex-col items-center justify-center rounded-[6px] border px-2 py-2.5 transition-colors cursor-pointer hover:bg-[var(--jp-surface-hover)]"
                            style={{
                              backgroundColor: active ? "var(--jp-blue-soft)" : "var(--jp-surface-deep)",
                              borderColor: active ? "var(--jp-blue-hi)" : "var(--jp-border)",
                            }}
                          >
                            <span
                              className="jp-font-mincho text-xl leading-none"
                              style={{ color: active ? "var(--jp-blue-hi)" : "var(--jp-text)" }}
                              lang="ja"
                            >
                              {item.character}
                            </span>
                            {showRomaji && (
                              <span
                                className="mt-1 font-mono text-[10px]"
                                style={{ color: active ? "var(--jp-blue-hi)" : "var(--jp-text-subtle)" }}
                              >
                                {item.romajiHepburn}
                              </span>
                            )}
                            <span
                              className="mt-1 truncate max-w-full text-[10px]"
                              style={{ color: "var(--jp-text-muted)" }}
                            >
                              {item.exampleWord}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </JpSurface>
          )}

          {extraFooter}
        </div>

        {/* Desktop Sticky KanjiVG Stroke Order Panel */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-20">
          {panelTarget && <KanaStrokePanel target={panelTarget} playRequest={playRequest} />}
        </aside>
      </div>

      {/* Mobile Drawer for Stroke Order Inspection */}
      <JpModalDrawer
        open={mobileDrawerOpen && Boolean(panelTarget)}
        onClose={() => setMobileDrawerOpen(false)}
        title={selected ? `${selected.character} — Stroke Order` : "Stroke Order"}
        subtitle={selected ? `Hepburn: ${selected.romajiHepburn}` : undefined}
        side="right"
      >
        <div className="p-4">
          {panelTarget && <KanaStrokePanel target={panelTarget} playRequest={playRequest} />}
        </div>
      </JpModalDrawer>
    </div>
  );
}
