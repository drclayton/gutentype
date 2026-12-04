import {
  type Pack,
  siteName,
  tagline,
  translationLabel,
} from "@gutentype/content";
import { defaultLocale, PreferredLocaleContext } from "@keybr/intl";
import { Shell, type View } from "@keybr/pages-server";
import {
  type Meta,
  type PageData,
  PageDataContext,
  type PageInfo,
} from "@keybr/pages-shared";
import { staticTheme, ThemeContext, ThemePrefs } from "@keybr/themes";
import {
  createIntl,
  createIntlCache,
  type IntlShape,
  RawIntlProvider,
} from "react-intl";
import { type GutentypePage, type StaticPage } from "./pages.tsx";

const intlCache = createIntlCache();

/** The page data every static page carries: nobody is signed in, and settings come from this browser. */
export function staticPageData(base: string): PageData {
  return {
    base,
    locale: defaultLocale,
    user: null,
    publicUser: { id: null, name: "Anonymous", imageUrl: null },
    settings: null,
  };
}

/** Keybr's intl, plus a Gutentype page's own title, so formatting it never reports a missing message. */
function withTitle(base: IntlShape, id: string, title: string): IntlShape {
  return createIntl(
    {
      locale: base.locale,
      defaultLocale: base.defaultLocale,
      defaultRichTextElements: base.defaultRichTextElements,
      messages: { ...(base.messages as Record<string, string>), [id]: title },
      onError: base.onError,
      onWarn: base.onWarn,
    },
    intlCache,
  );
}

/** A page's own meta replaces the default of the same name. */
function dedupeMeta(meta: readonly Meta[]): Meta[] {
  const key = (m: Meta) => m.property ?? m.name;
  return meta.filter(
    (m, i, all) => all.findLastIndex((n) => key(n) === key(m)) === i,
  );
}

function gutentypeInfo(page: GutentypePage, base: string): PageInfo {
  const title =
    page.title === siteName ? siteName : `${page.title} · ${siteName}`;
  const titleId = `gutentype.title.${page.path}`;
  return {
    path: page.path,
    title: { id: titleId, defaultMessage: title },
    link: { label: { id: titleId, defaultMessage: title } },
    meta: dedupeMeta([
      ...(page.noindex ? [{ name: "robots", content: "noindex" }] : []),
      { property: "og:type", content: "website" },
      { property: "og:url", content: String(new URL(page.path, base)) },
      { property: "og:site_name", content: siteName },
      { property: "og:title", content: title },
      { property: "og:description", content: tagline },
      { property: "og:image", content: String(new URL("/cover.png", base)) },
      { name: "twitter:card", content: "summary" },
      ...(page.meta ?? []),
    ]),
  };
}

export function renderStaticPage(
  view: View,
  intl: IntlShape,
  pageData: PageData,
  pack: Pack,
  page: StaticPage,
): string {
  let info: PageInfo;
  let body = undefined;
  if (page.kind === "gutentype") {
    info = gutentypeInfo(page, pageData.base);
    intl = withTitle(
      intl,
      String(info.title.id),
      String(info.title.defaultMessage),
    );
    body = (
      <main data-gt="page">
        <p data-gt="label">{translationLabel(pack)}</p>
        {page.body}
      </main>
    );
  } else {
    info = page.page;
  }
  return view.renderPage(
    <RawIntlProvider value={intl}>
      <PreferredLocaleContext.Provider value={defaultLocale}>
        <PageDataContext.Provider value={pageData}>
          <ThemeContext.Provider
            value={staticTheme(ThemePrefs.deserialize(null))}
          >
            <Shell page={info} body={body} />
          </ThemeContext.Provider>
        </PageDataContext.Provider>
      </PreferredLocaleContext.Provider>
    </RawIntlProvider>,
  );
}
