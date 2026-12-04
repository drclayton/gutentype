# Gutentype

Learn to touch-type. Every word you type is from the Bible.

Gutentype is a free typing trainer built on [Keybr](https://github.com/aradzie/keybr.com)'s adaptive lesson engine. It has two tracks:

* **Learn.** Keybr's lessons, unchanged in what makes them work: they start with six letters, add the next key once the current ones are fast and accurate, and focus on your weakest key. Every word in every lesson is a real word from the Bible in the translation you picked, and the order the letters unlock in comes from that translation's own text.
* **Read.** A chapter is the page. You type through a book verse by verse, with no timer, and pick up at the verse you stopped on. Finish a book and you get a card you can download and share.

There are no accounts: your progress stays in your browser. No ads, no trackers, nothing to buy.

## Translations

The Berean Standard Bible (public domain) is the default and the King James Version sits beside it. A translation is a content pack in `packages/gutentype-content`, built from its canonical source file by `packages/gutentype-tools/lib/build-packs.ts`; each pack records its source URL and the file's SHA-256.

## Building and deploying

Gutentype is a static site: there is no server. Every page is rendered to an HTML file at build time and the whole
site is served by Cloudflare Pages (the free plan is enough).

```shell
npm install
npm run compile
npm run build                                   # webpack: browser bundle + prerender script
SITE_URL=https://your-site.pages.dev/ npm run build-static   # writes dist/
npm run preview                                 # serve dist/ locally with Cloudflare's own dev server
npx wrangler@4 login                            # once
npm run deploy                                  # upload dist/ to the Cloudflare Pages project "gutentype"
```

`SITE_URL` is the address the site will live at; it is used for share links and link previews and defaults to
`https://gutentype.app/`. `build-static` (`packages/gutentype-static`) renders the home page, Read with every book
and chapter, and the other pages, copies `root/public` and writes Cloudflare's `_headers` file.

For development, `npm run watch` rebuilds the browser bundle on change; rerun `npm run build-static` and
`npm run preview` to see it.

## How it relates to Keybr

Gutentype is built on Keybr's lesson engine. Keybr's server, database, accounts, sign-in, multiplayer, high scores,
public profiles and its help, account and legal pages have been removed, along with the Docker deployment and the
anonymous usage counters. Lesson results, settings and Read progress are stored only in the browser (local storage
and IndexedDB). Upstream Keybr changes no longer merge cleanly and must be brought over by hand.

## License

Gutentype is a fork of keybr.com by Aliaksandr Radzivanovich and its contributors, and like Keybr it is licensed under the GNU Affero General Public License v3.0 (see `LICENSE`). The source of the running site is linked from its footer.
