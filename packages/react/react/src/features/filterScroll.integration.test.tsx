import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { useFrontendData } from "../source/useFrontendData";
import {
  type DataTableShellResult,
  useDataTableShell,
} from "../useDataTableShell";
import { DataTableShellView } from "./chromeBodyGate";
import { filters } from "./filters";
import { FeatureProviders } from "./providers";
import { applyTableFeatures } from "./tableFeature";

interface Row {
  id: string;
  team: string;
}
const ROWS: Row[] = [
  { id: "a", team: "Core" },
  { id: "b", team: "Web" },
];
const columns: ColumnDef<Row>[] = [{ key: "team", header: "Team" }];

function mount(scrollToTopOnChange?: boolean) {
  const props = applyTableFeatures({
    features: [filters<Row>([{ key: "team", type: "text", label: "Team" }])],
    data: ROWS,
    columns,
    rowKey: (r: Row) => r.id,
    urlSync: false,
    forceMobile: false,
    scrollToTopOnChange,
  });
  let latest: DataTableShellResult<Row> | undefined;
  function Shell() {
    return (
      <DataTableShellView<Row> shell={useDataTableShell(props, () => null)}>
        {(view) => {
          latest = view;
          return <div ref={view.rootRef} data-testid="root" />;
        }}
      </DataTableShellView>
    );
  }
  const { getByTestId } = render(
    <FeatureProviders props={props}>
      <Shell />
    </FeatureProviders>
  );
  vi.spyOn(getByTestId("root"), "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, -400, 800, 900)
  );
  return () => latest!;
}

const OWN_FEATURES = [
  filters<Row>([{ key: "team", type: "text", label: "Team" }]),
];

/** A table over a source whose filter tree the host holds. */
function OwnTree({ value }: Readonly<{ value: unknown }>) {
  const source = useFrontendData<Row>({
    data: ROWS,
    columns,
    getRowId: (row) => row.id,
    urlSync: false,
  });
  const props = applyTableFeatures({
    features: OWN_FEATURES,
    source: {
      ...source,
      filterTree: {
        combinator: "and" as const,
        conditions: [{ key: "team", op: "eq", value }],
      },
    },
    columns,
    rowKey: (row: Row) => row.id,
    urlSync: false,
    forceMobile: false,
  });
  return (
    <FeatureProviders props={props}>
      <DataTableShellView<Row> shell={useDataTableShell(props, () => null)}>
        {(view) => <div ref={view.rootRef} data-testid="root" />}
      </DataTableShellView>
    </FeatureProviders>
  );
}

const filterByTeam = (view: () => DataTableShellResult<Row>, team = "Core") =>
  act(async () => {
    view().source.setExtra("team", team);
    await Promise.resolve();
  });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("a filter set on the first page", () => {
  it("scrolls back to the table's top", async () => {
    const scrollBy = vi.spyOn(window, "scrollBy").mockReturnValue(undefined);
    const view = mount();
    expect(scrollBy).not.toHaveBeenCalled();

    await filterByTeam(view);
    expect(scrollBy).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ top: -408 })
    );
  });

  it("scrolls again when the filter takes another value", async () => {
    const scrollBy = vi.spyOn(window, "scrollBy").mockReturnValue(undefined);
    const view = mount();
    await filterByTeam(view);
    await filterByTeam(view, "Web");
    expect(scrollBy).toHaveBeenCalledTimes(2);
  });

  it("never writes out the values of the host's own filter tree", async () => {
    const scrollBy = vi.spyOn(window, "scrollBy").mockReturnValue(undefined);
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    const { rerender, getByTestId } = render(<OwnTree value="Core" />);
    vi.spyOn(getByTestId("root"), "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, -400, 800, 900)
    );
    const filterBy = (value: unknown) =>
      act(async () => {
        rerender(<OwnTree value={value} />);
        await Promise.resolve();
      });
    await filterBy(loop);
    await filterBy(10n);
    expect(scrollBy).toHaveBeenCalledTimes(2);
    await filterBy(10n);
    expect(scrollBy).toHaveBeenCalledTimes(2);
  });

  it("leaves the page where it is when the table is told to", async () => {
    const scrollBy = vi.spyOn(window, "scrollBy").mockReturnValue(undefined);
    await filterByTeam(mount(false));
    expect(scrollBy).not.toHaveBeenCalled();
  });
});
