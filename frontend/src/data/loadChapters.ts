import outline from "../data/book1/outline.json";
import outline2 from "../data/book2/outline.json";
import outline3 from "../data/book3/outline.json";
import chapters from "../data/book1/chapters";
import book2Chapters from "../data/book2/chapters";
import book3Chapters from "../data/book3/chapters";
import type { BookOutline, Chapter, DictionaryEntry } from "../types/chapter";

const chaptersByDay: Record<number, Chapter> = {};
chapters.forEach((chapter) => {
  chaptersByDay[chapter.day] = chapter;
});

const book2ChaptersByDay: Record<number, Chapter> = {};
book2Chapters.forEach((chapter) => {
  book2ChaptersByDay[chapter.day] = chapter;
});

const book3ChaptersByDay: Record<number, Chapter> = {};
book3Chapters.forEach((chapter) => {
  book3ChaptersByDay[chapter.day] = chapter;
});

const chaptersByBook: Record<number, Record<number, Chapter>> = {
  1: chaptersByDay,
  2: book2ChaptersByDay,
  3: book3ChaptersByDay,
};

export const book1Outline = outline as BookOutline;

export const book2Outline = outline2 as BookOutline;

export const book3Outline = outline3 as BookOutline;

export function listChapters(): Chapter[] {
  return Object.values(chaptersByDay).sort((a, b) => a.day - b.day);
}

export function getChapter(day: number): Chapter | null {
  return chaptersByDay[day] || null;
}

export function listBookChapters(book: number): Chapter[] {
  if (book === 1) return listChapters();
  const byDay = chaptersByBook[book];
  if (!byDay) return [];
  return Object.values(byDay).sort((a, b) => a.day - b.day);
}

export function getBookChapter(book: number, day: number): Chapter | null {
  if (book === 1) return getChapter(day);
  const byDay = chaptersByBook[book];
  if (!byDay) return null;
  return byDay[day] || null;
}

export function isChapterOpen(chapter: Chapter): boolean {
  return chapter.status === "published";
}

/** Draft chapters are previewable so Night 1 exemplar can be reviewed on the site. */
export function canViewChapter(chapter: Chapter): boolean {
  return chapter.status === "published" || chapter.status === "draft";
}

export function listOpenChapters(): Chapter[] {
  return listChapters().filter(canViewChapter);
}

export function buildDictionary(onlyOpen = true): DictionaryEntry[] {
  const entries: DictionaryEntry[] = [];
  const seen = new Set<string>();
  listChapters().forEach((ch) => {
    if (onlyOpen && !canViewChapter(ch)) return;
    ch.dictionaryEntries.forEach((e) => {
      const key = `${ch.book}:${e.bosnian.toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      entries.push({ ...e, day: e.day || ch.day, book: ch.book });
    });
  });
  return entries.sort((a, b) =>
    a.bosnian.localeCompare(b.bosnian, "bs", { sensitivity: "base" })
  );
}

export function buildBookDictionary(
  book: number,
  onlyOpen = true
): DictionaryEntry[] {
  const entries: DictionaryEntry[] = [];
  const seen = new Set<string>();
  listBookChapters(book).forEach((ch) => {
    if (onlyOpen && !canViewChapter(ch)) return;
    ch.dictionaryEntries.forEach((e) => {
      const key = `${ch.book}:${e.bosnian.toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      entries.push({ ...e, day: e.day || ch.day, book: ch.book });
    });
  });
  return entries.sort((a, b) =>
    a.bosnian.localeCompare(b.bosnian, "bs", { sensitivity: "base" })
  );
}

/** Dictionary entries across Books 1–3. Book 1 entries match buildDictionary(). */
export function buildAllDictionary(onlyOpen = true): DictionaryEntry[] {
  const entries: DictionaryEntry[] = [];
  const seen = new Set<string>();
  [1, 2, 3].forEach((book) => {
    listBookChapters(book).forEach((ch) => {
      if (onlyOpen && !canViewChapter(ch)) return;
      ch.dictionaryEntries.forEach((e) => {
        const key = `${ch.book}:${e.bosnian.toLowerCase()}`;
        if (seen.has(key)) return;
        seen.add(key);
        entries.push({ ...e, day: e.day || ch.day, book: ch.book });
      });
    });
  });
  return entries.sort((a, b) =>
    a.bosnian.localeCompare(b.bosnian, "bs", { sensitivity: "base" })
  );
}
