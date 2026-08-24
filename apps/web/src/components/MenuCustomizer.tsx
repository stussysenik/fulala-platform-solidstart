// ============================================================================
// Menu customizer — the expanded feature beyond the 1:1 rebuild. A drag-and-drop
// menu builder: reorder categories/items, toggle availability, edit pricing,
// all with a live preview. The admin's design surface for the menu itself.
// ============================================================================

import { For, Show, createSignal, onMount, type JSX } from "solid-js";
import { useLocale } from "../lib/locale";
import { listMenuByCategory } from "@fulala/db";
import type { Category, MenuItem } from "@fulala/domain";
import { saveMenuItem, setItemAvailable, reorderMenu } from "../lib/server";

export function MenuCustomizer(props: { open: boolean; onClose: () => void }) {
  const locale = useLocale();
  const [groups, setGroups] = createSignal<{ category: Category; items: MenuItem[] }[]>([]);
  const [selectedItem, setSelectedItem] = createSignal<MenuItem | null>(null);
  const [editPrice, setEditPrice] = createSignal(0);
  const [editName, setEditName] = createSignal("");
  const [dragId, setDragId] = createSignal<string | null>(null);
  const [saved, setSaved] = createSignal(false);

  onMount(async () => {
    if (props.open) await load();
  });

  async function load() {
    const data = await listMenuByCategory();
    setGroups(data as { category: Category; items: MenuItem[] }[]);
  }

  function openEdit(item: MenuItem) {
    setSelectedItem(item);
    setEditPrice(item.price);
    setEditName(item.name);
  }

  async function saveItem() {
    const item = selectedItem();
    if (!item) return;
    await saveMenuItem(item.id, editName(), editPrice());
    setSaved(true);
    setTimeout(() => setSaved(false), 1200);
    await load();
    setSelectedItem(null);
  }

  async function toggleAvailable(item: MenuItem) {
    await setItemAvailable(item.id, !item.isAvailable);
    await load();
  }

  function onDragStart(id: string) {
    setDragId(id);
  }

  async function onDrop(targetId: string) {
    const src = dragId();
    if (!src || src === targetId) return;
    // find + swap within its category group
    setGroups((prev) =>
      prev.map((g) => {
        const ids = g.items.map((i) => i.id);
        const from = ids.indexOf(src);
        const to = ids.indexOf(targetId);
        if (from === -1 || to === -1) return g;
        const next = [...ids];
        next.splice(to, 0, next.splice(from, 1)[0]!);
        return { ...g, items: next.map((id) => g.items.find((i) => i.id === id)!) };
      }),
    );
    setDragId(null);
    // persist order
    const allIds = groups().flatMap((g) => g.items.map((i) => i.id));
    await reorderMenu(allIds);
  }

  return (
    <Show when={props.open}>
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.6)" }} onClick={props.onClose}>
        <div
          class="w-full max-w-2xl rounded-2xl p-6 max-h-[85vh] overflow-y-auto"
          style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}
          onClick={(e) => e.stopPropagation()}
        >
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="font-serif text-2xl font-bold m-0" style={{ color: "var(--color-text)" }}>Menu Customizer</h2>
              <p class="text-xs mt-1" style={{ color: "var(--color-text-dim)" }}>{locale.t("customizer.hint")}</p>
            </div>
            <button class="border-none bg-transparent text-xl cursor-pointer" style={{ color: "var(--color-text-dim)" }} onClick={props.onClose}>✕</button>
          </div>

          <div class="flex flex-col gap-4">
            <For each={groups()}>
              {(group) => (
                <div>
                  <h3 class="text-sm font-semibold mb-2 uppercase tracking-wide" style={{ color: "var(--color-accent)" }}>
                    {group.category.displayName}
                  </h3>
                  <div class="flex flex-col gap-1.5">
                    <For each={group.items}>
                      {(item) => (
                        <div
                          draggable
                          onDragStart={() => onDragStart(item.id)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => onDrop(item.id)}
                          class="flex items-center gap-3 p-2.5 rounded-xl cursor-grab active:cursor-grabbing transition-opacity"
                          style={{
                            background: "var(--color-surface-2)",
                            opacity: item.isAvailable ? 1 : 0.45,
                            outline: dragId() === item.id ? "2px solid var(--color-accent)" : "none",
                          }}
                        >
                          <span class="text-lg">{item.signatureEmoji ?? "🍽️"}</span>
                          <div class="flex-1 min-w-0">
                            <div class="text-sm font-semibold truncate" style={{ color: "var(--color-text)" }}>{item.name}</div>
                            <div class="text-xs" style={{ color: "var(--color-text-dim)" }}>{locale.money(item.price)}</div>
                          </div>
                          <button
                            class="px-2 py-1 rounded text-xs border-none cursor-pointer"
                            style={{ background: "var(--color-border)", color: "var(--color-text-dim)" }}
                            onClick={() => openEdit(item)}
                          >Edit</button>
                          <button
                            class="px-2 py-1 rounded text-xs border-none cursor-pointer"
                            style={{ background: item.isAvailable ? "var(--color-success)" : "var(--color-accent-2)", color: "#fff" }}
                            onClick={() => toggleAvailable(item)}
                          >{item.isAvailable ? "On" : "Off"}</button>
                        </div>
                      )}
                    </For>
                  </div>
                </div>
              )}
            </For>
          </div>

          {/* Edit modal */}
          <Show when={selectedItem()}>
            <div class="fixed inset-0 z-[60] flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.5)" }} onClick={() => setSelectedItem(null)}>
              <div class="w-full max-w-sm rounded-2xl p-5" style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }} onClick={(e) => e.stopPropagation()}>
                <h3 class="font-serif text-lg font-bold mb-4" style={{ color: "var(--color-text)" }}>Edit item</h3>
                <label class="text-xs block mb-1" style={{ color: "var(--color-text-dim)" }}>Name</label>
                <input
                  class="w-full px-3 py-2 rounded-lg border text-sm mb-3"
                  style={{ background: "var(--color-surface-2)", "border-color": "var(--color-border)", color: "var(--color-text)" }}
                  value={editName()}
                  onInput={(e) => setEditName(e.currentTarget.value)}
                />
                <label class="text-xs block mb-1" style={{ color: "var(--color-text-dim)" }}>Price (CZK)</label>
                <input
                  type="number"
                  class="w-full px-3 py-2 rounded-lg border text-sm mb-4"
                  style={{ background: "var(--color-surface-2)", "border-color": "var(--color-border)", color: "var(--color-text)" }}
                  value={editPrice()}
                  onInput={(e) => setEditPrice(Number(e.currentTarget.value))}
                />
                <div class="flex gap-2">
                  <button class="flex-1 py-2 rounded-lg border-none cursor-pointer font-semibold" style={{ background: "var(--color-accent)", color: "#000" }} onClick={saveItem}>
                    {saved() ? "✓ Saved" : locale.t("common.save")}
                  </button>
                  <button class="flex-1 py-2 rounded-lg border cursor-pointer" style={{ "border-color": "var(--color-border)", background: "transparent", color: "var(--color-text-dim)" }} onClick={() => setSelectedItem(null)}>
                    {locale.t("common.cancel")}
                  </button>
                </div>
              </div>
            </div>
          </Show>
        </div>
      </div>
    </Show>
  );
}
