// ============================================================================
// Server functions — the only place an order is priced, persisted, and ledgered.
// Client sends item ids + quantities only; the server computes every price.
//
// SolidStart 1.x: the "use server" directive marks every export as a server
// function, callable directly from client code (the vinxi server-functions
// plugin wires the RPC).
// ============================================================================

"use server";

import {
  listMenuByCategory,
  getMenuItem,
  insertOrder,
  updateOrderStatus,
  appendLedger,
  ledgerHead,
  upsertGameProfile,
  getGameProfile,
  listOrdersByStatus,
} from "@fulala/db";
// Analytics (duckdb) is imported lazily — the operational path (ordering)
// must not depend on the analytical engine being available.
import {
  computeTotals,
  lineUnitPrice,
  assertTransition,
  appendEvent,
  GENESIS_HASH,
  type Order,
  type OrderLine,
} from "@fulala/domain";

export interface PlaceOrderInput {
  orderType: Order["orderType"];
  lines: { menuItemId: string; quantity: number; options: { groupKey: string; value: string }[] }[];
  customerName?: string;
  tableToken?: string;
}

/** Server-authoritative order placement. */
export async function placeOrder(input: PlaceOrderInput): Promise<{ orderId: string; total: number }> {
  const now = Date.now();

  // 1. Resolve every line's price from the live menu (never trust client).
  const orderLines: OrderLine[] = input.lines.map((l) => {
    const item = getMenuItem(l.menuItemId);
    if (!item) throw new Error(`Unknown item: ${l.menuItemId}`);
    if (!item.isAvailable || item.archivedAt) throw new Error(`Item unavailable: ${item.name}`);
    const unitPrice = lineUnitPrice(item, l.quantity);
    return {
      id: crypto.randomUUID(),
      menuItemId: item.id,
      name: item.name,
      unitPrice,
      quantity: l.quantity,
      options: l.options,
    };
  });

  const totals = computeTotals(orderLines);
  const dueAt = now;

  const order: Order = {
    id: crypto.randomUUID(),
    orderType: input.orderType,
    status: "pending",
    channel: "main",
    tableToken: input.tableToken,
    customerName: input.customerName,
    lines: orderLines,
    payments: [],
    ...totals,
    createdBy: "waiter",
    createdAt: now,
    dueAt,
  };

  // 2. Persist order.
  insertOrder(order);

  // 3. Append genesis ledger event (hash-chained).
  const head = ledgerHead(order.id) ?? GENESIS_HASH;
  const ev = await appendEvent({
    orderId: order.id,
    type: "order_created",
    actor: "waiter",
    at: now,
    prevHash: head,
  });
  appendLedger(ev);

  // 4. Auto-confirm + ledger the transition.
  assertTransition(order.status, "confirmed");
  updateOrderStatus(order.id, "confirmed");
  const head2 = ledgerHead(order.id)!;
  appendLedger(
    await appendEvent({
      orderId: order.id,
      type: "status_changed",
      status: "confirmed",
      actor: "waiter",
      at: now + 1,
      prevHash: head2,
    }),
  );

  // 5. Award game XP (create-if-missing so orders alone build a profile).
  const existing = getGameProfile("guest_anon");
  const xp = 10 + Math.min(orderLines.length, 5) * 2;
  upsertGameProfile({
    id: "guest_anon",
    kind: "guest",
    xp: (existing?.xp ?? 0) + xp,
    level: Math.floor(((existing?.xp ?? 0) + xp) / 100) + 1,
    streak: (existing?.streak ?? 0) + 1,
    ordersPlaced: (existing?.ordersPlaced ?? 0) + 1,
    achievements: existing?.achievements ?? [],
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  });

  return { orderId: order.id, total: totals.total };
}

/** Menu data for the guest surface — server snapshot. */
export async function getMenuData() {
  return listMenuByCategory();
}

/** Customizer: save an item's editable fields. */
export async function saveMenuItem(id: string, name: string, price: number) {
  updateMenuItem(id, { name, price });
}

/** Customizer: toggle an item's availability. */
export async function setItemAvailable(id: string, isAvailable: boolean) {
  updateMenuItem(id, { isAvailable });
}

/** Customizer: persist a full reorder. */
export async function reorderMenu(orderedIds: string[]) {
  reorderItems(orderedIds);
}

/** Analytics: popular items. */
export async function getPopularItems() {
  const { popularItems } = await import("@fulala/analytics");
  return popularItems();
}

/** Analytics: ledger integrity stats. */
export async function getLedgerStats() {
  const { ledgerStats } = await import("@fulala/analytics");
  return ledgerStats();
}

/** Orders: list by status. */
export async function getOrdersByStatus(status: string) {
  return listOrdersByStatus(status);
}
