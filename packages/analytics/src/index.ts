// ============================================================================
// Analytics engine — DuckDB-first, SQLite-fallback.
//
// The user's architecture asks for DuckDB (OLAP over the SQLite store). DuckDB's
// native binding is heavy to build, so we try it first and fall back to querying
// the SQLite store directly when the binding is unavailable. The public API is
// identical either way, so consumers never branch.
// ============================================================================

import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { getDb } from "@fulala/db";

const __dirname = dirname(fileURLToPath(import.meta.url));

function dbPath(): string {
  if (process.env.DATA_DIR) return resolve(process.env.DATA_DIR, "fulala.db");
  return resolve(__dirname, "../../db/data/fulala.db");
}

export interface PopularItem {
  menuItemId: string;
  name: string;
  unitsSold: number;
  revenue: number;
}
export interface DailyRevenue {
  day: string;
  orders: number;
  revenue: number;
}
export interface CategoryMix {
  categoryId: string;
  unitsSold: number;
  revenue: number;
}

// --- DuckDB path -----------------------------------------------------------

interface DuckDbApi {
  popularItems(limit?: number): PopularItem[];
  revenueByDay(days?: number): DailyRevenue[];
  categoryMix(): CategoryMix[];
  ledgerStats(): { totalOrders: number; totalEvents: number; avgChainLength: number };
  close(): void;
}

let _duckdb: DuckDbApi | null = null;
let _duckdbReady = false;

function getDuckDb(): DuckDbApi | null {
  if (_duckdbReady) return _duckdb;
  _duckdbReady = true;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const duckdb = require("duckdb");
    const database = new duckdb.Database(":memory:");
    const conn = database.connect();
    conn.run("INSTALL sqlite_scanner; LOAD sqlite_scanner;", () => {});
    conn.run(`ATTACH '${dbPath()}' AS fulala (TYPE sqlite)`, () => {});

    _duckdb = {
      popularItems(limit = 10) {
        const rows: PopularItem[] = [];
        conn.run(
          `SELECT ol.menuItemId, ol.name AS name,
                  SUM(ol.quantity) AS unitsSold, SUM(ol.unitPrice * ol.quantity) AS revenue
           FROM fulala.order_lines ol
           JOIN fulala.orders o ON o.id = ol.orderId
           WHERE o.status NOT IN ('cancelled')
           GROUP BY ol.menuItemId, ol.name ORDER BY unitsSold DESC LIMIT ${limit}`,
          (r: unknown) => rows.push(r as PopularItem),
        );
        return rows;
      },
      revenueByDay(days = 30) {
        const rows: DailyRevenue[] = [];
        conn.run(
          `SELECT strftime(to_timestamp(createdAt/1000),'%Y-%m-%d') AS day,
                  COUNT(*) AS orders, SUM(total) AS revenue
           FROM fulala.orders WHERE status NOT IN ('cancelled')
             AND createdAt >= ${Date.now() - days * 86_400_000}
           GROUP BY day ORDER BY day`,
          (r: unknown) => rows.push(r as DailyRevenue),
        );
        return rows;
      },
      categoryMix() {
        const rows: CategoryMix[] = [];
        conn.run(
          `SELECT mi.categoryId AS categoryId,
                  SUM(ol.quantity) AS unitsSold, SUM(ol.unitPrice * ol.quantity) AS revenue
           FROM fulala.order_lines ol
           JOIN fulala.menu_items mi ON mi.id = ol.menuItemId
           JOIN fulala.orders o ON o.id = ol.orderId
           WHERE o.status NOT IN ('cancelled')
           GROUP BY mi.categoryId ORDER BY revenue DESC`,
          (r: unknown) => rows.push(r as CategoryMix),
        );
        return rows;
      },
      ledgerStats() {
        const rows: { totalOrders: number; totalEvents: number; avgChainLength: number }[] = [];
        conn.run(
          `SELECT COUNT(DISTINCT orderId) AS totalOrders, COUNT(*) AS totalEvents, AVG(cnt) AS avgChainLength
           FROM (SELECT orderId, COUNT(*) AS cnt FROM fulala.order_ledger GROUP BY orderId)`,
          (r: unknown) => rows.push(r as { totalOrders: number; totalEvents: number; avgChainLength: number }),
        );
        const row = rows[0] ?? { totalOrders: 0, totalEvents: 0, avgChainLength: 0 };
        return { totalOrders: Number(row.totalOrders), totalEvents: Number(row.totalEvents), avgChainLength: Number(row.avgChainLength) };
      },
      close() {
        database.close();
      },
    };
    return _duckdb;
  } catch {
    // Native binding unavailable — fall back to SQLite below.
    _duckdb = null;
    return null;
  }
}

// --- SQLite fallback (always works) ----------------------------------------

function sqlitePopularItems(limit = 10): PopularItem[] {
  return getDb()
    .prepare(
      `SELECT ol.menuItemId, ol.name AS name,
              SUM(ol.quantity) AS unitsSold, SUM(ol.unitPrice * ol.quantity) AS revenue
       FROM order_lines ol JOIN orders o ON o.id = ol.orderId
       WHERE o.status NOT IN ('cancelled')
       GROUP BY ol.menuItemId, ol.name ORDER BY unitsSold DESC LIMIT ?`,
    )
    .all(limit) as PopularItem[];
}
function sqliteLedgerStats() {
  const row = getDb()
    .prepare(
      `SELECT COUNT(DISTINCT orderId) AS totalOrders, COUNT(*) AS totalEvents, AVG(cnt) AS avgChainLength
       FROM (SELECT orderId, COUNT(*) AS cnt FROM order_ledger GROUP BY orderId)`,
    )
    .get() as { totalOrders: number; totalEvents: number; avgChainLength: number };
  return { totalOrders: row.totalOrders, totalEvents: row.totalEvents, avgChainLength: row.avgChainLength ?? 0 };
}

// --- public API ------------------------------------------------------------

export function popularItems(limit = 10): PopularItem[] {
  const duck = getDuckDb();
  return duck ? duck.popularItems(limit) : sqlitePopularItems(limit);
}

export function revenueByDay(days = 30): DailyRevenue[] {
  const duck = getDuckDb();
  if (duck) return duck.revenueByDay(days);
  return getDb()
    .prepare(
      `SELECT strftime(datetime(createdAt/1000,'unixepoch'),'%Y-%m-%d') AS day,
              COUNT(*) AS orders, SUM(total) AS revenue
       FROM orders WHERE status NOT IN ('cancelled') AND createdAt >= ?
       GROUP BY day ORDER BY day`,
    )
    .all(Date.now() - days * 86_400_000) as DailyRevenue[];
}

export function categoryMix(): CategoryMix[] {
  const duck = getDuckDb();
  if (duck) return duck.categoryMix();
  return getDb()
    .prepare(
      `SELECT mi.categoryId AS categoryId,
              SUM(ol.quantity) AS unitsSold, SUM(ol.unitPrice * ol.quantity) AS revenue
       FROM order_lines ol JOIN menu_items mi ON mi.id = ol.menuItemId
       JOIN orders o ON o.id = ol.orderId
       WHERE o.status NOT IN ('cancelled')
       GROUP BY mi.categoryId ORDER BY revenue DESC`,
    )
    .all() as CategoryMix[];
}

export function ledgerStats() {
  const duck = getDuckDb();
  return duck ? duck.ledgerStats() : sqliteLedgerStats();
}

export function close(): void {
  if (_duckdb) _duckdb.close();
  _duckdb = null;
  _duckdbReady = false;
}
