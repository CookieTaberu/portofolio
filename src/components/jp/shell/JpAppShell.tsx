"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { CourseId } from "@/lib/jp/db/types";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { JpSidebar } from "./JpSidebar";
import { JpTopBar, type BreadcrumbItem } from "./JpTopBar";

export function deriveCourseFromPathname(pathname: string | null | undefined): CourseId | null {
  if (!pathname) return null;
  const learnMatch = pathname.match(/^\/(?:jp\/)?learn\/(n[1-5])(?:\/|$)/i);
  if (learnMatch) {
    return learnMatch[1].toLowerCase() as CourseId;
  }
  if (/^\/(?:jp\/)?foundations(?:\/|$)/i.test(pathname)) {
    return "foundations";
  }
  return null;
}

export interface JpAppShellProps {
  breadcrumbs?: BreadcrumbItem[];
  /** Syncs active course cleanly when landing directly on a course route. */
  courseId?: CourseId;
  /** Optional custom content in top bar right side. */
  topBarRightSlot?: React.ReactNode;
  /** Reading width mode: default balanced editorial width or wide workspace. */
  maxWidth?: "narrow" | "default" | "wide" | "full";
  children: React.ReactNode;
}

const MAX_WIDTH_CLASSES: Record<NonNullable<JpAppShellProps["maxWidth"]>, string> = {
  narrow: "max-w-3xl",
  default: "max-w-[1160px]",
  wide: "max-w-[1380px]",
  full: "max-w-none",
};

/**
 * Primary authenticated-feel layout shell for Michishirube (道標).
 * Applies `.jp-platform-scope`, `data-course`, `data-theme`, and `.jp-furigana-off`
 * strictly scoped inside the JP platform so portfolio routes remain untouched.
 */
export function JpAppShell({
  breadcrumbs,
  courseId,
  topBarRightSlot,
  maxWidth = "default",
  children,
}: JpAppShellProps) {
  const pathname = usePathname();
  const { activeCourse, setActiveCourse, showFurigana, theme, readingFontSize } = useJpPlatform();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const routeCourse = deriveCourseFromPathname(pathname);
  const resolvedRouteCourse = courseId ?? routeCourse;

  // Sync activeCourse when visiting an explicit course route without resetting history
  useEffect(() => {
    if (resolvedRouteCourse && resolvedRouteCourse !== activeCourse) {
      setActiveCourse(resolvedRouteCourse);
    }
  }, [resolvedRouteCourse, activeCourse, setActiveCourse]);

  const effectiveCourse = courseId ?? routeCourse ?? activeCourse;

  return (
    <div data-theme={theme} data-reading-size={readingFontSize} className="min-h-screen w-full overflow-x-clip">
      <div
        data-course={effectiveCourse}
        className={`jp-platform-scope jp-platform-grain flex min-h-screen w-full overflow-x-clip ${
          showFurigana ? "" : "jp-furigana-off"
        }`}
      >
        <JpSidebar
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 max-w-full flex-1 flex-col">
          <JpTopBar
            breadcrumbs={breadcrumbs}
            courseBadge={effectiveCourse}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            rightSlot={topBarRightSlot}
          />

          <main
            className={`mx-auto w-full min-w-0 max-w-full flex-1 overflow-x-clip px-4 py-6 sm:px-6 lg:px-8 lg:py-8 ${MAX_WIDTH_CLASSES[maxWidth]}`}
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
