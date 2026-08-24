// ============================================================================
// Server-authoritative pricing. The client sends item ids + quantities only;
// every price, tax, and total is computed here. A client-supplied amount is
// never trusted or stored.
// ============================================================================

import type { OrderLine, Order, PriceTier } from "./types.ts";

export const TAX_RATE = 0.15; // 15% — configurable per jurisdiction

export function tierPrice(tiers: PriceTier[], quantity: number): number {
  // pick the best (lowest per-unit) tier the quantity qualifies for
  const eligible = tiers.filter((t) => {
    const n = Number(t.quantity);
    return !Number.isNaN(n) && quantity >= n;
  });
  if (eligible.length === 0) return tiers[0]?.price ?? 0;
  return eligible.reduce((best, t) => (t.price < best ? t.price : best), eligible[0]!.price);
}

/** Compute a line's unit price from the menu item's tiers or base price. */
export function lineUnitPrice(
  item: { price: number; priceTiers?: PriceTier[] },
  quantity: number,
): number {
  if (item.priceTiers && item.priceTiers.length > 0) {
    return tierPrice(item.priceTiers, quantity);
  }
  return item.price;
}

/** Server-computed line total. */
export function lineTotal(line: OrderLine): number {
  return line.unitPrice * line.quantity;
}

export interface Totals {
  subtotal: number;
  tax: number;
  total: number;
}

/** Server-computed order totals. The only source of truth for money. */
export function computeTotals(lines: OrderLine[]): Totals {
  const subtotal = lines.reduce((sum, l) => sum + lineTotal(l), 0);
  const tax = Math.round(subtotal * TAX_RATE);
  return { subtotal, tax, total: subtotal + tax };
}

/** Reconcile: a payment is reconciled against a tender or it did not happen. */
export function reconcilePayment(order: Order, amount: number, tenderAmount: number): boolean {
  return amount === order.total && tenderAmount === amount;
}
