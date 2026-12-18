import { describe, expect, test } from "bun:test";

import { books, dailyReading, findBook, nextChapter, parseReference, TOTAL_CHAPTERS } from "./bible";
import { planDay, plans } from "./content";

describe("canon", () => {
  test("66 books: 39 Old Testament, 27 New Testament, Genesis to Revelation", () => {
    expect(books.length).toBe(66);
    expect(books.filter((b) => b.testament === "Old Testament").length).toBe(39);
    expect(books.filter((b) => b.testament === "New Testament").length).toBe(27);
    expect(books[0]?.name).toBe("Genesis");
    expect(books[38]?.name).toBe("Malachi");
    expect(books[39]?.name).toBe("Matthew");
    expect(books[65]?.name).toBe("Revelation");
    expect(TOTAL_CHAPTERS).toBe(1189);
  });
});

describe("references", () => {
  test("the example searches resolve", () => {
    expect(parseReference("John 3:16")).toMatchObject({ book: 43, chapter: 3, verse: 16 });
    expect(parseReference("Psalm 23")).toMatchObject({ book: 19, chapter: 23 });
    expect(parseReference("Romans 8:28")).toMatchObject({ book: 45, chapter: 8, verse: 28 });
    expect(parseReference("1 john 4:8")).toMatchObject({ book: 62, chapter: 4, verse: 8 });
  });
  test("references outside the Bible are refused", () => {
    expect(parseReference("John 22")).toBeNull();
    expect(parseReference("John 3:99")).toBeNull();
    expect(parseReference("Faith")).toBeNull();
  });
  test("book names are found as typed", () => {
    expect(findBook("song of solomon")?.number).toBe(22);
    expect(findBook("Gen")?.number).toBe(1);
  });
  test("chapters run on across books and stop at both ends", () => {
    expect(nextChapter(1, 50, 1)).toEqual({ book: 2, chapter: 1 });
    expect(nextChapter(40, 1, -1)).toEqual({ book: 39, chapter: 4 });
    expect(nextChapter(66, 22, 1)).toBeNull();
    expect(nextChapter(1, 1, -1)).toBeNull();
  });
});

describe("reading plans", () => {
  const total = (id: string) => {
    const plan = plans.find((p) => p.id === id)!;
    return Array.from({ length: plan.days }, (_, i) => planDay(plan, i + 1).length).reduce((a, b) => a + b, 0);
  };
  test("each plan covers its whole span in its number of days", () => {
    expect(total("bible-365")).toBe(1189);
    expect(total("nt-90")).toBe(260);
    expect(total("psalms-30")).toBe(150);
    expect(total("proverbs-31")).toBe(31);
    expect(plans.find((p) => p.id === "faith-7")?.days).toBe(7);
    expect(plans.find((p) => p.id === "prayer-21")?.days).toBe(21);
    expect(plans.find((p) => p.id === "growth-30")?.days).toBe(30);
  });
  test("a year plan never leaves a day empty", () => {
    for (let d = 1; d <= 365; d++) expect(dailyReading(d).length).toBeGreaterThan(0);
  });
});
