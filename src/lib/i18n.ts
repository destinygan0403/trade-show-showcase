import { useCallback, useEffect, useSyncExternalStore } from "react";
import { isLang, pickLang, translate, type Lang, type TKey, type TVars } from "./i18n-dict";

const KEY = "app-lang-v1";
let lang: Lang = "en";
let ready = false;
const listeners = new Set<() => void>();

function readInitial(): Lang {
  try {
    const stored = localStorage.getItem(KEY);
    if (isLang(stored)) return stored;
  } catch {
    /* ignore */
  }
  return pickLang(navigator.languages?.length ? navigator.languages : [navigator.language]);
}

/** Current language in the browser (saved choice, else the browser's language). */
export function getLang(): Lang {
  if (!ready && typeof window !== "undefined") {
    ready = true;
    lang = readInitial();
  }
  return lang;
}

export function setLang(next: Lang) {
  ready = true;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* ignore */
    }
  }
  if (next === lang) return;
  lang = next;
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useLang(): Lang {
  const l = useSyncExternalStore(subscribe, getLang, () => "en" as Lang);
  useEffect(() => {
    document.documentElement.lang = l;
  }, [l]);
  return l;
}

export function useT() {
  const l = useLang();
  return useCallback((key: TKey, vars?: TVars) => translate(l, key, vars), [l]);
}
