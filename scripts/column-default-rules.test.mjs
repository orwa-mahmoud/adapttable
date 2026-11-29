import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";

import {
  findRestatedDefaults,
  isTeachingFile,
} from "./check-column-defaults.mjs";
import { restatedColumnDefaults } from "./column-default-rules.mjs";

const written = (text, options) =>
  restatedColumnDefaults(text, options).map((hit) => hit.written);

describe("restatedColumnDefaults", () => {
  it("flags a header equal to the humanized key", () => {
    assert.deepEqual(
      written(
        `[{ key: "name", header: "Name" }, { key: "hiredAt", header: "Hired At" }]`
      ),
      ['header: "Name"', 'header: "Hired At"']
    );
  });

  it("keeps a header that changes the caption", () => {
    assert.deepEqual(
      written(
        `[{ key: "hiredAt", header: "Hired" }, { key: "id", header: "ID" }]`
      ),
      []
    );
  });

  it("flags an accessor that only reads the key", () => {
    assert.deepEqual(
      written(`[
        { key: "name", accessor: (row) => row.name },
        { key: "city", accessor: r => r?.city, sortable: true },
        { key: "email", accessor: (row: Person) => row["email"] },
        { key: "address.city", accessor: (row) => row.address.city },
        { key: "role", accessor: (row: { role: string }) => row.role }
      ]`),
      [
        "accessor: (row) => row.name",
        "accessor: r => r?.city",
        'accessor: (row: Person) => row["email"]',
        "accessor: (row) => row.address.city",
        "accessor: (row: { role: string }) => row.role",
      ]
    );
  });

  it("keeps an accessor that formats or reads another path", () => {
    assert.deepEqual(
      written(`[
        { key: "salary", accessor: (row) => row.salary.toLocaleString() },
        { key: "owner", accessor: (row) => row.owner.name },
        { key: "active", accessor: (row) => (row.active ? "Yes" : "No") }
      ]`),
      []
    );
  });

  it("keeps a column group's caption, which has no default", () => {
    assert.deepEqual(
      written(
        `{ key: "contact", header: "Contact", children: [{ key: "email" }] }`
      ),
      []
    );
  });

  it("keeps the accessor that feeds a cell renderer its typed value", () => {
    assert.deepEqual(
      written(
        `{ key: "score", accessor: (row) => row.score, cell: componentRenderer(Score) }`
      ),
      []
    );
  });

  it("skips columns handed straight to core, where nothing is defaulted", () => {
    const headless = `import { buildTableXlsx } from "@adapttable/core/xlsx";
const columns = [{ key: "name", header: "Name", accessor: (row) => row.name }];`;
    assert.deepEqual(written(headless), []);
    assert.deepEqual(
      written(
        `const c: ColumnMetadata<P>[] = [{ key: "name", header: "Name" }];`
      ),
      []
    );
    const throughKit = `import { xlsxWriter } from "@adapttable/core/xlsx";
import { DataTable } from "@adapttable/mantine";
const columns = [{ key: "name", header: "Name" }];`;
    assert.deepEqual(written(throughKit), ['header: "Name"']);
  });

  it("reads only fenced code in Markdown and reports its line", () => {
    const markdown = [
      'Columns default `{ key: "name", header: "Name" }` from the key.',
      "",
      "```ts",
      "const columns = [",
      '  { key: "name", header: "Name" },',
      "];",
      "```",
    ].join("\n");
    assert.deepEqual(restatedColumnDefaults(markdown, { markdown: true }), [
      { line: 5, key: "name", property: "header", written: 'header: "Name"' },
    ]);
  });
});

describe("isTeachingFile", () => {
  it("scans what readers copy and skips what tests assert", () => {
    for (const path of [
      "README.md",
      "docs/columns.md",
      "examples/radix-basic.tsx",
      "apps/showcase/src/data.tsx",
      "packages/react/adapter-mui/README.md",
      "packages/shared/cli/src/starter.ts",
    ])
      assert.equal(isTeachingFile(path), true, path);
    for (const path of [
      "packages/react/react/src/table.test.tsx",
      "packages/shared/core/src/conformance/tableConformance.ts",
      "packages/react/adapter-mui/CHANGELOG.md",
      "packages/vue/vue/src/assets/logo.png",
      "scripts/react-matrix.mjs",
      "apps/docs/src/content/docs/v3/react/columns.md",
    ])
      assert.equal(isTeachingFile(path), false, path);
  });
});

describe("findRestatedDefaults", () => {
  const roots = [];
  after(() =>
    roots.forEach((root) => rmSync(root, { recursive: true, force: true }))
  );
  const repo = (files) => {
    const root = mkdtempSync(join(tmpdir(), "column-defaults-"));
    roots.push(root);
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    }
    return root;
  };

  it("reports teaching files by path and skips tests", () => {
    const column = `const c = [{ key: "name", header: "Name" }];`;
    const found = findRestatedDefaults(
      repo({
        "docs/columns.md": "```ts\n" + column + "\n```\n",
        "examples/basic.tsx": column,
        "packages/react/react/test/columns.test.tsx": column,
      })
    );
    assert.deepEqual(found.map((hit) => hit.path).sort(), [
      "docs/columns.md",
      "examples/basic.tsx",
    ]);
  });
});
