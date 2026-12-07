import { test } from "node:test";
import { render } from "@testing-library/react";
import { equal, isNotNull, isNull } from "rich-assert";
import { GutentypeNav } from "./index.ts";
import { TestProviders } from "./providers.test-helper.tsx";

test("the nav has Learn, Read, Translations and the Keybr pages that stay; never multiplayer or high scores", () => {
  const r = render(
    <TestProviders>
      <GutentypeNav currentPath="/" />
    </TestProviders>,
  );
  for (const name of [
    "Learn",
    "Read",
    "Translations",
    "Profile",
    "Typing Test",
    "Layouts",
    "Help",
  ]) {
    isNotNull(r.queryByRole("link", { name }), name);
  }
  isNull(r.queryByText(/sign in/i));
  equal(r.getByRole("link", { name: "Learn" }).getAttribute("href"), "/");
  equal(r.getByRole("link", { name: "Read" }).getAttribute("href"), "/read");
  equal(
    r.getByRole("link", { name: "Translations" }).getAttribute("href"),
    "/translations",
  );
  isNull(r.queryByText(/multiplayer/i));
  isNull(r.queryByText(/high scores/i));
  r.unmount();
});

test("the current page is marked with a word-level shape, not color alone", () => {
  const r = render(
    <TestProviders path="/read">
      <GutentypeNav currentPath="/read" />
    </TestProviders>,
  );
  equal(
    r.getByRole("link", { name: "Read" }).getAttribute("aria-current"),
    "page",
  );
  equal(
    r.getByRole("link", { name: "Learn" }).getAttribute("aria-current"),
    null,
  );
  r.unmount();
});
