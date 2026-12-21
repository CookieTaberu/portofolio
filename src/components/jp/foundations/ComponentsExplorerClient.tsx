"use client";

import React, { useMemo, useState } from "react";
import { CORE_RADICALS, type CoreRadical } from "../../../../data/curriculum/foundations";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { JpBadge, JpButton, JpModalDrawer, JpSurface, IconSearch } from "@/components/jp/ui";
import { KanaStrokePanel, type StrokePanelTarget } from "./KanaStrokePanel";
import type { RadicalPositionCategory } from "@/lib/jp/db/types";

const POSITION_LABELS: Record<RadicalPositionCategory | "all", string> = {
  all: "All Positions",
  hen: "Hen (Left 偏)",
  tsukuri: "Tsukuri (Right 旁)",
  kanmuri: "Kanmuri (Top 冠)",
  ashi: "Ashi (Bottom 脚)",
  kamae: "Kamae (Enclosure 構)",
  tare: "Tare (Hanging 垂)",
  nyo: "Nyō (Wrapping 繞)",
  independent: "Independent",
  other: "Other",
};

const STROKE_BUCKETS = [
  { key: "all", label: "All Strokes" },
  { key: "1-3", label: "1–3" },
  { key: "4-6", label: "4–6" },
  { key: "7+", label: "7+" },
] as const;

type StrokeBucket = (typeof STROKE_BUCKETS)[number]["key"];

export function ComponentsExplorerClient() {
  const { jpHref } = useJpPlatform();
  const [query, setQuery] = useState("");
  const [posFilter, setPosFilter] = useState<RadicalPositionCategory | "all">("all");
  const [strokeBucket, setStrokeBucket] = useState<StrokeBucket>("all");
  const [selected, setSelected] = useState<CoreRadical>(CORE_RADICALS[0]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const availablePositions = useMemo(() => {
    const set = new Set<RadicalPositionCategory>();
    for (const r of CORE_RADICALS) set.add(r.positionCategory);
    return Array.from(set);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CORE_RADICALS.filter((r) => {
      if (posFilter !== "all" && r.positionCategory !== posFilter) return false;
      if (strokeBucket === "1-3" && r.strokeCount > 3) return false;
      if (strokeBucket === "4-6" && (r.strokeCount < 4 || r.strokeCount > 6)) return false;
      if (strokeBucket === "7+" && r.strokeCount < 7) return false;
      if (q) {
        const hay = `${r.character} ${r.variants.join(" ")} ${r.nameEn} ${r.nameJa} ${r.meaning} ${r.exampleKanji.join(" ")}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [query, posFilter, strokeBucket]);

  const handleSelect = (rad: CoreRadical) => {
    setSelected(rad);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setDrawerOpen(true);
    }
  };

  const panelTarget: StrokePanelTarget = {
    character: selected.character,
    subtitle: `${selected.nameEn} · ${selected.nameJa}`,
    badges: [
      { label: `#${selected.rank}`, tone: "neutral" },
      ...(selected.kangxiNumber ? [{ label: `Kangxi ${selected.kangxiNumber}`, tone: "blue" as const }] : []),
    ],
    meta: [
      { label: "Meaning", value: selected.meaning },
      { label: "Position", value: POSITION_LABELS[selected.positionCategory] },
      { label: "Strokes", value: `${selected.strokeCount}` },
      { label: "Variants", value: selected.variants.length > 0 ? selected.variants.join(" · ") : "None" },
    ],
    note: selected.mnemonicHint,
    examples: selected.exampleKanji.map((k) => ({
      primary: k,
      meaning: `Inspect in dictionary`,
    })),
    footerAction: {
      label: `Look up ${selected.exampleKanji[0] ?? selected.character} in Dictionary →`,
      href: jpHref(`/dictionary/kanji/${encodeURIComponent(selected.exampleKanji[0] ?? selected.character)}`),
    },
  };

  return (
    <div className="space-y-6">
      {/* Intro: Semantic vs Phonetic & Stroke-Order Principles */}
      <JpSurface tone="notebook" padding="md">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
              Semantic Radicals vs. Phonetic Components
            </h2>
            <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
              Most kanji are phono-semantic compounds: a{" "}
              <span style={{ color: "var(--jp-blue-hi)" }}>semantic radical</span> hints at the
              broad meaning category (e.g. 氵 water in 海・池・洗), while a separate{" "}
              <span style={{ color: "var(--jp-pink)" }}>phonetic component</span> often hints at
              an On&apos;yomi reading (e.g. 青 inside 清・晴・精). Formal dictionary radicals are
              kept distinct from visual sub-components across this platform.
            </p>
          </div>
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
              Core Stroke-Order Principles
            </h2>
            <ul className="grid grid-cols-1 gap-1 text-xs sm:grid-cols-2" style={{ color: "var(--jp-text-muted)" }}>
              <li>1. Top to bottom</li>
              <li>2. Left to right</li>
              <li>3. Horizontal before vertical</li>
              <li>4. Center before symmetrical sides</li>
              <li>5. Outside frame, inside, then seal bottom</li>
              <li>6. Wrapping 辶 / 廴 drawn last</li>
            </ul>
          </div>
        </div>
      </JpSurface>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-xs">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--jp-text-subtle)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name, meaning, or kanji…"
            className="w-full rounded-[6px] border py-2 pl-9 pr-3 text-xs outline-none transition-colors focus:border-[var(--jp-border-strong)]"
            style={{
              backgroundColor: "var(--jp-surface-deep)",
              borderColor: "var(--jp-border)",
              color: "var(--jp-text)",
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STROKE_BUCKETS.map((b) => {
            const active = strokeBucket === b.key;
            return (
              <button
                key={b.key}
                type="button"
                onClick={() => setStrokeBucket(b.key)}
                aria-pressed={active}
                className="inline-flex min-h-[34px] items-center rounded-[6px] border px-2.5 text-xs font-mono cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? "var(--jp-blue-soft)" : "var(--jp-surface)",
                  borderColor: active ? "var(--jp-border-strong)" : "var(--jp-border)",
                  color: active ? "var(--jp-blue-hi)" : "var(--jp-text-muted)",
                }}
              >
                {b.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Position Category Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setPosFilter("all")}
          aria-pressed={posFilter === "all"}
          className="inline-flex min-h-[32px] items-center rounded-[6px] border px-2.5 text-[11px] font-medium cursor-pointer transition-colors"
          style={{
            backgroundColor: posFilter === "all" ? "var(--jp-blue-soft)" : "transparent",
            borderColor: posFilter === "all" ? "var(--jp-border-strong)" : "var(--jp-border)",
            color: posFilter === "all" ? "var(--jp-blue-hi)" : "var(--jp-text-muted)",
          }}
        >
          All ({CORE_RADICALS.length})
        </button>
        {availablePositions.map((pos) => {
          const active = posFilter === pos;
          const count = CORE_RADICALS.filter((r) => r.positionCategory === pos).length;
          return (
            <button
              key={pos}
              type="button"
              onClick={() => setPosFilter(pos)}
              aria-pressed={active}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-[6px] border px-2.5 text-[11px] font-medium cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? "var(--jp-blue-soft)" : "transparent",
                borderColor: active ? "var(--jp-border-strong)" : "var(--jp-border)",
                color: active ? "var(--jp-blue-hi)" : "var(--jp-text-muted)",
              }}
            >
              <span>{POSITION_LABELS[pos]}</span>
              <span className="font-mono text-[10px] opacity-65">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Grid + Sticky KanjiVG Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-8">
          <div className="mb-3 flex items-center justify-between text-xs" style={{ color: "var(--jp-text-subtle)" }}>
            <span>
              Showing <span className="font-mono text-[var(--jp-text)]">{filtered.length}</span> of {CORE_RADICALS.length} core components
            </span>
            <JpBadge tone="neutral" mono>Click to inspect strokes</JpBadge>
          </div>

          {filtered.length === 0 ? (
            <JpSurface padding="lg" className="text-center text-xs">
              <p style={{ color: "var(--jp-text-muted)" }}>No components match the current filters.</p>
              <div className="mt-3">
                <JpButton
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setQuery("");
                    setPosFilter("all");
                    setStrokeBucket("all");
                  }}
                >
                  Clear filters
                </JpButton>
              </div>
            </JpSurface>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {filtered.map((rad) => {
                const active = selected.id === rad.id;
                return (
                  <button
                    key={rad.id}
                    type="button"
                    onClick={() => handleSelect(rad)}
                    aria-pressed={active}
                    className="flex items-start gap-3.5 rounded-[8px] border p-3.5 text-left transition-colors cursor-pointer hover:bg-[var(--jp-surface-hover)] hover:border-[var(--jp-border-strong)]"
                    style={{
                      backgroundColor: active ? "var(--jp-blue-soft)" : "var(--jp-surface)",
                      borderColor: active ? "var(--jp-blue-hi)" : "var(--jp-border)",
                    }}
                  >
                    <div className="flex flex-col items-center shrink-0">
                      <span
                        className="flex h-12 w-12 items-center justify-center rounded-[6px] border jp-font-mincho text-2xl"
                        style={{
                          backgroundColor: "var(--jp-surface-deep)",
                          borderColor: "var(--jp-border)",
                          color: active ? "var(--jp-blue-hi)" : "var(--jp-text)",
                        }}
                        lang="ja"
                      >
                        {rad.character}
                      </span>
                      {rad.variants.length > 0 && (
                        <span className="mt-1 jp-font-mincho text-[11px]" style={{ color: "var(--jp-text-subtle)" }} lang="ja">
                          {rad.variants.join(" ")}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold truncate" style={{ color: "var(--jp-text)" }}>
                          {rad.nameEn}
                        </span>
                        <span className="font-mono text-[10px] shrink-0" style={{ color: "var(--jp-text-subtle)" }}>
                          {rad.strokeCount}st
                        </span>
                      </div>
                      <p className="text-[11px] truncate" style={{ color: "var(--jp-text-muted)" }}>
                        {rad.meaning}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: "var(--jp-blue-hi)" }}>
                          {rad.positionCategory}
                        </span>
                        <span className="jp-font-mincho text-xs tracking-widest" style={{ color: "var(--jp-text-subtle)" }} lang="ja">
                          {rad.exampleKanji.slice(0, 4).join(" ")}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Desktop Stroke Preview */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-20">
          <KanaStrokePanel target={panelTarget} />
        </aside>
      </div>

      {/* Mobile Drawer */}
      <JpModalDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={`${selected.character} — ${selected.nameEn}`}
        subtitle={`${selected.nameJa} · ${selected.strokeCount} strokes`}
        side="right"
      >
        <div className="p-4">
          <KanaStrokePanel target={panelTarget} />
        </div>
      </JpModalDrawer>
    </div>
  );
}
