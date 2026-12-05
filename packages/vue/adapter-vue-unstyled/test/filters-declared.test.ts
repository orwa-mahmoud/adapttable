import { rangeFilterSpecs, textFilterSpecs } from "@adapttable/vue/adapter";
import { describe, expect, it } from "vitest";
import { h } from "vue";

import { DataTable } from "../src";
import { filters, filtersDeclared, textFilterWidget } from "../src/filters";
import {
  click,
  find,
  mountNative,
  part,
  write,
} from "./filter-editing-helpers";

interface Row {
  id: string;
  name: string;
}

const rows: Row[] = [
  { id: "1", name: "Ada" },
  { id: "2", name: "Grace" },
];

describe("unstyled filtersDeclared", () => {
  it("filters the rows and shows a chip for the declared text type", async () => {
    const view = mountNative(() =>
      h(DataTable<Row>, {
        data: rows,
        columns: [{ key: "name", header: "Name" }],
        rowKey: (row: Row) => row.id,
        urlSync: false,
        features: [
          filtersDeclared(
            [textFilterWidget],
            textFilterSpecs()
          )<Row>([{ key: "name", type: "text" }]),
        ],
      })
    );
    await click(view.host, "filters-button");
    await write(
      find<HTMLInputElement>(document.body, part("filter-input")),
      "Ada"
    );
    expect(
      [...view.host.querySelectorAll("tbody [data-row-id]")].map((row) =>
        row.getAttribute("data-row-id")
      )
    ).toEqual(["1"]);
    expect(find(document.body, part("chip")).textContent).toContain("Ada");
  });

  it("keeps the complete engine on filters and leaves a missing type unmatched", () => {
    const complete = filters<Row>([]).apply?.({});
    const declared = filtersDeclared(
      [textFilterWidget],
      textFilterSpecs()
    )<Row>([]).apply?.({});
    const missing = filtersDeclared(
      [textFilterWidget],
      []
    )<Row>([{ key: "name", type: "declared-missing" }]).apply?.({});
    expect(declared?.filterEngine).not.toBe(complete?.filterEngine);
    expect(missing?.filterEngine).not.toBe(complete?.filterEngine);
    expect(() =>
      filtersDeclared([textFilterWidget], rangeFilterSpecs())
    ).toThrow(/"numberRange" draws "numberRange"/);
  });

  it("draws no field and shows no chip when the type was not declared", async () => {
    const view = mountNative(() =>
      h(DataTable<Row>, {
        data: rows,
        columns: [{ key: "name", header: "Name" }],
        rowKey: (row: Row) => row.id,
        urlSync: false,
        features: [
          filtersDeclared(
            [textFilterWidget],
            []
          )<Row>([{ key: "name", type: "declared-missing" }]),
        ],
      })
    );
    await click(view.host, "filters-button");
    expect(document.body.querySelectorAll(part("filter-field"))).toHaveLength(
      0
    );
    expect(document.body.querySelector(part("chip"))).toBeNull();
    expect(
      [...view.host.querySelectorAll("tbody [data-row-id]")].map((row) =>
        row.getAttribute("data-row-id")
      )
    ).toEqual(["1", "2"]);
  });
});
