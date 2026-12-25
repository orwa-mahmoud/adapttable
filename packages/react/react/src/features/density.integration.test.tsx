import type { TableDensity } from "@adapttable/core";
import { act, cleanup, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { createMemoryAdapter } from "../url/adapter";
import {
  type DataTableShellResult,
  useDataTableShell,
} from "../useDataTableShell";
import { DataTableShellView } from "./chromeBodyGate";
import { densityChooser } from "./density";
import { FeatureProviders } from "./providers";
import { applyTableFeatures, type TableFeature } from "./tableFeature";
import { urlState, type UrlStateOptions } from "./url-state";

/** Where the density a reader picks is kept. */
interface Row {
  id: string;
}

function mount({
  address,
  features = [densityChooser()],
  ...options
}: {
  readonly features?: readonly TableFeature<Row>[];
  /** Where the table keeps its view in the address, if it does. */
  readonly address?: UrlStateOptions;
  readonly density?: TableDensity;
  readonly defaultDensity?: TableDensity;
}) {
  const props = applyTableFeatures({
    data: [{ id: "a" }],
    columns: [{ key: "id", header: "Id" }],
    rowKey: (row: Row) => row.id,
    forceMobile: false,
    ...options,
    features: address ? [urlState(address), ...features] : features,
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
    const table = mount({
      address: { adapter: urlAdapter, key: "people" },
    });
    expect(table().density).toBe("comfortable");
    act(() => {
      table().chromeProps.onDensityChange("compact");
    });
    expect(table().density).toBe("compact");
    cleanup();
    expect(urlAdapter.getSearch()).toContain("compact");
    expect(
      mount({
        address: { adapter: urlAdapter, key: "people" },
      })().density
    ).toBe("compact");
    cleanup();
    expect(
      mount({ address: { adapter: urlAdapter, key: "teams" } })().density
    ).toBe("comfortable");
  });

  it("follows the address, so a saved view brings it back", () => {
    const urlAdapter = createMemoryAdapter("");
    const table = mount({ address: { adapter: urlAdapter } });
    act(() => {
      urlAdapter.setSearch("?density=compact");
    });
    expect(table().density).toBe("compact");
  });

  it("stays out of the address of a table that keeps none", () => {
    const before = globalThis.location.search;
    const table = mount({});
    act(() => {
      table().chromeProps.onDensityChange("compact");
    });
    expect(table().density).toBe("compact");
    cleanup();
    expect(globalThis.location.search).toBe(before);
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
