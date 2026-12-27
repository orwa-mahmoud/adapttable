// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { columnMenu } from "./column-menu";
import { headerFilters } from "./header-filters";
import { type ColumnDef, DataTable } from "./index";
import { standardFeatures } from "./preset";

interface Row {
  id: string;
  name: string;
}

const COLUMNS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", sortable: true, filter: "text" },
];

describe("a server render, where there is no document", () => {
  it.each([
    ["the column menu", [columnMenu()]],
    ["header filters", [headerFilters()]],
    ["the preset", standardFeatures<Row>()],
  ])("draws the rows with %s", (_, features) => {
    const html = renderToString(
      <DataTable
        data={[{ id: "1", name: "Ada" }]}
        columns={COLUMNS}
        rowKey={(row) => row.id}
        features={features}
      />
    );
    expect(html).toContain("Ada");
  });
});
