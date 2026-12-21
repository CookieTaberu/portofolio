"use client";

import React, { useEffect, useState } from "react";
import {
  JpBadge,
  JpButton,
  JpEmptyState,
  JpSurface,
} from "@/components/jp/ui";
import { ToolPageHeader } from "./ToolPageHeader";

interface SourceEntry {
  id: string;
  name: string;
  shortName?: string;
  homepageUrl?: string | null;
  description?: string;
  licenseSpdx?: string;
  licenseName?: string;
  licenseUrl?: string;
  shareAlike?: boolean;
  attributionText?: string;
  latestVersion?: string | null;
  commitHash?: string | null;
  releaseDate?: string | null;
  recordCount?: number | null;
  checksumSha256?: string | null;
}

interface SourcesApiPayload {
  sources?: SourceEntry[];
  dataSources?: Array<{
    id: string;
    name: string;
    shortName?: string;
    homepageUrl?: string | null;
    description?: string;
    licenseId: string;
    isOriginal?: boolean;
  }>;
  datasetVersions?: Array<{
    id: string;
    sourceId: string;
    versionLabel: string;
    commitHash?: string | null;
    releaseDate?: string | null;
    checksumSha256?: string | null;
    byteSize?: number | null;
    recordCount?: number | null;
    ingestedAt?: string;
  }>;
  licenses?: Array<{
    id: string;
    spdxId: string;
    name: string;
    url: string;
    shareAlike?: boolean;
    attributionText?: string;
  }>;
  totals?: Record<string, number>;
  tableCounts?: Record<string, number>;
  importIssuesCount?: number;
  importIssues?: {
    total?: number;
    bySeverity?: Record<string, number>;
    byCode?: Array<{ code: string; severity: string; count: number }> | Record<string, number>;
  };
  manifest?: {
    generatedAt?: string;
    pipelineVersion?: string;
    dbSizeBytes?: number;
    files?: Array<{ name?: string; sha256?: string; bytes?: number; version?: string }>;
  } | null;
  coverageSummary?: {
    dbSizeBytes?: number;
    counts?: Record<string, number>;
    qualityChecksPassed?: number;
    qualityChecksTotal?: number;
    generatedAt?: string;
  } | null;
  coverageReport?: {
    dbSizeBytes?: number;
    qualityChecksPassed?: number;
    qualityChecksTotal?: number;
    generatedAt?: string;
  } | null;
  indonesianGlossesAvailable?: boolean;
}

const DEFAULT_ATTRIBUTIONS = [
  {
    name: "OpenJLPT 0.3.0 @ 0d1d341",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    author: "OpenJLPT / Jonathan Waller heritage",
    note: "Curated modern 5-level JLPT vocabulary (7,811), kanji (2,383), and grammar (526).",
  },
  {
    name: "JMdict 2025-03-29",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    author: "Electronic Dictionary Research and Development Group (EDRDG)",
    note: "Full 211,297 Japanese-English entries (0 Indonesian gloss entries; future-ready schema).",
  },
  {
    name: "KANJIDIC2 2026-355",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    author: "Electronic Dictionary Research and Development Group (EDRDG)",
    note: "13,108 kanji entries; legacy pre-2010 4-level <jlpt> kept isolated as historical_jlpt_4level.",
  },
  {
    name: "KanjiVG",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    author: "Ulrich Apel",
    note: "6,984 stroke-order vector paths & component hierarchies covering kanji, hiragana, and katakana.",
  },
  {
    name: "Tatoeba Example Sentences",
    license: "CC BY 2.0 FR",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/fr/",
    author: "Tatoeba Contributors",
    note: "Example sentences linked with direct tatoeba.org/sentences/show/<id> citations.",
  },
];

export function SourcesClient() {
  const [data, setData] = useState<SourcesApiPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/jp/sources", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as SourcesApiPayload;
        setData(json);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load provenance API.");
      })
      .finally(() => setLoading(false));
  }, []);

  const totals = data?.totals ?? data?.tableCounts ?? data?.coverageSummary?.counts ?? {};
  const issueTotal =
    typeof data?.importIssuesCount === "number"
      ? data.importIssuesCount
      : data?.importIssues?.total ?? null;
  const dbBytes =
    data?.coverageSummary?.dbSizeBytes ??
    data?.coverageReport?.dbSizeBytes ??
    data?.manifest?.dbSizeBytes;

  // Build hydrated source entries whether API returns `sources[]` or normalized `{ dataSources, datasetVersions, licenses }`
  const hydratedSources: SourceEntry[] = (() => {
    if (data?.sources && data.sources.length > 0) return data.sources;
    if (!data?.dataSources || data.dataSources.length === 0) return [];
    const licById = new Map((data.licenses ?? []).map((l) => [l.id, l]));
    const verBySrc = new Map<string, NonNullable<SourcesApiPayload["datasetVersions"]>[number]>();
    for (const v of data.datasetVersions ?? []) {
      if (!verBySrc.has(v.sourceId)) verBySrc.set(v.sourceId, v);
    }
    return data.dataSources.map((ds) => {
      const lic = licById.get(ds.licenseId);
      const ver = verBySrc.get(ds.id);
      return {
        id: ds.id,
        name: ds.name,
        shortName: ds.shortName,
        homepageUrl: ds.homepageUrl,
        description: ds.description,
        licenseSpdx: lic?.spdxId,
        licenseName: lic?.name,
        licenseUrl: lic?.url,
        shareAlike: lic?.shareAlike,
        attributionText: lic?.attributionText,
        latestVersion: ver?.versionLabel ?? null,
        commitHash: ver?.commitHash ?? null,
        releaseDate: ver?.releaseDate ?? null,
        recordCount: ver?.recordCount ?? null,
        checksumSha256: ver?.checksumSha256 ?? null,
      };
    });
  })();

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <ToolPageHeader
        eyebrow="Provenance & Licensing"
        japaneseLabel="出典"
        title="Data Sources, Licenses & Manifest"
        description="Complete dataset attribution, cryptographic SHA-256 build manifest, live SQLite table counts, import issues summary, and reproducible ingestion instructions."
      />

      {loading && (
        <div
          className="mb-6 h-40 rounded-[8px] border"
          style={{ backgroundColor: "var(--jp-surface)", borderColor: "var(--jp-border)" }}
        />
      )}

      {error && (
        <div className="mb-6">
          <JpEmptyState
            glyph="出典"
            title="Live provenance API unavailable"
            description={`${error} Showing canonical static license & attribution credits below.`}
            action={
              <JpButton size="sm" variant="secondary" onClick={() => window.location.reload()}>
                Retry
              </JpButton>
            }
          />
        </div>
      )}

      {/* Live DB Totals */}
      {Object.keys(totals).length > 0 && (
        <JpSurface padding="md" className="mb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--jp-text-subtle)" }}>
              Live Canonical SQLite Counts
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {dbBytes && (
                <JpBadge tone="blue" mono>
                  {(dbBytes / (1024 * 1024)).toFixed(2)} MB
                </JpBadge>
              )}
              {issueTotal !== null && (
                <JpBadge tone={issueTotal > 0 ? "warn" : "success"} mono>
                  {issueTotal} import_issues
                </JpBadge>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-5 text-xs">
            {Object.entries(totals).map(([k, v]) => (
              <div
                key={k}
                className="rounded-[6px] border px-3 py-2"
                style={{ backgroundColor: "var(--jp-surface-deep)", borderColor: "var(--jp-border)" }}
              >
                <div className="truncate font-mono text-[10px] uppercase" style={{ color: "var(--jp-text-subtle)" }}>
                  {k.replace(/([A-Z])/g, " $1")}
                </div>
                <div className="mt-0.5 font-mono text-base font-semibold tabular-nums" style={{ color: "var(--jp-text)" }}>
                  {typeof v === "number" ? v.toLocaleString() : String(v)}
                </div>
              </div>
            ))}
          </div>
        </JpSurface>
      )}

      {/* Live Sources & Clickable Licenses */}
      <JpSurface padding="md" className="mb-6 space-y-4">
        <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--jp-text-subtle)" }}>
          Dataset Versions &amp; Licenses
        </h2>
        <div className="space-y-3">
          {hydratedSources.length > 0
            ? hydratedSources.map((src) => (
                <div
                  key={src.id}
                  className="rounded-[6px] border p-3.5 space-y-1.5"
                  style={{ backgroundColor: "var(--jp-surface-deep)", borderColor: "var(--jp-border)" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                        {src.name}
                      </span>
                      {src.latestVersion && (
                        <JpBadge tone="blue" mono>
                          {src.latestVersion}
                        </JpBadge>
                      )}
                      {src.commitHash && (
                        <JpBadge tone="neutral" mono>
                          @{src.commitHash.slice(0, 7)}
                        </JpBadge>
                      )}
                    </div>
                    {src.licenseSpdx && (
                      src.licenseUrl ? (
                        <a
                          href={src.licenseUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-xs underline"
                          style={{ color: "var(--jp-blue-hi)" }}
                        >
                          {src.licenseSpdx} ↗
                        </a>
                      ) : (
                        <JpBadge tone="neutral" mono>
                          {src.licenseSpdx}
                        </JpBadge>
                      )
                    )}
                  </div>
                  {src.description && (
                    <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                      {src.description}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                    {src.releaseDate && <span>Release: {src.releaseDate}</span>}
                    {typeof src.recordCount === "number" && (
                      <span>Records: {src.recordCount.toLocaleString()}</span>
                    )}
                    {src.homepageUrl && (
                      <a
                        href={src.homepageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:opacity-80"
                      >
                        Homepage ↗
                      </a>
                    )}
                  </div>
                  {src.attributionText && (
                    <p className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                      {src.attributionText}
                    </p>
                  )}
                </div>
              ))
            : DEFAULT_ATTRIBUTIONS.map((a) => (
                <div
                  key={a.name}
                  className="rounded-[6px] border p-3.5 space-y-1"
                  style={{ backgroundColor: "var(--jp-surface-deep)", borderColor: "var(--jp-border)" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                      {a.name}
                    </span>
                    <a
                      href={a.licenseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-xs underline"
                      style={{ color: "var(--jp-blue-hi)" }}
                    >
                      {a.license} ↗
                    </a>
                  </div>
                  <p className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
                    {a.note}
                  </p>
                  <p className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                    Credit: {a.author}
                  </p>
                </div>
              ))}
        </div>
      </JpSurface>

      {/* SHA-256 Manifest Files */}
      {data?.manifest?.files && data.manifest.files.length > 0 && (
        <JpSurface padding="md" className="mb-6 space-y-3">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--jp-text-subtle)" }}>
            SHA-256 Build Manifest
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b" style={{ borderColor: "var(--jp-border)", color: "var(--jp-text-subtle)" }}>
                  <th className="py-2 pr-3 font-mono text-[10px] uppercase">File / Source</th>
                  <th className="py-2 pr-3 font-mono text-[10px] uppercase">Size</th>
                  <th className="py-2 font-mono text-[10px] uppercase">SHA-256</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
                {data.manifest.files.map((f, idx) => (
                  <tr key={idx} style={{ borderColor: "var(--jp-border)" }}>
                    <td className="py-2 pr-3 font-mono" style={{ color: "var(--jp-text)" }}>
                      {f.name ?? "—"}
                    </td>
                    <td className="py-2 pr-3 font-mono tabular-nums whitespace-nowrap" style={{ color: "var(--jp-text-muted)" }}>
                      {f.bytes ? `${(f.bytes / (1024 * 1024)).toFixed(2)} MB` : "—"}
                    </td>
                    <td className="py-2 font-mono text-[11px] break-all" style={{ color: "var(--jp-text-subtle)" }}>
                      {f.sha256 ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </JpSurface>
      )}

      {/* Modification Log & Reproducible Build Instructions */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <JpSurface padding="md" className="space-y-2.5">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--jp-text-subtle)" }}>
            Modification Log (Share-Alike)
          </h2>
          <ul className="list-disc pl-4 space-y-1.5 text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
            <li>Normalized OpenJLPT, JMdict, KANJIDIC2, and KanjiVG into a unified SQLite schema (<code className="font-mono">data/processed/japanese.sqlite</code>).</li>
            <li>Kept pre-2010 4-level KANJIDIC2 <code className="font-mono">&lt;jlpt&gt;</code> tags isolated in <code className="font-mono">historical_jlpt_4level</code>.</li>
            <li>Sanitized KanjiVG SVGs to safe path geometry stored as compact JSON (<code className="font-mono">strokes_json</code>); raw SVG synthesized on demand.</li>
            <li>Verified empirically that JMdict 2025-03-29 contains 0 Indonesian <code className="font-mono">&lt;gloss xml:lang=&quot;ind&quot;&gt;</code> entries (future-ready column retained).</li>
            <li>Zero audio, listening, TTS, or STT assets included or generated.</li>
          </ul>
        </JpSurface>

        <JpSurface padding="md" className="space-y-2.5">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--jp-text-subtle)" }}>
            Reproducible Update Command
          </h2>
          <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
            Rebuild the canonical read-only SQLite database, SHA-256 manifest, and automated
            coverage report deterministically from the immutable source archives in{" "}
            <code className="font-mono">japanese/</code>:
          </p>
          <pre
            className="overflow-x-auto rounded-[6px] border p-3 font-mono text-xs"
            style={{
              backgroundColor: "var(--jp-surface-deep)",
              borderColor: "var(--jp-border)",
              color: "var(--jp-blue-hi)",
            }}
          >
            npm run jp:ingest
          </pre>
          <p className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
            Uses Node.js 24 built-in <code className="font-mono">node:sqlite</code> with atomic
            staging swap and 9 automated integrity checks.
          </p>
        </JpSurface>
      </div>
    </div>
  );
}
