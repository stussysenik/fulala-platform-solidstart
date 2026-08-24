// Locale context — trilingual (en/cs/zh) with a signal.
import { createContext, useContext, type JSX } from "solid-js";
import { createStore } from "solid-js/store";
import { type Locale, t, formatMoney } from "@fulala/domain";

interface LocaleCtx {
  locale: () => Locale;
  setLocale: (l: Locale) => void;
  t: (key: string, fallback?: string) => string;
  money: (czk: number) => string;
}

const LocaleContext = createContext<LocaleCtx>();

export function LocaleProvider(props: { children: JSX.Element }) {
  const [state, setState] = createStore({ locale: "en" as Locale });
  const value: LocaleCtx = {
    locale: () => state.locale,
    setLocale: (l) => setState("locale", l),
    t: (key, fallback) => t(state.locale, key, fallback),
    money: (czk) => formatMoney(state.locale, czk),
  };
  return <LocaleContext.Provider value={value}>{props.children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleCtx {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used within LocaleProvider");
  return ctx;
}
