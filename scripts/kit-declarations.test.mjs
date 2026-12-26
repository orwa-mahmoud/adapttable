import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { exportedNames, namedByBinding } from "./kit-declarations.mjs";

const entries = [
  { specifier: "@adapttable/react", names: new Set(["BulkAction"]) },
  {
    specifier: "@adapttable/react/adapter",
    names: new Set(["BulkAction", "FindBarProps"]),
  },
];

describe("a kit's declarations", () => {
  it("name a core type by the binding entry that exports it", () => {
    const text = namedByBinding(
      `declare const bulkActions: (actions: readonly import("@adapttable/core").BulkAction[]) => void;
declare const FindBar: (props: import("@adapttable/core/binding").FindBarProps) => void;`,
      entries,
      "index.d.ts"
    );
    assert.match(text, /import\("@adapttable\/react"\)\.BulkAction/);
    assert.match(text, /import\("@adapttable\/react\/adapter"\)\.FindBarProps/);
    assert.doesNotMatch(text, /adapttable\/core/);
  });

  it("fail the build on a type the binding does not export", () => {
    assert.throws(
      () =>
        namedByBinding(
          `declare const x: import("@adapttable/core").Unknown;`,
          entries,
          "index.d.ts"
        ),
      /the type Unknown comes from @adapttable\/core/
    );
  });

  it("fail the build on an import of core", () => {
    assert.throws(
      () =>
        namedByBinding(
          `import { BulkAction } from "@adapttable/core";`,
          entries,
          "index.d.ts"
        ),
      /import "@adapttable\/core"/
    );
  });
});

describe("a declaration file's exports", () => {
  it("are read from its lists, renamed ones by their public name", () => {
    const names = exportedNames(
      "export { A, type B, C$1 as C };\nexport declare function d(): void;\nexport interface E {}"
    );
    assert.deepEqual([...names].sort(), ["A", "B", "C", "E", "d"]);
  });
});
