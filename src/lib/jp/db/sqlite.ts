/**
 * Canonical & Learner SQLite Connectors (dual-runtime: `bun:sqlite` / `node:sqlite`).
 *
 * Strictly server-side. Keeps canonical dictionary/curriculum DB (read-only)
 * completely separate from the local learner progress DB (writable).
 * Gracefully degrades to `null` (ephemeral client persistence) on read-only
 * serverless filesystems such as Vercel.
 */

import fs from "node:fs";
import path from "node:path";
import { openSqliteDatabase, type SqliteDatabase } from "./sqlite-driver";
import { LEARNER_SCHEMA_SQL } from "./learner-schema";
import type { StrokePath } from "./types";

export const DEFAULT_USER_ID = "default-learner";

export type LearnerPersistenceMode = "sqlite" | "ephemeral_client";

export interface JpDbGlobalCache {
  canonicalDb: SqliteDatabase | null;
  canonicalDbPath: string | null;
  learnerDb: SqliteDatabase | null;
  learnerDbPath: string | null;
  learnerReadOnlyDetected: boolean;
}

const GLOBAL_KEY = "__jp_sqlite_cache__";

function getCache(): JpDbGlobalCache {
  const g = globalThis as unknown as Record<string, JpDbGlobalCache | undefined>;
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = {
      canonicalDb: null,
      canonicalDbPath: null,
      learnerDb: null,
      learnerDbPath: null,
      learnerReadOnlyDetected: false,
    };
  }
  return g[GLOBAL_KEY]!;
}

export function getCanonicalDbPath(): string {
  if (process.env.JP_CANONICAL_DB_PATH) {
    return path.resolve(process.env.JP_CANONICAL_DB_PATH);
  }
  const raw = path.resolve(process.cwd(), "data/processed/japanese.sqlite");
  const archive = `${raw}.gz`;
  // The deployed bundle contains only the archive, regardless of runtime.
  if (process.env.VERCEL === "1" || !fs.existsSync(raw)) {
    if (fs.existsSync(archive)) return archive;
  }
  return raw;
}

export function getLearnerDbPath(): string {
  if (process.env.JP_LEARNER_DB_PATH) {
    return path.resolve(process.env.JP_LEARNER_DB_PATH);
  }
  return path.resolve(process.cwd(), "data/processed/learner.sqlite");
}

export function isCanonicalDbAvailable(): boolean {
  const dbPath = getCanonicalDbPath();
  try {
    return fs.existsSync(dbPath) && fs.statSync(dbPath).size > 0;
  } catch {
    return false;
  }
}

/**
 * Open (and cache) the canonical Japanese dictionary & curriculum database
 * strictly in read-only mode.
 */
export function getCanonicalDb(): SqliteDatabase {
  const cache = getCache();
  const dbPath = getCanonicalDbPath();

  if (cache.canonicalDb && cache.canonicalDbPath === dbPath) {
    return cache.canonicalDb;
  }

  if (cache.canonicalDb) {
    try {
      cache.canonicalDb.close();
    } catch {
      // ignore close errors on stale handle
    }
    cache.canonicalDb = null;
  }

  if (!fs.existsSync(dbPath)) {
    throw new Error(
      `Canonical Japanese database not found at "${dbPath}". Run "bun run jp:ingest" to build it.`
    );
  }

  const db = openSqliteDatabase(dbPath, { readOnly: true });
  cache.canonicalDb = db;
  cache.canonicalDbPath = dbPath;
  return db;
}

function isLikelyReadOnlyServerlessEnv(): boolean {
  if (process.env.JP_FORCE_EPHEMERAL_LEARNER === "1") return true;
  if (process.env.VERCEL === "1" || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME)) {
    return !process.env.JP_LEARNER_DB_PATH;
  }
  return false;
}

function ensureDefaultLearner(db: SqliteDatabase): void {
  db.prepare(
    `INSERT OR IGNORE INTO users (id, display_name, locale) VALUES (?, ?, ?)`
  ).run(DEFAULT_USER_ID, "Learner", "en");

  db.prepare(
    `INSERT OR IGNORE INTO user_preferences (user_id) VALUES (?)`
  ).run(DEFAULT_USER_ID);
}

/**
 * Open (and cache) the separate writable learner progress SQLite database.
 * Returns `null` when running on a read-only serverless filesystem so callers
 * can cleanly fall back to client-side storage without crashing.
 */
export function getLearnerDb(): SqliteDatabase | null {
  const cache = getCache();
  const dbPath = getLearnerDbPath();

  if (cache.learnerDb && cache.learnerDbPath === dbPath) {
    return cache.learnerDb;
  }

  if (cache.learnerReadOnlyDetected && cache.learnerDbPath === dbPath) {
    return null;
  }

  if (isLikelyReadOnlyServerlessEnv()) {
    cache.learnerReadOnlyDetected = true;
    cache.learnerDbPath = dbPath;
    return null;
  }

  if (cache.learnerDb) {
    try {
      cache.learnerDb.close();
    } catch {
      // ignore close errors on stale handle
    }
    cache.learnerDb = null;
  }

  try {
    const dir = path.dirname(dbPath);
    fs.mkdirSync(dir, { recursive: true });
    // Quick writability probe before opening SQLite
    const probePath = path.join(dir, `.write-probe-${process.pid}`);
    fs.writeFileSync(probePath, "ok");
    fs.unlinkSync(probePath);

    const db = openSqliteDatabase(dbPath);
    db.exec(LEARNER_SCHEMA_SQL);
    ensureDefaultLearner(db);

    cache.learnerDb = db;
    cache.learnerDbPath = dbPath;
    cache.learnerReadOnlyDetected = false;
    return db;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (
      code === "EROFS" ||
      code === "EACCES" ||
      code === "EPERM" ||
      code === "SQLITE_READONLY" ||
      (err instanceof Error && /readonly/i.test(err.message))
    ) {
      cache.learnerReadOnlyDetected = true;
      cache.learnerDbPath = dbPath;
      return null;
    }
    // Any other filesystem failure on serverless should also fail gracefully
    if (process.env.NODE_ENV === "production") {
      cache.learnerReadOnlyDetected = true;
      cache.learnerDbPath = dbPath;
      return null;
    }
    throw err;
  }
}

export function getLearnerPersistenceMode(): LearnerPersistenceMode {
  return getLearnerDb() ? "sqlite" : "ephemeral_client";
}

export function closeAllDbs(): void {
  const cache = getCache();
  if (cache.canonicalDb) {
    try {
      cache.canonicalDb.close();
    } catch {
      // ignore
    }
    cache.canonicalDb = null;
    cache.canonicalDbPath = null;
  }
  if (cache.learnerDb) {
    try {
      cache.learnerDb.close();
    } catch {
      // ignore
    }
    cache.learnerDb = null;
    cache.learnerDbPath = null;
  }
  cache.learnerReadOnlyDetected = false;
}

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Pure helper synthesizing clean, sanitized SVG markup on demand from
 * KanjiVG `strokes_json` so canonical SQLite avoids storing duplicate SVG XML.
 */
export function renderSvgFromStrokes(
  strokes: StrokePath[],
  opts?: { viewBox?: string; showNumbers?: boolean; strokeColor?: string; strokeWidth?: number }
): string {
  const viewBox = opts?.viewBox ?? "0 0 109 109";
  const showNumbers = opts?.showNumbers ?? true;
  const strokeColor = opts?.strokeColor ?? "currentColor";
  const strokeWidth = opts?.strokeWidth ?? 3;

  const paths = strokes
    .map((s) => `<path d="${escapeXmlAttr(s.d)}"${s.type ? ` data-type="${escapeXmlAttr(s.type)}"` : ""}/>`)
    .join("");

  const numbers = showNumbers
    ? `<g style="font-size:8px;fill:#808080">${strokes
        .map((s, i) =>
          typeof s.numX === "number" && typeof s.numY === "number"
            ? `<text x="${s.numX}" y="${s.numY}">${i + 1}</text>`
            : ""
        )
        .join("")}</g>`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${escapeXmlAttr(viewBox)}"><g style="fill:none;stroke:${escapeXmlAttr(strokeColor)};stroke-width:${strokeWidth};stroke-linecap:round;stroke-linejoin:round">${paths}</g>${numbers}</svg>`;
}
