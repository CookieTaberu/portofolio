"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CourseId } from "@/lib/jp/db/types";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { CourseTag } from "@/components/jp/ui/JpBadge";
import { IconChevronRight, IconMenu, IconMoon, IconSun } from "@/components/jp/ui/JpIcons";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  foundations: "Foundations",
  hiragana: "Hiragana",
  katakana: "Katakana",
  components: "Radicals & Components",
  practice: "Practice",
  assessment: "Assessment",
  learn: "Courses",
  n5: "JLPT N5",
  n4: "JLPT N4",
  n3: "JLPT N3",
  n2: "JLPT N2",
  n1: "JLPT N1",
  path: "Learning Path",
  lesson: "Lesson",
  kanji: "Kanji",
  vocabulary: "Vocabulary",
  grammar: "Grammar",
  reading: "Reading",
  exam: "Mock Exam",
  progress: "Progress",
  dictionary: "Dictionary",
  analyzer: "Text Analyzer",
  conjugation: "Conjugation",
  review: "Reviews",
  mistakes: "Mistakes",
  settings: "Settings",
  sources: "Sources & Licenses",
};

function deriveBreadcrumbs(pathname: string): BreadcrumbItem[] {
  const clean = pathname.replace(/^\/jp(?=\/|$)/, "").replace(/\/+$/, "");
  if (!clean || clean === "/") {
    return [{ label: "Home" }];
  }
  const parts = clean.split("/").filter(Boolean);
  if (parts.length === 1 && parts[0] === "dashboard") {
    return [];
  }
  const out: BreadcrumbItem[] = [];
  let acc = "";
  for (let i = 0; i < parts.length; i++) {
    const seg = parts[i];
    acc += `/${seg}`;
    if (seg === "learn" && parts[i + 1]) continue;
    let decoded = seg;
    try {
      decoded = decodeURIComponent(seg);
    } catch {
      decoded = seg;
    }
    const label = SEGMENT_LABELS[seg.toLowerCase()] ?? decoded;
    out.push({
      label,
      href: i < parts.length - 1 ? acc : undefined,
    });
  }
  return out;
}

export interface JpTopBarProps {
  breadcrumbs?: BreadcrumbItem[];
  courseBadge?: CourseId;
  onOpenMobileMenu?: () => void;
  rightSlot?: React.ReactNode;
}

export function JpTopBar({
  breadcrumbs,
  courseBadge,
  onOpenMobileMenu,
  rightSlot,
}: JpTopBarProps) {
  const pathname = usePathname() || "/";
  const {
    activeCourse,
    showFurigana,
    toggleFurigana,
    theme,
    toggleTheme,
    jpHref,
  } = useJpPlatform();

  const resolvedBreadcrumbs = useMemo(
    () => (breadcrumbs && breadcrumbs.length > 0 ? breadcrumbs : deriveBreadcrumbs(pathname)),
    [breadcrumbs, pathname]
  );

  const displayedCourse = courseBadge ?? activeCourse;

  return (
    <header
      className="sticky top-0 z-30 flex h-14 w-full max-w-full items-center justify-between gap-2 overflow-x-clip border-b px-3 sm:gap-3 sm:px-6"
      style={{
        backgroundColor: "var(--jp-bg)",
        borderColor: "var(--jp-border)",
      }}
    >
      {/* Left: mobile menu button + breadcrumbs */}
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] border lg:hidden cursor-pointer hover:bg-[var(--jp-surface-hover)]"
            style={{
              borderColor: "var(--jp-border)",
              color: "var(--jp-text)",
              backgroundColor: "var(--jp-surface)",
            }}
          >
            <IconMenu className="h-4 w-4" />
          </button>
        )}

        <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
          <ol className="flex min-w-0 items-center gap-1 overflow-hidden text-xs sm:text-[13px]">
            <li className="shrink-0 hidden sm:flex items-center">
              <Link
                href={jpHref("/dashboard")}
                className="transition-colors hover:text-[var(--jp-text)]"
                style={{
                  color:
                    resolvedBreadcrumbs.length === 0
                      ? "var(--jp-text)"
                      : "var(--jp-text-subtle)",
                }}
              >
                Dashboard
              </Link>
            </li>
            {resolvedBreadcrumbs.length === 0 && (
              <li className="sm:hidden truncate font-medium" style={{ color: "var(--jp-text)" }}>
                Dashboard
              </li>
            )}
            {resolvedBreadcrumbs.map((crumb, idx) => {
              const isLast = idx === resolvedBreadcrumbs.length - 1;
              return (
                <li key={`${crumb.label}-${idx}`} className="flex min-w-0 items-center gap-1">
                  <IconChevronRight
                    className={`h-3.5 w-3.5 shrink-0 ${idx === 0 ? "hidden sm:block" : ""}`}
                  />
                  {crumb.href && !isLast ? (
                    <Link
                      href={jpHref(crumb.href)}
                      className="truncate transition-colors hover:text-[var(--jp-text)]"
                      style={{ color: "var(--jp-text-muted)" }}
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span
                      aria-current={isLast ? "page" : undefined}
                      className="truncate font-medium"
                      style={{ color: "var(--jp-text)" }}
                    >
                      {crumb.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      {/* Right: optional slot, course badge, furigana toggle, theme toggle */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {rightSlot}

        <div className="hidden md:flex items-center">
          <CourseTag courseId={displayedCourse} compact />
        </div>

        <button
          type="button"
          onClick={toggleFurigana}
          aria-pressed={showFurigana}
          aria-label={`Toggle furigana readings (currently ${showFurigana ? "on" : "off"})`}
          title={showFurigana ? "Hide furigana readings" : "Show furigana readings"}
          className="inline-flex h-10 sm:h-[34px] items-center gap-1.5 rounded-[6px] border px-2 sm:px-2.5 text-xs font-medium transition-colors cursor-pointer hover:border-[var(--jp-border-strong)]"
          style={{
            backgroundColor: showFurigana ? "var(--jp-blue-soft)" : "var(--jp-surface)",
            borderColor: showFurigana
              ? "color-mix(in srgb, var(--jp-blue-hi) 32%, transparent)"
              : "var(--jp-border)",
            color: showFurigana ? "var(--jp-blue-hi)" : "var(--jp-text-muted)",
          }}
        >
          <span className="jp-font-jp text-[11px] sm:text-xs whitespace-nowrap" lang="ja">
            振り仮名
          </span>
          <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-wider">
            {showFurigana ? "ON" : "OFF"}
          </span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "night" ? "Switch to Paper Day theme" : "Switch to Slate Night theme"}
          title={theme === "night" ? "Paper Day" : "Slate Night"}
          className="inline-flex h-10 w-10 sm:h-[34px] sm:w-[34px] items-center justify-center rounded-[6px] border transition-colors cursor-pointer hover:border-[var(--jp-border-strong)]"
          style={{
            backgroundColor: "var(--jp-surface)",
            borderColor: "var(--jp-border)",
            color: "var(--jp-text-muted)",
          }}
        >
          {theme === "night" ? (
            <IconSun className="h-4 w-4" />
          ) : (
            <IconMoon className="h-4 w-4" />
          )}
        </button>
      </div>
    </header>
  );
}
