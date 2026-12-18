import { books, type Version } from "./bible";
import { loadBook } from "./bible-load";

export interface Hit {
  book: number;
  chapter: number;
  verse: number;
  text: string;
  exact: boolean;
}

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/**
 * Finds every verse of a translation that contains all the words typed, Genesis to Revelation.
 * Verses holding the exact phrase come first. `token.cancelled` stops a search a newer one replaced.
 */
export async function searchScripture(
  version: Version,
  query: string,
  token: { cancelled: boolean },
  limit = 200,
): Promise<{ hits: Hit[]; total: number } | null> {
  const phrase = query.trim().toLowerCase().replace(/\s+/g, " ");
  const words = phrase.split(" ").filter(Boolean);
  if (!words.length || phrase.length < 2) return { hits: [], total: 0 };
  const exact: Hit[] = [];
  const loose: Hit[] = [];
  let total = 0;
  for (const b of books) {
    if (token.cancelled) return null;
    const book = await loadBook(version, b.number);
    book.chapters.forEach((verses, c) => {
      for (const v of verses) {
        if (!v.text) continue;
        const lower = v.text.toLowerCase();
        if (!words.every((w) => lower.includes(w))) continue;
        total++;
        const isExact = lower.includes(phrase);
        const bucket = isExact ? exact : loose;
        if (bucket.length < limit) bucket.push({ book: b.number, chapter: c + 1, verse: v.verse, text: v.text, exact: isExact });
      }
    });
    if (b.number % 4 === 0) await pause();
  }
  return { hits: [...exact, ...loose].slice(0, limit), total };
}
