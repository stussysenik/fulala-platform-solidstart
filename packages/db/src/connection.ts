// ============================================================================
// SQLite connection — single shared handle per process. Local-first: one file
// at DATA_DIR/fulala.db (defaults to the package's data/ dir).
// ===========================================================================

import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { applySchema } from "./schema.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));

function resolveDbPath(): string {
  if (process.env.DATA_DIR) return resolve(process.env.DATA_DIR, "fulala.db");
  // default: repo-root data dir
  return resolve(__dirname, "../../data/fulala.db");
}

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  const dbPath = resolveDbPath();
  mkdirSync(dirname(dbPath), { recursive: true });
  _db = new Database(dbPath);
  _db.pragma("journal_mode = WAL");
  _db.pragma("foreign_keys = ON");
  applySchema(_db);
  return _db;
}

/** For tests / reset — close and forget the handle. */
export function closeDb(): void {
  if (_db) {
    _db.close();
    _db = null;
  }
}
