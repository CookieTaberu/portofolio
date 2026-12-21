"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useJpPlatform } from "@/context/JpPlatformContext";

interface NavItem {
  label: string;
  labelJa: string;
  path: string;
  exact?: boolean;
}

const FOUNDATIONS_NAV_ITEMS: readonly NavItem[] = [
  { label: "Overview", labelJa: "概要", path: "/foundations", exact: true },
  { label: "Hiragana", labelJa: "ひらがな", path: "/foundations/hiragana" },
  { label: "Katakana", labelJa: "カタカナ", path: "/foundations/katakana" },
  { label: "Components", labelJa: "部首", path: "/foundations/components" },
  { label: "Practice", labelJa: "練習", path: "/foundations/practice" },
  { label: "Assessment", labelJa: "確認", path: "/foundations/assessment" },
];

export function FoundationsNav({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  const { jpHref } = useJpPlatform();

  const isActive = (item: NavItem) => {
    const href = jpHref(item.path);
    if (item.exact) {
      return pathname === href || pathname === item.path;
    }
    return pathname === href || pathname.startsWith(`${href}/`) || pathname === item.path;
  };

  return (
    <nav
      aria-label="Foundations sections"
      className={`overflow-x-auto no-scrollbar border-b ${className}`}
      style={{ borderColor: "var(--jp-border)" }}
    >
      <ul className="flex min-w-max items-center gap-1 pb-px">
        {FOUNDATIONS_NAV_ITEMS.map((item) => {
          const active = isActive(item);
          return (
            <li key={item.path}>
              <Link
                href={jpHref(item.path)}
                aria-current={active ? "page" : undefined}
                className="group relative inline-flex min-h-[42px] items-center gap-2 px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors"
                style={{
                  color: active ? "var(--jp-text)" : "var(--jp-text-muted)",
                }}
              >
                <span>{item.label}</span>
                <span
                  className="jp-font-jp text-[11px] opacity-65"
                  lang="ja"
                  style={{ color: active ? "var(--jp-blue-hi)" : "var(--jp-text-subtle)" }}
                >
                  {item.labelJa}
                </span>
                {active && (
                  <span
                    className="absolute inset-x-2 bottom-0 h-[2px] rounded-full"
                    style={{ backgroundColor: "var(--jp-course-foundations)" }}
                    aria-hidden="true"
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
