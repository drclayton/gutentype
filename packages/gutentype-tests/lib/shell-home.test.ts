/*
 * The homepage's pure helpers: phones go to Read (ISC-43) and the tour never renders (ISC-69).
 */
import { test } from "node:test";
import { isPhoneWidth, withoutTour } from "@gutentype/pages";
import { Settings } from "@keybr/settings";
import { equal, isFalse, isTrue } from "rich-assert";

test("a 390 px phone is a phone; a 1440 px desktop is not", () => {
  isTrue(isPhoneWidth(390));
  isTrue(isPhoneWidth(639));
  isFalse(isPhoneWidth(640));
  isFalse(isPhoneWidth(1440));
});

test("a fresh profile's settings lose the new-profile mark that opens Keybr's tour", () => {
  const fresh = new Settings(undefined, true);
  isTrue(fresh.isNew);
  const cleared = withoutTour(fresh);
  isFalse(cleared.isNew);
  equal(JSON.stringify(cleared.toJSON()), JSON.stringify(fresh.toJSON()));
});

test("settings that are not new pass through untouched", () => {
  const settings = new Settings({ "gutentype.pack": "kjv" });
  equal(withoutTour(settings), settings);
});
