/**
 * Provenance, licensing, manifest, coverage report, and import issue queries.
 */

import fs from "node:fs";
import path from "node:path";
import { getCanonicalDb } from "../db/sqlite";
import type {
  ClassificationSourceRow,
  DataSourceRow,
  DatasetVersionRow,
  ImportIssueRow,
  ImportJobRow,
  SourceLicenseRow,
} from "../db/types";
import { INDONESIAN_GLOSSES_AVAILABLE, parseJsonObject, parseJsonValue } from "./shared";

function readJsonFileIfExists<T>(relativePath: string): T | null {
  try {
    const fullPath = path.resolve(process.cwd(), relativePath);
    if (!fs.existsSync(fullPath)) return null;
    const raw = fs.readFileSync(fullPath, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export interface SourcesPayload {
  manifest: Record<string, unknown> | null;
  coverageSummary: Record<string, unknown> | null;
  licenses: Array<{
    id: string;
    spdxId: string;
    name: string;
    url: string;
    shareAlike: boolean;
    attributionRequired: boolean;
    attributionText: string;
    notes: string | null;
  }>;
  dataSources: Array<{
    id: string;
    name: string;
    shortName: string;
    homepageUrl: string | null;
    description: string;
    licenseId: string;
    isOriginal: boolean;
  }>;
  datasetVersions: Array<{
    id: string;
    sourceId: string;
    versionLabel: string;
    commitHash: string | null;
    releaseDate: string | null;
    checksumSha256: string | null;
    byteSize: number | null;
    recordCount: number | null;
    metadata: Record<string, unknown> | null;
    ingestedAt: string;
  }>;
  classificationSources: Array<{
    id: string;
    name: string;
    system: string;
    sourceId: string | null;
    description: string;
    isOfficial: boolean;
    url: string | null;
  }>;
  importJobs: Array<{
    id: string;
    pipelineVersion: string;
    status: string;
    startedAt: string;
    finishedAt: string | null;
    summary: Record<string, unknown> | null;
    errorMessage: string | null;
  }>;
  importIssues: {
    total: number;
    bySeverity: Record<string, number>;
    byCode: Array<{ code: string; severity: string; count: number }>;
    recentWarnings: Array<{
      id: number;
      sourceId: string | null;
      entityType: string;
      entityKey: string | null;
      severity: string;
      code: string;
      message: string;
      createdAt: string;
    }>;
  };
  dataLimitations: {
    indonesianGlossesAvailable: boolean;
    indonesianGlossesNote: string;
    audioAndListeningExcluded: true;
    historicalJlptIsolated: true;
    modernJlptSource: string;
  };
}

export function getSourcesInfo(): SourcesPayload {
  const db = getCanonicalDb();

  const manifest = readJsonFileIfExists<Record<string, unknown>>(
    "data/manifests/dataset-manifest.json"
  );
  const coverageReport = readJsonFileIfExists<Record<string, unknown>>(
    "data/reports/coverage-report.json"
  );

  const licenses = (
    db.prepare(`SELECT * FROM source_licenses ORDER BY id ASC`).all() as unknown as SourceLicenseRow[]
  ).map((r) => ({
    id: r.id,
    spdxId: r.spdx_id,
    name: r.name,
    url: r.url,
    shareAlike: r.share_alike === 1,
    attributionRequired: r.attribution_required === 1,
    attributionText: r.attribution_text,
    notes: r.notes,
  }));

  const dataSources = (
    db.prepare(`SELECT * FROM data_sources ORDER BY is_original ASC, id ASC`).all() as unknown as DataSourceRow[]
  ).map((r) => ({
    id: r.id,
    name: r.name,
    shortName: r.short_name,
    homepageUrl: r.homepage_url,
    description: r.description,
    licenseId: r.license_id,
    isOriginal: r.is_original === 1,
  }));

  const datasetVersions = (
    db
      .prepare(`SELECT * FROM dataset_versions ORDER BY ingested_at DESC, id ASC`)
      .all() as unknown as DatasetVersionRow[]
  ).map((r) => ({
    id: r.id,
    sourceId: r.source_id,
    versionLabel: r.version_label,
    commitHash: r.commit_hash,
    releaseDate: r.release_date,
    checksumSha256: r.checksum_sha256,
    byteSize: r.byte_size,
    recordCount: r.record_count,
    metadata: parseJsonObject<Record<string, unknown>>(r.metadata_json),
    ingestedAt: r.ingested_at,
  }));

  const classificationSources = (
    db
      .prepare(`SELECT * FROM classification_sources ORDER BY id ASC`)
      .all() as unknown as ClassificationSourceRow[]
  ).map((r) => ({
    id: r.id,
    name: r.name,
    system: r.system,
    sourceId: r.source_id,
    description: r.description,
    isOfficial: r.is_official === 1,
    url: r.url,
  }));

  const importJobs = (
    db
      .prepare(`SELECT * FROM import_jobs ORDER BY started_at DESC LIMIT 10`)
      .all() as unknown as ImportJobRow[]
  ).map((r) => ({
    id: r.id,
    pipelineVersion: r.pipeline_version,
    status: r.status,
    startedAt: r.started_at,
    finishedAt: r.finished_at,
    summary: parseJsonObject<Record<string, unknown>>(r.summary_json),
    errorMessage: r.error_message,
  }));

  const issueTotalRow = db
    .prepare(`SELECT COUNT(*) AS c FROM import_issues`)
    .get() as { c: number };

  const bySeverityRows = db
    .prepare(`SELECT severity, COUNT(*) AS c FROM import_issues GROUP BY severity`)
    .all() as Array<{ severity: string; c: number }>;

  const bySeverity: Record<string, number> = { info: 0, warning: 0, error: 0 };
  for (const r of bySeverityRows) {
    bySeverity[r.severity] = r.c;
  }

  const byCode = db
    .prepare(
      `SELECT code, severity, COUNT(*) AS count
       FROM import_issues
       GROUP BY code, severity
       ORDER BY count DESC
       LIMIT 25`
    )
    .all() as Array<{ code: string; severity: string; count: number }>;

  const recentWarnings = (
    db
      .prepare(
        `SELECT * FROM import_issues
         WHERE severity IN ('warning', 'error')
         ORDER BY id DESC
         LIMIT 20`
      )
      .all() as unknown as ImportIssueRow[]
  ).map((r) => ({
    id: r.id,
    sourceId: r.source_id,
    entityType: r.entity_type,
    entityKey: r.entity_key,
    severity: r.severity,
    code: r.code,
    message: r.message,
    createdAt: r.created_at,
  }));

  const coverageSummary = coverageReport
    ? {
        pipelineVersion: coverageReport.pipelineVersion ?? null,
        generatedAt: coverageReport.generatedAt ?? null,
        jobId: coverageReport.jobId ?? null,
        dbSizeMB: coverageReport.dbSizeMB ?? null,
        counts: coverageReport.counts ?? null,
        fts5Counts: coverageReport.fts5Counts ?? null,
        jlptBreakdown: coverageReport.jlptBreakdown ?? null,
        qualityChecks: parseJsonValue(JSON.stringify(coverageReport.qualityChecks ?? []), []),
        manifestSummary: coverageReport.manifestSummary ?? null,
      }
    : null;

  return {
    manifest,
    coverageSummary,
    licenses,
    dataSources,
    datasetVersions,
    classificationSources,
    importJobs,
    importIssues: {
      total: issueTotalRow.c,
      bySeverity,
      byCode,
      recentWarnings,
    },
    dataLimitations: {
      indonesianGlossesAvailable: INDONESIAN_GLOSSES_AVAILABLE,
      indonesianGlossesNote:
        "JMdict 2025-03-29 contains 0 <gloss xml:lang=\"ind\"> entries. Indonesian gloss arrays are kept honestly empty rather than machine-translated.",
      audioAndListeningExcluded: true,
      historicalJlptIsolated: true,
      modernJlptSource: "OpenJLPT v0.3.0 (community-compiled 5-level N5-N1 taxonomy; not official JEES/JF).",
    },
  };
}
