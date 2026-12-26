/** The kit's colours come from NG-ZORRO's variables, so its theme reaches them all. */
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const names = (file: string, pattern: RegExp): (string | undefined)[] =>
  [...readFileSync(file, "utf8").matchAll(pattern)].map((match) => match[1]);

describe("the NG-ZORRO theme", () => {
  it.each([
    "assistant/assistant.ts",
    "header-filters/headerFilterControls.ts",
    "src/components/columnMenu.css",
    "src/components/desktopTable.css",
    "src/components/groupingPanel.ts",
    "src/components/mobileCards.css",
  ])("defines every --ant variable %s reads", (file) => {
    const library = "node_modules/ng-zorro-antd/ng-zorro-antd.variable.css";
    const defined = new Set(names(library, /(--ant-[\w-]+)\s*:/g));
    const read = names(file, /var\(\s*(--ant-[\w-]+)/g);

    expect(read.filter((name) => !defined.has(name))).toEqual([]);
  });
});
