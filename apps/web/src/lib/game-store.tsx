// ============================================================================
// Game store — the game-driven architecture's client spine. Holds the guest's
// profile (XP/level/streak/achievements) in a signal, hydrated from the server,
// and surfaces level-up / achievement toasts.
// ============================================================================

import { createContext, useContext, createSignal, createEffect, type JSX } from "solid-js";
import { createStore } from "solid-js/store";
import type { GameProfile, Achievement } from "@fulala/domain";
import { ACHIEVEMENTS, levelForXp, xpForOrder, evaluateAchievements } from "@fulala/domain";

interface Toast {
  id: number;
  kind: "level_up" | "achievement";
  title: string;
  icon: string;
}

interface GameCtx {
  profile: GameProfile | null;
  toasts: Toast[];
  awardOrder: (lineCount: number, spendTotal: number, categoriesTried: number) => void;
  dismissToast: (id: number) => void;
}

const GameContext = createContext<GameCtx>();

export function GameStoreProvider(props: { children: JSX.Element }) {
  const [profile, setProfile] = createSignal<GameProfile | null>(null);
  const [toasts, setToasts] = createStore<Toast[]>([]);
  let toastId = 0;

  // Hydrate a guest profile on mount (anonymous session).
  const id = "guest_anon";
  const now = Date.now();
  setProfile({
    id,
    kind: "guest",
    xp: 0,
    level: 1,
    streak: 0,
    ordersPlaced: 0,
    achievements: [],
    createdAt: now,
    updatedAt: now,
  });

  function pushToast(t: Omit<Toast, "id">) {
    const tid = ++toastId;
    setToasts((prev) => [...prev, { ...t, id: tid }]);
    setTimeout(() => dismissToast(tid), 3500);
  }

  function dismissToast(tid: number) {
    setToasts((prev) => prev.filter((t) => t.id !== tid));
  }

  /** Award XP for a placed order and evaluate achievements. */
  function awardOrder(lineCount: number, spendTotal: number, categoriesTried: number) {
    const prev = profile();
    if (!prev) return;
    const xpDelta = xpForOrder(lineCount);
    const xp = prev.xp + xpDelta;
    const level = levelForXp(xp);
    const next: GameProfile = {
      ...prev,
      xp,
      level,
      streak: prev.streak + 1,
      ordersPlaced: prev.ordersPlaced + 1,
      updatedAt: Date.now(),
    };
    setProfile(next);

    if (level > prev.level) {
      pushToast({ kind: "level_up", title: `Level ${level}!`, icon: "⚡" });
    }
    const unlocked = evaluateAchievements(next, {
      type: "order_placed",
      profileId: next.id,
      xpDelta,
      at: Date.now(),
      spendTotal,
      categoriesTried,
    });
    for (const a of unlocked) {
      next.achievements = [...next.achievements, a.id];
      pushToast({ kind: "achievement", title: a.name, icon: a.icon });
    }
    setProfile({ ...next });
  }

  const ctx: GameCtx = { profile, toasts, awardOrder, dismissToast };
  return <GameContext.Provider value={ctx}>{props.children}</GameContext.Provider>;
}

export function useGameStore(): GameCtx {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGameStore must be used within GameStoreProvider");
  return ctx;
}

export { ACHIEVEMENTS };
