/**
 * Dual-Runtime SQLite Driver (`bun:sqlite` on Bun, `node:sqlite` on Node.js 22.5+).
 *
 * Uses `createRequire` with runtime checks so bundlers never statically trace
 * the inactive runtime's built-in module. Normalizes `get()` to return
 * `undefined` (never `null`) on no match across both runtimes.
 */

import { randomUUID } from "node:crypto";
import { closeSync, openSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

export type SqliteParam = string | number | bigint | Uint8Array | null;

export interface SqliteRunResult {
  changes: number | bigint;
  lastInsertRowid: number | bigint;
}

export interface SqliteStatement {
  get(...params: SqliteParam[]): Record<string, unknown> | undefined;
  all(...params: SqliteParam[]): Record<string, unknown>[];
  run(...params: SqliteParam[]): SqliteRunResult;
}

export interface SqliteDatabase {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatement;
  close(): void;
}

export interface OpenSqliteOptions {
  readOnly?: boolean;
}

interface BunSqliteStatement {
  get(...params: SqliteParam[]): Record<string, unknown> | null;
  all(...params: SqliteParam[]): Record<string, unknown>[];
  run(...params: SqliteParam[]): SqliteRunResult;
}

interface BunSqliteDatabase {
  exec(sql: string): void;
  prepare(sql: string): BunSqliteStatement;
  close(): void;
}

interface NodeSqliteDatabase {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatement;
  close(): void;
}

const runtimeRequire = createRequire(import.meta.url);

export function isBunRuntime(): boolean {
  return typeof process !== "undefined" && Boolean(process.versions?.bun);
}

export function getSqliteRuntimeName(): "bun:sqlite" | "node:sqlite" {
  return isBunRuntime() ? "bun:sqlite" : "node:sqlite";
}

export function openSqliteDatabase(
  dbPath: string,
  opts?: OpenSqliteOptions
): SqliteDatabase {
  const readOnly = Boolean(opts?.readOnly);

  if (isBunRuntime()) {
    const mod = runtimeRequire("bun:sqlite") as {
      Database: {
        new (filename: string, options?: { readonly?: boolean; create?: boolean }): BunSqliteDatabase;
        deserialize(bytes: Uint8Array, options: { readonly: boolean }): BunSqliteDatabase;
      };
    };
    let db: BunSqliteDatabase;
    if (readOnly && dbPath.endsWith(".gz")) {
      // The canonical connection is cached per instance. Never unpack into the deployment.
      const { Bun } = globalThis as typeof globalThis & {
        Bun: { gunzipSync(data: Uint8Array): Uint8Array };
      };
      db = mod.Database.deserialize(Bun.gunzipSync(readFileSync(dbPath)), { readonly: true });
    } else {
      db = new mod.Database(dbPath, readOnly ? { readonly: true } : { create: true });
    }

    return {
      exec(sql: string) {
        db.exec(sql);
      },
      prepare(sql: string): SqliteStatement {
        const stmt = db.prepare(sql);
        return {
          get(...params: SqliteParam[]) {
            const row = stmt.get(...params);
            return row === null ? undefined : row;
          },
          all(...params: SqliteParam[]) {
            return stmt.all(...params);
          },
          run(...params: SqliteParam[]) {
            return stmt.run(...params);
          },
        };
      },
      close() {
        db.close();
      },
    };
  }

  const mod = runtimeRequire("node:sqlite") as {
    DatabaseSync: new (
      filename: string,
      options?: { readOnly?: boolean }
    ) => NodeSqliteDatabase;
  };
  // node:sqlite needs a file. Only the cached, read-only dictionary may be
  // extracted. A private file prevents other cold starts seeing a partial DB.
  let temporaryPath: string | undefined;
  let db: NodeSqliteDatabase;
  if (readOnly && dbPath.endsWith(".gz")) {
    const filename = join(tmpdir(), `jlpt-${randomUUID()}.sqlite`);
    const fd = openSync(filename, "wx", 0o600);
    try {
      try {
        writeFileSync(fd, gunzipSync(readFileSync(dbPath)));
      } finally {
        closeSync(fd);
      }
      db = new mod.DatabaseSync(filename, { readOnly: true });
    } catch (error) {
      unlinkSync(filename);
      throw error;
    }
    // On Linux the open descriptor stays valid until SQLite closes it.
    if (process.platform === "win32") temporaryPath = filename;
    else unlinkSync(filename);
  } else {
    db = new mod.DatabaseSync(dbPath, { readOnly });
  }

  return {
    exec(sql: string) {
      db.exec(sql);
    },
    prepare(sql: string): SqliteStatement {
      return db.prepare(sql);
    },
    close() {
      db.close();
      if (temporaryPath) unlinkSync(temporaryPath);
    },
  };
}
