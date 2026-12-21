"use client";

import { useMemo, useState } from "react";
import {
  ChoicePills,
  FilterTabs,
  RubyText,
  SectionHeader,
  SpecTag,
  stripRuby,
} from "@/components/ui";
import { useLocale } from "@/context/LocaleContext";
import type {
  AudioProfile,
  FieldNoteCategoryId,
  FieldNoteItem,
} from "@/types/portfolio";

const NOTE_CATEGORIES: ReadonlyArray<FieldNoteCategoryId> = [
  "all",
  "japanese",
  "anime",
  "audio",
];

type CurveGeometry = {
  code: string;
  readout: string;
  path: string;
  areaPath: string;
  points: ReadonlyArray<{ x: number; y: number; band: string; db: string }>;
};

const CURVE_MAP: Record<AudioProfile["id"], CurveGeometry> = {
  "night-coding": {
    code: "CURVE A // WARM-NEUTRAL",
    readout: "+1.5 dB LOW · 0.0 dB MID · -2.0 dB PRESENCE · -2.8 dB AIR",
    path: "M 48 66 C 110 66, 136 72, 176 74 C 218 76, 256 88, 304 89 C 344 90, 372 95, 404 96",
    areaPath:
      "M 48 66 C 110 66, 136 72, 176 74 C 218 76, 256 88, 304 89 C 344 90, 372 95, 404 96 L 404 122 L 48 122 Z",
    points: [
      { x: 48, y: 66, band: "LOW", db: "+1.5dB" },
      { x: 176, y: 74, band: "MID", db: "0.0dB" },
      { x: 304, y: 89, band: "PRESENCE", db: "-2.0dB" },
      { x: 404, y: 96, band: "AIR", db: "-2.8dB" },
    ],
  },
  "vocal-ost": {
    code: "CURVE B // VOCAL-INTIMATE",
    readout: "-0.5 dB LOW · +2.4 dB MID · +1.6 dB PRESENCE · +0.4 dB AIR",
    path: "M 48 80 C 106 78, 134 56, 176 55 C 222 54, 258 61, 304 63 C 344 65, 372 71, 404 73",
    areaPath:
      "M 48 80 C 106 78, 134 56, 176 55 C 222 54, 258 61, 304 63 C 344 65, 372 71, 404 73 L 404 122 L 48 122 Z",
    points: [
      { x: 48, y: 80, band: "LOW", db: "-0.5dB" },
      { x: 176, y: 55, band: "MID", db: "+2.4dB" },
      { x: 304, y: 63, band: "PRESENCE", db: "+1.6dB" },
      { x: 404, y: 73, band: "AIR", db: "+0.4dB" },
    ],
  },
  reference: {
    code: "CURVE C // STUDIO FLAT",
    readout: "0.0 dB LOW · 0.0 dB MID · +0.2 dB PRESENCE · -0.2 dB AIR",
    path: "M 48 76 C 110 76, 136 76, 176 76 C 218 76, 256 74, 304 74 C 344 74, 372 77, 404 77",
    areaPath:
      "M 48 76 C 110 76, 136 76, 176 76 C 218 76, 256 74, 304 74 C 344 74, 372 77, 404 77 L 404 122 L 48 122 Z",
    points: [
      { x: 48, y: 76, band: "LOW", db: "0.0dB" },
      { x: 176, y: 76, band: "MID", db: "0.0dB" },
      { x: 304, y: 74, band: "PRESENCE", db: "+0.2dB" },
      { x: 404, y: 77, band: "AIR", db: "-0.2dB" },
    ],
  },
};

function getNoteTone(
  categoryId: FieldNoteItem["categoryId"]
): "enoden" | "sea" | "amber" {
  if (categoryId === "japanese") return "enoden";
  if (categoryId === "anime") return "sea";
  return "amber";
}

export function FieldNotesSection() {
  const { content } = useLocale();
  const { notes: copy } = content.ui;
  const { fieldNotes, audioProfiles } = content;
  const [selectedCategory, setSelectedCategory] =
    useState<FieldNoteCategoryId>("all");
  const [selectedProfileId, setSelectedProfileId] =
    useState<AudioProfile["id"]>("night-coding");

  const filterOptions = useMemo(
    () =>
      NOTE_CATEGORIES.map((id) => ({
        value: id,
        label: copy.categories[id],
        count:
          id === "all"
            ? fieldNotes.length
            : fieldNotes.filter((note) => note.categoryId === id).length,
      })),
    [fieldNotes, copy.categories]
  );

  const visibleNotes = useMemo(
    () =>
      selectedCategory === "all"
        ? fieldNotes
        : fieldNotes.filter((note) => note.categoryId === selectedCategory),
    [fieldNotes, selectedCategory]
  );

  const audioOptions = useMemo(
    () =>
      audioProfiles.map((profile) => ({
        value: profile.id,
        label: profile.label,
      })),
    [audioProfiles]
  );

  const activeProfile =
    audioProfiles.find((profile) => profile.id === selectedProfileId) ??
    audioProfiles[0];

  const activeCurve = activeProfile
    ? CURVE_MAP[activeProfile.id]
    : CURVE_MAP["night-coding"];

  return (
    <section
      id="notes"
      aria-label={stripRuby(copy.title)}
      className="w-full border-b border-line scroll-mt-28 lg:scroll-mt-20"
    >
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-12 2xl:px-16 py-16 sm:py-24">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left sticky chapter spine */}
          <div className="lg:col-span-4 xl:col-span-3 lg:border-r lg:border-line lg:pr-8 min-w-0">
            <div className="lg:sticky lg:top-28 space-y-6">
              <SectionHeader
                compact
                index={copy.index}
                eyebrow={copy.eyebrow}
                title={copy.title}
                subtitle={copy.subtitle}
              />

              <FilterTabs<FieldNoteCategoryId>
                options={filterOptions}
                value={selectedCategory}
                onChange={setSelectedCategory}
                ariaLabel={copy.filterAria}
                className="no-scrollbar lg:flex-wrap lg:gap-y-1"
              />
            </div>
          </div>

          {/* Right wide spread: 2-to-3 col notes grid + Listening Profile Deck */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-8 min-w-0">
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-5">
              {visibleNotes.map((note) => (
                <article
                  key={note.id}
                  className="flex flex-col justify-between bg-card border border-line p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] tabular-nums tracking-[0.08em] text-subtle">
                        {note.code}
                      </span>
                      <SpecTag tone={getNoteTone(note.categoryId)}>
                        <RubyText text={note.categoryLabel} />
                      </SpecTag>
                    </div>

                    <h3 className="mt-4 font-serif text-xl font-normal tracking-[-0.015em] text-ink">
                      <RubyText text={note.title} />
                    </h3>
                    <p className="mt-1 font-serif italic text-sm text-muted">
                      <RubyText text={note.subtitle} />
                    </p>

                    <p className="mt-3.5 text-sm leading-[1.72] text-muted">
                      <RubyText text={note.body} />
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-1.5 pt-4 border-t border-line/70">
                    {note.tags.map((tag) => (
                      <SpecTag key={tag}>
                        <RubyText text={tag} />
                      </SpecTag>
                    ))}
                  </div>
                </article>
              ))}
            </div>

            {/* Wide Listening Profile & Tonal Response Deck */}
            {activeProfile ? (
              <div className="bg-card border border-line overflow-hidden">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between border-b border-line bg-surface/35 px-6 py-4">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-subtle">
                      <RubyText text={copy.audioDeckTitle} />
                    </div>
                    <p className="mt-0.5 text-sm text-muted">
                      <RubyText text={copy.audioDeckSubtitle} />
                    </p>
                  </div>

                  <ChoicePills<AudioProfile["id"]>
                    options={audioOptions}
                    value={activeProfile.id}
                    onChange={setSelectedProfileId}
                    ariaLabel={copy.audioSelectAria}
                  />
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-line">
                  {/* Architectural SVG Frequency-Curve Diagram */}
                  <div className="xl:col-span-6 p-6 eyecatch-grid flex flex-col justify-between gap-4 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] uppercase tracking-[0.09em] text-subtle">
                      <span className="text-sea">{activeCurve.code}</span>
                      <span>0 dB NEUTRAL AXIS</span>
                    </div>

                    <svg
                      role="img"
                      aria-label={`${stripRuby(copy.curveLabel)} — ${stripRuby(activeProfile.label)}: ${activeCurve.readout}`}
                      viewBox="0 0 448 148"
                      fill="none"
                      className="w-full h-auto text-ink"
                    >
                      {/* Horizontal dB guide lines (+3dB, 0dB reference, -3dB) */}
                      <line
                        x1="32"
                        y1="44"
                        x2="424"
                        y2="44"
                        stroke="currentColor"
                        strokeOpacity="0.14"
                        strokeWidth="1"
                      />
                      <line
                        x1="32"
                        y1="76"
                        x2="424"
                        y2="76"
                        stroke="currentColor"
                        strokeOpacity="0.34"
                        strokeDasharray="4 4"
                        strokeWidth="1"
                      />
                      <line
                        x1="32"
                        y1="108"
                        x2="424"
                        y2="108"
                        stroke="currentColor"
                        strokeOpacity="0.14"
                        strokeWidth="1"
                      />

                      {/* dB axis labels */}
                      <text
                        x="6"
                        y="47"
                        fill="currentColor"
                        fillOpacity="0.5"
                        fontSize="9.5"
                        fontFamily="var(--font-jetbrains), monospace"
                      >
                        +3
                      </text>
                      <text
                        x="8"
                        y="79"
                        fill="currentColor"
                        fillOpacity="0.7"
                        fontSize="9.5"
                        fontFamily="var(--font-jetbrains), monospace"
                      >
                        0
                      </text>
                      <text
                        x="6"
                        y="111"
                        fill="currentColor"
                        fillOpacity="0.5"
                        fontSize="9.5"
                        fontFamily="var(--font-jetbrains), monospace"
                      >
                        -3
                      </text>

                      {/* Vertical band guide lines */}
                      {activeCurve.points.map((pt) => (
                        <line
                          key={pt.band}
                          x1={pt.x}
                          y1="30"
                          x2={pt.x}
                          y2="122"
                          stroke="currentColor"
                          strokeOpacity="0.15"
                          strokeWidth="1"
                        />
                      ))}

                      {/* Shaded response envelope */}
                      <path
                        d={activeCurve.areaPath}
                        fill="var(--accent-sea)"
                        fillOpacity="0.11"
                      />

                      {/* Main tonal frequency curve */}
                      <path
                        d={activeCurve.path}
                        stroke="var(--accent-sea)"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />

                      {/* Plotted band nodes & labels */}
                      {activeCurve.points.map((pt) => (
                        <g key={pt.band}>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r="3.8"
                            fill="var(--bg-card)"
                            stroke="var(--accent-enoden)"
                            strokeWidth="1.6"
                          />
                          <text
                            x={pt.x}
                            y={pt.y - 9}
                            textAnchor="middle"
                            fill="var(--accent-sea)"
                            fontSize="9.5"
                            fontFamily="var(--font-jetbrains), monospace"
                          >
                            {pt.db}
                          </text>
                          <text
                            x={pt.x}
                            y="138"
                            textAnchor="middle"
                            fill="currentColor"
                            fillOpacity="0.68"
                            fontSize="9.5"
                            fontFamily="var(--font-jetbrains), monospace"
                            letterSpacing="0.5"
                          >
                            {pt.band}
                          </text>
                        </g>
                      ))}
                    </svg>

                    <div className="font-mono text-[10.5px] tracking-[0.06em] text-muted">
                      {activeCurve.readout}
                    </div>
                  </div>

                  {/* Right 3-part specification readout */}
                  <div className="xl:col-span-6 divide-y divide-line flex flex-col justify-between min-w-0">
                    <div className="p-5 sm:p-6">
                      <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
                        <RubyText text={copy.signatureLabel} />
                      </div>
                      <p className="mt-1.5 font-serif text-xl text-ink leading-snug">
                        <RubyText text={activeProfile.signature} />
                      </p>
                    </div>

                    <div className="p-5 sm:p-6">
                      <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
                        <RubyText text={copy.focusLabel} />
                      </div>
                      <p className="mt-1.5 text-sm font-medium leading-[1.6] text-ink">
                        <RubyText text={activeProfile.focus} />
                      </p>
                    </div>

                    <div className="p-5 sm:p-6">
                      <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
                        <RubyText text={copy.notesLabel} />
                      </div>
                      <p className="mt-1.5 text-sm leading-[1.68] text-muted">
                        <RubyText text={activeProfile.notes} />
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-line bg-surface/25 px-5 sm:px-6 py-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-subtle">
                    <span>
                      <RubyText text={copy.rotationTracksLabel} />
                    </span>
                    <span className="text-sea">LOSSLESS · FLAC</span>
                  </div>

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeProfile.tracks.map((track) => (
                      <li
                        key={`${activeProfile.id}-${track.title}`}
                        className="flex items-center justify-between gap-3 bg-card border border-line px-3.5 py-2.5 min-w-0"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-ink">
                            <RubyText text={track.title} />
                          </div>
                          <div className="truncate text-xs text-muted">
                            <RubyText text={track.artist} />
                          </div>
                        </div>
                        <SpecTag
                          tone={track.format.includes("24bit") ? "sea" : "default"}
                          className="shrink-0"
                        >
                          {track.format}
                        </SpecTag>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
