import { useEffect, useState } from "react";

import type { BibleVerse, Ref, Version } from "./bible";
import { loadBook } from "./bible-load";

export type ChapterState = { status: "loading" } | { status: "error" } | { status: "ready"; verses: BibleVerse[] };

/** One chapter of one translation, read from the files shipped in the app. `attempt` re-runs a failed load. */
export function useChapter(version: Version, book: number, chapter: number, attempt = 0): ChapterState {
  const [state, setState] = useState<ChapterState>({ status: "loading" });
  useEffect(() => {
    let live = true;
    setState({ status: "loading" });
    loadBook(version, book)
      .then((b) => {
        if (!live) return;
        const verses = b.chapters[chapter - 1];
        setState(verses ? { status: "ready", verses } : { status: "error" });
      })
      .catch(() => live && setState({ status: "error" }));
    return () => {
      live = false;
    };
  }, [version, book, chapter, attempt]);
  return state;
}

export async function verseText(version: Version, ref: Required<Ref>): Promise<string> {
  const b = await loadBook(version, ref.book);
  return b.chapters[ref.chapter - 1]?.find((v) => v.verse === ref.verse)?.text ?? "";
}

/** The text of each reference, in order; `undefined` entries while loading. */
export function useVerses(version: Version, refs: readonly Required<Ref>[]): (string | undefined)[] {
  const key = refs.map((r) => `${r.book}:${r.chapter}:${r.verse}`).join("|");
  const [texts, setTexts] = useState<(string | undefined)[]>(() => refs.map(() => undefined));
  useEffect(() => {
    let live = true;
    Promise.all(refs.map((r) => verseText(version, r).catch(() => ""))).then((t) => live && setTexts(t));
    return () => {
      live = false;
    };
    // `key` stands for `refs`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, key]);
  return texts;
}
