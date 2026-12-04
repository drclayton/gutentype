import { test } from "node:test";
import { Pack } from "@gutentype/content";
import { Manifest } from "@keybr/assets";
import { View } from "@keybr/pages-server";
import { load } from "cheerio";
import { createIntl } from "react-intl";
import { equal, isTrue } from "rich-assert";
import { fileOf, type StaticPage, staticPages } from "./pages.tsx";
import { renderStaticPage, staticPageData } from "./render.tsx";

const intl = createIntl({ locale: "en", messages: {}, onError: () => {} });
const pageData = staticPageData("https://example.pages.dev/");

async function allPages(): Promise<StaticPage[]> {
  const pages: StaticPage[] = [];
  for await (const page of staticPages(Pack.BSB)) {
    pages.push(page);
  }
  return pages;
}

function render(page: StaticPage): string {
  return renderStaticPage(
    new View(Manifest.fake),
    intl,
    pageData,
    Pack.BSB,
    page,
  );
}

test("a path maps to the file Cloudflare Pages serves it from", () => {
  equal(fileOf("/"), "index.html");
  equal(fileOf("/read"), "read.html");
  equal(fileOf("/read/john"), "read/john.html");
  equal(fileOf("/read/john/3"), "read/john/3.html");
});

test("every book and chapter gets a page, and no path is rendered twice", async () => {
  const pages = await allPages();
  const paths = pages.map((page) => page.path);
  equal(new Set(paths).size, paths.length);
  const books = Pack.BSB.info.books;
  const chapters = books.reduce((n, book) => n + book.chapters.length, 0);
  const fixed = [
    "/",
    "/read",
    "/share",
    "/translations",
    "/privacy",
    "/help",
    "/donate",
    "/profile",
    "/typing-test",
    "/layouts",
  ];
  equal(pages.length, fixed.length + books.length + chapters);
  for (const path of fixed) {
    isTrue(paths.includes(path), path);
  }
  isTrue(paths.includes("/read/john/3"));
  isTrue(!paths.includes("/account"));
});

test("a chapter page carries its verses, nobody signed in, and the site's own URL", async () => {
  const page = (await allPages()).find((p) => p.path === "/read/john/3")!;
  const $ = load(render(page));
  equal($("h1").text(), "John 3");
  isTrue($('[data-gt="verse"]').length > 30);
  equal(
    $('meta[property="og:url"]').attr("content"),
    "https://example.pages.dev/read/john/3",
  );
  const data = $("#page-data").html() ?? "";
  isTrue(data.includes('"user":null'));
  isTrue(data.includes('"settings":null'));
});

test("Keybr's pages are the bare shell with the Gutentype footer", async () => {
  const page = (await allPages()).find((p) => p.path === "/typing-test")!;
  const $ = load(render(page));
  equal($('[data-gt="page"]').length, 0);
  equal($('[data-gt="footer"]').length, 1);
  equal($("html").attr("lang"), "en");
  equal($("html").attr("data-color"), "system");
});
