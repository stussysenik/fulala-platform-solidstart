// ============================================================================
// Order lifecycle — pure validation. One lifecycle, typed. Illegal transitions throw.
// ============================================================================

import type { Order, OrderStatus, OrderType } from "./types.ts";

/**
 * The single order lifecycle. Every order type walks these states and may skip
 * one (e.g. dine_in skips "ready"→"collected", retail skips "preparing"),
 * never invent one. A transition not in this map throws.
 */
const LIFECYCLE: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["served", "collected", "cancelled"],
  served: [], // dine_in terminal
  collected: [], // retail / takeaway terminal
  cancelled: [], // terminal
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return false;
  return LIFECYCLE[from].includes(to);
}

export function assertTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransition(from, to)) {
    throw new Error(`Illegal order transition: ${from} → ${to}`);
  }
}

export function isTerminal(status: OrderStatus): boolean {
  return LIFECYCLE[status].length === 0;
}

/**
 * dueAt — the board sort key. dine_in is due now; preorder at its slot;
 * delivery at slot minus travel; retail at collection.
 */
export function computeDueAt(order: Pick<Order, "orderType" | "fulfilAt" | "createdAt">): number {
  const TRAVEL_MIN = 25; // delivery travel buffer
  switch (order.orderType) {
    case "dine_in":
      return order.createdAt;
    case "preorder":
      return order.fulfilAt ?? order.createdAt;
    case "delivery":
      return (order.fulfilAt ?? order.createdAt) - TRAVEL_MIN * 60_000;
    case "retail":
      return order.fulfilAt ?? order.createdAt + 10 * 60_000;
  }
}

/** A paid order is paid — tender-agnostic. */
export function isPaid(order: Pick<Order, "payments" | "total">): boolean {
  const captured = order.payments
    .filter((p) => p.status === "captured")
    .reduce((sum, p) => sum + p.amount, 0);
  return captured >= order.total;
}

export const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  dine_in: "Dine in",
  preorder: "Preorder",
  delivery: "Delivery",
  retail: "Retail",
};
