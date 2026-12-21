"use client";

import {
  AoButaWordmark,
  Button,
  CopyButton,
  MyGoMottoCard,
  RubyText,
  SpecTag,
  stripRuby,
} from "@/components/ui";
import { useLocale } from "@/context/LocaleContext";

function getStackTone(tech: string): "enoden" | "sea" | "default" {
  if (tech === "Laravel" || tech === "Next.js") return "enoden";
  if (tech === "TypeScript" || tech === "REST API") return "sea";
  return "default";
}

export function Hero() {
  const { locale, content } = useLocale();
  const { profile, motto, featuredRotation, ui } = content;
  const { hero } = ui;

  const metrics = [
    {
      index: "01",
      label: hero.metrics.academicLabel,
      value: hero.metrics.academicValue,
      sub: hero.metrics.academicSub,
      accent: "text-muted",
    },
    {
      index: "02",
      label: hero.metrics.focusLabel,
      value: hero.metrics.focusValue,
      sub: hero.metrics.focusSub,
      accent: "text-muted",
    },
    {
      index: "03",
      label: hero.metrics.languageLabel,
      value: hero.metrics.languageValue,
      sub: hero.metrics.languageSub,
      accent: "text-amber",
    },
  ];

  return (
    <section
      aria-label={stripRuby(profile.name)}
      className="w-full border-b border-line"
    >
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-12 2xl:px-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:divide-x lg:divide-line">
          {/* Left column: status, nameplate, headline, actions, metrics */}
          <div className="lg:col-span-7 py-10 sm:py-14 lg:py-18 lg:pr-10 xl:pr-14 flex flex-col justify-between min-w-0">
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] uppercase tracking-[0.11em] text-muted">
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 shrink-0 rounded-full bg-enoden"
                />
                <span>
                  <RubyText text={hero.statusLine} />
                </span>
              </div>

              <AoButaWordmark
                locale={locale}
                name={profile.name}
                jpName={profile.jpName}
                definitionTerm={hero.wordmarkDefinitionTerm}
                definitionBody={hero.wordmarkDefinitionBody}
                className="mt-5"
              />

              <h1 className="mt-6 font-serif text-xl sm:text-2xl text-ink leading-snug">
                <RubyText text={profile.headline} />
              </h1>

              <p className="mt-3 max-w-2xl text-[15.5px] sm:text-base leading-[1.75] text-muted">
                <RubyText text={profile.bio} />
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button variant="primary" href="#work">
                  <RubyText text={hero.ctaWork} />
                </Button>
                <Button variant="secondary" href="#notes">
                  <RubyText text={hero.ctaNotes} />
                </Button>
                <Button variant="secondary" href={profile.githubUrl} external>
                  <RubyText text={hero.ctaGithub} />
                </Button>
                <CopyButton
                  value={profile.email}
                  label={stripRuby(hero.copyEmail)}
                  copiedLabel={stripRuby(hero.copiedEmail)}
                  variant="ghost"
                />
              </div>
            </div>

            <div className="mt-12 pt-6 border-t border-line grid grid-cols-1 sm:grid-cols-3 gap-5">
              {metrics.map((metric) => (
                <div key={metric.index} className="min-w-0">
                  <div className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-subtle">
                    {metric.index} / <RubyText text={metric.label} />
                  </div>
                  <div className="mt-1.5 font-serif text-lg text-ink">
                    <RubyText text={metric.value} />
                  </div>
                  <div
                    className={`mt-0.5 font-mono text-[11px] ${metric.accent}`}
                  >
                    <RubyText text={metric.sub} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right column: profile dossier, motto card, and rotation shelf */}
          <aside
            aria-label={stripRuby(hero.dossierTitle)}
            className="lg:col-span-5 py-10 sm:py-14 lg:py-18 lg:pl-10 xl:pl-14 flex flex-col justify-between gap-5 min-w-0"
          >
            <div className="border border-line bg-card divide-y divide-line">
              <div className="flex items-center justify-between gap-3 bg-surface/35 px-5 py-2.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-subtle">
                <span>
                  <RubyText text={hero.dossierTitle} />
                </span>
                <span className="normal-case tracking-normal">
                  @{profile.handle}
                </span>
              </div>

              <dl className="divide-y divide-line text-sm">
                <div className="grid grid-cols-12 gap-3 px-5 py-2.5">
                  <dt className="col-span-4 font-mono text-[11px] uppercase tracking-[0.08em] text-subtle pt-0.5">
                    <RubyText text={hero.roleLabel} />
                  </dt>
                  <dd className="col-span-8 text-ink font-medium">
                    <RubyText text={profile.role} />
                  </dd>
                </div>

                <div className="grid grid-cols-12 gap-3 px-5 py-2.5">
                  <dt className="col-span-4 font-mono text-[11px] uppercase tracking-[0.08em] text-subtle pt-0.5">
                    <RubyText text={hero.baseLabel} />
                  </dt>
                  <dd className="col-span-8 text-ink">
                    <span>
                      <RubyText text={profile.location} />
                    </span>
                    <span className="ml-2 font-mono text-xs text-subtle">
                      ({profile.coordinates})
                    </span>
                  </dd>
                </div>

                <div className="grid grid-cols-12 gap-3 px-5 py-2.5">
                  <dt className="col-span-4 font-mono text-[11px] uppercase tracking-[0.08em] text-subtle pt-0.5">
                    <RubyText text={hero.educationLabel} />
                  </dt>
                  <dd className="col-span-8">
                    <div className="text-ink">
                      UNNES · <RubyText text={hero.gpaPrefix} /> {profile.gpa}
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-sea">
                      <RubyText text={profile.university} />
                    </div>
                  </dd>
                </div>

                <div className="grid grid-cols-12 gap-3 px-5 py-2.5">
                  <dt className="col-span-4 font-mono text-[11px] uppercase tracking-[0.08em] text-subtle pt-0.5">
                    <RubyText text={hero.languagesLabel} />
                  </dt>
                  <dd className="col-span-8">
                    <ul className="space-y-1.5">
                      {profile.languages.map((lang) => (
                        <li
                          key={lang.code}
                          className="flex flex-wrap items-center gap-x-2.5 gap-y-1"
                        >
                          <SpecTag tone={lang.isLearning ? "amber" : "default"}>
                            {lang.code}
                          </SpecTag>
                          <span className="text-ink">
                            <RubyText text={lang.name} />
                          </span>
                          <span
                            className={
                              lang.isLearning
                                ? "font-mono text-xs font-medium text-amber"
                                : "font-mono text-xs text-subtle"
                            }
                          >
                            {lang.isLearning ? "● " : "— "}
                            <RubyText text={lang.level} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>

                <div className="px-5 py-3">
                  <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
                    <RubyText text={hero.stackLabel} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.coreStack.map((item) => (
                      <SpecTag key={item} tone={getStackTone(item)}>
                        {item}
                      </SpecTag>
                    ))}
                  </div>
                </div>
              </dl>
            </div>

            <MyGoMottoCard
              eyebrow={motto.eyebrow}
              jpQuote={motto.jpQuote}
              romaji={motto.romaji}
              translation={motto.translation}
              note={motto.note}
            />

            <div className="border border-line bg-card overflow-hidden">
              <div className="bg-surface/35 border-b border-line px-5 py-2 flex items-center justify-between gap-3 font-mono text-[10.5px] uppercase tracking-[0.1em] text-subtle">
                <span className="truncate">
                  <RubyText text={hero.rotationTitle} />
                </span>
                <span className="text-sea shrink-0">FLAC / HI-RES</span>
              </div>

              <ul className="divide-y divide-line">
                {featuredRotation.map((track) => (
                  <li
                    key={track.title}
                    className="flex items-center justify-between gap-3 px-5 py-2.5 min-w-0"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-ink">
                        <RubyText text={track.title} />
                      </div>
                      <div className="truncate text-xs text-muted">
                        <RubyText text={track.artist} />
                      </div>
                    </div>
                    <SpecTag tone="sea" className="shrink-0">
                      {track.format}
                    </SpecTag>
                  </li>
                ))}
              </ul>

              <div className="border-t border-line bg-surface/20 px-4 py-1.5 flex justify-end">
                <Button variant="ghost" size="sm" href="#notes">
                  <RubyText text={hero.rotationCta} />
                </Button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
