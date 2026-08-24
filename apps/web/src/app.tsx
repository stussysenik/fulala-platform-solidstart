import { Router } from "@solidjs/router";
import { FileRoutes } from "@solidjs/start/router";
import { Suspense, createSignal } from "solid-js";
import { MetaProvider } from "@solidjs/meta";
import { GameStoreProvider, useGameStore } from "./lib/game-store";
import { LocaleProvider, useLocale } from "./lib/locale";
import { CartProvider } from "./lib/cart";
import { Toasts } from "./components/Toasts";
import "./styles/tokens.css";

export default function App() {
  return (
    <MetaProvider>
      <LocaleProvider>
        <GameStoreProvider>
          <CartProvider>
            <Shell />
            <Toasts />
          </CartProvider>
        </GameStoreProvider>
      </LocaleProvider>
    </MetaProvider>
  );
}

function Shell() {
  const locale = useLocale();
  const game = useGameStore();
  const [menuOpen, setMenuOpen] = createSignal(false);

  return (
    <Router
      root={(props) => (
        <div class="min-h-screen flex flex-col" text="dim" style={{ background: "var(--color-bg)" }}>
          {/* Top bar */}
          <header class="sticky top-0 z-40 backdrop-blur-md border-b" style={{ "border-color": "var(--color-border)", background: "color-mix(in srgb, var(--color-bg) 80%, transparent)" }}>
            <div class="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
              <a href="/" class="flex items-center gap-2 no-underline" style={{ color: "var(--color-text)" }}>
                <span class="text-2xl">🍜</span>
                <span class="font-serif text-xl font-bold tracking-tight">Fulala</span>
              </a>
              <nav class="flex items-center gap-3">
                <a href="/admin" class="text-sm px-3 py-1.5 rounded-full border" style={{ "border-color": "var(--color-border)", color: "var(--color-text-dim)" }}>Admin</a>
                <LocaleSwitch />
                <GameBadge />
              </nav>
            </div>
          </header>

          {/* Routes */}
          <main class="flex-1">
            <Suspense>
              <FileRoutes />
            </Suspense>
          </main>
        </div>
      )}
    >
      {undefined}
    </Router>
  );
}

function LocaleSwitch() {
  const { locale, setLocale } = useLocale();
  const labels = { en: "EN", cs: "CS", zh: "中文" };
  return (
    <div class="flex rounded-full overflow-hidden border" style={{ "border-color": "var(--color-border)" }}>
      {(["en", "cs", "zh"] as const).map((l) => (
        <button
          class="px-2 py-1 text-xs border-none cursor-pointer"
          style={{
            background: locale() === l ? "var(--color-accent)" : "transparent",
            color: locale() === l ? "#000" : "var(--color-text-dim)",
          }}
          onClick={() => setLocale(l)}
        >
          {labels[l]}
        </button>
      ))}
    </div>
  );
}

function GameBadge() {
  const game = useGameStore();
  const p = game.profile;
  if (!p) return null;
  return (
    <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono" style={{ background: "var(--color-surface-2)", color: "var(--color-accent)" }}>
      <span>⚡</span>
      <span>Lv{p.level}</span>
      <span style={{ color: "var(--color-text-dim)" }}>·</span>
      <span>{p.xp % 100}/100</span>
    </div>
  );
}
