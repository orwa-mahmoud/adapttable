import { mount } from "@vue/test-utils";
import { Quasar } from "quasar";
import { describe, expect, it } from "vitest";
import { h, nextTick } from "vue";

import { DataTable } from "../src";
import { standardFeatures } from "../src/preset";

/** The phone cards, the search field, the address, the column-layout family, then the other fixed members. */
const FIXED_MEMBERS = [
  "cards",
  "search",
  "url-state",
  "column-menu",
  "resizable-columns",
  "fit-columns",
  "density-chooser",
  "export-csv",
  "find-in-table",
  "fullscreen",
  "multi-sort",
  "status-bar",
];
/** With no filters given, the header controls stand alone. */
const ZERO_CONFIGURATION = [...FIXED_MEMBERS, "header-filters"];

describe("standard features", () => {
  it("composes zero-configuration features and only configured optional members", () => {
    expect(standardFeatures().map(({ id }) => id)).toEqual(ZERO_CONFIGURATION);
    const configured = standardFeatures<{ id: string; team: string }>({
      grouping: "team",
      bulkActions: [],
      filters: [],
      savedViews: { storageKey: "people", storage: null },
    });
    expect(configured.map(({ id }) => id)).toEqual([
      ...FIXED_MEMBERS,
      "grouping",
      "bulk-actions",
      "filters",
      "header-filters",
      "saved-views",
    ]);
  });

  it("mounts the preset's controls with this kit", async () => {
    const wrapper = mount(
      () =>
        h(DataTable<{ id: string; name: string }>, {
          data: [{ id: "ada", name: "Ada" }],
          columns: [{ key: "name", header: "Name", sortable: true }],
          rowKey: (row: { id: string }) => row.id,
          forceMobile: false,
          features: standardFeatures(),
        }),
      { global: { plugins: [Quasar] }, attachTo: document.body }
    );
    await nextTick();
    const missing = [
      "column-menu-button",
      "density-toggle",
      "export-csv-button",
      "footer",
    ].filter(
      (part) => !wrapper.find(`[data-adapttable-part="${part}"]`).exists()
    );
    expect(missing).toEqual([]);
    wrapper.unmount();
  });
});
