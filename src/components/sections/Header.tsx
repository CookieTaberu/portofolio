"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Button,
  LanguageSwitcher,
  NavStopButton,
  RubyText,
  ThemeToggle,
} from "@/components/ui";
import { useLocale } from "@/context/LocaleContext";

export function Header() {
  const pathname = usePathname();
  const { locale, setLocale, content } = useLocale();
  const [activeId, setActiveId] = useState<string>("");
  const [scrollProgress, setScrollProgress] = useState<number>(0);

  const isPortal = pathname === "/";
  const isHome = pathname === "/home";

  const navStops = useMemo(
    () =>
      [
        { code: "00", label: content.ui.nav.portal, href: "/", id: "portal" },
        { code: "01", label: content.ui.nav.home, href: "/home", id: "home" },
        {
          code: "02",
          label: content.ui.nav.work,
          href: "/home#work",
          id: "work",
        },
        {
          code: "03",
          label: content.ui.nav.journey,
          href: "/home#journey",
          id: "journey",
        },
        {
          code: "04",
          label: content.ui.nav.notes,
          href: "/home#notes",
          id: "notes",
        },
        {
          code: "05",
          label: content.ui.nav.contact,
          href: "/home#contact",
          id: "contact",
        },
      ] as const,
    [content.ui.nav]
  );

  useEffect(() => {
    if (!isHome) {
      setActiveId("");
      return;
    }

    const sections = ["work", "journey", "notes", "contact"]
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < 160) {
          setActiveId("");
          return;
        }

        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-22% 0px -60% 0px",
        threshold: 0,
      }
    );

    for (const section of sections) {
      observer.observe(section);
    }

    return () => observer.disconnect();
  }, [isHome]);

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) {
        setScrollProgress(0);
        return;
      }
      const next = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
      setScrollProgress(next);
      if (isHome && window.scrollY < 160) {
        setActiveId("");
      }
    };

    const onScrollOrResize = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [isHome, pathname]);

  const isStopActive = (id: (typeof navStops)[number]["id"]) => {
    if (id === "portal") return isPortal;
    if (id === "home") return isHome && !activeId;
    return isHome && activeId === id;
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-paper border-b border-line">
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-12 2xl:px-16">
        <div className="flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-3">
          {/* Left: geometric monogram + short name */}
          <Link
            href="/"
            onClick={() => setActiveId("")}
            className="group inline-flex min-w-0 shrink items-center gap-2 sm:gap-2.5 text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sea"
          >
            <svg
              aria-hidden="true"
              width="22"
              height="22"
              viewBox="0 0 22 22"
              fill="none"
              className="shrink-0"
            >
              <rect
                x="1.5"
                y="1.5"
                width="19"
                height="19"
                rx="1.5"
                stroke="var(--aobuta-blue)"
                strokeWidth="1.4"
              />
              <path
                d="M6 7H16M11 7V16"
                stroke="var(--aobuta-red)"
                strokeWidth="1.8"
                strokeLinecap="square"
              />
            </svg>
            <span className="truncate font-serif text-[15px] sm:text-base font-medium tracking-[-0.01em] whitespace-nowrap">
              <RubyText text={content.profile.shortName} />
            </span>
          </Link>

          {/* Center: desktop nav stops */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-0.5 min-w-0"
          >
            {navStops.map((stop, idx) => (
              <div key={stop.id} className="flex shrink-0 items-center">
                {idx > 0 ? (
                  <span
                    aria-hidden="true"
                    className="mx-0.5 xl:mx-1 h-px w-2.5 xl:w-3.5 bg-line"
                  />
                ) : null}
                <NavStopButton
                  code={stop.code}
                  label={stop.label}
                  href={stop.href}
                  active={isStopActive(stop.id)}
                  onClick={() =>
                    setActiveId(
                      stop.id === "portal" || stop.id === "home" ? "" : stop.id
                    )
                  }
                />
              </div>
            ))}
          </nav>

          {/* Right: language, theme, contact */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <LanguageSwitcher value={locale} onChange={setLocale} />
            <ThemeToggle />
            <span className="hidden xl:inline-flex">
              <Button variant="secondary" size="sm" href="/home#contact">
                <RubyText text={content.ui.nav.sayHello} />
              </Button>
            </span>
          </div>
        </div>

        {/* Mobile / tablet horizontal rail */}
        <nav
          aria-label="Primary mobile"
          className="flex lg:hidden items-center gap-1 border-t border-line/70 py-1.5 overflow-x-auto overflow-y-hidden no-scrollbar"
        >
          {navStops.map((stop, idx) => (
            <div key={stop.id} className="flex shrink-0 items-center">
              {idx > 0 ? (
                <span
                  aria-hidden="true"
                  className="mx-0.5 h-px w-2.5 bg-line"
                />
              ) : null}
              <NavStopButton
                code={stop.code}
                label={stop.label}
                href={stop.href}
                active={isStopActive(stop.id)}
                onClick={() =>
                  setActiveId(
                    stop.id === "portal" || stop.id === "home" ? "" : stop.id
                  )
                }
                className="px-2 py-1 text-xs"
              />
            </div>
          ))}
        </nav>
      </div>

      {/* 2px scroll progress hairline */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-line/40 overflow-hidden"
      >
        <div
          className="h-full bg-sea transition-[width] duration-75 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>
    </header>
  );
}
