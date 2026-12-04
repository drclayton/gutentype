/*
 * Read progress rules from CONTRACTS § 2, supporting ISC-16 (resume at the next untyped verse), ISC-17 (chapter
 * done) and ISC-20 (Read position persists in this browser).
 *
 * Cursor: the first verse that is not omitted and has no row. Chapter done: every non-omitted verse has a row.
 * Book done: every chapter done. Merge: union by (pack, book, chapter, verse), newest ts wins. Storage: IndexedDB
 * `gutentype-read`, store `rows`, and nothing ever leaves the browser.
 */
import { afterEach, beforeEach, test } from "node:test";
import { Pack } from "@gutentype/content";
import { deepEqual, equal, isNull, isTrue } from "rich-assert";
import { read, type VerseRow } from "./read-lane.ts";

const {
  chapterCursor,
  chapterProgress,
  IdbReadRows,
  isBookDone,
  isChapterDone,
  mergeRows,
  nextUntypedVerse,
  ReadProgressStore,
  summarize,
} = read;

const row = (
  book: string,
  chapter: number,
  verse: number,
  { pack = "bsb", ts = 1, speed = 200, accuracy = 0.95 } = {},
): VerseRow => ({ pack, book, chapter, verse, speed, accuracy, ts });

/** Every non-omitted verse of a chapter of a pack, as rows. */
const chapterRows = (pack: Pack, book: string, chapter: number, ts = 1) => {
  const count = pack.book(book)!.chapters[chapter - 1];
  const rows: VerseRow[] = [];
  for (let v = 1; v <= count; v++) {
    if (!pack.isOmitted(book, chapter, v)) {
      rows.push(row(book, chapter, v, { pack: pack.id, ts }));
    }
  }
  return rows;
};

const bookRows = (pack: Pack, book: string) =>
  pack.book(book)!.chapters.flatMap((_, i) => chapterRows(pack, book, i + 1));

type FetchCall = { url: string; init: RequestInit | undefined };

function spyFetch(respond: (url: string, init?: RequestInit) => Response) {
  const calls: FetchCall[] = [];
  const saved = globalThis.fetch;
  globalThis.fetch = (async (input: any, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    return respond(url, init);
  }) as typeof fetch;
  return { calls, restore: () => (globalThis.fetch = saved) };
}

let restoreFetch = () => {};

beforeEach(async () => {
  await new IdbReadRows().clear();
  delete (globalThis as any).__PAGE_DATA__;
});

afterEach(() => {
  restoreFetch();
  restoreFetch = () => {};
  delete (globalThis as any).__PAGE_DATA__;
});

test("cursor: the first verse with no row", () => {
  deepEqual(nextUntypedVerse([], Pack.BSB, "john"), { chapter: 1, verse: 1 });
  const typed = [row("john", 1, 1), row("john", 1, 2), row("john", 1, 3)];
  deepEqual(nextUntypedVerse(typed, Pack.BSB, "john"), {
    chapter: 1,
    verse: 4,
  });
  // A gap left behind is the cursor, not the furthest verse.
  deepEqual(
    nextUntypedVerse([row("john", 1, 1), row("john", 1, 3)], Pack.BSB, "john"),
    { chapter: 1, verse: 2 },
  );
  // A finished chapter moves the cursor to the next chapter.
  deepEqual(
    nextUntypedVerse(chapterRows(Pack.BSB, "john", 1), Pack.BSB, "john"),
    { chapter: 2, verse: 1 },
  );
  equal(chapterCursor(typed, Pack.BSB, "john", 1), 4);
  equal(chapterCursor([], Pack.BSB, "john", 2), 1);
});

test("cursor: rows of another pack, another book or a bad book do not count", () => {
  const kjv = [row("john", 1, 1, { pack: "kjv" })];
  deepEqual(nextUntypedVerse(kjv, Pack.BSB, "john"), { chapter: 1, verse: 1 });
  const luke = [row("luke", 1, 1)];
  deepEqual(nextUntypedVerse(luke, Pack.BSB, "john"), { chapter: 1, verse: 1 });
  isNull(nextUntypedVerse([], Pack.BSB, "no-such-book"));
});

test("cursor: omitted verses (BSB John 5:4) are skipped and never block a chapter", () => {
  isTrue(Pack.BSB.isOmitted("john", 5, 4));
  const typed = [row("john", 5, 1), row("john", 5, 2), row("john", 5, 3)];
  equal(chapterCursor(typed, Pack.BSB, "john", 5), 5);
  const all = chapterRows(Pack.BSB, "john", 5);
  equal(all.length, Pack.BSB.book("john")!.chapters[4] - 1);
  isTrue(isChapterDone(all, Pack.BSB, "john", 5));
  isNull(chapterCursor(all, Pack.BSB, "john", 5));
  // KJV keeps John 5:4, so the same rows leave the KJV chapter open.
  const kjvRows = all.map((r) => ({ ...r, pack: "kjv" }));
  equal(chapterCursor(kjvRows, Pack.KJV, "john", 5), 4);
  equal(isChapterDone(kjvRows, Pack.KJV, "john", 5), false);
});

test("chapter done and chapter progress", () => {
  const all = chapterRows(Pack.BSB, "john", 1);
  isTrue(isChapterDone(all, Pack.BSB, "john", 1));
  equal(isChapterDone(all.slice(1), Pack.BSB, "john", 1), false);
  equal(isChapterDone([], Pack.BSB, "john", 2), false);
  deepEqual(chapterProgress(all.slice(0, 10), Pack.BSB, "john", 1), {
    typed: 10,
    total: 51,
  });
  // Omitted verses are not counted in the total.
  deepEqual(chapterProgress([], Pack.BSB, "john", 5), { typed: 0, total: 46 });
});

test("book done: every chapter done", () => {
  const jude = bookRows(Pack.BSB, "jude");
  isTrue(isBookDone(jude, Pack.BSB, "jude"));
  isNull(nextUntypedVerse(jude, Pack.BSB, "jude"));
  equal(isBookDone(jude.slice(0, -1), Pack.BSB, "jude"), false);
  const john = bookRows(Pack.BSB, "john");
  isTrue(isBookDone(john, Pack.BSB, "john"));
  equal(
    isBookDone(
      john.filter((r) => r.chapter !== 21),
      Pack.BSB,
      "john",
    ),
    false,
  );
});

test("merge: union by verse, newest ts wins", () => {
  const a = [row("john", 1, 1, { ts: 5, speed: 100 }), row("john", 1, 2)];
  const b = [row("john", 1, 1, { ts: 9, speed: 300 }), row("john", 1, 3)];
  const merged = mergeRows(a, b);
  equal(merged.length, 3);
  equal(merged.find((r) => r.verse === 1)!.speed, 300);
  const reversed = mergeRows(b, a);
  equal(reversed.find((r) => r.verse === 1)!.speed, 300);
  // A different pack is a different key.
  equal(mergeRows(a, [row("john", 1, 1, { pack: "kjv", ts: 99 })]).length, 3);
});

test("summarize: mean speed and accuracy over verse rows", () => {
  isNull(summarize([]));
  deepEqual(
    summarize([
      row("john", 1, 1, { speed: 100, accuracy: 1 }),
      row("john", 1, 2, { speed: 300, accuracy: 0.9 }),
    ]),
    { verses: 2, speed: 200, accuracy: 0.95 },
  );
});

test("IndexedDB: rows persist across store instances (a reload), keyed per verse", async () => {
  const local = new IdbReadRows();
  await local.put([row("john", 1, 1), row("john", 1, 2)]);
  await local.put([row("john", 1, 1, { pack: "kjv" })]);
  const reloaded = new IdbReadRows();
  equal((await reloaded.read("bsb")).length, 2);
  equal((await reloaded.read("kjv")).length, 1);

  // Same key: the newer row replaces, an older one never does.
  await reloaded.put([row("john", 1, 1, { ts: 10, speed: 400 })]);
  await reloaded.put([row("john", 1, 1, { ts: 3, speed: 50 })]);
  const rows = await new IdbReadRows().read("bsb");
  equal(rows.length, 2);
  equal(rows.find((r) => r.verse === 1)!.speed, 400);

  // A store built after the "reload" puts the cursor on the next untyped verse.
  const store = new ReadProgressStore();
  await store.load("bsb");
  deepEqual(nextUntypedVerse(store.rows("bsb"), Pack.BSB, "john"), {
    chapter: 1,
    verse: 3,
  });
});

test("nothing leaves the browser", async () => {
  const spy = spyFetch(() => new Response(null, { status: 500 }));
  restoreFetch = spy.restore;
  const store = new ReadProgressStore();
  await store.load("bsb");
  store.record(row("john", 1, 1, { ts: Date.now() }));
  await store.settled();
  equal(spy.calls.length, 0);
  equal(store.rows("bsb").length, 1);
});
