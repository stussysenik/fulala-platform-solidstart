// ============================================================================
// Command center (/admin) — the staff surface. Dense, role-gated, live.
// Shell that ties together the tools: menu, orders, analytics, customizer.
// ============================================================================

import { For, Show, createSignal, onMount } from "solid-js";
import { A } from "@solidjs/router";
import { useLocale } from "../../lib/locale";
import { MenuCustomizer } from "../../components/MenuCustomizer";
import { getPopularItems, getLedgerStats, getOrdersByStatus } from "../../lib/server";
import type { Order } from "@fulala/domain";

type Tab = "orders" | "analytics" | "customizer";

export default function AdminPage() {
  const locale = useLocale();
  const [tab, setTab] = createSignal<Tab>("orders");
  const [orders, setOrders] = createSignal<Order[]>([]);

  onMount(async () => {
    const data = await getOrdersByStatus("confirmed");
    setOrders(data as Order[]);
  });

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "orders", label: locale.t("admin.orders"), icon: "📋" },
    { id: "analytics", label: locale.t("admin.analytics"), icon: "📊" },
    { id: "customizer", label: locale.t("admin.customizer"), icon: "🎨" },
  ];

  return (
    <div class="max-w-6xl mx-auto px-4 py-6">
      <h1 class="font-serif text-3xl font-bold m-0 mb-1" style={{ color: "var(--color-text)" }}>
        {locale.t("admin.title")}
      </h1>
      <p class="text-sm mb-6" style={{ color: "var(--color-text-dim)" }}>
        Fulala command center — local-first, self-hosted.
      </p>

      <div class="flex gap-2 mb-6 border-b pb-3" style={{ "border-color": "var(--color-border)" }}>
        <For each={tabs}>
          {(t) => (
            <button
              class="px-4 py-2 rounded-lg border-none cursor-pointer text-sm flex items-center gap-2"
              style={{
                background: tab() === t.id ? "var(--color-accent)" : "var(--color-surface-2)",
                color: tab() === t.id ? "#000" : "var(--color-text-dim)",
              }}
              onClick={() => setTab(t.id)}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          )}
        </For>
      </div>

      <Show when={tab() === "orders"}>
        <OrdersBoard orders={orders()} />
      </Show>
      <Show when={tab() === "analytics"}>
        <AnalyticsPanel />
      </Show>
      <Show when={tab() === "customizer"}>
        <AdminCustomizer />
      </Show>
    </div>
  );
}

function OrdersBoard(props: { orders: Order[] }) {
  const locale = useLocale();
  return (
    <div class="flex flex-col gap-3">
      <Show when={props.orders.length === 0} fallback={
        <For each={props.orders}>
          {(o) => (
            <div class="rounded-xl p-4 flex items-center gap-4" style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}>
              <div class="font-mono text-xs px-2 py-1 rounded" style={{ background: "var(--color-surface-2)", color: "var(--color-accent)" }}>
                {o.orderType}
              </div>
              <div class="flex-1 min-w-0">
                <div class="text-sm font-semibold" style={{ color: "var(--color-text)" }}>{o.customerName ?? "Guest"}</div>
                <div class="text-xs" style={{ color: "var(--color-text-dim)" }}>{o.lines.length} items · {o.status}</div>
              </div>
              <div class="font-mono font-semibold" style={{ color: "var(--color-accent)" }}>{locale.money(o.total)}</div>
            </div>
          )}
        </For>
      }>
        <div class="text-center py-12 rounded-xl" style={{ background: "var(--color-surface)" }}>
          <div class="text-4xl mb-2">📋</div>
          <p class="text-sm" style={{ color: "var(--color-text-dim)" }}>No confirmed orders yet. Place one from the menu!</p>
          <a href="/" class="inline-block mt-3 text-sm px-4 py-2 rounded-full" style={{ background: "var(--color-accent)", color: "#000", "text-decoration": "none" }}>← Back to menu</a>
        </div>
      </Show>
    </div>
  );
}

function AnalyticsPanel() {
  const locale = useLocale();
  const [popular, setPopular] = createSignal<{ menuItemId: string; name: string; unitsSold: number; revenue: number }[]>([]);
  const [stats, setStats] = createSignal({ totalOrders: 0, totalEvents: 0, avgChainLength: 0 });

  onMount(async () => {
    const popular = await getPopularItems();
    const ledger = await getLedgerStats();
    setPopular(popular);
    setStats(ledger);
  });

  return (
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="rounded-xl p-4" style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}>
        <h3 class="text-sm font-semibold mb-3" style={{ color: "var(--color-text)" }}>Popular items</h3>
        <For each={popular()}>
          {(item) => (
            <div class="flex items-center justify-between py-1.5 text-sm" style={{ color: "var(--color-text-dim)" }}>
              <span>{item.name}</span>
              <span class="font-mono" style={{ color: "var(--color-accent)" }}>{item.unitsSold}×</span>
            </div>
          )}
        </For>
        <Show when={popular().length === 0}>
          <p class="text-xs" style={{ color: "var(--color-text-dim)" }}>No sales data yet.</p>
        </Show>
      </div>
      <div class="rounded-xl p-4" style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}>
        <h3 class="text-sm font-semibold mb-3" style={{ color: "var(--color-text)" }}>Ledger integrity</h3>
        <div class="flex flex-col gap-2 text-sm" style={{ color: "var(--color-text-dim)" }}>
          <div class="flex justify-between"><span>Orders</span><span class="font-mono" style={{ color: "var(--color-text)" }}>{stats().totalOrders}</span></div>
          <div class="flex justify-between"><span>Ledger events</span><span class="font-mono" style={{ color: "var(--color-text)" }}>{stats().totalEvents}</span></div>
          <div class="flex justify-between"><span>Avg chain length</span><span class="font-mono" style={{ color: "var(--color-text)" }}>{stats().avgChainLength.toFixed(1)}</span></div>
        </div>
      </div>
    </div>
  );
}

function AdminCustomizer() {
  // Reuse the customizer component in admin context.
  const [open, setOpen] = createSignal(true);
  return <MenuCustomizer open={open()} onClose={() => setOpen(false)} />;
}
