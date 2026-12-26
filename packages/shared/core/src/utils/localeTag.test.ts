import { describe, expect, it } from "vitest";

import { resolveLocaleTag } from "./localeTag";

describe("resolveLocaleTag", () => {
  const OWN = ["en", "pt-BR", "ar", "zh_Hans"];

  it.each([
    ["ar", "ar"],
    ["ar_EG", "ar"],
    [" PT-br ", "pt-BR"],
    ["zh-hans", "zh_Hans"],
    ["en-GB-oxendict", "en"],
  ])("finds the language an app asks for as %s", (asked, found) => {
    expect(resolveLocaleTag(OWN, asked)).toBe(found);
  });

  it("does not hand a reader another region's language", () => {
    // Only Brazilian Portuguese is there, and only that was asked for.
    expect(resolveLocaleTag(OWN, "pt-PT")).toBeUndefined();
    expect(resolveLocaleTag(OWN, "fr")).toBeUndefined();
  });
});
