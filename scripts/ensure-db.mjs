/**
 * Vercel packages the gzip archive. Local builds use the raw SQLite file.
 *
 * - Default mode (build/prebuild): if `japanese.sqlite` is missing, empty, or a Git LFS pointer
 *   and `japanese.sqlite.gz` exists, stream-decompresses it into place.
 * - `--compress`: stream-compresses `japanese.sqlite` -> `japanese.sqlite.gz`
 *   for deployments that exclude the uncompressed database.
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { pipeline } from "node:stream/promises";

const processedDir = path.resolve(process.cwd(), "data/processed");
const rawPath = path.join(processedDir, "japanese.sqlite");
const gzPath = path.join(processedDir, "japanese.sqlite.gz");

// A checkout without Git LFS contains a nonempty text pointer, not a database.
function hasDatabase(file) {
  if (!fs.existsSync(file)) return false;
  const header = Buffer.alloc(16);
  const fd = fs.openSync(file, "r");
  try {
    fs.readSync(fd, header, 0, header.length, 0);
    return header.equals(Buffer.from("SQLite format 3\0"));
  } finally {
    fs.closeSync(fd);
  }
}

async function compressDb() {
  if (!hasDatabase(rawPath)) {
    throw new Error(`Cannot compress missing or invalid database: ${rawPath}`);
  }
  const tmpPath = `${gzPath}.tmp`;
  await pipeline(
    fs.createReadStream(rawPath),
    zlib.createGzip({ level: 6 }),
    fs.createWriteStream(tmpPath)
  );
  fs.renameSync(tmpPath, gzPath);
  const rawMb = (fs.statSync(rawPath).size / 1048576).toFixed(2);
  const gzMb = (fs.statSync(gzPath).size / 1048576).toFixed(2);
  console.log(`[ensure-db] Compressed japanese.sqlite (${rawMb} MB -> ${gzMb} MB)`);
}

async function ensureDb() {
  if (process.env.VERCEL === "1") {
    if (!fs.existsSync(gzPath) || !fs.statSync(gzPath).size) {
      throw new Error("Missing japanese.sqlite.gz. Run bun scripts/ensure-db.mjs --compress before deploying.");
    }
    console.log("[ensure-db] Using compressed SQLite archive on Vercel.");
    return;
  }

  if (hasDatabase(rawPath)) {
    const rawMb = (fs.statSync(rawPath).size / 1048576).toFixed(2);
    console.log(`[ensure-db] japanese.sqlite present (${rawMb} MB), skipping unpack.`);
    return;
  }

  if (fs.existsSync(rawPath) && fs.statSync(rawPath).size > 0) {
    const isPointer = fs.statSync(rawPath).size < 1024 &&
      fs.readFileSync(rawPath, "utf8").startsWith("version https://git-lfs.github.com/spec/v1");
    if (!isPointer) throw new Error(`Refusing to overwrite unrecognized file: ${rawPath}`);
  }

  if (!fs.existsSync(gzPath)) {
    throw new Error(
      `No valid SQLite database or gzip archive found. Run "git lfs pull" or "bun run jp:ingest" first.`
    );
  }

  fs.mkdirSync(processedDir, { recursive: true });
  const tmpPath = `${rawPath}.tmp`;
  const gzMb = (fs.statSync(gzPath).size / 1048576).toFixed(2);
  console.log(`[ensure-db] Unpacking japanese.sqlite.gz (${gzMb} MB)...`);
  await pipeline(
    fs.createReadStream(gzPath),
    zlib.createGunzip(),
    fs.createWriteStream(tmpPath)
  );
  if (!hasDatabase(tmpPath)) throw new Error("Archive does not contain a SQLite database.");
  fs.renameSync(tmpPath, rawPath);
  const rawMb = (fs.statSync(rawPath).size / 1048576).toFixed(2);
  console.log(`[ensure-db] Unpacked japanese.sqlite (${rawMb} MB).`);
}

const mode = process.argv.includes("--compress") ? compressDb : ensureDb;
mode().catch((err) => {
  console.error("[ensure-db] Failed:", err);
  process.exit(1);
});
