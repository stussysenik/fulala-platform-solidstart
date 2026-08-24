// ============================================================================
// Guest menu — the revenue showcase surface, rebuilt game-driven.
// Categories + items render from a server snapshot; every add-to-cart fires
// the game layer (XP, streaks, achievements) with animated feedback.
// ============================================================================

import { For, Show, createSignal, onMount, type JSX } from "solid-js";
import { useCart } from "../lib/cart";
import { useGameStore } from "../lib/game-store";
import { useLocale } from "../lib/locale";
import { getMenuData } from "../lib/server";
import type { Category, MenuItem } from "@fulala/domain";
import { GameHUD } from "../components/GameHUD";
import { CartDrawer } from "../components/CartDrawer";
import { MenuCustomizer } from "../components/MenuCustomizer";

export default function MenuPage() {
  const locale = useLocale();
  const cart = useCart();
  const game = useGameStore();
  const [menu, setMenu] = createSignal<{ category: Category; items: MenuItem[] }[]>([]);
  const [activeCat, setActiveCat] = createSignal<string | null>(null);
  const [customizerOpen, setCustomizerOpen] = createSignal(false);
  const [cartOpen, setCartOpen] = createSignal(false);

  onMount(async () => {
    const data = await getMenuData();
    setMenu(data as { category: Category; items: MenuItem[] }[]);
    setActiveCat((data as { category: Category; items: MenuItem[] }[])[0]?.category.id ?? null);
  });

  return (
    <div class="max-w-6xl mx-auto px-4 py-6">
      {/* Game HUD — the engagement spine */}
      <GameHUD />

      <div class="flex items-end justify-between mt-6 mb-4">
        <div>
          <h1 class="font-serif text-4xl font-bold m-0" style={{ color: "var(--color-text)" }}>
            {locale.t("menu.title")}
          </h1>
          <p class="text-sm mt-1" style={{ color: "var(--color-text-dim)" }}>
            {locale.t("menu.empty", "Order from the kitchen")}
          </p>
        </div>
      </div>

      {/* Category tabs */}
      <div class="flex gap-2 overflow-x-auto pb-3 mb-4 border-b" style={{ "border-color": "var(--color-border)" }}>
        <For each={menu()}>
          {(group) => (
            <button
              class="px-4 py-2 rounded-full text-sm whitespace-nowrap border-none cursor-pointer transition-all"
              style={{
                background: activeCat() === group.category.id ? "var(--color-accent)" : "var(--color-surface-2)",
                color: activeCat() === group.category.id ? "#000" : "var(--color-text-dim)",
              }}
              onClick={() => setActiveCat(group.category.id)}
            >
              {group.category.displayName}
            </button>
          )}
        </For>
      </div>

      {/* Menu grid */}
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <For each={menu().find((g) => g.category.id === activeCat())?.items ?? []}>
          {(item) => <MenuItemCard item={item} />}
        </For>
      </div>

      {/* Floating cart button */}
      <Show when={cart.count() > 0}>
        <div class="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-pop">
          <button
            class="px-6 py-3 rounded-full border-none cursor-pointer font-semibold text-base flex items-center gap-3 shadow-lg"
            style={{ background: "var(--color-accent)", color: "#000", "box-shadow": "var(--shadow-glow)" }}
            onClick={() => setCartOpen(true)}
          >
            <span class="text-lg">🛒</span>
            <span>{cart.count()}</span>
            <span style={{ opacity: 0.7 }}>·</span>
            <span>{locale.money(cart.subtotal())}</span>
          </button>
        </div>
      </Show>

      <CartDrawer open={cartOpen()} onClose={() => setCartOpen(false)} />
      <MenuCustomizer open={customizerOpen()} onClose={() => setCustomizerOpen(false)} />
    </div>
  );
}

function MenuItemCard(props: { item: MenuItem }): JSX.Element {
  const locale = useLocale();
  const cart = useCart();
  const [pop, setPop] = createSignal(false);

  function handleAdd() {
    cart.add({ id: props.item.id, name: props.item.name, price: props.item.price, signatureEmoji: props.item.signatureEmoji });
    setPop(true);
    setTimeout(() => setPop(false), 350);
  }

  return (
    <div
      class="rounded-2xl p-4 flex gap-4 transition-all hover:translate-y-[-2px]"
      style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}
    >
      <div
        class="w-20 h-20 rounded-xl flex items-center justify-center text-3xl shrink-0"
        style={{ background: "var(--color-surface-2)" }}
      >
        {props.item.signatureEmoji ?? "🍽️"}
      </div>
      <div class="flex-1 min-w-0">
        <div class="flex items-start justify-between gap-2">
          <div>
            <div class="flex items-center gap-2">
              <span class="font-semibold" style={{ color: "var(--color-text)" }}>{props.item.name}</span>
              <Show when={props.item.isFeatured}>
                <span class="text-xs px-1.5 py-0.5 rounded-full" style={{ background: "var(--color-accent)", color: "#000" }}>★</span>
              </Show>
            </div>
            <Show when={props.item.nameLocal}>
              <span class="text-xs" style={{ color: "var(--color-text-dim)" }}>{props.item.nameLocal}</span>
            </Show>
          </div>
          <span class="font-mono font-semibold shrink-0" style={{ color: "var(--color-accent)" }}>
            {locale.money(props.item.price)}
          </span>
        </div>
        <Show when={props.item.description}>
          <p class="text-xs mt-1 line-clamp-2" style={{ color: "var(--color-text-dim)" }}>{props.item.description}</p>
        </Show>
        <div class="flex items-center gap-1.5 mt-2">
          <For each={props.item.dietaryTags ?? []}>
            {(tag) => (
              <span class="text-[10px] px-1.5 py-0.5 rounded" style={{ background: "var(--color-surface-2)", color: "var(--color-text-dim)" }}>
                {tag}
              </span>
            )}
          </For>
        </div>
        <div class="mt-3 flex justify-end">
          <button
            class="px-4 py-1.5 rounded-full border-none cursor-pointer text-sm font-semibold transition-transform"
            style={{
              background: pop() ? "var(--color-success)" : "var(--color-accent)",
              color: "#000",
              transform: pop() ? "scale(1.1)" : "scale(1)",
            }}
            onClick={handleAdd}
          >
            + {locale.t("menu.addToCart")}
          </button>
        </div>
      </div>
    </div>
  );
}
