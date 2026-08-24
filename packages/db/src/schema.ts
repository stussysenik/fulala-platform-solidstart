// ============================================================================
// SQLite schema — the operational source of truth. One file, one restaurant.
// Ports the Convex schema + CANON.md model into relational tables.
// ============================================================================

import type { Database } from "better-sqlite3";

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS categories (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  displayName TEXT NOT NULL,
  displayNameLocal TEXT,
  subtitle    TEXT,
  sortOrder   INTEGER NOT NULL DEFAULT 0,
  isActive    INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS menu_items (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  description   TEXT,
  price         INTEGER NOT NULL,            -- CZK whole units, server-authoritative
  categoryId    TEXT NOT NULL REFERENCES categories(id),
  isAvailable   INTEGER NOT NULL DEFAULT 1,
  archivedAt    INTEGER,                     -- soft archive epoch ms
  sortOrder     INTEGER NOT NULL DEFAULT 0,
  imageUrl      TEXT,
  allergens TEXT,                            -- JSON array
  nameLocal     TEXT,                        -- Czech
  nameChinese   TEXT,                        -- 中文
  signatureEmoji TEXT,
  quantity      TEXT,                        -- "3ks", "6ks"
  isSweet       INTEGER,
  isFeatured    INTEGER,
  isGlutenFree  INTEGER,
  portionGrams  INTEGER,
  servingSize   TEXT,
  priceTiers    TEXT,                        -- JSON array of {quantity, price}
  itemCode      TEXT,                        -- dim sum numbering "S1"
  optionGroups  TEXT,                        -- JSON array of OptionGroup
  dietaryTags   TEXT,                        -- JSON array
  createdAt     INTEGER NOT NULL,
  updatedAt     INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_menu_category ON menu_items(categoryId);
CREATE INDEX IF NOT EXISTS idx_menu_available ON menu_items(isAvailable, archivedAt);

CREATE TABLE IF NOT EXISTS customers (
  id        TEXT PRIMARY KEY,
  name      TEXT,
  phone     TEXT,
  createdAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id           TEXT PRIMARY KEY,
  orderType    TEXT NOT NULL,                -- dine_in | preorder | delivery | retail
  fulfilment   TEXT,                         -- eat_in | takeaway
  status       TEXT NOT NULL DEFAULT 'pending',
  channel      TEXT NOT NULL DEFAULT 'main',  -- main | special (daily-number sequence)
  tableToken   TEXT,
  customerId   TEXT REFERENCES customers(id),
  customerName TEXT,
  deliveryAddress TEXT,
  fulfilAt    INTEGER,                       -- epoch ms slot
  subtotal     INTEGER NOT NULL DEFAULT 0,   -- server-computed
  tax          INTEGER NOT NULL DEFAULT 0,
  total        INTEGER NOT NULL DEFAULT 0,
  note         TEXT,
  createdBy    TEXT NOT NULL,
  createdAt    INTEGER NOT NULL,
  dueAt        INTEGER NOT NULL              -- board sort key
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_due ON orders(dueAt);

CREATE TABLE IF NOT EXISTS order_lines (
  id         TEXT PRIMARY KEY,
  orderId    TEXT NOT NULL REFERENCES orders(id),
  menuItemId TEXT NOT NULL,
  name       TEXT NOT NULL,                  -- denormalized snapshot
  unitPrice  INTEGER NOT NULL,               -- server-computed
  quantity   INTEGER NOT NULL,
  options    TEXT NOT NULL DEFAULT '[]',     -- JSON OrderLineOption[]
  note       TEXT,
  sortOrder  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS payments (
  id          TEXT PRIMARY KEY,
  orderId     TEXT NOT NULL REFERENCES orders(id),
  tender      TEXT NOT NULL,                 -- stripe | qerko | cash
  amount      INTEGER NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending',
  externalRef TEXT,
  createdAt   INTEGER NOT NULL
);

-- Hash-chained ledger. Every transition appended; state is the fold.
CREATE TABLE IF NOT EXISTS order_ledger (
  id        TEXT PRIMARY KEY,
  orderId   TEXT NOT NULL REFERENCES orders(id),
  type      TEXT NOT NULL,
  status    TEXT,
  tender    TEXT,
  amount    INTEGER,
  note      TEXT,
  actor     TEXT NOT NULL,
  at        INTEGER NOT NULL,
  prevHash  TEXT NOT NULL,
  hash      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ledger_order ON order_ledger(orderId);

CREATE TABLE IF NOT EXISTS staff (
  id        TEXT PRIMARY KEY,
  name      TEXT NOT NULL,
  role      TEXT NOT NULL,                   -- owner | manager | waiter | kitchen
  pin       TEXT NOT NULL,                   -- hashed
  isActive  INTEGER NOT NULL DEFAULT 1,
  createdAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reservations (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  phone      TEXT,
  partySize  INTEGER NOT NULL,
  slotAt     INTEGER NOT NULL,               -- epoch ms
  status     TEXT NOT NULL DEFAULT 'held',   -- held | seated | released | no-show
  note       TEXT,
  createdAt  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_res_slot ON reservations(slotAt);

-- Game layer
CREATE TABLE IF NOT EXISTS game_profiles (
  id            TEXT PRIMARY KEY,
  kind          TEXT NOT NULL,               -- guest | staff
  xp            INTEGER NOT NULL DEFAULT 0,
  level         INTEGER NOT NULL DEFAULT 1,
  streak        INTEGER NOT NULL DEFAULT 0,
  ordersPlaced  INTEGER NOT NULL DEFAULT 0,
  achievements  TEXT NOT NULL DEFAULT '[]',  -- JSON ids[]
  createdAt     INTEGER NOT NULL,
  updatedAt     INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS game_events (
  id         TEXT PRIMARY KEY,
  profileId  TEXT NOT NULL REFERENCES game_profiles(id),
  type       TEXT NOT NULL,
  xpDelta    INTEGER,
  orderId    TEXT,
  meta       TEXT,                           -- JSON
  at         INTEGER NOT NULL
);
`;

export function applySchema(db: Database): void {
  db.exec(SCHEMA);
}
