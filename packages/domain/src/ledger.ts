// ============================================================================
// Hash-chained ledger. Every order transition is appended; state is the fold of
// the ledger. History is a read, never a second table.
//
// Note: crypto.subtle is available in Node 23+ global scope, so this module
// stays dependency-free and works in both server and browser contexts.
// ============================================================================

import type { LedgerEvent, LedgerEventType, OrderStatus, Role, Tender } from "./types.ts";

export interface LedgerEntryInput {
  orderId: string;
  type: LedgerEventType;
  status?: OrderStatus;
  tender?: Tender;
  amount?: number;
  note?: string;
  actor: Role;
  at: number;
  prevHash: string;
}

async function sha256(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Build the canonical, hash-stable string for an event. */
export function canonicalize(input: LedgerEntryInput): string {
  return JSON.stringify({
    orderId: input.orderId,
    type: input.type,
    status: input.status ?? null,
    tender: input.tender ?? null,
    amount: input.amount ?? null,
    note: input.note ?? null,
    actor: input.actor,
    at: input.at,
    prevHash: input.prevHash,
  });
}

/** Append a new ledger event, computing its hash from prevHash + canonical body. */
export async function appendEvent(input: LedgerEntryInput): Promise<LedgerEvent> {
  const body = canonicalize(input);
  const hash = await sha256(input.prevHash + body);
  return { id: hash.slice(0, 16), ...input, hash };
}

export const GENESIS_HASH =
  "0000000000000000000000000000000000000000000000000000000000000000";

/** Verify a chain's integrity — every hash links to its predecessor. */
export async function verifyChain(events: LedgerEvent[]): Promise<boolean> {
  let prev = GENESIS_HASH;
  for (const e of events) {
    if (e.prevHash !== prev) return false;
    const expected = await sha256(prev + canonicalize({ ...e, prevHash: prev }));
    if (e.hash !== expected) return false;
    prev = e.hash;
  }
  return true;
}

/** Fold the ledger into the current order status. */
export function foldStatus(events: LedgerEvent[]): OrderStatus | undefined {
  return events.find((e) => e.type === "status_changed")?.status;
}
