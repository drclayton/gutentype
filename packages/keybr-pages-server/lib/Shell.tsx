import {
  activePackFromJson,
  footerLinks,
  gitSha,
  homeLine,
  siteName,
  tagline,
  translationLabel,
} from "@gutentype/content";
import { FavIconAssets, ScriptAssets, StylesheetAssets } from "@keybr/assets";
import { getDir } from "@keybr/intl";
import {
  LoadingProgress,
  PageDataScript,
  type PageInfo,
  Root,
  usePageData,
} from "@keybr/pages-shared";
import { ThemePrefs, useTheme } from "@keybr/themes";
import { type ReactNode } from "react";
import { useIntl } from "react-intl";
import { favIcons, Metas } from "./meta.tsx";

// Gutentype: no third-party scripts in the head (ISC-4). Every page is rendered to a static HTML file at build
// time. A page may pass `body`, real content that the browser app replaces when it mounts. Every page also carries
// the translation label and the footer as plain text, so the first paint and a crawler see them (ISC-30, ISC-32,
// ISC-66).
export function Shell({
  page,
  body,
}: {
  readonly page: PageInfo;
  readonly body?: ReactNode;
}) {
  return (
    <Html>
      <Head page={page} />
      <Body>
        {body ?? (
          <>
            <GutentypeIntro path={page.path} />
            <LoadingProgress />
          </>
        )}
        <GutentypeFooter />
      </Body>
    </Html>
  );
}

function GutentypeIntro({ path }: { readonly path: string }) {
  const { settings } = usePageData();
  const pack = activePackFromJson(settings);
  return path === "/" ? (
    <p data-gt="intro">{homeLine(pack)}</p>
  ) : (
    <p data-gt="label">{translationLabel(pack)}</p>
  );
}

function GutentypeFooter() {
  const { settings } = usePageData();
  return (
    <footer data-gt="footer">
      <span data-gt="label">
        {translationLabel(activePackFromJson(settings))}
      </span>
      {footerLinks().map(({ label, href }) => (
        <a key={label} href={href}>
          {label}
        </a>
      ))}
    </footer>
  );
}

const ownMeta = (base: string): Record<string, string> => ({
  "og:url": base,
  "og:site_name": siteName,
  "og:title": siteName,
  "og:description": tagline,
  "og:image": String(new URL("/cover.png", base)),
});

const droppedMeta = new Set(["fb:app_id", "twitter:site", "twitter:creator"]);

/** Keybr's Open Graph and Twitter metas name keybr.com; Gutentype states its own (plan check D13). */
function gutentypeMeta(page: PageInfo, base: string): PageInfo {
  const own = ownMeta(base);
  return {
    ...page,
    meta: page.meta
      .filter(({ name, property }) => !droppedMeta.has(property ?? name ?? ""))
      .map((m) =>
        m.property != null &&
        m.property in own &&
        (typeof m.content !== "string" || /keybr/i.test(m.content))
          ? { ...m, content: own[m.property] }
          : m,
      ),
  };
}

function Html({ children }: { readonly children?: ReactNode }) {
  const { locale } = usePageData();
  const theme = useTheme();
  return (
    <html
      lang={locale}
      dir={getDir(locale)}
      prefix="og: http://ogp.me/ns#"
      {...ThemePrefs.dataAttributes(theme)}
    >
      {children}
    </html>
  );
}

function Head({
  page,
  children,
}: {
  readonly page: PageInfo;
  readonly children?: ReactNode;
}) {
  const { formatMessage } = useIntl();
  const { base } = usePageData();
  return (
    <head>
      <meta charSet="UTF-8" />
      <meta name="version" content={gitSha} />
      <title>
        {formatMessage(page.title).replace(/keybr\.com/gi, siteName)}
      </title>
      <StylesheetAssets entrypoint="browser" />
      <FavIconAssets links={favIcons} />
      <Metas page={gutentypeMeta(page, base)} />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <ThemeScript />
      <PageDataScript />
      <ScriptAssets entrypoint="browser" />
      {children}
    </head>
  );
}

function Body({ children }: { readonly children?: ReactNode }) {
  return (
    <body>
      <Root>{children}</Root>
    </body>
  );
}

/**
 * The HTML is the same for everyone, so the saved theme (the `prefs` cookie the app writes) is applied by this
 * inline script before the first paint instead of by the server. A bad cookie is ignored; the app corrects it.
 */
const themeScript = `try{var m=document.cookie.match(/(?:^|; )${ThemePrefs.cookieKey}=([^;]*)/);if(m){var p=JSON.parse(decodeURIComponent(m[1])),e=document.documentElement,r=/^[\\w-]+$/;if(r.test(p.color))e.setAttribute("${ThemePrefs.colorAttrName}",p.color);if(r.test(p.font))e.setAttribute("${ThemePrefs.fontAttrName}",p.font)}}catch(_){}`;

function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: themeScript }} />;
}
