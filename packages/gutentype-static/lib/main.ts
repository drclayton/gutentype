import {
  cpSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { activePackFromJson } from "@gutentype/content";
import { loadManifestSync } from "@keybr/assets";
import { defaultLocale, loadIntl } from "@keybr/intl";
import { View } from "@keybr/pages-server";
import { fileOf, staticPages } from "./pages.tsx";
import { renderStaticPage, staticPageData } from "./render.tsx";

/*
 * Assembles the static site in `dist/`: everything in `root/public` (the webpack browser bundle and the fixed files)
 * plus one HTML file per page, ready for `wrangler pages deploy dist`. Run from the repo root after `npm run build`.
 */

const MAX_FILES = 20_000; // Cloudflare Pages, free plan.
const MAX_FILE_BYTES = 25 * 1024 * 1024; // Cloudflare Pages, any plan.

const HEADERS = `/assets/*
  Cache-Control: public, max-age=31536000, immutable
`;

function siteUrl(): string {
  const url = new URL(process.env.SITE_URL || "https://gutentype.app/");
  return String(url);
}

function listFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
}

async function main() {
  const root = process.cwd();
  const publicDir = join(root, "root", "public");
  const dist = join(root, "dist");
  const base = siteUrl();

  const view = new View(
    loadManifestSync(join(publicDir, "assets", "manifest.json")),
  );
  const intl = await loadIntl(defaultLocale);
  const pageData = staticPageData(base);
  const pack = activePackFromJson(pageData.settings);

  rmSync(dist, { recursive: true, force: true });
  cpSync(publicDir, dist, {
    recursive: true,
    // Cloudflare compresses on its own; the manifest is only read here.
    filter: (src) => !/\.(gz|br)$/.test(src) && !src.endsWith("manifest.json"),
  });

  let pages = 0;
  for await (const page of staticPages(pack)) {
    const file = join(dist, fileOf(page.path));
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, renderStaticPage(view, intl, pageData, pack, page));
    pages++;
  }

  writeFileSync(join(dist, "_headers"), HEADERS);

  const files = listFiles(dist);
  const tooBig = files.filter((f) => statSync(f).size > MAX_FILE_BYTES);
  if (tooBig.length > 0) {
    throw new Error(
      `Files over Cloudflare's 25 MiB limit: ${tooBig.map((f) => relative(dist, f)).join(", ")}`,
    );
  }
  if (files.length > MAX_FILES) {
    throw new Error(
      `${files.length} files is over Cloudflare's ${MAX_FILES} file limit`,
    );
  }

  console.log(
    `Wrote ${pages} pages, ${files.length} files in all, to ${relative(root, dist)}/ for ${base}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
