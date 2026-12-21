"use client";

import {
  Button,
  CopyButton,
  RubyText,
  SectionHeader,
  stripRuby,
} from "@/components/ui";
import { useLocale } from "@/context/LocaleContext";

export function FooterContact() {
  const { content } = useLocale();
  const { profile } = content;
  const { contact: copy } = content.ui;

  return (
    <footer
      id="contact"
      aria-label={stripRuby(copy.title)}
      className="w-full bg-surface/50 scroll-mt-28 lg:scroll-mt-20"
    >
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-12 2xl:px-16 pt-16 sm:pt-24 pb-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12 items-start">
          {/* Left: heading */}
          <div className="lg:col-span-5 min-w-0">
            <SectionHeader
              index={copy.index}
              eyebrow={copy.eyebrow}
              title={copy.title}
              subtitle={copy.subtitle}
            />

            <div className="mt-6 pt-5 border-t border-line/80 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-xs text-subtle">
              <span className="inline-flex items-center gap-2 text-enoden">
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 rounded-full bg-enoden"
                />
                <span>
                  <RubyText text={profile.location} />
                </span>
              </span>
              <span>{profile.coordinates}</span>
            </div>
          </div>

          {/* Right: contact card */}
          <div className="lg:col-span-7 min-w-0">
            <div className="bg-card border border-line p-6 sm:p-9">
              <div className="pb-6 border-b border-line/80">
                <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-subtle">
                  <RubyText text={copy.directEmailLabel} />
                </div>
                <a
                  href={`mailto:${profile.email}`}
                  className="mt-2 inline-block font-serif text-2xl sm:text-3xl xl:text-[2.15rem] tracking-[-0.015em] text-ink underline decoration-line underline-offset-6 transition-colors hover:decoration-sea focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sea break-all"
                >
                  {profile.email}
                </a>
              </div>

              <div className="pt-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button variant="primary" href={`mailto:${profile.email}`}>
                    <RubyText text={copy.sendEmail} />
                  </Button>
                  <CopyButton
                    value={profile.email}
                    label={stripRuby(copy.copyEmail)}
                    copiedLabel={stripRuby(copy.copiedEmail)}
                    variant="secondary"
                  />
                  <Button variant="secondary" href={profile.githubUrl} external>
                    GitHub @{profile.handle}
                  </Button>
                </div>

                <Button variant="ghost" href="#top">
                  <RubyText text={copy.backToTop} />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Colophon */}
        <div className="mt-14 pt-6 border-t border-line flex flex-col md:flex-row md:items-center md:justify-between gap-3 font-mono text-[11px] text-subtle">
          <p>
            <RubyText text={copy.colophonLeft} />
          </p>
          <p>
            <RubyText text={copy.colophonRight} />
          </p>
        </div>
      </div>
    </footer>
  );
}
