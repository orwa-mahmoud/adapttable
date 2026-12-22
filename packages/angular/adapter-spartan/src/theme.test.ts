/** The kit's colours come from its own variables, so a theme reaches them all. */
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const names = (file: string, pattern: RegExp): (string | undefined)[] =>
  [...readFileSync(file, "utf8").matchAll(pattern)].map((match) => match[1]);

describe("the Spartan theme", () => {
  it("defines every variable the mobile cards read", () => {
    const defined = new Set(names("styles.css", /(--\w[\w-]*):/g));
    const read = names(
      "src/components/mobileCards.css",
      /var\((--\w[\w-]*)\)/g
    );

    expect(read.filter((name) => !defined.has(name))).toEqual([]);
  });
});
