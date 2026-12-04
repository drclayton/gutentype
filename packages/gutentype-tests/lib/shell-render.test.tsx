/*
 * Keybr's Shell.test.tsx, moved here because Gutentype rewrote Shell.tsx. Keybr's "the page carries Google and
 * Cloudflare scripts" assertion is inverted for ISC-4, plus the Gutentype parts of the shell: version meta, title,
 * translation label, footer links and the inline theme script.
 */
import { test } from "node:test";
import { Manifest, ManifestContext } from "@keybr/assets";
import { FakeIntlProvider } from "@keybr/intl";
import { Shell } from "@keybr/pages-server";
import { type PageData, PageDataContext, Pages } from "@keybr/pages-shared";
import { load } from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import { equal, isFalse, isTrue, like } from "rich-assert";

const signedOut: PageData = {
  base: "https://gutentype.app/",
  locale: "en",
  user: null,
  publicUser: { id: null, name: "name", imageUrl: null },
  settings: null,
};

function render(pageData: PageData, path = Pages.practice) {
  return renderToStaticMarkup(
    <ManifestContext.Provider value={Manifest.fake}>
      <PageDataContext.Provider value={pageData}>
        <FakeIntlProvider>
          <Shell page={path} />
        </FakeIntlProvider>
      </PageDataContext.Provider>
    </ManifestContext.Provider>,
  );
}

function assertHtmlAttrs(html: string) {
  like(load(html)("html").attr(), {
    "prefix": "og: http://ogp.me/ns#",
    "lang": "en",
    "dir": "ltr",
    "data-color": "system",
    "data-font": "open-sans",
  });
}

function assertNoThirdParty(html: string) {
  for (const host of [
    "google",
    "cloudflare",
    "doubleclick",
    "paddle",
    "facebook",
  ]) {
    isFalse(html.toLowerCase().includes(host), host);
  }
}

test("render", () => {
  const html = render(signedOut);
  const $ = load(html);
  assertHtmlAttrs(html);
  assertNoThirdParty(html);
  equal($("nav").length, 0);
  equal($('meta[name="version"]').length, 1);
  isFalse(/keybr/i.test($("title").text()));
  isTrue(
    $('[data-gt="footer"]').text().includes("Berean Standard Bible (BSB)"),
  );
  for (const label of ["Source", "Privacy", "Translations", "Donate"]) {
    equal($(`[data-gt="footer"] a:contains("${label}")`).length, 1, label);
  }
});

test("the theme script applies the saved theme before the app loads", () => {
  const $ = load(render(signedOut));
  const script = $("head script")
    .toArray()
    .map((el) => $(el).html() ?? "")
    .find((text) => text.includes("document.cookie"));
  isTrue(script != null);
  isTrue(script!.includes("prefs="));
  isTrue(script!.includes("data-color"));
  isTrue(script!.includes("data-font"));
});
