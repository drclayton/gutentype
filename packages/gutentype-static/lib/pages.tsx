import {
  donateCopy,
  helpCopy,
  homeLine,
  loadBook,
  type Pack,
  privacyCopy,
  readBookPath,
  readChapterPath,
  siteName,
  translationsCopy,
} from "@gutentype/content";
import { type Meta, type PageInfo, Pages } from "@keybr/pages-shared";
import { type ReactNode } from "react";

/*
 * Every page of the site, rendered once at build time. Gutentype's own pages carry real content in the body, so the
 * first paint and crawlers see it before the browser app mounts. Keybr's pages (profile, typing test, layouts) are
 * the bare shell, as the Node server served them.
 */

export type GutentypePage = {
  readonly kind: "gutentype";
  readonly path: string;
  readonly title: string;
  readonly body: ReactNode;
  readonly meta?: readonly Meta[];
  readonly noindex?: boolean;
};

export type KeybrPage = {
  readonly kind: "keybr";
  readonly path: string;
  readonly page: PageInfo;
};

export type StaticPage = GutentypePage | KeybrPage;

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

const featured = "john";

function home(pack: Pack): GutentypePage {
  return {
    kind: "gutentype",
    path: "/",
    title: siteName,
    body: (
      <>
        <h1>{siteName}</h1>
        <p data-gt="intro">{homeLine(pack)}</p>
        <p>
          <a href="/read">Read</a>
        </p>
      </>
    ),
  };
}

function readIndex(pack: Pack): GutentypePage {
  const books = [
    ...pack.info.books.filter((b) => b.id === featured),
    ...pack.info.books.filter((b) => b.id !== featured),
  ];
  return {
    kind: "gutentype",
    path: "/read",
    title: "Read",
    body: (
      <>
        <h1>Read</h1>
        <ul data-gt="books">
          {books.map((book) => (
            <li key={book.id} data-gt="book" data-book={book.id}>
              <a href={readBookPath(book.id)}>{book.name}</a>{" "}
              <span>{plural(book.chapters.length, "chapter", "chapters")}</span>
            </li>
          ))}
        </ul>
      </>
    ),
  };
}

function readBook(pack: Pack, bookId: string): GutentypePage {
  const book = pack.book(bookId)!;
  return {
    kind: "gutentype",
    path: readBookPath(book.id),
    title: book.name,
    body: (
      <>
        <h1>{book.name}</h1>
        <ol data-gt="chapters">
          {book.chapters.map((verses, i) => (
            <li key={i} data-gt="chapter" data-chapter={i + 1}>
              <a href={readChapterPath(book.id, i + 1)}>Chapter {i + 1}</a>{" "}
              <span>{plural(verses, "verse", "verses")}</span>
            </li>
          ))}
        </ol>
      </>
    ),
  };
}

async function readChapter(
  pack: Pack,
  bookId: string,
  chapter: number,
): Promise<GutentypePage> {
  const info = pack.book(bookId)!;
  const text = await loadBook(pack, info.id);
  const verses = text.chapters[chapter - 1] ?? [];
  return {
    kind: "gutentype",
    path: readChapterPath(info.id, chapter),
    title: `${info.name} ${chapter}`,
    body: (
      <>
        <h1>
          {info.name} {chapter}
        </h1>
        <div data-gt="verses">
          {verses.map((verse, i) =>
            verse === "" || pack.isOmitted(info.id, chapter, i + 1) ? null : (
              <p key={i} data-gt="verse" data-verse={i + 1}>
                <span data-gt="verse-number">{i + 1}</span> {verse}
              </p>
            ),
          )}
        </div>
      </>
    ),
  };
}

/** `/share?…`: the card is drawn by the browser from the query, so the static page is the same for every card. */
function share(): GutentypePage {
  return {
    kind: "gutentype",
    path: "/share",
    title: "Finished book",
    noindex: true,
    body: (
      <section data-gt="share">
        <h1>Finished book</h1>
      </section>
    ),
  };
}

function translations(active: Pack): GutentypePage {
  const copy = translationsCopy();
  return {
    kind: "gutentype",
    path: "/translations",
    title: copy.title,
    body: (
      <>
        <h1>{copy.title}</h1>
        <p>{copy.intro}</p>
        <ul data-gt="packs">
          {copy.packs.map((p) => (
            <li
              key={p.id}
              data-gt="pack"
              data-pack={p.id}
              data-active={String(p.id === active.id)}
            >
              <h2>
                {p.label} ({p.short})
              </h2>
              <p>{p.license}</p>
              <p>
                Source: <a href={p.sourceUrl}>{p.sourceUrl}</a>
              </p>
            </li>
          ))}
        </ul>
      </>
    ),
  };
}

function sections(
  path: string,
  copy: {
    readonly title: string;
    readonly sections: readonly {
      readonly heading: string;
      readonly paragraphs: readonly string[];
    }[];
  },
): GutentypePage {
  return {
    kind: "gutentype",
    path,
    title: copy.title,
    body: (
      <>
        <h1>{copy.title}</h1>
        {copy.sections.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            {s.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </section>
        ))}
      </>
    ),
  };
}

function donate(): GutentypePage {
  return {
    kind: "gutentype",
    path: "/donate",
    title: donateCopy.title,
    body: (
      <>
        <h1>{donateCopy.title}</h1>
        {donateCopy.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </>
    ),
  };
}

const keybrPage = (page: PageInfo): KeybrPage => ({
  kind: "keybr",
  path: page.path,
  page,
});

/** Every page for a pack, in a stable order: one per book and chapter, plus the fixed pages. */
export async function* staticPages(pack: Pack): AsyncGenerator<StaticPage> {
  yield home(pack);
  yield readIndex(pack);
  for (const book of pack.info.books) {
    yield readBook(pack, book.id);
    for (let chapter = 1; chapter <= book.chapters.length; chapter++) {
      yield await readChapter(pack, book.id, chapter);
    }
  }
  yield share();
  yield translations(pack);
  yield sections("/privacy", privacyCopy);
  yield sections("/help", helpCopy);
  yield donate();
  yield keybrPage(Pages.profile);
  yield keybrPage(Pages.typingTest);
  yield keybrPage(Pages.layouts);
}

/** The file a path is served from on Cloudflare Pages: `/` is `index.html`, `/read/john` is `read/john.html`. */
export function fileOf(path: string): string {
  return path === "/" ? "index.html" : `${path.replace(/^\/+/, "")}.html`;
}
