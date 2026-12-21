"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ComponentTreeNode, StrokePath } from "@/lib/jp/db/types";
import {
  IconPause,
  IconPlay,
  IconReplay,
  IconStepBack,
  IconStepForward,
} from "@/components/jp/ui/JpIcons";

export interface ComponentHighlightItem {
  id: string;
  label: string;
  element?: string;
  position?: string;
  strokeIndices: number[];
}

export interface KanjiStrokeViewerProps {
  /** Target character (used for accessible labels & honest unavailable notice). */
  character: string;
  /** KanjiVG stroke path data. Empty or null renders the honest unavailable state. */
  strokes: readonly StrokePath[] | null | undefined;
  /** Optional SVG viewBox (KanjiVG standard is "0 0 109 109"). */
  viewBox?: string;
  /** Optional KanjiVG component tree for interactive part highlighting. */
  componentTree?: ComponentTreeNode | null;
  /** Optional explicit component highlight entries (overrides componentTree extraction). */
  componentHighlights?: ComponentHighlightItem[];
  /** Initial canvas size class. */
  size?: "sm" | "md" | "lg";
  /** Show compact control bar under canvas. */
  showControls?: boolean;
  /** Increment on chart clicks, including a repeat click on the same glyph. */
  playRequest?: number;
  className?: string;
}

const SPEEDS = [0.5, 1, 2] as const;
type SpeedOption = (typeof SPEEDS)[number];

const SIZE_CLASSES: Record<NonNullable<KanjiStrokeViewerProps["size"]>, string> = {
  sm: "w-[180px] h-[180px]",
  md: "w-[232px] h-[232px] sm:w-[256px] sm:h-[256px]",
  lg: "w-[268px] h-[268px] sm:w-[300px] sm:h-[300px]",
};

function flattenComponentTree(
  tree: ComponentTreeNode | null | undefined
): ComponentHighlightItem[] {
  if (!tree) return [];
  const items: ComponentHighlightItem[] = [];
  const seen = new Set<string>();

  const walk = (node: ComponentTreeNode, depth: number) => {
    const label = node.element || node.original || node.radical;
    const indices = Array.isArray(node.strokeIndices)
      ? node.strokeIndices.filter((n) => typeof n === "number")
      : [];
    if (depth > 0 && label && indices.length > 0) {
      const key = `${label}:${indices.join(",")}`;
      if (!seen.has(key)) {
        seen.add(key);
        items.push({
          id: key,
          label,
          element: node.element,
          position: node.position,
          strokeIndices: indices,
        });
      }
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) walk(child, depth + 1);
    }
  };

  walk(tree, 0);
  return items.slice(0, 8);
}

/**
 * Interactive KanjiVG stroke-order viewer and animator.
 *
 * Strictly honest: if `strokes` is empty or unavailable, renders an explicit
 * unavailable notice instead of fabricating stroke geometry.
 * Respects `prefers-reduced-motion` by jumping cleanly between strokes.
 */
export function KanjiStrokeViewer({
  character,
  strokes,
  viewBox = "0 0 109 109",
  componentTree,
  componentHighlights,
  size = "md",
  showControls = true,
  playRequest = 0,
  className = "",
}: KanjiStrokeViewerProps) {
  const safeStrokes = useMemo(() => (Array.isArray(strokes) ? strokes : []), [strokes]);
  const totalStrokes = safeStrokes.length;

  const components = useMemo(
    () =>
      componentHighlights && componentHighlights.length > 0
        ? componentHighlights
        : flattenComponentTree(componentTree),
    [componentHighlights, componentTree]
  );

  const [completedCount, setCompletedCount] = useState<number>(totalStrokes);
  const [animatingIndex, setAnimatingIndex] = useState<number | null>(null);
  const [animProgress, setAnimProgress] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<SpeedOption>(1);
  const [showNumbers, setShowNumbers] = useState<boolean>(true);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [activeComponentId, setActiveComponentId] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const pathRefs = useRef<Array<SVGPathElement | null>>([]);
  const [pathLengths, setPathLengths] = useState<number[]>([]);
  const rafRef = useRef<number | null>(null);

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, []);

  // Reset state cleanly when character / strokes change
  useEffect(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const play = playRequest > 0 && totalStrokes > 0 &&
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setIsPlaying(play);
    setAnimatingIndex(play ? 0 : null);
    setAnimProgress(0);
    setCompletedCount(play ? 0 : totalStrokes);
    setActiveComponentId(null);
  }, [character, totalStrokes, playRequest]);

  // Measure SVG stroke lengths after mount/update
  useEffect(() => {
    if (totalStrokes === 0) {
      setPathLengths([]);
      return;
    }
    const lengths = safeStrokes.map((_, idx) => {
      const el = pathRefs.current[idx];
      if (!el || typeof el.getTotalLength !== "function") return 120;
      try {
        return Math.max(1, el.getTotalLength());
      } catch {
        return 120;
      }
    });
    setPathLengths(lengths);
  }, [safeStrokes, totalStrokes]);

  // Sequential stroke animation loop
  useEffect(() => {
    if (!isPlaying || totalStrokes === 0) return;

    const currentIdx = animatingIndex ?? completedCount;
    if (currentIdx >= totalStrokes) {
      setIsPlaying(false);
      setAnimatingIndex(null);
      setAnimProgress(0);
      return;
    }

    if (reducedMotion) {
      const timeout = window.setTimeout(() => {
        const next = currentIdx + 1;
        setCompletedCount(next);
        if (next >= totalStrokes) {
          setIsPlaying(false);
          setAnimatingIndex(null);
        } else {
          setAnimatingIndex(next);
        }
      }, Math.round(320 / speed));
      return () => window.clearTimeout(timeout);
    }

    setAnimatingIndex(currentIdx);
    const strokeLen = pathLengths[currentIdx] ?? 80;
    // Scale duration mildly by stroke length and selected playback speed
    const baseMs = Math.min(720, Math.max(240, strokeLen * 6.5));
    const durationMs = baseMs / speed;
    const pauseMs = 110 / speed;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      if (elapsed < durationMs) {
        const t = Math.min(1, elapsed / durationMs);
        // Subtle ease-in-out
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        setAnimProgress(eased);
        rafRef.current = requestAnimationFrame(tick);
      } else if (elapsed < durationMs + pauseMs) {
        setAnimProgress(1);
        rafRef.current = requestAnimationFrame(tick);
      } else {
        const next = currentIdx + 1;
        setCompletedCount(next);
        setAnimProgress(0);
        if (next >= totalStrokes) {
          setIsPlaying(false);
          setAnimatingIndex(null);
        } else {
          setAnimatingIndex(next);
        }
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, animatingIndex, completedCount, totalStrokes, speed, pathLengths, reducedMotion, playRequest]);

  const handleTogglePlay = useCallback(() => {
    if (totalStrokes === 0) return;
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (completedCount >= totalStrokes) {
      setCompletedCount(0);
      setAnimatingIndex(0);
      setAnimProgress(0);
    } else if (animatingIndex === null) {
      setAnimatingIndex(completedCount);
      setAnimProgress(0);
    }
    setIsPlaying(true);
  }, [isPlaying, completedCount, animatingIndex, totalStrokes]);

  const handleReplay = useCallback(() => {
    if (totalStrokes === 0) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setCompletedCount(0);
    setAnimatingIndex(0);
    setAnimProgress(0);
    setIsPlaying(true);
  }, [totalStrokes]);

  const handleStepBack = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setIsPlaying(false);
    setAnimatingIndex(null);
    setAnimProgress(0);
    setCompletedCount((prev) => Math.max(0, prev - 1));
  }, []);

  const handleStepForward = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setIsPlaying(false);
    setAnimatingIndex(null);
    setAnimProgress(0);
    setCompletedCount((prev) => Math.min(totalStrokes, prev + 1));
  }, [totalStrokes]);

  const highlightedIndices = useMemo(() => {
    if (!activeComponentId) return null;
    const found = components.find((c) => c.id === activeComponentId);
    return found ? new Set(found.strokeIndices) : null;
  }, [activeComponentId, components]);

  // Honest Unavailable State — never fabricate strokes!
  if (totalStrokes === 0) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-[8px] border border-dashed p-5 text-center ${className}`}
        style={{
          borderColor: "var(--jp-border)",
          backgroundColor: "var(--jp-surface-deep)",
        }}
      >
        <div
          className="jp-font-mincho text-5xl leading-none select-none"
          style={{ color: "var(--jp-text)" }}
          lang="ja"
        >
          {character}
        </div>
        <p className="mt-3 text-xs font-medium" style={{ color: "var(--jp-text-muted)" }}>
          Stroke order data unavailable
        </p>
        <p className="mt-1 max-w-[220px] text-[11px] leading-relaxed" style={{ color: "var(--jp-text-subtle)" }}>
          No verified KanjiVG SVG asset is linked for “{character}”. Strokes are never fabricated.
        </p>
      </div>
    );
  }

  const displayedStrokeCount =
    animatingIndex !== null ? Math.min(totalStrokes, animatingIndex + 1) : completedCount;

  return (
    <div className={`inline-flex flex-col items-center gap-3 ${className}`}>
      {/* SVG Canvas */}
      <div
        className={`relative flex items-center justify-center rounded-[8px] border p-2 ${SIZE_CLASSES[size]}`}
        style={{
          backgroundColor: "var(--jp-surface-deep)",
          borderColor: "var(--jp-border)",
        }}
      >
        <svg
          viewBox={viewBox}
          className="h-full w-full"
          role="img"
          aria-label={`Stroke order diagram for ${character} (${totalStrokes} strokes)`}
        >
          {/* Faint writing guide lines */}
          {showGrid && (
            <g
              stroke="var(--jp-border-strong)"
              strokeOpacity="0.32"
              strokeWidth="0.6"
              strokeDasharray="2.5 2.5"
              fill="none"
            >
              <rect x="1" y="1" width="107" height="107" rx="2" strokeDasharray="none" strokeOpacity="0.18" />
              <line x1="54.5" y1="2" x2="54.5" y2="107" />
              <line x1="2" y1="54.5" x2="107" y2="54.5" />
            </g>
          )}

          {/* Faint ghost reference strokes */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {safeStrokes.map((stroke, idx) => (
              <path
                key={`ghost-${idx}`}
                d={stroke.d}
                stroke="var(--jp-text-subtle)"
                strokeOpacity="0.16"
                strokeWidth="3.2"
              />
            ))}
          </g>

          {/* Drawn & animating strokes */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {safeStrokes.map((stroke, idx) => {
              const isDone = idx < completedCount;
              const isCurrent = animatingIndex === idx;
              const isVisible = isDone || isCurrent;
              const len = pathLengths[idx] ?? 120;
              const inComponent = highlightedIndices ? highlightedIndices.has(idx) : false;
              const dimmedByFilter = highlightedIndices !== null && !inComponent;

              const strokeColor = inComponent
                ? "var(--jp-pink)"
                : isCurrent
                  ? "var(--jp-blue-hi)"
                  : "var(--jp-text)";

              const dashOffset = isCurrent ? len * (1 - animProgress) : 0;

              return (
                <path
                  key={`stroke-${idx}`}
                  ref={(el) => {
                    pathRefs.current[idx] = el;
                  }}
                  d={stroke.d}
                  stroke={strokeColor}
                  strokeOpacity={isVisible ? (dimmedByFilter ? 0.22 : 1) : 0}
                  strokeWidth={inComponent ? 4.2 : 3.5}
                  strokeDasharray={isCurrent ? len : undefined}
                  strokeDashoffset={isCurrent ? dashOffset : undefined}
                />
              );
            })}
          </g>

          {/* Optional stroke numbers */}
          {showNumbers && (
            <g className="select-none pointer-events-none">
              {safeStrokes.map((stroke, idx) => {
                if (typeof stroke.numX !== "number" || typeof stroke.numY !== "number") {
                  return null;
                }
                const inComponent = highlightedIndices ? highlightedIndices.has(idx) : false;
                const dimmedByFilter = highlightedIndices !== null && !inComponent;
                const isActive = animatingIndex === idx;

                return (
                  <text
                    key={`num-${idx}`}
                    x={stroke.numX}
                    y={stroke.numY}
                    fontSize="6.5"
                    fontFamily="var(--font-mono)"
                    fontWeight={isActive || inComponent ? 700 : 500}
                    fill={
                      inComponent
                        ? "var(--jp-pink)"
                        : isActive
                          ? "var(--jp-blue-hi)"
                          : "var(--jp-text-subtle)"
                    }
                    fillOpacity={dimmedByFilter ? 0.25 : 0.92}
                  >
                    {idx + 1}
                  </text>
                );
              })}
            </g>
          )}
        </svg>

        {/* Subtle stroke counter badge */}
        <span
          className="absolute bottom-2 right-2 rounded-[4px] border px-1.5 py-0.5 font-mono text-[10px] tabular-nums"
          style={{
            backgroundColor: "color-mix(in srgb, var(--jp-sidebar) 88%, transparent)",
            borderColor: "var(--jp-border)",
            color: "var(--jp-text-muted)",
          }}
        >
          {displayedStrokeCount}/{totalStrokes}
        </span>
      </div>

      {/* Playback & Display Controls */}
      {showControls && (
        <div className="flex w-full max-w-[300px] flex-col gap-2">
          <div className="flex items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay stroke animation"
              title="Replay"
              className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] items-center justify-center rounded-[6px] border cursor-pointer transition-colors hover:border-[var(--jp-border-strong)]"
              style={{
                backgroundColor: "var(--jp-surface)",
                borderColor: "var(--jp-border)",
                color: "var(--jp-text-muted)",
              }}
            >
              <IconReplay className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={handleStepBack}
              disabled={completedCount <= 0 && !isPlaying}
              aria-label="Previous stroke"
              title="Previous stroke"
              className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] items-center justify-center rounded-[6px] border cursor-pointer transition-colors hover:border-[var(--jp-border-strong)] disabled:opacity-35 disabled:cursor-not-allowed"
              style={{
                backgroundColor: "var(--jp-surface)",
                borderColor: "var(--jp-border)",
                color: "var(--jp-text-muted)",
              }}
            >
              <IconStepBack className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? "Pause animation" : "Play stroke order animation"}
              className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 rounded-[6px] border px-3.5 text-xs font-medium cursor-pointer transition-colors hover:brightness-110"
              style={{
                backgroundColor: "var(--jp-blue)",
                borderColor: "var(--jp-blue)",
                color: "#F5F8FC",
              }}
            >
              {isPlaying ? (
                <>
                  <IconPause className="h-3.5 w-3.5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <IconPlay className="h-3.5 w-3.5" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleStepForward}
              disabled={completedCount >= totalStrokes && !isPlaying}
              aria-label="Next stroke"
              title="Next stroke"
              className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] items-center justify-center rounded-[6px] border cursor-pointer transition-colors hover:border-[var(--jp-border-strong)] disabled:opacity-35 disabled:cursor-not-allowed"
              style={{
                backgroundColor: "var(--jp-surface)",
                borderColor: "var(--jp-border)",
                color: "var(--jp-text-muted)",
              }}
            >
              <IconStepForward className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {SPEEDS.map((s) => {
              const active = speed === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  aria-pressed={active}
                  className="inline-flex min-h-[32px] sm:min-h-[26px] items-center rounded-[4px] border px-2 font-mono text-[11px] cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? "var(--jp-blue-soft)" : "transparent",
                    borderColor: active
                      ? "color-mix(in srgb, var(--jp-blue-hi) 35%, transparent)"
                      : "var(--jp-border)",
                    color: active ? "var(--jp-blue-hi)" : "var(--jp-text-subtle)",
                  }}
                >
                  {s}×
                </button>
              );
            })}

            <span className="mx-0.5 h-3.5 w-px" style={{ backgroundColor: "var(--jp-border)" }} aria-hidden="true" />

            <button
              type="button"
              onClick={() => setShowNumbers((v) => !v)}
              aria-pressed={showNumbers}
              className="inline-flex min-h-[32px] sm:min-h-[26px] items-center rounded-[4px] border px-2 text-[11px] cursor-pointer transition-colors"
              style={{
                backgroundColor: showNumbers ? "var(--jp-blue-soft)" : "transparent",
                borderColor: showNumbers
                  ? "color-mix(in srgb, var(--jp-blue-hi) 35%, transparent)"
                  : "var(--jp-border)",
                color: showNumbers ? "var(--jp-blue-hi)" : "var(--jp-text-subtle)",
              }}
            >
              Numbers
            </button>

            <button
              type="button"
              onClick={() => setShowGrid((v) => !v)}
              aria-pressed={showGrid}
              className="inline-flex min-h-[32px] sm:min-h-[26px] items-center rounded-[4px] border px-2 text-[11px] cursor-pointer transition-colors"
              style={{
                backgroundColor: showGrid ? "var(--jp-blue-soft)" : "transparent",
                borderColor: showGrid
                  ? "color-mix(in srgb, var(--jp-blue-hi) 35%, transparent)"
                  : "var(--jp-border)",
                color: showGrid ? "var(--jp-blue-hi)" : "var(--jp-text-subtle)",
              }}
            >
              Grid
            </button>
          </div>

          {/* Optional Component Highlight Buttons */}
          {components.length > 0 && (
            <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveComponentId(null)}
                aria-pressed={activeComponentId === null}
                className="inline-flex min-h-[28px] items-center rounded-[4px] border px-2 text-[11px] cursor-pointer transition-colors"
                style={{
                  backgroundColor: activeComponentId === null ? "var(--jp-surface-hover)" : "transparent",
                  borderColor: "var(--jp-border)",
                  color: activeComponentId === null ? "var(--jp-text)" : "var(--jp-text-subtle)",
                }}
              >
                All
              </button>
              {components.map((comp) => {
                const active = activeComponentId === comp.id;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => setActiveComponentId((prev) => (prev === comp.id ? null : comp.id))}
                    aria-pressed={active}
                    title={comp.position ? `${comp.label} (${comp.position})` : comp.label}
                    className="inline-flex min-h-[28px] items-center gap-1 rounded-[4px] border px-2 text-[11px] cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active ? "var(--jp-pink-soft)" : "transparent",
                      borderColor: active
                        ? "color-mix(in srgb, var(--jp-pink) 42%, transparent)"
                        : "var(--jp-border)",
                      color: active ? "var(--jp-pink)" : "var(--jp-text-muted)",
                    }}
                  >
                    <span className="jp-font-mincho text-xs" lang="ja">
                      {comp.label}
                    </span>
                    <span className="font-mono text-[10px] opacity-70">
                      {comp.strokeIndices.length}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
