import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { bookByNumber, nextChapter, type BibleVerse } from "./bible";
import { loadBook } from "./bible-load";
import { speech, speechAvailable } from "./native";
import { useBible } from "./store";

interface Position {
  book: number;
  chapter: number;
  index: number;
}
interface AudioStore {
  available: boolean;
  /** Where listening is, or the reading position before anything was played. */
  position: Position;
  verses: BibleVerse[];
  playing: boolean;
  play: (book?: number, chapter?: number, index?: number) => void;
  pause: () => void;
  skip: (direction: 1 | -1) => void;
  setRate: (rate: number) => void;
}

const Ctx = createContext<AudioStore | null>(null);

/** Reads scripture aloud with the phone's own voice, a verse at a time, so it can pause and resume mid-chapter. */
export function AudioProvider({ children }: { children: ReactNode }) {
  const { state, update, complete } = useBible();
  const [own, setOwn] = useState<Position | null>(null);
  const [verses, setVerses] = useState<BibleVerse[]>([]);
  const [playing, setPlaying] = useState(false);
  const session = useRef(0);
  const live = useRef(state);
  live.current = state;

  const position = useMemo(() => own ?? { book: state.book, chapter: state.chapter, index: 0 }, [own, state.book, state.chapter]);

  // Shows the chapter's text before anything is played.
  useEffect(() => {
    let on = true;
    loadBook(state.version, position.book)
      .then((b) => on && setVerses((b.chapters[position.chapter - 1] ?? []).filter((v) => v.text)))
      .catch(() => {});
    return () => {
      on = false;
    };
  }, [state.version, position.book, position.chapter]);

  const speakFrom = useCallback(
    async (book: number, chapter: number, index: number) => {
      const sp = speech();
      if (!sp) return;
      const id = ++session.current;
      sp.stop();
      const data = await loadBook(live.current.version, book).catch(() => null);
      if (!data || id !== session.current) return;
      const list = (data.chapters[chapter - 1] ?? []).filter((v) => v.text);
      setVerses(list);
      setPlaying(true);
      const step = (i: number) => {
        if (id !== session.current) return;
        const verse = list[i];
        if (!verse) {
          complete(book, chapter);
          const next = nextChapter(book, chapter, 1);
          if (live.current.audioContinue && next && next.book === book) void speakFrom(next.book, next.chapter, 0);
          else {
            setPlaying(false);
            setOwn({ book, chapter, index: 0 });
          }
          return;
        }
        setOwn({ book, chapter, index: i });
        const lead = i === 0 ? `${bookByNumber(book).name}, chapter ${chapter}. ` : "";
        sp.speak(lead + verse.text, {
          language: "en-US",
          rate: live.current.audioRate,
          onDone: () => step(i + 1),
          onError: () => {
            if (id === session.current) setPlaying(false);
          },
        });
      };
      step(Math.min(index, Math.max(0, list.length - 1)));
    },
    [complete],
  );

  const pause = useCallback(() => {
    session.current++;
    speech()?.stop();
    setPlaying(false);
  }, []);

  const play = useCallback(
    (book?: number, chapter?: number, index?: number) => {
      const b = book ?? position.book;
      const c = chapter ?? position.chapter;
      void speakFrom(b, c, index ?? (b === position.book && c === position.chapter ? position.index : 0));
    },
    [position, speakFrom],
  );

  const skip = useCallback(
    (direction: 1 | -1) => {
      const next = nextChapter(position.book, position.chapter, direction);
      if (!next) return;
      if (playing) void speakFrom(next.book, next.chapter, 0);
      else setOwn({ ...next, index: 0 });
    },
    [position, playing, speakFrom],
  );

  const setRate = useCallback(
    (rate: number) => {
      update({ audioRate: rate });
      live.current = { ...live.current, audioRate: rate };
      if (playing) void speakFrom(position.book, position.chapter, position.index);
    },
    [playing, position, speakFrom, update],
  );

  const value = useMemo(
    () => ({ available: speechAvailable, position, verses, playing, play, pause, skip, setRate }),
    [position, verses, playing, play, pause, skip, setRate],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAudio(): AudioStore {
  const store = useContext(Ctx);
  if (!store) throw new Error("AudioProvider is missing");
  return store;
}
