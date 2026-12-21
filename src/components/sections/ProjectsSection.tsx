"use client";

import { useMemo, useState } from "react";
import {
  Button,
  DisclosurePanel,
  FilterTabs,
  RubyText,
  SectionHeader,
  SpecTag,
  stripRuby,
} from "@/components/ui";
import { useLocale } from "@/context/LocaleContext";
import type { ProjectCategoryId, ProjectItem } from "@/types/portfolio";

const CATEGORY_ORDER: ReadonlyArray<ProjectCategoryId> = [
  "all",
  "fullstack",
  "mobile-api",
  "applied-ml",
];

function getCategoryTone(
  categoryId: ProjectItem["categoryId"]
): "enoden" | "sea" | "amber" {
  if (categoryId === "fullstack") return "enoden";
  if (categoryId === "applied-ml") return "amber";
  return "sea";
}

export function ProjectsSection() {
  const { content } = useLocale();
  const { projects: copy } = content.ui;
  const [selectedCategory, setSelectedCategory] =
    useState<ProjectCategoryId>("all");

  const filterOptions = useMemo(
    () =>
      CATEGORY_ORDER.map((id) => ({
        value: id,
        label: copy.categories[id],
        count:
          id === "all"
            ? content.projects.length
            : content.projects.filter((project) => project.categoryId === id)
                .length,
      })),
    [content.projects, copy.categories]
  );

  const visibleProjects = useMemo(
    () =>
      selectedCategory === "all"
        ? content.projects
        : content.projects.filter(
            (project) => project.categoryId === selectedCategory
          ),
    [content.projects, selectedCategory]
  );

  return (
    <section
      id="work"
      aria-label={stripRuby(copy.title)}
      className="w-full border-b border-line scroll-mt-28 lg:scroll-mt-20"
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

              <FilterTabs<ProjectCategoryId>
                options={filterOptions}
                value={selectedCategory}
                onChange={setSelectedCategory}
                ariaLabel={copy.filterAria}
                className="no-scrollbar lg:flex-wrap lg:gap-y-1"
              />
            </div>
          </div>

          {/* Right: 2-column project cards */}
          <div className="lg:col-span-8 xl:col-span-9 grid grid-cols-1 md:grid-cols-2 gap-6 items-start min-w-0">
            {visibleProjects.map((project) => (
              <article
                key={project.id}
                className="bg-card border border-line p-6 sm:p-7 flex flex-col justify-between gap-5 h-full min-w-0"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-line/80">
                    <span className="font-mono text-[11px] uppercase tracking-[0.09em] text-subtle">
                      #{project.index}
                    </span>
                    <SpecTag tone={getCategoryTone(project.categoryId)}>
                      <RubyText text={project.categoryLabel} />
                    </SpecTag>
                  </div>

                  <div>
                    <h3 className="font-serif text-2xl font-normal tracking-[-0.015em] text-ink">
                      <RubyText text={project.title} />
                    </h3>
                    <p className="mt-1 text-sm text-muted leading-snug">
                      <RubyText text={project.subtitle} />
                    </p>
                  </div>

                  <p className="text-[15px] leading-[1.7] text-muted">
                    <RubyText text={project.summary} />
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {project.stack.map((tech) => (
                      <SpecTag key={tech}>{tech}</SpecTag>
                    ))}
                  </div>

                  <DisclosurePanel
                    triggerLabel={copy.openNotes}
                    openTriggerLabel={copy.closeNotes}
                  >
                    <p className="text-sm leading-[1.68] text-muted">
                      <RubyText text={project.architectureNote} />
                    </p>
                  </DisclosurePanel>
                </div>

                <div className="pt-4 border-t border-line/80 flex flex-wrap items-center gap-2">
                  {project.links.length > 0 ? (
                    project.links.map((link) => (
                      <Button
                        key={link.href}
                        variant="secondary"
                        size="sm"
                        href={link.href}
                        external
                      >
                        <RubyText text={link.label} /> {"\u2197"}
                      </Button>
                    ))
                  ) : (
                    <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
                      <RubyText text={copy.privateBuild} />
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
