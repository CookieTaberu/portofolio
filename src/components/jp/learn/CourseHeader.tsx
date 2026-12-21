"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { CourseTag, JpBadge } from "@/components/jp/ui";
import {
  COURSE_NAV_ITEMS,
  COURSE_THEMES,
  type CourseNavKey,
  type JlptCourseSlug,
} from "./course-meta";

export interface CourseHeaderProps {
  level: JlptCourseSlug;
  activeTab: CourseNavKey;
  title?: string;
  subtitle?: string;
  hideSubNav?: boolean;
  rightSlot?: React.ReactNode;
}

/**
 * Shared course header & horizontal sub-navigation for all `/learn/[level]/*` routes.
 * Gently synchronizes `activeCourse` without ever resetting mastery or FSRS cards.
 */
export function CourseHeader({
  level,
  activeTab,
  title,
  subtitle,
  hideSubNav = false,
  rightSlot,
}: CourseHeaderProps) {
  const { setActiveCourse, jpHref, activeCourse } = useJpPlatform();
  const theme = COURSE_THEMES[level];

  useEffect(() => {
    if (activeCourse !== level) {
      setActiveCourse(level);
    }
  }, [level, activeCourse, setActiveCourse]);

  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CourseTag courseId={level} showJapanese />
            <JpBadge tone="neutral" mono>
              Unofficial Curriculum
            </JpBadge>
            <span
              className="jp-font-mincho text-xs tracking-[0.14em]"
              style={{ color: "var(--jp-text-subtle)" }}
              lang="ja"
            >
              {theme.jpMood}
            </span>
          </div>
          <h1
            className="mt-2.5 text-2xl font-semibold tracking-tight sm:text-3xl"
            style={{ color: "var(--jp-text)" }}
          >
            {title ?? `${theme.title} — ${theme.tagline}`}
          </h1>
          {subtitle && (
            <p
              className="mt-1.5 max-w-2xl text-sm leading-relaxed"
              style={{ color: "var(--jp-text-muted)" }}
            >
              {subtitle}
            </p>
          )}
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>

      {!hideSubNav && (
        <nav
          aria-label={`${theme.title} sections`}
          className="no-scrollbar mt-5 flex items-center gap-1 overflow-x-auto border-b pb-px"
          style={{ borderColor: "var(--jp-border)" }}
        >
          {COURSE_NAV_ITEMS.map((item) => {
            const active = item.key === activeTab;
            return (
              <Link
                key={item.key}
                href={jpHref(`/learn/${level}${item.suffix}`)}
                aria-current={active ? "page" : undefined}
                className="relative inline-flex min-h-[40px] shrink-0 items-center px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors"
                style={{
                  color: active ? "var(--jp-text)" : "var(--jp-text-muted)",
                }}
              >
                <span>{item.label}</span>
                {active && (
                  <span
                    className="absolute inset-x-1.5 bottom-0 h-[2px] rounded-full"
                    style={{ backgroundColor: theme.accentVar }}
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
