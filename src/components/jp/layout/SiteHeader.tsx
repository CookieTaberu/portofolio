"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MyGoEmblem,
  LevelNavPill,
  FuriganaToggle,
  ThemeToggle,
} from "@/components/jp/ui";
import { LEVEL_METAS } from "@/data/jlpt/registry";

export function SiteHeader() {
  const pathname = usePathname();
  const [portalHref, setPortalHref] = useState<string>(
    process.env.NEXT_PUBLIC_SITE_URL || "https://tatak.dev"
  );

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hostname === "jp.localhost") {
      const port = window.location.port ? `:${window.location.port}` : "";
      setPortalHref(`http://localhost${port}`);
    }
  }, []);

  const navItems = [
    {
      href: "/",
      label: "Hub",
      sublabel: "迷子",
      active: pathname === "/",
      comingSoon: false,
      accent: "mygo" as const,
    },
    ...LEVEL_METAS.map((meta) => ({
      href: `/${meta.level}`,
      label: meta.code,
      sublabel: undefined,
      active: pathname === `/${meta.level}` || pathname.startsWith(`/${meta.level}/`),
      comingSoon: meta.status === "coming-soon",
      accent: meta.accent,
    })),
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-paper border-b border-line">
      <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-12 2xl:px-16">
        {/* Brand */}
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mygo rounded-[3px]"
        >
          <MyGoEmblem size={24} />
          <div className="flex flex-col leading-none">
            <span className="font-serif text-lg font-medium tracking-[-0.02em] text-ink">
              Maigo JLPT
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-subtle mt-0.5 hidden sm:inline">
              Written Study Log
            </span>
          </div>
        </Link>

        {/* Desktop separated level nav */}
        <nav
          aria-label="JLPT stages"
          className="hidden lg:flex items-center gap-1"
        >
          {navItems.map((item) => (
            <LevelNavPill
              key={item.href}
              href={item.href}
              label={item.label}
              sublabel={item.sublabel}
              active={item.active}
              comingSoon={item.comingSoon}
              accent={item.accent}
            />
          ))}
        </nav>

        {/* Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={portalHref}
            className="hidden sm:inline-flex items-center rounded-[3px] border border-line bg-card px-2.5 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-muted transition-colors hover:border-strong hover:text-ink"
          >
            ← Portal
          </a>
          <FuriganaToggle />
          <ThemeToggle />
        </div>
      </div>

      {/* Mobile / Tablet horizontal stage strip */}
      <nav
        aria-label="JLPT stages mobile"
        className="flex lg:hidden w-full border-t border-line/70 bg-surface/40 overflow-x-auto no-scrollbar"
      >
        <div className="mx-auto flex w-full max-w-[1600px] items-center gap-1 px-4 py-1.5 sm:px-8">
          {navItems.map((item) => (
            <LevelNavPill
              key={`m-${item.href}`}
              href={item.href}
              label={item.label}
              sublabel={item.sublabel}
              active={item.active}
              comingSoon={item.comingSoon}
              accent={item.accent}
            />
          ))}
        </div>
      </nav>
    </header>
  );
}
