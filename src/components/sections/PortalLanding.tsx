"use client";

import { useEffect, useState } from "react";
import {
  AoButaWordmark,
  Button,
  CopyButton,
  DirectoryTile,
  MyGoMottoCard,
  PortalBox,
  RubyText,
  SpecTag,
  stripRuby,
} from "@/components/ui";
import { useLocale } from "@/context/LocaleContext";
import { studyOrigin } from "@/lib/jp/routing";
import type { PortalTone } from "@/types/portfolio";

const toneTextClasses: Record<PortalTone, string> = {
  mygo: "text-mygo",
  aobuta: "text-aobuta-blue",
  rose: "text-rose",
  enoden: "text-enoden",
};

const toneDotClasses: Record<PortalTone, string> = {
  mygo: "bg-mygo",
  aobuta: "bg-aobuta-blue",
  rose: "bg-rose",
  enoden: "bg-enoden",
};

const toneBorderLeftClasses: Record<PortalTone, string> = {
  mygo: "border-l-mygo",
  aobuta: "border-l-aobuta-blue",
  rose: "border-l-rose",
  enoden: "border-l-enoden",
};

function toneToSpecTagTone(
  tone: PortalTone
): "default" | "sea" | "amber" | "enoden" {
  switch (tone) {
    case "mygo":
    case "aobuta":
      return "sea";
    case "rose":
      return "amber";
    case "enoden":
      return "enoden";
    default:
      return "default";
  }
}

export function PortalLanding() {
  const { locale, content } = useLocale();
  const { profile, portal, motto, featuredRotation } = content;
  const { hero, contact } = content.ui;

  const baseJpStudyUrl = portal.collabCards[1]?.href || studyOrigin;
  const [jpStudyUrl, setJpStudyUrl] = useState<string>(baseJpStudyUrl);

  useEffect(() => {
    if (
      !process.env.NEXT_PUBLIC_JP_STUDY_URL &&
      typeof window !== "undefined" &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1")
    ) {
      const port = window.location.port ? `:${window.location.port}` : "";
      setJpStudyUrl(`http://jlpt.localhost${port}`);
    }
  }, []);

  const rewriteJpHref = (href: string) => {
    if (href === baseJpStudyUrl || href.startsWith(`${baseJpStudyUrl}/`)) {
      return `${jpStudyUrl}${href.slice(baseJpStudyUrl.length)}`;
    }
    return href;
  };

  return (
    <div className="w-full min-w-0">
      {/* Full-Width Sekaipedia Welcome Banner */}
      <section
        aria-label={stripRuby(portal.welcomeTitle)}
        className="w-full border-b border-line bg-surface/25"
      >
        <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-12 2xl:px-16 py-8 sm:py-12">
          {/* Top collab ribbon */}
          <div className="mb-5 flex flex-wrap items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className="inline-flex items-center gap-1.5 shrink-0"
            >
              {/* Minimalist 5-bar MyGO!!!!! mark */}
              <svg
                viewBox="0 0 38 14"
                fill="none"
                className="h-3.5 w-auto shrink-0"
              >
                <line
                  x1="3"
                  y1="10"
                  x2="5"
                  y2="3"
                  stroke="var(--mygo-blue)"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
                <circle cx="2.5" cy="12.5" r="0.95" fill="var(--mygo-blue)" />
                <line
                  x1="10.5"
                  y1="10"
                  x2="12.8"
                  y2="2"
                  stroke="var(--mygo-blue)"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
                <circle cx="10" cy="12.5" r="0.95" fill="var(--mygo-blue)" />
                <line
                  x1="18"
                  y1="10"
                  x2="20.6"
                  y2="1.3"
                  stroke="var(--mygo-blue)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="17.5" cy="12.5" r="1" fill="var(--mygo-blue)" />
                <line
                  x1="25.5"
                  y1="10"
                  x2="27.8"
                  y2="2"
                  stroke="var(--mygo-blue)"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
                <circle cx="25" cy="12.5" r="0.95" fill="var(--mygo-blue)" />
                <line
                  x1="33"
                  y1="10"
                  x2="35"
                  y2="3"
                  stroke="var(--mygo-blue)"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
                <circle cx="32.5" cy="12.5" r="0.95" fill="var(--mygo-blue)" />
              </svg>

              {/* Bandori rose star dot */}
              <svg
                viewBox="0 0 12 12"
                fill="none"
                className="h-2.5 w-2.5 shrink-0"
              >
                <path
                  d="M6 0.5L7.45 4.55L11.5 6L7.45 7.45L6 11.5L4.55 7.45L0.5 6L4.55 4.55L6 0.5Z"
                  fill="var(--bandori-rose)"
                />
              </svg>
            </span>

            <SpecTag tone="amber">
              <RubyText text={portal.collabBadge} />
            </SpecTag>

            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
              <RubyText text={portal.welcomeEyebrow} />
            </span>
          </div>

          {/* 12-column banner split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5 min-w-0">
              <AoButaWordmark
                locale={locale}
                name={profile.name}
                jpName={profile.jpName}
                definitionTerm={hero.wordmarkDefinitionTerm}
                definitionBody={hero.wordmarkDefinitionBody}
              />

              <p className="max-w-2xl text-sm sm:text-[15.5px] leading-relaxed text-muted">
                <RubyText text={portal.welcomeBody} />
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Button variant="primary" href="/home">
                  <RubyText text={portal.enterPortfolioCta} />
                </Button>
                <Button variant="secondary" href={jpStudyUrl} external>
                  <RubyText text={portal.openJpStudyCta} />
                </Button>
              </div>
            </div>

            {/* Right: Welcome & 2x2 Directory Stats Box */}
            <div className="lg:col-span-5 min-w-0">
              <PortalBox
                tone="rose"
                code="PORTAL"
                title={portal.welcomeTitle}
                badge="INDEX"
              >
                <div className="grid grid-cols-2 gap-px bg-line border border-line">
                  {portal.stats.map((stat, idx) => (
                    <div
                      key={`${stat.label}-${idx}`}
                      className="bg-paper/75 p-3.5 sm:p-4 flex flex-col justify-between gap-1.5 min-w-0"
                    >
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                        <RubyText text={stat.label} />
                      </span>
                      <span className="font-serif text-lg sm:text-xl font-medium leading-tight text-ink">
                        <RubyText text={stat.value} />
                      </span>
                      <span className="text-[11.5px] leading-snug text-muted">
                        <RubyText text={stat.sub} />
                      </span>
                    </div>
                  ))}
                </div>
              </PortalBox>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Sekaipedia Portal Body */}
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-12 2xl:px-16 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Column */}
          <div className="lg:col-span-8 space-y-8 min-w-0">
            {/* 1. Directory Module */}
            <PortalBox
              code={portal.directoryBoxCode}
              title={portal.directoryBoxTitle}
              tone="mygo"
              badge="SECTIONS"
            >
              <div className="space-y-6">
                {portal.directoryGroups.map((group) => (
                  <div key={group.id} className="space-y-3 min-w-0">
                    <div className="flex items-center gap-2 border-b border-line/70 pb-1.5 min-w-0">
                      <span
                        aria-hidden="true"
                        className={[
                          "h-2 w-2 shrink-0 rounded-full",
                          toneDotClasses[group.tone],
                        ].join(" ")}
                      />
                      <span
                        className={[
                          "font-mono text-[10.5px] uppercase tracking-[0.08em] shrink-0",
                          toneTextClasses[group.tone],
                        ].join(" ")}
                      >
                        {group.code}
                      </span>
                      <h3 className="font-serif text-[14.5px] font-medium text-ink truncate">
                        <RubyText text={group.title} />
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                      {group.items.map((item) => (
                        <DirectoryTile
                          key={`${group.id}-${item.code}`}
                          code={item.code}
                          label={item.label}
                          sub={item.sub}
                          href={rewriteJpHref(item.href)}
                          external={item.external}
                          tone={group.tone}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </PortalBox>

            {/* 2. Collab Split Showcase */}
            <PortalBox
              code={portal.collabBoxCode}
              title={portal.collabBoxTitle}
              tone="rose"
              badge="DUAL-SITE"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {portal.collabCards.map((card) => (
                  <article
                    key={card.code}
                    className={[
                      "border border-line border-l-[3px] bg-paper/65 p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0",
                      toneBorderLeftClasses[card.tone],
                    ].join(" ")}
                  >
                    <div className="space-y-2.5 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={[
                            "font-mono text-[10.5px] uppercase tracking-[0.08em]",
                            toneTextClasses[card.tone],
                          ].join(" ")}
                        >
                          {card.code}
                        </span>
                        <SpecTag tone={toneToSpecTagTone(card.tone)}>
                          <RubyText text={card.inspiration} />
                        </SpecTag>
                      </div>

                      <h3 className="font-serif text-lg font-medium leading-snug text-ink">
                        <RubyText text={card.title} />
                      </h3>

                      <p className="text-sm leading-relaxed text-muted">
                        <RubyText text={card.summary} />
                      </p>
                    </div>

                    <div>
                      <Button
                        variant={card.external ? "secondary" : "primary"}
                        size="sm"
                        href={rewriteJpHref(card.href)}
                        external={card.external}
                      >
                        <RubyText text={card.ctaLabel} />
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            </PortalBox>

            {/* 3. Dated Changelog */}
            <PortalBox
              code={portal.updatesBoxCode}
              title={portal.updatesBoxTitle}
              tone="aobuta"
              badge="CHANGELOG"
            >
              <ul className="divide-y divide-line">
                {portal.updates.map((update, idx) => (
                  <li
                    key={`${update.date}-${idx}`}
                    className="py-3 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-[auto_auto_1fr] gap-2 sm:gap-3 items-baseline min-w-0"
                  >
                    <time className="font-mono text-[11px] tabular-nums tracking-[0.04em] text-subtle whitespace-nowrap">
                      {update.date}
                    </time>
                    <div>
                      <SpecTag tone={toneToSpecTagTone(update.tone)}>
                        <RubyText text={update.tag} />
                      </SpecTag>
                    </div>
                    <p className="text-sm leading-relaxed text-ink/90 min-w-0">
                      <RubyText text={update.text} />
                    </p>
                  </li>
                ))}
              </ul>
            </PortalBox>
          </div>

          {/* Companion Sidebar */}
          <aside className="lg:col-span-4 space-y-6 min-w-0">
            {/* 1. Status Box */}
            <PortalBox
              code={portal.statusBoxCode}
              title={portal.statusBoxTitle}
              tone="enoden"
              badge="LIVE"
            >
              <dl className="divide-y divide-line/80">
                {portal.statusItems.map((item, idx) => (
                  <div
                    key={`${item.label}-${idx}`}
                    className="py-2.5 first:pt-0 flex items-baseline justify-between gap-3 min-w-0"
                  >
                    <dt className="shrink-0 font-mono text-[10.5px] uppercase tracking-[0.06em] text-subtle">
                      <RubyText text={item.label} />
                    </dt>
                    <dd className="text-right text-xs sm:text-[13px] font-medium text-ink min-w-0">
                      <RubyText text={item.value} />
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-4 pt-3.5 border-t border-line flex flex-wrap gap-2">
                <Button variant="primary" size="sm" href="/home">
                  <RubyText text={portal.enterPortfolioCta} />
                </Button>
                <Button variant="secondary" size="sm" href={jpStudyUrl} external>
                  <RubyText text={portal.openJpStudyCta} />
                </Button>
              </div>
            </PortalBox>

            {/* 2. MyGO!!!!! Motto Card */}
            <MyGoMottoCard
              eyebrow={motto.eyebrow}
              jpQuote={motto.jpQuote}
              romaji={motto.romaji}
              translation={motto.translation}
              note={motto.note}
            />

            {/* 3. Audio Rotation Box */}
            <PortalBox
              code="AUDIO"
              title={hero.rotationTitle}
              tone="mygo"
              badge="FLAC / HI-RES"
            >
              <ul className="divide-y divide-line/80">
                {featuredRotation.map((track, idx) => (
                  <li
                    key={`${track.title}-${idx}`}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3 min-w-0"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-sm font-medium leading-snug text-ink truncate">
                        <RubyText text={track.title} />
                      </div>
                      <div className="text-xs text-muted truncate">
                        <RubyText text={track.artist} />
                      </div>
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-1">
                      <span className="font-mono text-[10px] uppercase tracking-[0.04em] text-subtle">
                        <RubyText text={track.format} />
                      </span>
                      <SpecTag tone="sea">
                        <RubyText text={track.tag} />
                      </SpecTag>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-3.5 pt-3 border-t border-line">
                <Button variant="ghost" size="sm" href="/home#notes">
                  <RubyText text={hero.rotationCta} />
                </Button>
              </div>
            </PortalBox>

            {/* 4. Links Box */}
            <PortalBox
              code={portal.linksBoxCode}
              title={portal.linksBoxTitle}
              tone="rose"
              badge="LINKS"
            >
              <div className="flex flex-col gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  href={profile.githubUrl}
                  external
                  className="w-full justify-between"
                >
                  <span>GitHub @{profile.handle}</span>
                  <span aria-hidden="true" className="font-mono text-subtle">
                    ↗
                  </span>
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  href={`mailto:${profile.email}`}
                  className="w-full justify-between"
                >
                  <span>
                    <RubyText text={contact.sendEmail} />
                  </span>
                  <span
                    aria-hidden="true"
                    className="font-mono text-subtle truncate max-w-[55%]"
                  >
                    {profile.email}
                  </span>
                </Button>

                <CopyButton
                  value={profile.email}
                  label={stripRuby(contact.copyEmail)}
                  copiedLabel={stripRuby(contact.copiedEmail)}
                  variant="secondary"
                  size="sm"
                  className="w-full justify-center"
                />

                <Button
                  variant="primary"
                  size="sm"
                  href="/home"
                  className="w-full justify-between"
                >
                  <span>
                    <RubyText text={portal.enterPortfolioCta} />
                  </span>
                  <span aria-hidden="true" className="font-mono">
                    /home
                  </span>
                </Button>
              </div>
            </PortalBox>
          </aside>
        </div>
      </div>

      {/* Compact Full-Width Footer Colophon Strip */}
      <footer className="w-full border-t border-line bg-surface/40">
        <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-12 2xl:px-16 py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 font-mono text-[11px] text-subtle">
          <p>
            <RubyText text={contact.colophonLeft} />
          </p>
          <p>
            <RubyText text={contact.colophonRight} />
          </p>
        </div>
      </footer>
    </div>
  );
}
