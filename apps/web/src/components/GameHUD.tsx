// ============================================================================
// Game HUD — the engagement spine rendered above the menu. Shows level, XP
// bar, streak flame, and achievement badges. Reacts to the game store.
// ============================================================================

import { For, Show } from "solid-js";
import { useGameStore, ACHIEVEMENTS } from "../lib/game-store";
import { useLocale } from "../lib/locale";

export function GameHUD() {
  const game = useGameStore();
  const locale = useLocale();
  const p = game.profile;
  if (!p) return null;

  const xpPct = () => (p!.xp % 100);

  return (
    <div
      class="rounded-2xl p-4 flex items-center gap-4 overflow-hidden relative"
      style={{
        background: "linear-gradient(135deg, var(--color-surface) 0%, var(--color-surface-2) 100%)",
        border: "1px solid var(--color-border)",
      }}
    >
      {/* Level badge */}
      <div
        class="w-14 h-14 rounded-full flex items-center justify-center font-bold text-xl shrink-0"
        style={{ background: "var(--color-accent)", color: "#000" }}
      >
        {p.level}
      </div>

      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 mb-1">
          <span class="text-sm font-semibold" style={{ color: "var(--color-text)" }}>
            {locale.t("game.level")} {p.level}
          </span>
          <Show when={p.streak > 0}>
            <span class="text-xs px-2 py-0.5 rounded-full" style={{ background: "var(--color-accent-2)", color: "#fff" }}>
              🔥 {p.streak} {locale.t("game.streak")}
            </span>
          </Show>
        </div>
        {/* XP bar */}
        <div class="h-2 rounded-full overflow-hidden" style={{ background: "var(--color-surface-2)" }}>
          <div
            class="h-full rounded-full transition-all duration-500"
            style={{ width: `${xpPct()}%`, background: "var(--color-accent)" }}
          />
        </div>
        <span class="text-[10px] mt-0.5 block" style={{ color: "var(--color-text-dim)" }}>
          {locale.t("game.xp")}: {xpPct()}/100
        </span>
      </div>

      {/* Achievement badges */}
      <div class="flex gap-1">
        <For each={ACHIEVEMENTS.filter((a) => p.achievements.includes(a.id))}>
          {(a) => (
            <div
              class="w-9 h-9 rounded-full flex items-center justify-center text-lg"
              style={{ background: "var(--color-surface-2)", border: "1px solid var(--color-accent)" }}
              title={a.name}
            >
              {a.icon}
            </div>
          )}
        </For>
      </div>
    </div>
  );
}
