// ============================================================================
// Repository layer — typed data access over SQLite. This is the only module
// that touches the db; server functions call these. All prices flow through
// the domain pricing module (server-authoritative).
// ============================================================================

import { getDb } from "./connection.ts";
import type {
  Category,
  MenuItem,
  Order,
  OrderLine,
  Payment,
  LedgerEvent,
  GameProfile,
  StaffMember,
} from "@fulala/domain";

// --- row ↔ domain mappers ---------------------------------------------------

function rowToCategory(r: Record<string, unknown>): Category {
  return {
    id: r.id as string,
    name: r.name as string,
    displayName: r.displayName as string,
    displayNameLocal: r.displayNameLocal as string | undefined,
    subtitle: r.subtitle as string | undefined,
    sortOrder: r.sortOrder as number,
    isActive: Boolean(r.isActive),
  };
}

function rowToMenuItem(r: Record<string, unknown>): MenuItem {
  const j = (v: unknown) => (v == null ? [] : JSON.parse(v as string));
  return {
    id: r.id as string,
    name: r.name as string,
    description: r.description as string | undefined,
    price: r.price as number,
    categoryId: r.categoryId as string,
    isAvailable: Boolean(r.isAvailable),
    archivedAt: r.archivedAt as number | undefined,
    sortOrder: r.sortOrder as number,
    imageUrl: r.imageUrl as string | undefined,
    allergens: j(r.allergens) as string[],
    nameLocal: r.nameLocal as string | undefined,
    nameChinese: r.nameChinese as string | undefined,
    signatureEmoji: r.signatureEmoji as string | undefined,
    quantity: r.quantity as string | undefined,
    isSweet: Boolean(r.isSweet),
    isFeatured: Boolean(r.isFeatured),
    isGlutenFree: Boolean(r.isGlutenFree),
    portionGrams: r.portionGrams as number | undefined,
    servingSize: r.servingSize as string | undefined,
    priceTiers: j(r.priceTiers) as MenuItem["priceTiers"],
    itemCode: r.itemCode as string | undefined,
    optionGroups: j(r.optionGroups) as MenuItem["optionGroups"],
    dietaryTags: j(r.dietaryTags) as MenuItem["dietaryTags"],
  };
}

// --- menu -------------------------------------------------------------------

export function listCategories(): Category[] {
  return getDb()
    .prepare("SELECT * FROM categories WHERE isActive = 1 ORDER BY sortOrder")
    .all()
    .map(rowToCategory);
}

export function listMenuItems(activeOnly = true): MenuItem[] {
  const where = activeOnly ? "WHERE isAvailable = 1 AND archivedAt IS NULL" : "";
  return getDb()
    .prepare(`SELECT * FROM menu_items ${where} ORDER BY categoryId, sortOrder`)
    .all()
    .map(rowToMenuItem);
}

export function getMenuItem(id: string): MenuItem | undefined {
  const row = getDb().prepare("SELECT * FROM menu_items WHERE id = ?").get(id);
  return row ? rowToMenuItem(row) : undefined;
}

export function listMenuByCategory(): { category: Category; items: MenuItem[] }[] {
  const categories = listCategories();
  const items = listMenuItems();
  const byCat = new Map<string, MenuItem[]>();
  for (const it of items) {
    const arr = byCat.get(it.categoryId) ?? [];
    arr.push(it);
    byCat.set(it.categoryId, arr);
  }
  return categories.map((c) => ({ category: c, items: byCat.get(c.id) ?? [] }));
}

/** Customizer: update a menu item's editable fields. */
export function updateMenuItem(
  id: string,
  patch: Partial<Pick<MenuItem, "name" | "price" | "isAvailable" | "sortOrder" | "description" | "isFeatured">>,
): void {
  const sets: string[] = [];
  const vals: unknown[] = [];
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    sets.push(`${k} = ?`);
    vals.push(v);
  }
  if (sets.length === 0) return;
  vals.push(Date.now(), id);
  getDb().prepare(`UPDATE menu_items SET ${sets.join(", ")}, updatedAt = ? WHERE id = ?`).run(...vals);
}

/** Customizer: reorder items within a category. */
export function reorderItems(orderedIds: string[]): void {
  const stmt = getDb().prepare("UPDATE menu_items SET sortOrder = ? WHERE id = ?");
  const tx = getDb().transaction(() => {
    orderedIds.forEach((id, i) => stmt.run(i, id));
  });
  tx();
}

// --- orders -----------------------------------------------------------------

export function getOrder(id: string): Order | undefined {
  const row = getDb().prepare("SELECT * FROM orders WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!row) return undefined;
  const lines = getDb().prepare("SELECT * FROM order_lines WHERE orderId = ? ORDER BY sortOrder").all(id) as Record<string, unknown>[];
  const payments = getDb().prepare("SELECT * FROM payments WHERE orderId = ?").all(id) as Record<string, unknown>[];
  return {
    ...row,
    lines: lines.map((l) => ({ ...l, options: JSON.parse(l.options as string) })),
    payments,
  } as unknown as Order;
}

export function listOrdersByStatus(status: string): Order[] {
  const rows = getDb().prepare("SELECT * FROM orders WHERE status = ? ORDER BY dueAt").all(status) as Record<string, unknown>[];
  return rows.map((r) => getOrder(r.id as string)!).filter(Boolean);
}

export function insertOrder(order: Order): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO orders (id, orderType, fulfilment, status, channel, tableToken, customerId, customerName, deliveryAddress, fulfilAt, subtotal, tax, total, note, createdBy, createdAt, dueAt)
     VALUES (@id, @orderType, @fulfilment, @status, @channel, @tableToken, @customerId, @customerName, @deliveryAddress, @fulfilAt, @subtotal, @tax, @total, @note, @createdBy, @createdAt, @dueAt)`,
  ).run({
    id: order.id,
    orderType: order.orderType,
    fulfilment: order.fulfilment ?? null,
    status: order.status,
    channel: order.channel,
    tableToken: order.tableToken ?? null,
    customerId: null,
    customerName: order.customerName ?? null,
    deliveryAddress: order.deliveryAddress ?? null,
    fulfilAt: order.fulfilAt ?? null,
    subtotal: order.subtotal,
    tax: order.tax,
    total: order.total,
    note: order.note ?? null,
    createdBy: order.createdBy,
    createdAt: order.createdAt,
    dueAt: order.dueAt,
  });
  const lineStmt = db.prepare(
    `INSERT INTO order_lines (id, orderId, menuItemId, name, unitPrice, quantity, options, note, sortOrder)
     VALUES (@id, @orderId, @menuItemId, @name, @unitPrice, @quantity, @options, @note, @sortOrder)`,
  );
  order.lines.forEach((l, i) =>
    lineStmt.run({
      id: l.id,
      orderId: order.id,
      menuItemId: l.menuItemId,
      name: l.name,
      unitPrice: l.unitPrice,
      quantity: l.quantity,
      options: JSON.stringify(l.options),
      note: l.note ?? null,
      sortOrder: i,
    }),
  );
}

export function updateOrderStatus(id: string, status: OrderStatus): void {
  getDb().prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, id);
}

export type OrderStatus = Order["status"];

// --- ledger -----------------------------------------------------------------

export function appendLedger(event: LedgerEvent): void {
  getDb().prepare(
    `INSERT INTO order_ledger (id, orderId, type, status, tender, amount, note, actor, at, prevHash, hash)
     VALUES (@id, @orderId, @type, @status, @tender, @amount, @note, @actor, @at, @prevHash, @hash)`,
  ).run({
    id: event.id,
    orderId: event.orderId,
    type: event.type,
    status: event.status ?? null,
    tender: event.tender ?? null,
    amount: event.amount ?? null,
    note: event.note ?? null,
    actor: event.actor,
    at: event.at,
    prevHash: event.prevHash,
    hash: event.hash,
  });
}

export function ledgerForOrder(orderId: string): LedgerEvent[] {
  return getDb()
    .prepare("SELECT * FROM order_ledger WHERE orderId = ? ORDER BY at")
    .all(orderId)
    .map((r) => r as unknown as LedgerEvent);
}

export function ledgerHead(orderId: string): string | undefined {
  const row = getDb()
    .prepare("SELECT hash FROM order_ledger WHERE orderId = ? ORDER BY at DESC LIMIT 1")
    .get(orderId) as { hash: string } | undefined;
  return row?.hash;
}

// --- game -------------------------------------------------------------------

export function getGameProfile(id: string): GameProfile | undefined {
  const row = getDb().prepare("SELECT * FROM game_profiles WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!row) return undefined;
  return { ...row, achievements: JSON.parse(row.achievements as string), kind: row.kind as GameProfile["kind"] } as GameProfile;
}

export function upsertGameProfile(p: GameProfile): void {
  getDb().prepare(
    `INSERT INTO game_profiles (id, kind, xp, level, streak, ordersPlaced, achievements, createdAt, updatedAt)
     VALUES (@id, @kind, @xp, @level, @streak, @ordersPlaced, @achievements, @createdAt, @updatedAt)
     ON CONFLICT(id) DO UPDATE SET xp=@xp, level=@level, streak=@streak, ordersPlaced=@ordersPlaced, achievements=@achievements, updatedAt=@updatedAt`,
  ).run({ ...p, achievements: JSON.stringify(p.achievements) } as never);
}

// --- staff ------------------------------------------------------------------

export function listStaff(): StaffMember[] {
  return getDb().prepare("SELECT * FROM staff WHERE isActive = 1").all().map((r) => r as unknown as StaffMember);
}
