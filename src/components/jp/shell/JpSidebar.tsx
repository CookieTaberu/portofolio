"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { CourseId } from "@/lib/jp/db/types";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { COURSE_META, COURSE_ORDER } from "@/components/jp/ui/JpBadge";
import {
  CompassMark,
  IconAlertCircle,
  IconBook,
  IconCheckSquare,
  IconChevronDown,
  IconClock,
  IconEdit,
  IconFileText,
  IconGrid,
  IconHome,
  IconKana,
  IconKanji,
  IconLayers,
  IconPath,
  IconRepeat,
  IconScan,
  IconSearch,
  IconSettings,
  IconShield,
  IconTrending,
  IconX,
} from "@/components/jp/ui/JpIcons";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: number;
  badgeTone?: "warn" | "error" | "blue";
  exact?: boolean;
}

export interface JpSidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

function stripBasePath(pathname: string, basePath: string): string {
  if (!basePath) return pathname || "/";
  if (pathname === basePath) return "/";
  if (pathname.startsWith(`${basePath}/`)) return pathname.slice(basePath.length);
  return pathname;
}

export function JpSidebar({ mobileOpen = false, onCloseMobile }: JpSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    activeCourse,
    setActiveCourse,
    basePath,
    jpHref,
    getDueCount,
    getUnresolvedMistakeCount,
    hydrated,
  } = useJpPlatform();

  const [courseMenuOpen, setCourseMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const normalizedPath = stripBasePath(pathname ?? "/", basePath);
  const routeCourseMatch = normalizedPath.match(/^\/learn\/(n[1-5])(?:\/|$)/i);
  const routeCourse: CourseId | null = routeCourseMatch
    ? (routeCourseMatch[1].toLowerCase() as CourseId)
    : /^\/foundations(?:\/|$)/i.test(normalizedPath)
      ? "foundations"
      : null;
  const effectiveCourse: CourseId = routeCourse ?? activeCourse;
  const dueGlobal = hydrated ? getDueCount() : 0;
  const unresolvedMistakes = hydrated ? getUnresolvedMistakeCount() : 0;
  const activeMeta = COURSE_META[effectiveCourse];

  // Close course selector on outside click / Escape
  useEffect(() => {
    if (!courseMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCourseMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCourseMenuOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [courseMenuOpen]);

  // Close mobile drawer on Escape & lock scroll
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);

  const handleCourseSelect = (courseId: CourseId) => {
    setActiveCourse(courseId);
    setCourseMenuOpen(false);
    onCloseMobile?.();
    router.push(jpHref(COURSE_META[courseId].href));
  };

  // Adaptive LEARN navigation based on effective course
  const learnItems: NavItem[] =
    effectiveCourse === "foundations"
      ? [
          {
            label: "Overview",
            href: "/foundations",
            icon: <IconHome className="h-4 w-4" />,
            exact: true,
          },
          {
            label: "Hiragana",
            href: "/foundations/hiragana",
            icon: <IconKana className="h-4 w-4" />,
          },
          {
            label: "Katakana",
            href: "/foundations/katakana",
            icon: <IconKana className="h-4 w-4" />,
          },
          {
            label: "Components",
            href: "/foundations/components",
            icon: <IconGrid className="h-4 w-4" />,
          },
        ]
      : [
          {
            label: "Overview",
            href: `/learn/${effectiveCourse}`,
            icon: <IconHome className="h-4 w-4" />,
            exact: true,
          },
          {
            label: "Learning Path",
            href: `/learn/${effectiveCourse}/path`,
            icon: <IconPath className="h-4 w-4" />,
          },
          {
            label: "Kanji",
            href: `/learn/${effectiveCourse}/kanji`,
            icon: <IconKanji className="h-4 w-4" />,
          },
          {
            label: "Vocabulary",
            href: `/learn/${effectiveCourse}/vocabulary`,
            icon: <IconBook className="h-4 w-4" />,
          },
          {
            label: "Grammar",
            href: `/learn/${effectiveCourse}/grammar`,
            icon: <IconLayers className="h-4 w-4" />,
          },
          {
            label: "Reading",
            href: `/learn/${effectiveCourse}/reading`,
            icon: <IconFileText className="h-4 w-4" />,
          },
        ];

  const practiceItems: NavItem[] = [
    {
      label: "Practice",
      href:
        effectiveCourse === "foundations"
          ? "/foundations/practice"
          : `/learn/${effectiveCourse}/practice`,
      icon: <IconEdit className="h-4 w-4" />,
    },
    {
      label: "Reviews",
      href: "/review",
      icon: <IconClock className="h-4 w-4" />,
      badge: dueGlobal > 0 ? dueGlobal : undefined,
      badgeTone: "warn",
    },
    {
      label: effectiveCourse === "foundations" ? "Assessment" : "Mock Exams",
      href:
        effectiveCourse === "foundations"
          ? "/foundations/assessment"
          : `/learn/${effectiveCourse}/exam`,
      icon: <IconCheckSquare className="h-4 w-4" />,
    },
  ];

  const toolItems: NavItem[] = [
    {
      label: "Dictionary",
      href: "/dictionary",
      icon: <IconSearch className="h-4 w-4" />,
    },
    {
      label: "Text Analyzer",
      href: "/analyzer",
      icon: <IconScan className="h-4 w-4" />,
    },
    {
      label: "Conjugation",
      href: "/conjugation",
      icon: <IconRepeat className="h-4 w-4" />,
    },
    {
      label: "Mistakes",
      href: "/mistakes",
      icon: <IconAlertCircle className="h-4 w-4" />,
      badge: unresolvedMistakes > 0 ? unresolvedMistakes : undefined,
      badgeTone: "error",
    },
    {
      label: "Progress",
      href: "/progress",
      icon: <IconTrending className="h-4 w-4" />,
    },
    {
      label: "Settings",
      href: "/settings",
      icon: <IconSettings className="h-4 w-4" />,
    },
    {
      label: "Sources & Licenses",
      href: "/sources",
      icon: <IconShield className="h-4 w-4" />,
    },
  ];

  const isNavActive = (item: NavItem) => {
    if (item.exact) return normalizedPath === item.href;
    return normalizedPath === item.href || normalizedPath.startsWith(`${item.href}/`);
  };

  const renderGroup = (heading: string, items: NavItem[]) => (
    <div className="space-y-1">
      <div
        className="px-3 pb-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em]"
        style={{ color: "var(--jp-text-subtle)" }}
      >
        {heading}
      </div>
      <ul className="space-y-0.5">
        {items.map((item) => {
          const active = isNavActive(item);
          return (
            <li key={item.href + item.label}>
              <Link
                href={jpHref(item.href)}
                onClick={() => onCloseMobile?.()}
                aria-current={active ? "page" : undefined}
                className="relative flex min-h-[44px] sm:min-h-[36px] items-center justify-between gap-2.5 rounded-[6px] px-3 py-1.5 text-[13px] font-medium transition-colors hover:bg-[var(--jp-surface-hover)]"
                style={{
                  backgroundColor: active
                    ? "color-mix(in srgb, var(--jp-accent) 13%, transparent)"
                    : "transparent",
                  color: active ? "var(--jp-text)" : "var(--jp-text-muted)",
                }}
              >
                {active && (
                  <span
                    className="absolute left-0 top-2 bottom-2 w-[2px] rounded-full"
                    style={{ backgroundColor: "var(--jp-accent)" }}
                    aria-hidden="true"
                  />
                )}
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="shrink-0"
                    style={{ color: active ? "var(--jp-accent)" : "var(--jp-text-subtle)" }}
                  >
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>

                {item.badge !== undefined && (
                  <span
                    className="shrink-0 rounded-[4px] px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums leading-none"
                    style={
                      item.badgeTone === "error"
                        ? { backgroundColor: "var(--jp-error-soft)", color: "var(--jp-error)" }
                        : item.badgeTone === "warn"
                          ? { backgroundColor: "var(--jp-warn-soft)", color: "var(--jp-warn)" }
                          : { backgroundColor: "var(--jp-blue-soft)", color: "var(--jp-blue-hi)" }
                    }
                  >
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );

  const sidebarContent = (
    <div
      className="flex h-full w-[256px] flex-col border-r"
      style={{
        backgroundColor: "var(--jp-sidebar)",
        borderColor: "var(--jp-border)",
        color: "var(--jp-text)",
      }}
    >
      {/* Brand Wordmark */}
      <div
        className="flex h-14 shrink-0 items-center justify-between border-b px-4"
        style={{ borderColor: "var(--jp-border)" }}
      >
        <Link
          href={jpHref("/dashboard")}
          onClick={() => onCloseMobile?.()}
          className="flex items-center gap-2.5 min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border"
            style={{
              borderColor: "color-mix(in srgb, var(--jp-accent) 34%, transparent)",
              backgroundColor: "color-mix(in srgb, var(--jp-accent) 10%, transparent)",
              color: "var(--jp-accent)",
            }}
          >
            <CompassMark className="h-4 w-4" />
          </span>
          <div className="min-w-0 leading-none">
            <div className="flex items-baseline gap-1.5">
              <span
                className="jp-font-mincho text-[15px] font-semibold tracking-wide"
                lang="ja"
              >
                道標
              </span>
              <span
                className="text-[11px] font-medium tracking-wider uppercase"
                style={{ color: "var(--jp-text-subtle)" }}
              >
                Michishirube
              </span>
            </div>
          </div>
        </Link>

        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] lg:hidden cursor-pointer hover:bg-[var(--jp-surface-hover)]"
            style={{ color: "var(--jp-text-muted)" }}
          >
            <IconX className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Course Selector Dropdown */}
      <div className="relative px-3 pt-3 pb-2 shrink-0" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setCourseMenuOpen((o) => !o)}
          aria-haspopup="listbox"
          aria-expanded={courseMenuOpen}
          aria-label={`Select course, currently ${activeMeta.label}`}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[6px] border px-3 py-2 text-left transition-colors cursor-pointer hover:border-[var(--jp-border-strong)]"
          style={{
            backgroundColor: "var(--jp-surface)",
            borderColor: courseMenuOpen ? "var(--jp-border-strong)" : "var(--jp-border)",
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: activeMeta.cssVar }}
              aria-hidden="true"
            />
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[13px] font-semibold" style={{ color: "var(--jp-text)" }}>
                  {activeMeta.label}
                </span>
                <span className="text-[11px] opacity-65" lang="ja">
                  {activeMeta.japaneseLabel}
                </span>
              </div>
              <div className="truncate text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                {activeMeta.subtitle}
              </div>
            </div>
          </div>
          <IconChevronDown
            className={`h-4 w-4 shrink-0 transition-transform ${courseMenuOpen ? "rotate-180" : ""}`}
          />
        </button>

        {courseMenuOpen && (
          <div
            role="listbox"
            aria-label="Course levels"
            className="absolute left-3 right-3 top-[calc(100%-2px)] z-30 rounded-[8px] border p-1 shadow-lg"
            style={{
              backgroundColor: "var(--jp-surface)",
              borderColor: "var(--jp-border-strong)",
            }}
          >
            {COURSE_ORDER.map((courseId) => {
              const meta = COURSE_META[courseId];
              const selected = courseId === activeCourse;
              const courseDue = hydrated ? getDueCount(courseId) : 0;

              return (
                <button
                  key={courseId}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => handleCourseSelect(courseId)}
                  className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-[5px] px-2.5 py-1.5 text-left transition-colors cursor-pointer hover:bg-[var(--jp-surface-hover)]"
                  style={{
                    backgroundColor: selected
                      ? `color-mix(in srgb, ${meta.cssVar} 14%, transparent)`
                      : "transparent",
                  }}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: meta.cssVar }}
                    />
                    <span className="min-w-0">
                      <span
                        className="block text-xs font-semibold"
                        style={{ color: selected ? meta.cssVar : "var(--jp-text)" }}
                      >
                        {meta.label}
                      </span>
                      <span
                        className="block text-[10px]"
                        style={{ color: "var(--jp-text-subtle)" }}
                      >
                        {meta.subtitle}
                      </span>
                    </span>
                  </span>

                  {courseDue > 0 && (
                    <span
                      className="rounded-[4px] px-1.5 py-0.5 font-mono text-[10px] tabular-nums"
                      style={{
                        backgroundColor: "var(--jp-warn-soft)",
                        color: "var(--jp-warn)",
                      }}
                    >
                      {courseDue}
                    </span>
                  )}
                </button>
              );
            })}
            <div
              className="mt-1 border-t px-2.5 py-1.5 text-[10px]"
              style={{ borderColor: "var(--jp-border)", color: "var(--jp-text-subtle)" }}
            >
              Switching courses preserves all reviews and mastery.
            </div>
          </div>
        )}
      </div>

      {/* Navigation Sections */}
      <nav
        aria-label="Primary study navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-3"
      >
        {renderGroup("Learn", learnItems)}
        {renderGroup("Practice", practiceItems)}
        {renderGroup("Tools", toolItems)}
      </nav>

      {/* Quiet Footer Note */}
      <div
        className="border-t px-4 py-3 text-[11px] shrink-0"
        style={{ borderColor: "var(--jp-border)", color: "var(--jp-text-subtle)" }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="jp-font-mincho" lang="ja">
            少しずつ、前へ。
          </span>
          <Link
            href={jpHref("/dashboard")}
            onClick={() => onCloseMobile?.()}
            className="font-mono text-[10px] uppercase tracking-wider hover:underline"
            style={{ color: "var(--jp-text-muted)" }}
          >
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Persistent Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-[256px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Responsive Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0"
            style={{ backgroundColor: "rgba(6, 10, 18, 0.65)" }}
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full max-w-[85vw]">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
