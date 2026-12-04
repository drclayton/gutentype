/*
 * Text for the pages both the prerendered HTML (first paint, crawlers) and the browser render, kept in one
 * place so they never disagree. Plain product copy; no devotional language (ISC-46).
 */
import { Pack } from "./pack.ts";

export type CopySection = {
  readonly heading: string;
  readonly paragraphs: readonly string[];
};

/** `/privacy` (ISC-41): what is stored and where. */
export const privacyCopy: {
  readonly title: string;
  readonly sections: readonly CopySection[];
} = {
  title: "Privacy",
  sections: [
    {
      heading: "What is stored",
      paragraphs: [
        "There are no accounts and no server of our own. Your lesson results, your settings and the verses you have typed stay in this browser (local storage and IndexedDB) until you clear them. Nothing you type is sent anywhere.",
        "A cookie named prefs remembers your color theme. It holds no identifier.",
        "Because your progress lives only in this browser, it does not follow you to other devices, and clearing your browser data erases it.",
      ],
    },
    {
      heading: "Hosting",
      paragraphs: [
        "The site is a set of static files served by Cloudflare. Like any web host, Cloudflare handles the network requests your browser makes to load the pages, under its own privacy policy.",
      ],
    },
    {
      heading: "No trackers",
      paragraphs: [
        "There are no ads, no analytics and no third-party scripts on this site. Pages load only from this site and Cloudflare, which serves it.",
      ],
    },
  ],
};

/**
 * `/help`: how Learn and Read work. Replaces Keybr's help, which explains made-up practice words (Gutentype's are
 * all real words) and keybr.com's features. Plain product copy (ISC-46).
 */
export const helpCopy: {
  readonly title: string;
  readonly sections: readonly CopySection[];
} = {
  title: "Help",
  sections: [
    {
      heading: "Learn",
      paragraphs: [
        "Learn teaches touch typing with Keybr's adaptive lessons. You start with six letters. When every letter in play reaches your target speed, the next letter unlocks, and the lesson focuses on the letter you are slowest at.",
        "Every word in a lesson is a real word from the translation you picked, and each lesson includes a short run of words taken straight from a verse.",
      ],
    },
    {
      heading: "Read",
      paragraphs: [
        "Read is for typing the Bible itself, verse by verse. Pick a book and a chapter, then click the verse or press Enter and start typing. There is no timer.",
        "Each verse records its speed and accuracy when you finish it, and the page remembers where you stopped. Finish a book to get a card you can download or share.",
      ],
    },
    {
      heading: "Quotes and dashes",
      paragraphs: [
        "Verses keep the punctuation of their source. Type a plain ' or \" for curly quotes and a plain - for any dash.",
      ],
    },
    {
      heading: "Speed and accuracy",
      paragraphs: [
        "Speed is words per minute, counting five characters as one word. Accuracy is the share of keys you typed right the first time.",
      ],
    },
    {
      heading: "Your progress",
      paragraphs: [
        "Your progress stays in this browser. The Privacy page says exactly what is stored.",
      ],
    },
  ],
};

/** `/translations` (ISC-28): every installed pack with its license and source. */
export const translationsCopy = () => ({
  title: "Translations",
  intro: "Pick the translation you type. Learn and Read both use it.",
  packs: Pack.ALL.size
    ? [...Pack.ALL].map((pack) => ({
        id: pack.id,
        label: pack.info.label,
        short: pack.info.short,
        license: pack.info.license,
        sourceUrl: pack.info.sourceUrl,
      }))
    : [],
});

/**
 * `/donate` (ISC-31, ISC-54, ISC-60, ISC-62). Until the receiving entity, the deductibility line and the processor
 * are confirmed in the ISA's Decisions, the page says only what is true now, and never mentions a surplus.
 */
export const donateCopy = {
  title: "Donate",
  paragraphs: [
    "Gutentype is free, with no ads and nothing to buy. Donations will pay for hosting.",
    "Donations are not open yet.",
  ],
} as const;
