import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { chapterKey, type Version } from "./bible";
import type { PageTheme } from "./theme";

export interface Annotation {
  bookmark?: boolean;
  highlight?: boolean;
  note?: string;
  at: number;
}
export interface Prayer {
  id: string;
  text: string;
  at: number;
  answered?: boolean;
}
export interface ReaderState {
  version: Version;
  book: number;
  chapter: number;
  verse: number;
  /** "auto" follows the phone's light or dark appearance. */
  page: PageTheme | "auto";
  fontSize: number;
  layout: "verses" | "paragraph";
  annotations: Record<string, Annotation>;
  completed: string[];
  recent: { book: number; chapter: number; at: number }[];
  prayers: Prayer[];
  plans: Record<string, { startedAt: number; done: number[] }>;
  reminder: { on: boolean; hour: number; minute: number };
  audioRate: number;
  audioContinue: boolean;
}

export const defaults: ReaderState = {
  version: "WEB",
  book: 43,
  chapter: 1,
  verse: 1,
  page: "auto",
  fontSize: 20,
  layout: "verses",
  annotations: {},
  completed: [],
  recent: [],
  prayers: [],
  plans: {},
  reminder: { on: false, hour: 7, minute: 0 },
  audioRate: 1,
  audioContinue: true,
};

const KEY = "holy-bible/reader/v1";

interface Store {
  state: ReaderState;
  ready: boolean;
  update: (change: Partial<ReaderState> | ((s: ReaderState) => Partial<ReaderState>)) => void;
  annotate: (keys: string[], change: Partial<Annotation>) => void;
  visit: (book: number, chapter: number) => void;
  complete: (book: number, chapter: number) => void;
}

const Ctx = createContext<Store | null>(null);

export function BibleStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(defaults);
  const [ready, setReady] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setState({ ...defaults, ...(JSON.parse(raw) as Partial<ReaderState>) });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
    }, 250);
  }, [state, ready]);

  const update = useCallback<Store["update"]>((change) => {
    setState((s) => ({ ...s, ...(typeof change === "function" ? change(s) : change) }));
  }, []);

  const annotate = useCallback<Store["annotate"]>((keys, change) => {
    setState((s) => {
      const annotations = { ...s.annotations };
      for (const key of keys) {
        const next = { ...annotations[key], ...change, at: Date.now() };
        if (!next.bookmark && !next.highlight && !next.note) delete annotations[key];
        else annotations[key] = next;
      }
      return { ...s, annotations };
    });
  }, []);

  const visit = useCallback<Store["visit"]>((book, chapter) => {
    setState((s) => {
      const same = s.recent[0]?.book === book && s.recent[0]?.chapter === chapter;
      const recent = same
        ? s.recent
        : [{ book, chapter, at: Date.now() }, ...s.recent.filter((r) => r.book !== book || r.chapter !== chapter)].slice(0, 12);
      if (same && s.book === book && s.chapter === chapter) return s;
      return { ...s, book, chapter, verse: s.book === book && s.chapter === chapter ? s.verse : 1, recent };
    });
  }, []);

  const complete = useCallback<Store["complete"]>((book, chapter) => {
    setState((s) => {
      const key = chapterKey(book, chapter);
      return s.completed.includes(key) ? s : { ...s, completed: [...s.completed, key] };
    });
  }, []);

  const value = useMemo(() => ({ state, ready, update, annotate, visit, complete }), [state, ready, update, annotate, visit, complete]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBible(): Store {
  const store = useContext(Ctx);
  if (!store) throw new Error("BibleStoreProvider is missing");
  return store;
}
