"use client";

import React, { useEffect, useState } from "react";
import type { ComponentTreeNode, StrokePath } from "@/lib/jp/db/types";
import { KanjiStrokeViewer } from "@/components/jp/kanji/KanjiStrokeViewer";
import { JpBadge, JpButton, IconX } from "@/components/jp/ui";

export interface StrokeApiResponse {
  available: boolean;
  character: string;
  strokeCount?: number;
  viewBox?: string;
  strokes?: StrokePath[];
  componentTree?: ComponentTreeNode | null;
  reason?: string;
}

export interface StrokePanelTarget {
  character: string;
  subtitle?: string;
  badges?: Array<{ label: string; tone?: "neutral" | "blue" | "pink" | "success" | "warn" }>;
  meta?: Array<{ label: string; value: string }>;
  note?: string;
  examples?: Array<{ primary: string; secondary?: string; meaning: string }>;
  confusables?: string[];
  onSelectConfusable?: (char: string) => void;
  footerAction?: { label: string; href: string };
}

export function KanaStrokePanel({
  target,
  onClose,
  className = "",
}: {
  target: StrokePanelTarget;
  onClose?: () => void;
  className?: string;
}) {
  const [state, setState] = useState<{
    loading: boolean;
    data: StrokeApiResponse | null;
    error: string | null;
  }>({ loading: true, data: null, error: null });

  const charChars = Array.from(target.character);
  const [activeGlyph, setActiveGlyph] = useState<string>(charChars[0] ?? target.character);

  useEffect(() => {
    const first = Array.from(target.character)[0] ?? target.character;
    setActiveGlyph(first);
  }, [target.character]);

  useEffect(() => {
    let cancelled = false;
    setState({ loading: true, data: null, error: null });

    fetch(`/api/jp/stroke/${encodeURIComponent(activeGlyph)}`, { cache: "force-cache" })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as StrokeApiResponse;
      })
      .then((json) => {
        if (!cancelled) {
          setState({ loading: false, data: json, error: null });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({
            loading: false,
            data: {
              available: false,
              character: activeGlyph,
              reason: "Stroke endpoint is currently unreachable. Verified KanjiVG data loads automatically when /api/jp/stroke is active.",
            },
            error: null,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeGlyph]);

  const strokes = state.data?.available && Array.isArray(state.data.strokes)
    ? state.data.strokes
    : [];

  return (
    <div
      className={`rounded-[8px] border p-4 sm:p-5 ${className}`}
      style={{
        backgroundColor: "var(--jp-surface)",
        borderColor: "var(--jp-border)",
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className="jp-font-mincho text-2xl font-medium leading-none"
              style={{ color: "var(--jp-text)" }}
              lang="ja"
            >
              {target.character}
            </h3>
            {target.badges?.map((b, i) => (
              <JpBadge key={`${b.label}-${i}`} tone={b.tone ?? "neutral"} mono>
                {b.label}
              </JpBadge>
            ))}
          </div>
          {target.subtitle && (
            <p className="mt-1.5 text-xs" style={{ color: "var(--jp-text-muted)" }}>
              {target.subtitle}
            </p>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail panel"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border cursor-pointer transition-colors hover:bg-[var(--jp-surface-hover)]"
            style={{
              borderColor: "var(--jp-border)",
              color: "var(--jp-text-muted)",
            }}
          >
            <IconX className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Multi-character digraph selector (e.g., きゃ -> き / ゃ) */}
      {charChars.length > 1 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] mr-1" style={{ color: "var(--jp-text-subtle)" }}>
            Inspect stroke:
          </span>
          {charChars.map((ch, idx) => {
            const active = activeGlyph === ch;
            return (
              <button
                key={`${ch}-${idx}`}
                type="button"
                onClick={() => setActiveGlyph(ch)}
                aria-pressed={active}
                className="inline-flex h-8 min-w-[34px] items-center justify-center rounded-[6px] border px-2 jp-font-mincho text-sm cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? "var(--jp-blue-soft)" : "var(--jp-surface-deep)",
                  borderColor: active ? "var(--jp-border-strong)" : "var(--jp-border)",
                  color: active ? "var(--jp-blue-hi)" : "var(--jp-text-muted)",
                }}
              >
                {ch}
              </button>
            );
          })}
        </div>
      )}

      {/* KanjiVG Viewer */}
      <div className="mt-4 flex flex-col items-center">
        {state.loading ? (
          <div
            className="flex h-[220px] w-[220px] flex-col items-center justify-center gap-2 rounded-[8px] border"
            style={{
              backgroundColor: "var(--jp-surface-deep)",
              borderColor: "var(--jp-border)",
            }}
          >
            <span
              className="jp-font-mincho text-5xl opacity-35"
              style={{ color: "var(--jp-text)" }}
              lang="ja"
            >
              {activeGlyph}
            </span>
            <span className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
              Loading KanjiVG strokes…
            </span>
          </div>
        ) : (
          <KanjiStrokeViewer
            character={activeGlyph}
            strokes={strokes}
            viewBox={state.data?.viewBox ?? "0 0 109 109"}
            componentTree={state.data?.componentTree ?? null}
            size="sm"
          />
        )}
      </div>

      {/* Metadata rows */}
      {target.meta && target.meta.length > 0 && (
        <dl
          className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t pt-3.5 text-xs"
          style={{ borderColor: "var(--jp-border)" }}
        >
          {target.meta.map((m) => (
            <div key={m.label}>
              <dt className="text-[10px] uppercase tracking-[0.06em]" style={{ color: "var(--jp-text-subtle)" }}>
                {m.label}
              </dt>
              <dd className="mt-0.5 font-mono text-xs" style={{ color: "var(--jp-text)" }}>
                {m.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {/* Note */}
      {target.note && (
        <p
          className="mt-3.5 border-t pt-3 text-xs leading-relaxed"
          style={{
            borderColor: "var(--jp-border)",
            color: "var(--jp-text-muted)",
          }}
        >
          {target.note}
        </p>
      )}

      {/* Examples */}
      {target.examples && target.examples.length > 0 && (
        <div
          className="mt-3.5 border-t pt-3"
          style={{ borderColor: "var(--jp-border)" }}
        >
          <p className="text-[10px] uppercase tracking-[0.06em]" style={{ color: "var(--jp-text-subtle)" }}>
            Example
          </p>
          <ul className="mt-1.5 space-y-1.5">
            {target.examples.map((ex, i) => (
              <li key={`${ex.primary}-${i}`} className="flex items-baseline justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="jp-font-jp text-sm font-medium" style={{ color: "var(--jp-text)" }} lang="ja">
                    {ex.primary}
                  </span>
                  {ex.secondary && (
                    <span className="ml-2 jp-font-jp text-[11px]" style={{ color: "var(--jp-text-subtle)" }} lang="ja">
                      {ex.secondary}
                    </span>
                  )}
                </div>
                <span className="truncate text-[11px]" style={{ color: "var(--jp-text-muted)" }}>
                  {ex.meaning}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Confusables */}
      {target.confusables && target.confusables.length > 0 && (
        <div
          className="mt-3.5 border-t pt-3"
          style={{ borderColor: "var(--jp-border)" }}
        >
          <p className="text-[10px] uppercase tracking-[0.06em]" style={{ color: "var(--jp-text-subtle)" }}>
            Often confused with
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {target.confusables.map((c) =>
              target.onSelectConfusable ? (
                <button
                  key={c}
                  type="button"
                  onClick={() => target.onSelectConfusable?.(c)}
                  className="inline-flex h-8 min-w-[34px] items-center justify-center rounded-[6px] border px-2 jp-font-mincho text-sm cursor-pointer transition-colors hover:border-[var(--jp-border-strong)] hover:bg-[var(--jp-surface-hover)]"
                  style={{
                    borderColor: "var(--jp-border)",
                    backgroundColor: "var(--jp-surface-deep)",
                    color: "var(--jp-warn)",
                  }}
                >
                  {c}
                </button>
              ) : (
                <span
                  key={c}
                  className="inline-flex h-8 min-w-[34px] items-center justify-center rounded-[6px] border px-2 jp-font-mincho text-sm"
                  style={{
                    borderColor: "var(--jp-border)",
                    backgroundColor: "var(--jp-surface-deep)",
                    color: "var(--jp-warn)",
                  }}
                  lang="ja"
                >
                  {c}
                </span>
              )
            )}
          </div>
        </div>
      )}

      {target.footerAction && (
        <div className="mt-4 pt-3 border-t" style={{ borderColor: "var(--jp-border)" }}>
          <JpButton href={target.footerAction.href} variant="subtle" size="sm" fullWidth>
            {target.footerAction.label}
          </JpButton>
        </div>
      )}

      <p className="mt-3 text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
        Stroke order diagrams sourced from KanjiVG (CC BY-SA 3.0). Text-only study — no audio playback.
      </p>
    </div>
  );
}
