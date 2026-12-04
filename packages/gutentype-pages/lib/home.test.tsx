/*
 * The homepage: one plain line naming the Bible and the translation (ISC-30), one button to typing (ISC-29), the
 * tour cleared before practice mounts (ISC-69), and phones sent to Read on landing (ISC-43).
 */
import { afterEach, test } from "node:test";
import { homeLine, Pack } from "@gutentype/content";
import { type Result, ResultContext } from "@keybr/result";
import { Settings, useSettings } from "@keybr/settings";
import { act, fireEvent, render } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { deepEqual, equal, isNotNull, isNull } from "rich-assert";
import { HomeView } from "./index.ts";
import { TestProviders } from "./providers.test-helper.tsx";

const seen: boolean[] = [];

function PracticeProbe() {
  const { settings } = useSettings();
  seen.push(settings.isNew);
  return <textarea aria-label="practice text" />;
}

function setWidth(width: number) {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: width,
  });
}

function setScreenWidth(width: number | undefined) {
  Object.defineProperty(window, "screen", {
    configurable: true,
    writable: true,
    value: width == null ? undefined : { width },
  });
}

afterEach(() => {
  setWidth(1024);
  setScreenWidth(undefined);
});

test("the homepage line names the Bible and the active translation, then one button to typing", async () => {
  const r = render(
    <TestProviders settings={new Settings(undefined, true)}>
      <HomeView practice={<PracticeProbe />} />
    </TestProviders>,
  );
  await act(async () => {});
  isNotNull(r.queryByText(homeLine(Pack.BSB)));
  const start = r.getByRole("button", { name: "Start typing" });
  fireEvent.click(start);
  equal(document.activeElement, r.getByLabelText("practice text"));
  r.unmount();
});

test("the practice tour can never open: a new profile is cleared before practice mounts", async () => {
  seen.length = 0;
  const r = render(
    <TestProviders settings={new Settings(undefined, true)}>
      <HomeView practice={<PracticeProbe />} />
    </TestProviders>,
  );
  await act(async () => {});
  isNotNull(r.queryByLabelText("practice text"));
  deepEqual([...new Set(seen)], [false]);
  r.unmount();
});

test("a phone landing on / goes to Read", async () => {
  setWidth(390);
  const r = render(
    <TestProviders>
      <Routes>
        <Route path="/" element={<HomeView practice={<PracticeProbe />} />} />
        <Route path="/read" element={<p>Read index</p>} />
      </Routes>
    </TestProviders>,
  );
  await act(async () => {});
  isNotNull(r.queryByText("Read index"));
  r.unmount();
});

test("a desktop landing on / stays on Learn", async () => {
  setWidth(1440);
  const r = render(
    <TestProviders>
      <Routes>
        <Route path="/" element={<HomeView practice={<PracticeProbe />} />} />
        <Route path="/read" element={<p>Read index</p>} />
      </Routes>
    </TestProviders>,
  );
  await act(async () => {});
  isNull(r.queryByText("Read index"));
  isNotNull(r.queryByLabelText("practice text"));
  r.unmount();
});

test("a phone that still reports the 980px default layout width goes to Read", async () => {
  setWidth(980);
  setScreenWidth(390);
  const r = render(
    <TestProviders>
      <Routes>
        <Route path="/" element={<HomeView practice={<PracticeProbe />} />} />
        <Route path="/read" element={<p>Read index</p>} />
      </Routes>
    </TestProviders>,
  );
  await act(async () => {});
  isNotNull(r.queryByText("Read index"));
  r.unmount();
});
