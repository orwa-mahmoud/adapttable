import { describe, expect, it } from "vitest";

import { missingFeature } from "./missingFeature";

const cards = { feature: "cards", entry: "/cards" };

describe("missingFeature", () => {
  it("names each option in use, the feature and its entry, in one notice", () => {
    const notices = missingFeature({
      ...cards,
      uses: {
        renderCard: () => null,
        mobileBreakpoint: 0,
        forceMobile: undefined,
      },
    });
    expect(notices).toHaveLength(1);
    expect(notices[0]).toContain("`renderCard`, `mobileBreakpoint`");
    expect(notices[0]).not.toContain("forceMobile");
    expect(notices[0]).toContain("`cards()`");
    expect(notices[0]).toContain("`/cards`");
  });

  it.each([undefined, null, false, []])(
    "says nothing for a value that asks for nothing: %j",
    (value) => {
      expect(missingFeature({ ...cards, uses: { renderCard: value } })).toEqual(
        []
      );
    }
  );
});
