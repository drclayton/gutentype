import { test } from "node:test";
import { Settings, stringProp } from "@keybr/settings";
import { deepEqual, isFalse, isNotNull, isTrue } from "rich-assert";
import { openSettingsStorage, STORAGE_KEY } from "./storage.ts";

test.beforeEach(() => {
  localStorage.clear();
});

test.afterEach(() => {
  localStorage.clear();
});

test("anonymous user - store and load settings", async () => {
  // Arrange.

  const settings = new Settings().set(stringProp("prop", "abc"), "xyz");

  // Store settings.

  deepEqual(await openSettingsStorage().store(settings), settings);
  isNotNull(localStorage.getItem(STORAGE_KEY));

  // Load settings.

  deepEqual(await openSettingsStorage().load(), settings);
  isNotNull(localStorage.getItem(STORAGE_KEY));
});

test("anonymous user - validate stored settings", async () => {
  // Load from garbage data.

  localStorage.setItem(STORAGE_KEY, "garbage");
  deepEqual(await openSettingsStorage().load(), new Settings(undefined, true));

  // Load from valid data.

  localStorage.setItem(STORAGE_KEY, "{}");
  deepEqual(await openSettingsStorage().load(), new Settings(undefined, false));
});

test("anonymous user - detect new settings", async () => {
  // Load for the first time.

  isTrue((await openSettingsStorage().load()).isNew);
  isNotNull(localStorage.getItem(STORAGE_KEY));

  // Load for the second time.

  isFalse((await openSettingsStorage().load()).isNew);
  isNotNull(localStorage.getItem(STORAGE_KEY));
});
