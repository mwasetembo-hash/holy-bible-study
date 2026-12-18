// Everything here points at scripture by reference; the verse text itself always comes from the shipped translations.
// Prayers and reflections are written for this app and are shown apart from scripture, labelled as such.
import { dailyReading, type Ref } from "./bible";

type R = [number, number, number];
const refs = (list: R[]): Required<Ref>[] => list.map(([book, chapter, verse]) => ({ book, chapter, verse }));

export const dailyVerses = refs([
  [43, 3, 16], [19, 23, 1], [45, 8, 28], [50, 4, 13], [20, 3, 5], [23, 40, 31], [24, 29, 11], [40, 11, 28],
  [6, 1, 9], [19, 46, 1], [45, 12, 2], [47, 5, 17], [49, 2, 8], [58, 11, 1], [59, 1, 5], [60, 5, 7],
  [62, 4, 19], [19, 119, 105], [40, 6, 33], [43, 14, 6], [48, 5, 22], [50, 4, 6], [51, 3, 23], [55, 1, 7],
  [19, 27, 1], [19, 37, 4], [19, 91, 1], [20, 16, 3], [23, 41, 10], [25, 3, 22], [33, 6, 8], [40, 5, 16],
  [40, 28, 19], [43, 8, 12], [43, 15, 5], [44, 1, 8], [45, 5, 8], [45, 10, 9], [46, 13, 4], [46, 10, 13],
  [47, 12, 9], [49, 3, 20], [50, 1, 6], [58, 4, 16], [58, 13, 8], [59, 4, 8], [62, 1, 9], [66, 21, 4],
  [5, 31, 6], [19, 34, 8], [19, 121, 1], [20, 18, 10], [23, 26, 3], [36, 3, 17], [43, 16, 33], [45, 15, 13],
]);

export const popular = refs([
  [43, 3, 16], [19, 23, 1], [50, 4, 13], [45, 8, 28], [24, 29, 11], [20, 3, 5], [23, 41, 10], [40, 6, 33],
  [46, 13, 4], [6, 1, 9],
]);

export const promises = refs([
  [23, 41, 10], [50, 4, 19], [45, 8, 38], [58, 13, 5], [19, 34, 18], [40, 7, 7], [59, 1, 5], [43, 14, 27],
]);

export interface Topic {
  name: string;
  refs: Required<Ref>[];
}
export const topics: Topic[] = [
  { name: "Faith", refs: refs([[58, 11, 1], [45, 10, 17], [47, 5, 7], [41, 11, 22], [59, 2, 17], [49, 2, 8]]) },
  { name: "Love", refs: refs([[46, 13, 4], [62, 4, 8], [43, 13, 34], [45, 5, 8], [62, 4, 19], [40, 22, 37]]) },
  { name: "Forgiveness", refs: refs([[62, 1, 9], [49, 4, 32], [51, 3, 13], [40, 6, 14], [19, 103, 12], [42, 6, 37]]) },
  { name: "Salvation", refs: refs([[45, 10, 9], [49, 2, 8], [44, 4, 12], [43, 3, 16], [56, 3, 5], [45, 6, 23]]) },
  { name: "Wisdom", refs: refs([[59, 1, 5], [20, 2, 6], [20, 9, 10], [20, 3, 13], [51, 3, 16], [21, 7, 12]]) },
  { name: "Healing", refs: refs([[24, 17, 14], [19, 147, 3], [23, 53, 5], [59, 5, 15], [2, 15, 26], [19, 103, 3]]) },
  { name: "Prayer", refs: refs([[50, 4, 6], [52, 5, 17], [40, 6, 6], [59, 5, 16], [24, 33, 3], [62, 5, 14]]) },
  { name: "Hope", refs: refs([[45, 15, 13], [24, 29, 11], [58, 6, 19], [25, 3, 22], [19, 42, 11], [45, 5, 5]]) },
  { name: "Peace", refs: refs([[43, 14, 27], [50, 4, 7], [23, 26, 3], [43, 16, 33], [51, 3, 15], [19, 4, 8]]) },
  { name: "Strength", refs: refs([[23, 40, 31], [50, 4, 13], [19, 46, 1], [47, 12, 9], [6, 1, 9], [16, 8, 10]]) },
];

export interface Plan {
  id: string;
  title: string;
  days: number;
  span?: [number, number];
  chapters?: [number, number][];
}
export const plans: Plan[] = [
  { id: "bible-365", title: "Complete Bible in 365 Days", days: 365, span: [1, 66] },
  { id: "nt-90", title: "New Testament in 90 Days", days: 90, span: [40, 66] },
  { id: "psalms-30", title: "Psalms in 30 Days", days: 30, span: [19, 19] },
  { id: "proverbs-31", title: "Proverbs in 31 Days", days: 31, span: [20, 20] },
  { id: "faith-7", title: "7 Days of Faith", days: 7, chapters: [[58, 11], [45, 4], [59, 2], [41, 11], [1, 22], [40, 14], [45, 10]] },
  {
    id: "prayer-21",
    title: "21 Days of Prayer",
    days: 21,
    chapters: [
      [40, 6], [42, 11], [42, 18], [43, 17], [19, 5], [19, 17], [19, 51], [19, 86], [19, 102], [19, 141], [19, 143],
      [9, 1], [11, 8], [16, 1], [27, 9], [32, 2], [44, 4], [49, 3], [50, 4], [51, 1], [59, 5],
    ],
  },
  {
    id: "growth-30",
    title: "30 Days of Spiritual Growth",
    days: 30,
    chapters: [
      [43, 15], [45, 12], [48, 5], [49, 4], [49, 6], [50, 2], [50, 3], [51, 3], [52, 5], [58, 12], [59, 1], [59, 3],
      [60, 1], [60, 2], [61, 1], [62, 1], [62, 4], [40, 5], [40, 6], [40, 7], [19, 1], [19, 19], [19, 119], [20, 3],
      [20, 4], [23, 40], [23, 55], [45, 8], [46, 13], [55, 3],
    ],
  },
];

export function planDay(plan: Plan, day: number): Ref[] {
  if (plan.chapters) {
    const c = plan.chapters[day - 1];
    return c ? [{ book: c[0], chapter: c[1] }] : [];
  }
  const [start, end] = plan.span ?? [1, 66];
  return dailyReading(day, plan.days, start, end);
}

export const morningPrayers = [
  "Father, thank you for this new day. Order my steps, guard my words, and let me carry your kindness to everyone I meet. Amen.",
  "Lord, before the day fills up, I give it to you. Give me a willing heart, clear thinking, and strength for what is ahead. Amen.",
  "God of mercy, your faithfulness is new this morning. Help me to trust you with what I cannot control today. Amen.",
  "Lord Jesus, walk with me today. Where I am weak, be my strength; where I am anxious, be my peace. Amen.",
];
export const eveningPrayers = [
  "Father, thank you for carrying me through this day. Forgive where I fell short, and give me rest tonight. Amen.",
  "Lord, I lay down the worries of this day at your feet. Watch over my home and those I love as we sleep. Amen.",
  "God of peace, quiet my mind tonight. Thank you for every good thing today, seen and unseen. Amen.",
  "Lord Jesus, as this day ends, I thank you for your patience with me. Renew me for tomorrow. Amen.",
];

export const reflections = [
  "Read today's verse slowly, twice. Which single word stays with you? Carry that word into one conversation today.",
  "Ask what this verse shows about God's character before asking what it asks of you. Then choose one small act that answers it.",
  "Who came to mind as you read? Pray for that person by name, and consider sending them this verse.",
  "Notice what this verse promises and what it asks. Write one line in your notes about where you need it most this week.",
  "Set the verse beside your plans for today. Is there one plan it should change, slow down, or strengthen?",
  "Read the whole chapter around this verse. What was happening when these words were first spoken?",
  "Give thanks for three specific things before you close the app. Gratitude is how this verse takes root.",
];

export function dayOfYear(date: Date) {
  return Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86400000);
}
export function pick<T>(list: readonly T[], n: number): T {
  return list[((n % list.length) + list.length) % list.length]!;
}
