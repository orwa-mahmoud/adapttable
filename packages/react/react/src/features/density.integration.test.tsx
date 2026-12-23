import type { TableDensity } from "@adapttable/core";
import { act, cleanup, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { createMemoryAdapter, type UrlStateAdapter } from "../url/adapter";
import {
  type DataTableShellResult,
  useDataTableShell,
} from "../useDataTableShell";
import { DataTableShellView } from "./chromeBodyGate";
import { densityChooser } from "./density";
import { FeatureProviders } from "./providers";
import { applyTableFeatures, type TableFeature } from "./tableFeature";

/** Where the density a reader picks is kept. */
interface Row {
  id: string;
}

function mount(options: {
  readonly features?: readonly TableFeature<Row>[];
  readonly urlAdapter?: UrlStateAdapter;
  readonly urlKey?: string;
  readonly urlSync?: boolean;
  readonly density?: TableDensity;
  readonly defaultDensity?: TableDensity;
}) {
  const props = applyTableFeatures({
    data: [{ id: "a" }],
    columns: [{ key: "id", header: "Id" }],
    rowKey: (row: Row) => row.id,
    forceMobile: false,
    features: [densityChooser()],
    ...options,
  });
  let latest: DataTableShellResult<Row> | undefined;
  function Shell() {
    return (
      <DataTableShellView<Row> shell={useDataTableShell(props, () => null)}>
        {(view) => {
          latest = view;
          return null;
        }}
      </DataTableShellView>
    );
  }
  render(
    <FeatureProviders props={props}>
      <Shell />
    </FeatureProviders>
  );
  return () => latest!;
}

describe("the density a reader picks", () => {
  it("is in the address, and is back after a reload", () => {
    const urlAdapter = createMemoryAdapter("");
    const table = mount({ urlAdapter, urlKey: "people" });
    expect(table().density).toBe("comfortable");
    act(() => {
      table().chromeProps.onDensityChange("compact");
    });
    expect(table().density).toBe("compact");
    cleanup();
    expect(urlAdapter.getSearch()).toContain("compact");
    expect(mount({ urlAdapter, urlKey: "people" })().density).toBe("compact");
    cleanup();
    expect(mount({ urlAdapter, urlKey: "teams" })().density).toBe(
      "comfortable"
    );
  });

  it("follows the address, so a saved view brings it back", () => {
    const urlAdapter = createMemoryAdapter("");
    const table = mount({ urlAdapter });
    act(() => {
      urlAdapter.setSearch("?density=compact");
    });
    expect(table().density).toBe("compact");
  });

  it("stays out of the address of a table that keeps none", () => {
    const urlAdapter = createMemoryAdapter("");
    const table = mount({ urlAdapter, urlSync: false });
    act(() => {
      table().chromeProps.onDensityChange("compact");
    });
    expect(table().density).toBe("compact");
    cleanup();
    expect(urlAdapter.getSearch()).toBe("");
  });

  it.each([{ features: [densityChooser()] }, { features: [] }])(
    "starts at the density the app names",
    ({ features }) => {
      const table = mount({ features, defaultDensity: "compact" });
      expect(table().density).toBe("compact");
      cleanup();
      const controlled = mount({
        features,
        defaultDensity: "compact",
        density: "comfortable",
      });
      expect(controlled().density).toBe("comfortable");
    }
  );
});
