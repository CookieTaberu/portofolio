import React from "react";
import { LONG_VOWEL_RULES, PRONUNCIATION_RULES } from "../../../../data/curriculum/foundations";
import { JpBadge, JpSurface } from "@/components/jp/ui";

export function WrittenPronunciationGuide() {
  const hiraLongVowelRules = LONG_VOWEL_RULES.filter((r) => r.script === "hiragana");

  return (
    <div className="space-y-6 pt-2">
      {/* Long-Vowel Rules */}
      <JpSurface as="section" padding="md" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
              Hiragana Long-Vowel Spelling Rules
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: "var(--jp-text-muted)" }}>
              Vowel length changes word meaning. Memorize the two key spelling exceptions (えい/ええ and おう/おお).
            </p>
          </div>
          <JpBadge tone="neutral" mono>Text-Only Guide</JpBadge>
        </div>

        <div className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
          {hiraLongVowelRules.map((rule) => (
            <div key={rule.id} className="py-3.5 first:pt-1 last:pb-1 space-y-2" style={{ borderColor: "var(--jp-border)" }}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-mono text-xs font-semibold" style={{ color: "var(--jp-blue-hi)" }}>
                  {rule.pattern}
                </span>
                <span className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
                  {rule.rule}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {rule.examples.map((ex) => (
                  <span
                    key={ex.word}
                    className="inline-flex items-baseline gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs"
                    style={{
                      backgroundColor: "var(--jp-surface-deep)",
                      borderColor: "var(--jp-border)",
                    }}
                  >
                    <span className="jp-font-jp font-medium" style={{ color: "var(--jp-text)" }} lang="ja">
                      {ex.word}
                    </span>
                    <span className="font-mono text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                      {ex.romaji}
                    </span>
                    <span className="text-[11px]" style={{ color: "var(--jp-text-muted)" }}>
                      — {ex.meaning}
                    </span>
                  </span>
                ))}
              </div>
              {rule.exceptions && rule.exceptions.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                  <span className="font-mono uppercase tracking-wider" style={{ color: "var(--jp-warn)" }}>
                    Exceptions:
                  </span>
                  {rule.exceptions.map((ex) => (
                    <span key={ex.word} style={{ color: "var(--jp-text-muted)" }}>
                      <span className="jp-font-jp font-medium" style={{ color: "var(--jp-text)" }} lang="ja">
                        {ex.word}
                      </span>{" "}
                      ({ex.meaning})
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </JpSurface>

      {/* Complete Written Pronunciation Fundamentals */}
      <JpSurface as="section" tone="notebook" padding="md" className="space-y-5">
        <div>
          <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
            Written Pronunciation Fundamentals (Mora, Length, Particles &amp; Romanization)
          </h2>
          <p className="mt-0.5 text-xs" style={{ color: "var(--jp-text-muted)" }}>
            Essential orthographic rules for reading and typing Japanese accurately — zero audio required.
          </p>
        </div>

        <div className="space-y-5">
          {PRONUNCIATION_RULES.map((rule) => (
            <div key={rule.id} className="space-y-2 border-t pt-4 first:border-t-0 first:pt-0" style={{ borderColor: "var(--jp-border)" }}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-xs font-semibold" style={{ color: "var(--jp-text)" }}>
                  {rule.title}
                </h3>
                <span className="text-[11px]" style={{ color: "var(--jp-blue-hi)" }}>
                  {rule.summary}
                </span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                {rule.explanation}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {rule.contrasts.map((c, idx) => (
                  <div
                    key={`${rule.id}-${idx}`}
                    className="rounded-[6px] border p-2.5 text-xs space-y-1"
                    style={{
                      backgroundColor: "var(--jp-surface-deep)",
                      borderColor: "var(--jp-border)",
                    }}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span>
                        <span className="jp-font-jp font-semibold" style={{ color: "var(--jp-text)" }} lang="ja">
                          {c.left}
                        </span>{" "}
                        <span className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                          {c.leftMeaning}
                        </span>
                      </span>
                      <span className="font-mono text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                        vs
                      </span>
                      <span>
                        <span className="jp-font-jp font-semibold" style={{ color: "var(--jp-blue-hi)" }} lang="ja">
                          {c.right}
                        </span>{" "}
                        <span className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                          {c.rightMeaning}
                        </span>
                      </span>
                    </div>
                    <p className="text-[11px]" style={{ color: "var(--jp-text-muted)" }}>
                      {c.note}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </JpSurface>
    </div>
  );
}
