// ============================================================================
// Cart store — client-side order draft. Lines hold menuItemId + options only;
// the server computes every price (server-authoritative pricing law).
// ============================================================================

import { createContext, useContext, createSignal, type JSX } from "solid-js";
import type { OrderLine, OrderLineOption } from "@fulala/domain";

export interface CartLine {
  id: string;
  menuItemId: string;
  name: string;
  unitPrice: number; // refreshed from server snapshot
  quantity: number;
  options: OrderLineOption[];
  signatureEmoji?: string;
}

interface CartCtx {
  lines: () => CartLine[];
  count: () => number;
  subtotal: () => number;
  add: (item: { id: string; name: string; price: number; signatureEmoji?: string }, options?: OrderLineOption[]) => void;
  remove: (id: string) => void;
  setQuantity: (id: string, q: number) => void;
  clear: () => void;
}

const CartContext = createContext<CartCtx>();

export function CartProvider(props: { children: JSX.Element }) {
  const [lines, setLines] = createSignal<CartLine[]>([]);

  function add(item: { id: string; name: string; price: number; signatureEmoji?: string }, options: OrderLineOption[] = []) {
    setLines((prev) => {
      const existing = prev.find((l) => l.menuItemId === item.id && JSON.stringify(l.options) === JSON.stringify(options));
      if (existing) {
        return prev.map((l) => (l.id === existing.id ? { ...l, quantity: l.quantity + 1 } : l));
      }
      return [...prev, { id: crypto.randomUUID(), menuItemId: item.id, name: item.name, unitPrice: item.price, quantity: 1, options, signatureEmoji: item.signatureEmoji }];
    });
  }

  function remove(id: string) {
    setLines((prev) => prev.filter((l) => l.id !== id));
  }

  function setQuantity(id: string, q: number) {
    if (q <= 0) {
      remove(id);
      return;
    }
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, quantity: q } : l)));
  }

  function clear() {
    setLines([]);
  }

  const count = () => lines().reduce((s, l) => s + l.quantity, 0);
  const subtotal = () => lines().reduce((s, l) => s + l.unitPrice * l.quantity, 0);

  const ctx: CartCtx = { lines, count, subtotal, add, remove, setQuantity, clear };
  return <CartContext.Provider value={ctx}>{props.children}</CartContext.Provider>;
}

export function useCart(): CartCtx {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
