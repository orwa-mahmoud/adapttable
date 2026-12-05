import { describe, expect, it } from "vitest";
import { h } from "vue";

import { DataTable } from "../src";
import {
  filters,
  filtersWith,
  rangeFilterWidget,
  textFilterWidget,
} from "../src/filters";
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
  amount: number;
}

describe("unstyled filtersWith", () => {
  it("draws each field with the widget composed for its kind", async () => {
    const filters = filtersWith([textFilterWidget, rangeFilterWidget]);
    const view = mountNative(() =>
      h(DataTable<Row>, {
        data: [{ id: "1", name: "Ada", amount: 2 }],
        columns: [{ key: "name" }],
        rowKey: (row: Row) => row.id,
        urlSync: false,
        features: [
          filters<Row>([
            { key: "name", type: "text" },
            { key: "amount", type: "numberRange" },
          ]),
        ],
      })
    );
    await click(view.host, "filters-button");
    const form = find(document.body, part("filters-form"));
    expect(form.querySelectorAll(part("filter-field"))).toHaveLength(2);
    expect(form.querySelectorAll(part("filter-operator"))).toHaveLength(2);
  });

  it("keeps the complete engine for a text widget and for a widget with specs", () => {
    const complete = filters<{ id: string }>([]).apply?.({});
    const drawn = filtersWith([textFilterWidget])<{ id: string }>([]).apply?.(
      {}
    );
    const specified = filtersWith([{ ...textFilterWidget, specs: [] }])<{
      id: string;
    }>([]).apply?.({});
    expect(drawn?.filterEngine).toBe(complete?.filterEngine);
    expect(specified?.filterEngine).toBe(complete?.filterEngine);
  });

  it("filters the rows and shows a chip when the text widget omits specs", async () => {
    const view = mountNative(() =>
      h(DataTable<Row>, {
        data: [
          { id: "1", name: "Ada", amount: 2 },
          { id: "2", name: "Grace", amount: 3 },
        ],
        columns: [{ key: "name", header: "Name" }],
        rowKey: (row: Row) => row.id,
        urlSync: false,
        features: [
          filtersWith([textFilterWidget])<Row>([{ key: "name", type: "text" }]),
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

  it("filters the rows and shows a chip when the text widget declares specs", async () => {
    const view = mountNative(() =>
      h(DataTable<Row>, {
        data: [
          { id: "1", name: "Ada", amount: 2 },
          { id: "2", name: "Grace", amount: 3 },
        ],
        columns: [{ key: "name", header: "Name" }],
        rowKey: (row: Row) => row.id,
        urlSync: false,
        features: [
          filtersWith([{ ...textFilterWidget, specs: [] }])<Row>([
            { key: "name", type: "text" },
          ]),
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
});
