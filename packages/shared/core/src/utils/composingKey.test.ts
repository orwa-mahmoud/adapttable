import { expect, it } from "vitest";

import { isComposingKey } from "./composingKey";

it.each([
  ["a composition in progress", { isComposing: true }, true],
  // Safari: the composition is over when its Enter arrives.
  ["the key that ended one", { isComposing: false, keyCode: 229 }, true],
  ["a plain key", { isComposing: false, keyCode: 13 }, false],
  ["an event that says nothing", {}, false],
])("reads %s from a DOM event and a wrapped one", (_, event, composing) => {
  expect(isComposingKey(event)).toBe(composing);
  expect(isComposingKey({ nativeEvent: event })).toBe(composing);
});
