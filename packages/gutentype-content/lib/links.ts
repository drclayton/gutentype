/** Every Gutentype route, one list for the browser routes, and the prerendered pages. */
export const GutentypePaths = {
  home: "/",
  read: "/read",
  readBook: "/read/:book",
  readChapter: "/read/:book/:chapter",
  share: "/share",
  translations: "/translations",
  privacy: "/privacy",
  donate: "/donate",
  help: "/help",
  /** Not a page: redirects to `/`, where Learn lives (acceptance, 2026-11-02). */
  learn: "/learn",
} as const;

export const readBookPath = (book: string) => `/read/${book}`;
export const readChapterPath = (book: string, chapter: number) =>
  `/read/${book}/${chapter}`;

/** The deployed commit, defined at build time by the `@keybr/thirdparties` stub's webpack env. */
export const gitSha: string = process.env.GIT_SHA || "dev";
