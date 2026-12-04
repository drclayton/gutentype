# AGENTS.md

This file provides guidance to coding agents (Claude, Codex, etc) when working with code in this repository.

## What this is

Gutentype is a fork of keybr.com, a React web app that teaches touch typing by generating lessons
targeting a user's weakest keys. It is a static site with no server, hosted on Cloudflare Pages:
all user data lives in the browser (local storage and IndexedDB). It's an npm workspaces monorepo built with `lage` as the
task runner across ~75 packages under `packages/*`.

## Common commands

Run from the repo root unless noted otherwise.

```shell
npm install                          # installs deps, then runs husky + patch-package via postinstall
npm run compile                      # tsc across all packages (via lage, incremental)
npm run build-dev                    # webpack dev build
npm run build                        # webpack production build (browser bundle + prerender script)
npm run build-static                 # renders every page to dist/ (needs build first; SITE_URL sets the base URL)
npm run preview                      # serves dist/ with Cloudflare's local dev server
npm run deploy                       # uploads dist/ to Cloudflare Pages (needs `npx wrangler@4 login`)
npm test                             # runs every package's `test` script via lage
npm run lint                         # eslint over the whole repo
npm run lint-fix
npm run stylelint                    # stylelint over *.less/*.css
npm run format                       # prettier --write
npm run watch                        # webpack --watch
```

### Running a single package or test

Each package has its own `compile`/`test` scripts (see `packages/<name>/package.json`). Tests run
on Node's built-in test runner via the repo's own `tstest` wrapper (`packages/tsl/tstest`), not
Jest/Vitest:

```shell
cd packages/keybr-lesson
npx tstest --test 'lib/**/*.test.{ts,tsx}'      # all tests in this package
npx tstest --test lib/some/File.test.ts          # a single test file
```

Some packages need extra environment setup, loaded via `--import`, e.g. React/DOM-dependent
packages add `--import=@keybr/test-env-bundler` and/or `--import=@keybr/test-env-browser`. Copy the exact `test` script from the target package's `package.json` rather than
guessing the imports.

To run compile/test for one package (with its dependency graph) instead of the whole repo, use
lage's scoping, e.g. `npx lage test --scope @keybr/lesson`.

## Architecture

### Workspace layout

- `packages/keybr-*` — shared library packages (`@keybr/foo`), each with `lib/` source,
  `tsconfig.json`, and its own `package.json` declaring intra-repo deps via `"@keybr/x": "*"`.
  Compiled output/types land in `.types/` (gitignored).
- `packages/page-*` — one package per Keybr app section kept by Gutentype (`page-practice`,
  `page-profile`, `page-typing-test`, `page-layouts`). Each is UI-only React code for that section.
- `packages/gutentype-*` — Gutentype's own packages: Bible content packs (`gutentype-content`),
  the scripture lesson (`gutentype-lesson`), the Read track (`gutentype-read`), pages and chrome
  (`gutentype-pages`), the typing-test swap (`gutentype-typing-test`), build tools, tests, and
  `gutentype-static`, which renders every page to static HTML in `dist/`.
- `packages/keybr-pages-shared`, `keybr-pages-browser`, `keybr-pages-server` — the three
  compose the page packages into the actual app:
  - `pages-shared` — code shared between browser and build-time rendering (route table
    `pages.ts`, root layout, shared components).
  - `pages-browser` — the client entry point (`entry.ts`/`App.tsx`), assembles the pages into
    the SPA, handles routing/navigation chrome.
  - `pages-server` — the HTML shell (`Shell.tsx`) rendered around each page at build time.
- `root/public` — fixed public files (favicon, cover image, robots.txt); webpack writes the
  browser bundle to `root/public/assets`, and `build-static` copies all of it into `dist/`.
- `packages/keybr-lesson`, `keybr-phonetic-model*`, `keybr-textinput*`, `keybr-result*` — the core
  typing-lesson domain logic: lesson generation from weak-key statistics, keystroke capture and
  scoring, per-user result history/persistence (in the browser).
- `packages/keybr-content*`, `keybr-lang`, `keybr-phonetic-model*` — per-language lesson content
  (books, quotes, word lists) and language-specific phonetic models used to generate lessons.
- `packages/tsl` — the in-house TypeScript loader/test runner (`tsnode`, `tstest`) used by every
  package's `compile`/`test` scripts instead of ts-node/Jest.
- `packages/test-env-*` — shared test setup packages (`--import`ed by `tstest`, see above).
- `scripts/` — repo maintenance scripts (translation extraction, config lint), run via
  `node scripts/<name>.js`.

### Build/task pipeline

`lage.config.js` defines the pipeline: `compile` depends on `^compile` (upstream packages compile
first) and `test` depends on `^test`. `npm run compile`/`npm test` at the root fan out through this
graph with caching; use `--no-cache` (already default in the root scripts) when you need a clean
run.

Webpack (`webpack.config.js`) has two configs: `browser` bundles the entry from
`keybr-pages-browser`, and `prerender` bundles `gutentype-static` into
`build/prerender/prerender.cjs`, which `npm run build-static` runs. `webpack-manifest.js` writes
the asset manifest the prerender step reads to put the right script and style tags in each page.

### i18n

UI strings go through `react-intl`; `npm run translate` (`scripts/translate.js`) drives
`@formatjs` extraction/compilation. Per-language word lists live under `keybr-content-words` and
similar content packages — see `docs/custom_language.md` for adding a new language and
`docs/custom_keyboard.md` for adding a keyboard layout.

### Linting conventions

- ESLint (`eslint.config.js`) enforces `simple-import-sort`, a custom `@keybr/scripts` eslint
  plugin, and `formatjs` message lint, on top of `typescript-eslint` + `react`/`react-hooks`
  recommended configs. `*.test.{ts,tsx}` files are exempted from the
  `react-hooks` ruleset.
- Pre-commit (`husky` + `lint-staged`) runs `prettier --write` + `eslint --fix` on staged
  `js/ts/tsx`, and `prettier --write` + `stylelint --fix` on staged `less/css`.
