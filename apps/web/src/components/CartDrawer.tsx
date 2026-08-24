// ============================================================================
// Cart drawer — slides up from the bottom. Review lines, adjust qty, place
// order. Placement triggers the game layer (XP award).
// ============================================================================

import { For, Show, createSignal } from "solid-js";
import { useCart } from "../lib/cart";
import { useGameStore } from "../lib/game-store";
import { useLocale } from "../lib/locale";
import { placeOrder } from "../lib/server";

export function CartDrawer(props: { open: boolean; onClose: () => void }) {
  const cart = useCart();
  const game = useGameStore();
  const locale = useLocale();
  const [placing, setPlacing] = createSignal(false);
  const [done, setDone] = createSignal(false);

  async function checkout() {
    if (cart.count() === 0) return;
    setPlacing(true);
    try {
      const categories = new Set(cart.lines().map((l) => l.menuItemId));
      const result = await placeOrder({
        orderType: "dine_in",
        lines: cart.lines().map((l) => ({ menuItemId: l.menuItemId, quantity: l.quantity, options: l.options })),
      });
      game.awardOrder(cart.lines().length, result.total, categories.size);
      cart.clear();
      setDone(true);
      setTimeout(() => {
        setDone(false);
        props.onClose();
      }, 1500);
    } finally {
      setPlacing(false);
    }
  }

  return (
    <Show when={props.open}>
      <div class="fixed inset-0 z-50 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.5)" }} onClick={props.onClose}>
        <div
          class="w-full max-w-lg rounded-t-2xl p-6 max-h-[80vh] overflow-y-auto"
          style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", "border-bottom": "none" }}
          onClick={(e) => e.stopPropagation()}
        >
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-serif text-2xl font-bold m-0" style={{ color: "var(--color-text)" }}>
              {locale.t("cart.title")}
            </h2>
            <button class="border-none bg-transparent text-xl cursor-pointer" style={{ color: "var(--color-text-dim)" }} onClick={props.onClose}>✕</button>
          </div>

          <Show when={done()} fallback={
            <Show when={cart.count() > 0} fallback={
              <p class="text-sm" style={{ color: "var(--color-text-dim)" }}>{locale.t("cart.empty")}</p>
            }>
              <div class="flex flex-col gap-3">
                <For each={cart.lines()}>
                  {(line) => (
                    <div class="flex items-center gap-3 p-3 rounded-xl" style={{ background: "var(--color-surface-2)" }}>
                      <span class="text-xl">{line.signatureEmoji ?? "🍽️"}</span>
                      <div class="flex-1 min-w-0">
                        <div class="text-sm font-semibold truncate" style={{ color: "var(--color-text)" }}>{line.name}</div>
                        <div class="text-xs" style={{ color: "var(--color-text-dim)" }}>{locale.money(line.unitPrice)}</div>
                      </div>
                      <div class="flex items-center gap-2">
                        <button
                          class="w-7 h-7 rounded-full border-none cursor-pointer flex items-center justify-center"
                          style={{ background: "var(--color-border)", color: "var(--color-text)" }}
                          onClick={() => cart.setQuantity(line.id, line.quantity - 1)}
                        >−</button>
                        <span class="text-sm font-mono w-4 text-center" style={{ color: "var(--color-text)" }}>{line.quantity}</span>
                        <button
                          class="w-7 h-7 rounded-full border-none cursor-pointer flex items-center justify-center"
                          style={{ background: "var(--color-accent)", color: "#000" }}
                          onClick={() => cart.setQuantity(line.id, line.quantity + 1)}
                        >+</button>
                      </div>
                    </div>
                  )}
                </For>
              </div>

              <div class="mt-4 pt-4 border-t" style={{ "border-color": "var(--color-border)" }}>
                <div class="flex justify-between text-sm mb-1" style={{ color: "var(--color-text-dim)" }}>
                  <span>{locale.t("cart.total")}</span>
                  <span class="font-mono" style={{ color: "var(--color-text)" }}>{locale.money(cart.subtotal())}</span>
                </div>
                <button
                  class="w-full mt-3 py-3 rounded-xl border-none cursor-pointer font-semibold text-base disabled:opacity-50"
                  style={{ background: "var(--color-accent)", color: "#000" }}
                  disabled={placing()}
                  onClick={checkout}
                >
                  {placing() ? "…" : locale.t("cart.checkout")}
                </button>
              </div>
            </Show>
          }>
            <div class="text-center py-8 animate-pop">
              <div class="text-5xl mb-3">🎉</div>
              <div class="font-serif text-xl font-bold" style={{ color: "var(--color-success)" }}>Order placed!</div>
              <p class="text-sm mt-1" style={{ color: "var(--color-text-dim)" }}>+{10 + Math.min(cart.count(), 5) * 2} XP earned</p>
            </div>
          </Show>
        </div>
      </div>
    </Show>
  );
}
