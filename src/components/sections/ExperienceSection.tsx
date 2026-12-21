"use client";

import { RubyText, SectionHeader, SpecTag, stripRuby } from "@/components/ui";
import { useLocale } from "@/context/LocaleContext";

export function ExperienceSection() {
  const { content } = useLocale();
  const { experience: copy } = content.ui;
  const { experiences } = content;

  return (
    <section
      id="journey"
      aria-label={stripRuby(copy.title)}
      className="w-full border-b border-line bg-surface/35 scroll-mt-28 lg:scroll-mt-20"
    >
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-12 2xl:px-16 py-16 sm:py-24">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left sticky spine */}
          <div className="lg:col-span-4 xl:col-span-3 lg:border-r lg:border-line lg:pr-8 min-w-0">
            <div className="lg:sticky lg:top-28 space-y-6">
              <SectionHeader
                compact
                index={copy.index}
                eyebrow={copy.eyebrow}
                title={copy.title}
                subtitle={copy.subtitle}
              />

              <div className="bg-card border border-line p-4 sm:p-5 space-y-2">
                <div className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-enoden">
                  <RubyText text={copy.routeNoteTitle} />
                </div>
                <p className="text-sm leading-relaxed text-muted">
                  <RubyText text={copy.routeNoteBody} />
                </p>
              </div>
            </div>
          </div>

          {/* Right: transit-rail experience cards */}
          <div className="lg:col-span-8 xl:col-span-9 relative min-w-0">
            <div
              aria-hidden="true"
              className="absolute left-[11px] sm:left-[15px] top-7 bottom-7 w-[2px] bg-enoden/40"
            />

            <ol className="space-y-6">
              {experiences.map((item, idx) => (
                <li key={item.id} className="relative pl-8 sm:pl-12">
                  <span
                    aria-hidden="true"
                    className={[
                      "absolute left-[5px] sm:left-[9px] top-7 h-3.5 w-3.5 rounded-full border-2 border-enoden",
                      idx === 0 ? "bg-enoden" : "bg-card",
                    ].join(" ")}
                  />

                  <article className="bg-card border border-line p-6 sm:p-7">
                    <div className="flex flex-wrap items-center justify-between gap-2.5 pb-4 border-b border-line/80">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
                        <span className="font-medium tracking-[0.08em] text-enoden">
                          {item.stationCode}
                        </span>
                        <span aria-hidden="true" className="text-line">
                          /
                        </span>
                        <span className="text-muted">
                          <RubyText text={item.period} />
                        </span>
                      </div>

                      <SpecTag tone="enoden">
                        <RubyText text={item.tag} />
                      </SpecTag>
                    </div>

                    <div className="mt-4 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5">
                      <h3 className="font-serif text-2xl font-normal tracking-[-0.015em] text-ink">
                        <RubyText text={item.role} />
                      </h3>
                      <span className="font-sans text-sm font-medium text-sea">
                        <RubyText text={item.organization} />
                      </span>
                    </div>

                    <p className="mt-3 text-[15px] leading-[1.7] text-muted max-w-3xl">
                      <RubyText text={item.summary} />
                    </p>

                    {item.highlights.length > 0 ? (
                      <ul className="mt-5 pt-4 border-t border-line/70 grid grid-cols-1 xl:grid-cols-2 gap-x-8 gap-y-2.5">
                        {item.highlights.map((highlight) => (
                          <li
                            key={highlight}
                            className="flex items-start gap-2.5 text-sm leading-[1.62] text-muted"
                          >
                            <span
                              aria-hidden="true"
                              className="font-mono text-enoden select-none shrink-0"
                            >
                              &mdash;
                            </span>
                            <span>
                              <RubyText text={highlight} />
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </article>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
