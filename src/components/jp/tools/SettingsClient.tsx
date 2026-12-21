"use client";

import React, { useRef, useState } from "react";
import {
  IconMoon,
  IconSun,
  JpBadge,
  JpButton,
  JpModalDrawer,
  JpSurface,
  RubyText,
} from "@/components/jp/ui";
import {
  useJpPlatform,
  type ReadingFontSize,
} from "@/context/JpPlatformContext";
import { ToolPageHeader } from "./ToolPageHeader";

const FONT_SIZE_PREVIEW_CLASSES: Record<ReadingFontSize, string> = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg",
  xl: "text-xl",
};

export function SettingsClient() {
  const {
    syncStatus,
    showFurigana,
    setShowFurigana,
    showRomaji,
    setShowRomaji,
    readingFontSize,
    setReadingFontSize,
    theme,
    setTheme,
    dailyGoal,
    setDailyGoal,
    exportBackupJson,
    importBackupJson,
    resetAllLearnerData,
    masteryMap,
    reviewCards,
    mistakes,
    bookmarks,
    completedLessons,
  } = useJpPlatform();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [statusMessage, setStatusMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [resetDrawerOpen, setResetDrawerOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState("");

  const handleExport = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `michishirube-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({ tone: "success", text: "Exported learner backup JSON successfully." });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = importBackupJson(text, importMode);
      if (result.ok) {
        setStatusMessage({
          tone: "success",
          text: `Imported backup (${importMode}): ${result.stats?.mastery ?? 0} mastery, ${result.stats?.cards ?? 0} FSRS cards, ${result.stats?.lessons ?? 0} lessons.`,
        });
      } else {
        setStatusMessage({ tone: "error", text: result.error ?? "Invalid backup JSON file." });
      }
    } catch {
      setStatusMessage({ tone: "error", text: "Could not read selected file." });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleConfirmReset = () => {
    if (resetConfirmText.trim().toUpperCase() !== "RESET") return;
    resetAllLearnerData();
    setResetConfirmText("");
    setResetDrawerOpen(false);
    setStatusMessage({ tone: "success", text: "All learner progress and review history cleared." });
  };

  const syncBadgeMeta =
    syncStatus === "synced"
      ? { tone: "success" as const, label: "Local SQLite Synced" }
      : syncStatus === "syncing"
        ? { tone: "blue" as const, label: "Syncing to SQLite..." }
        : syncStatus === "offline"
          ? { tone: "warn" as const, label: "Server Offline (Local Mirror)" }
          : { tone: "neutral" as const, label: "Browser Client-Only (localStorage)" };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <ToolPageHeader
        eyebrow="Preferences & Data"
        japaneseLabel="設定"
        title="Settings & Backup"
        description="Configure reading aids, theme appearance, daily study goal, and manage portable JSON backups. Switching courses never clears your mastery or FSRS queue."
      />

      {statusMessage && (
        <div
          role="status"
          className="mb-5 rounded-[8px] border px-4 py-2.5 text-xs font-medium"
          style={{
            backgroundColor:
              statusMessage.tone === "success" ? "var(--jp-success-soft)" : "var(--jp-error-soft)",
            borderColor:
              statusMessage.tone === "success"
                ? "color-mix(in srgb, var(--jp-success) 38%, transparent)"
                : "color-mix(in srgb, var(--jp-error) 38%, transparent)",
            color: statusMessage.tone === "success" ? "var(--jp-success)" : "var(--jp-error)",
          }}
        >
          {statusMessage.text}
        </div>
      )}

      <div className="space-y-5">
        {/* Reading & Display Preferences */}
        <JpSurface padding="md" className="space-y-5">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--jp-text-subtle)" }}>
            Reading &amp; Display
          </h2>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium" style={{ color: "var(--jp-text)" }}>
                Furigana (振り仮名)
              </div>
              <p className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
                Show phonetic ruby readings above kanji in lessons, examples, and reading passages.
              </p>
            </div>
            <JpButton
              size="sm"
              variant={showFurigana ? "primary" : "secondary"}
              ariaPressed={showFurigana}
              onClick={() => setShowFurigana(!showFurigana)}
            >
              {showFurigana ? "Shown" : "Hidden"}
            </JpButton>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
            <div>
              <div className="text-sm font-medium" style={{ color: "var(--jp-text)" }}>
                Romaji Hints
              </div>
              <p className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
                Optional Hepburn romanization on beginner Foundations views.
              </p>
            </div>
            <JpButton
              size="sm"
              variant={showRomaji ? "primary" : "secondary"}
              ariaPressed={showRomaji}
              onClick={() => setShowRomaji(!showRomaji)}
            >
              {showRomaji ? "Shown" : "Hidden"}
            </JpButton>
          </div>

          <div className="space-y-2.5 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium" style={{ color: "var(--jp-text)" }}>
                  Reading Font Size
                </div>
                <p className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
                  Adjust base Japanese text scale for comfort.
                </p>
              </div>
              <div className="flex gap-1.5">
                {(["sm", "md", "lg", "xl"] as ReadingFontSize[]).map((sz) => (
                  <JpButton
                    key={sz}
                    size="sm"
                    variant={readingFontSize === sz ? "subtle" : "secondary"}
                    ariaPressed={readingFontSize === sz}
                    onClick={() => setReadingFontSize(sz)}
                  >
                    {sz.toUpperCase()}
                  </JpButton>
                ))}
              </div>
            </div>
            <div
              className={`rounded-[6px] border px-4 py-3 leading-relaxed ${FONT_SIZE_PREVIEW_CLASSES[readingFontSize]}`}
              style={{
                backgroundColor: "var(--jp-surface-deep)",
                borderColor: "var(--jp-border)",
                color: "var(--jp-text)",
              }}
            >
              <RubyText text="{静|しず}かな{図書館|としょかん}で{本|ほん}を{読|よ}んでいます。" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
            <div>
              <div className="text-sm font-medium" style={{ color: "var(--jp-text)" }}>
                Theme Appearance
              </div>
              <p className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
                Calm Slate Night (dark) or Paper Day (light) scoped cleanly to the study platform.
              </p>
            </div>
            <div className="flex gap-1.5">
              <JpButton
                size="sm"
                variant={theme === "night" ? "primary" : "secondary"}
                ariaPressed={theme === "night"}
                onClick={() => setTheme("night")}
              >
                <IconMoon className="h-3.5 w-3.5" />
                Slate Night
              </JpButton>
              <JpButton
                size="sm"
                variant={theme === "day" ? "primary" : "secondary"}
                ariaPressed={theme === "day"}
                onClick={() => setTheme("day")}
              >
                <IconSun className="h-3.5 w-3.5" />
                Paper Day
              </JpButton>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
            <div>
              <div className="text-sm font-medium" style={{ color: "var(--jp-text)" }}>
                Daily Review Goal
              </div>
              <p className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
                Target number of FSRS reviews per day (5–200).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={5}
                max={200}
                step={5}
                value={dailyGoal}
                onChange={(e) => setDailyGoal(Number(e.target.value))}
                aria-label="Daily review goal"
                className="w-32 accent-[var(--jp-blue)]"
              />
              <span className="w-14 text-right font-mono text-sm font-semibold tabular-nums" style={{ color: "var(--jp-text)" }}>
                {dailyGoal}/d
              </span>
            </div>
          </div>
        </JpSurface>

        {/* Dual-Mode Persistence Status & JSON Backup */}
        <JpSurface padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--jp-text-subtle)" }}>
              Dual-Mode Persistence &amp; Backup
            </h2>
            <JpBadge tone={syncBadgeMeta.tone} mono>
              {syncBadgeMeta.label}
            </JpBadge>
          </div>

          <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
            In local Node development / self-hosting, your learner state syncs to{" "}
            <code className="font-mono">data/learner/learner.sqlite</code>. On read-only serverless
            deployments (e.g. Vercel), state automatically persists in your browser&apos;s{" "}
            <code className="font-mono">localStorage</code> — use JSON export/import below to move
            progress between devices.
          </p>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 text-center text-xs">
            {[
              { label: "Mastery", value: Object.keys(masteryMap).length },
              { label: "FSRS Cards", value: Object.keys(reviewCards).length },
              { label: "Lessons", value: completedLessons.length },
              { label: "Mistakes", value: mistakes.length },
              { label: "Bookmarks", value: bookmarks.length },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-[6px] border py-2"
                style={{ backgroundColor: "var(--jp-surface-deep)", borderColor: "var(--jp-border)" }}
              >
                <div className="font-mono text-base font-semibold tabular-nums" style={{ color: "var(--jp-text)" }}>
                  {item.value}
                </div>
                <div className="text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                  {item.label}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
            <JpButton variant="primary" size="sm" onClick={handleExport}>
              Export JSON Backup
            </JpButton>

            <div className="flex items-center gap-1.5">
              <select
                value={importMode}
                onChange={(e) => setImportMode(e.target.value as "merge" | "replace")}
                aria-label="Import mode"
                className="min-h-[36px] rounded-[6px] border px-2.5 text-xs"
                style={{
                  backgroundColor: "var(--jp-surface-deep)",
                  borderColor: "var(--jp-border)",
                  color: "var(--jp-text)",
                }}
              >
                <option value="merge">Merge with existing</option>
                <option value="replace">Replace existing</option>
              </select>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
              <JpButton
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                Import JSON Backup
              </JpButton>
            </div>
          </div>
        </JpSurface>

        {/* Danger Zone */}
        <JpSurface padding="md" className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold" style={{ color: "var(--jp-error)" }}>
              Reset Learner Data
            </h2>
            <p className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
              Permanently clears all local mastery records, FSRS review cards, mistakes, bookmarks,
              and exam history. Export a JSON backup first.
            </p>
          </div>
          <JpButton variant="danger" size="sm" onClick={() => setResetDrawerOpen(true)}>
            Reset Progress...
          </JpButton>
        </JpSurface>
      </div>

      {/* Safe Confirmation Drawer */}
      <JpModalDrawer
        open={resetDrawerOpen}
        onClose={() => {
          setResetDrawerOpen(false);
          setResetConfirmText("");
        }}
        title="Confirm Full Reset"
        subtitle="This action cannot be undone without a JSON backup."
      >
        <div className="p-5 space-y-4">
          <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
            Type <strong className="font-mono" style={{ color: "var(--jp-error)" }}>RESET</strong>{" "}
            below to permanently erase all mastery records, FSRS review schedules, mistakes,
            bookmarks, completed lessons, and exam attempts.
          </p>
          <input
            type="text"
            value={resetConfirmText}
            onChange={(e) => setResetConfirmText(e.target.value)}
            placeholder="Type RESET"
            className="min-h-[42px] w-full rounded-[6px] border px-3 font-mono text-sm"
            style={{
              backgroundColor: "var(--jp-surface-deep)",
              borderColor: "var(--jp-border)",
              color: "var(--jp-text)",
            }}
          />
          <div className="flex justify-end gap-2">
            <JpButton
              variant="secondary"
              size="sm"
              onClick={() => {
                setResetDrawerOpen(false);
                setResetConfirmText("");
              }}
            >
              Cancel
            </JpButton>
            <JpButton
              variant="danger"
              size="sm"
              disabled={resetConfirmText.trim().toUpperCase() !== "RESET"}
              onClick={handleConfirmReset}
            >
              Permanently Erase
            </JpButton>
          </div>
        </div>
      </JpModalDrawer>
    </div>
  );
}
