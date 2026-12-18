import index from "../assets/bible/index.json";

export type Version = "WEB" | "ASV";
export interface BibleVerse {
  verse: number;
  text: string;
  translationNote?: string;
}
export interface BibleBook {
  number: number;
  code: string;
  name: string;
  testament: string;
  chapterCount: number;
  /** Highest verse number per chapter across the shipped translations. */
  verseCounts: number[];
}
export interface BookText extends BibleBook {
  version: Version;
  chapters: BibleVerse[][];
}
export interface Ref {
  book: number;
  chapter: number;
  verse?: number;
}

export const books: BibleBook[] = index;
export const versions: Record<Version, string> = { WEB: "World English Bible", ASV: "American Standard Version" };
export const versionList: Version[] = ["WEB", "ASV"];
export const TOTAL_CHAPTERS = books.reduce((sum, b) => sum + b.chapterCount, 0);

export function bookByNumber(number: number): BibleBook {
  return books.find((b) => b.number === number) ?? books[0]!;
}

export function reference(book: number, chapter: number, verse?: number, endVerse?: number) {
  const range = verse ? `:${verse}${endVerse && endVerse !== verse ? `-${endVerse}` : ""}` : "";
  return `${bookByNumber(book).name} ${chapter}${range}`;
}

export function nextChapter(book: number, chapter: number, direction: 1 | -1): { book: number; chapter: number } | null {
  const current = bookByNumber(book);
  const target = chapter + direction;
  if (target > current.chapterCount) return book < 66 ? { book: book + 1, chapter: 1 } : null;
  if (target < 1) return book > 1 ? { book: book - 1, chapter: bookByNumber(book - 1).chapterCount } : null;
  return { book, chapter: target };
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const aliases: Record<string, number> = {
  psalm: 19,
  ps: 19,
  song: 22,
  songofsongs: 22,
  canticles: 22,
  revelations: 66,
  rev: 66,
  mt: 40,
  mk: 41,
  lk: 42,
  jn: 43,
  phil: 50,
};

/** Finds a book from what people type: "John", "1 john", "Psalm", "Gen", "rev". */
export function findBook(query: string): BibleBook | null {
  const n = norm(query);
  if (!n) return null;
  const alias = aliases[n];
  if (alias) return bookByNumber(alias);
  const exact = books.find((b) => norm(b.name) === n || b.code.toLowerCase() === n);
  if (exact) return exact;
  if (n.length < 3) return null;
  return books.find((b) => norm(b.name).startsWith(n)) ?? null;
}

/** Reads "John 3:16", "Psalm 23", "Romans 8:28-30", "1 John 4.8"; null when it is not a valid reference. */
export function parseReference(query: string): (Ref & { endVerse?: number }) | null {
  const match = query.trim().match(/^(.+?)\s*(\d+)(?:\s*[:.]\s*(\d+)(?:\s*-\s*(\d+))?)?$/);
  if (!match) return null;
  const book = findBook(match[1] ?? "");
  if (!book) return null;
  const chapter = Number(match[2]);
  if (chapter < 1 || chapter > book.chapterCount) return null;
  const max = book.verseCounts[chapter - 1] ?? 0;
  const verse = match[3] ? Number(match[3]) : undefined;
  const endVerse = match[4] ? Number(match[4]) : undefined;
  if (verse !== undefined && (verse < 1 || verse > max)) return null;
  if (endVerse !== undefined && (verse === undefined || endVerse < verse || endVerse > max)) return null;
  return { book: book.number, chapter, verse, endVerse };
}

/** The chapters for one day of a plan that reads `startBook`..`endBook` evenly over `totalDays`. */
export function dailyReading(day: number, totalDays = 365, startBook = 1, endBook = 66): Ref[] {
  const all = books
    .filter((b) => b.number >= startBook && b.number <= endBook)
    .flatMap((b) => Array.from({ length: b.chapterCount }, (_, i) => ({ book: b.number, chapter: i + 1 })));
  const start = Math.floor(((day - 1) / totalDays) * all.length);
  const end = Math.floor((day / totalDays) * all.length);
  return all.slice(start, end);
}

export function chapterKey(book: number, chapter: number) {
  return `${book}:${chapter}`;
}
export function verseKey(book: number, chapter: number, verse: number) {
  return `${book}:${chapter}:${verse}`;
}
export function parseVerseKey(key: string): Required<Ref> {
  const [book = 1, chapter = 1, verse = 1] = key.split(":").map(Number);
  return { book, chapter, verse };
}
