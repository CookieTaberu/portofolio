"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useJpPlatform } from "@/context/JpPlatformContext";
import {
  JpBadge,
  JpEmptyState,
  JpSurface,
  IconChevronRight,
  IconFileText,
} from "@/components/jp/ui";
import { CourseHeader } from "./CourseHeader";
import {
  COURSE_THEMES,
  asArray,
  fetchJpJson,
  type JlptCourseSlug,
} from "./course-meta";

interface ReadingSummary {
  id: string;
  slug: string;
  title: string;
  titleFurigana?: string;
  title_furigana?: string;
  textType?: string;
  text_type?: string;
  characterCount?: number;
  character_count?: number;
  estimatedMinutes?: number;
  estimated_minutes?: number;
  questionCount?: number;
  question_count?: number;
  validationStatus?: string;
  validation_status?: string;
}

export function ReadingIndexClient({ level }: { level: JlptCourseSlug }) {
  const { jpHref } = useJpPlatform();
  const theme = COURSE_THEMES[level];

  const [passages, setPassages] = useState<ReadingSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchJpJson<{ items?: ReadingSummary[]; passages?: ReadingSummary[] } | ReadingSummary[]>(
      `/api/jp/reading?level=${theme.level}`,
      controller.signal
    )
      .then((res) => {
        const list = Array.isArray(res)
          ? res
          : asArray<ReadingSummary>(res.items ?? res.passages);
        setPassages(list);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load reading passages.");
        setLoading(false);
      });

    return () => controller.abort();
  }, [theme.level]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <CourseHeader
        level={level}
        activeTab="reading"
        title={`${theme.title} Reading Comprehension`}
        subtitle="Original graded passages with Guided, Independent, and Assessment reading modes plus inline dictionary lookup."
      />

      {error && (
        <JpEmptyState glyph="読解" title="Could not load passages" description={error} />
      )}

      {!error && loading && (
        <div className="py-16 text-center text-sm" style={{ color: "var(--jp-text-subtle)" }}>
          Loading {theme.level} reading passages…
        </div>
      )}

      {!error && !loading && passages.length === 0 && (
        <JpEmptyState
          glyph="余白"
          title="No passages found for this level"
          description="Check another JLPT level or run ingestion to populate original passages."
        />
      )}

      {!error && !loading && passages.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {passages.map((p) => {
            const textType = p.textType ?? p.text_type ?? "passage";
            const charCount = p.characterCount ?? p.character_count;
            const estMin = p.estimatedMinutes ?? p.estimated_minutes;
            const qCount = p.questionCount ?? p.question_count;
            const status = p.validationStatus ?? p.validation_status ?? "draft_original";

            return (
              <Link
                key={p.id}
                href={jpHref(`/learn/${level}/reading/${encodeURIComponent(p.slug)}`)}
                className="group block"
              >
                <JpSurface padding="md" className="h-full flex flex-col justify-between gap-4 transition-colors group-hover:border-[var(--jp-border-strong)] group-hover:bg-[var(--jp-surface-hover)]">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <JpBadge tone="blue" mono>
                          {textType}
                        </JpBadge>
                        <JpBadge tone="warn" mono>
                          {status}
                        </JpBadge>
                      </div>
                      <span style={{ color: "var(--jp-text-subtle)" }}>
                        <IconFileText className="h-4 w-4" />
                      </span>
                    </div>
                    <h2
                      className="jp-font-mincho text-lg font-semibold leading-snug"
                      style={{ color: "var(--jp-text)" }}
                      lang="ja"
                    >
                      {p.title}
                    </h2>
                  </div>

                  <div
                    className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs"
                    style={{ borderColor: "var(--jp-border)", color: "var(--jp-text-muted)" }}
                  >
                    <div className="flex items-center gap-3 font-mono text-[11px]">
                      {typeof charCount === "number" && <span>{charCount} chars</span>}
                      {typeof estMin === "number" && <span>~{estMin} min</span>}
                      {typeof qCount === "number" && <span>{qCount} Q</span>}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium" style={{ color: theme.accentVar }}>
                      Read
                      <IconChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </JpSurface>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
