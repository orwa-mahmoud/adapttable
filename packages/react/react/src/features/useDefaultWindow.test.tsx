import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ColumnDef } from "../columnDef";
import { useDefaultWindow } from "./useDefaultWindow";

interface Row {
  id: string;
}
const columns: ColumnDef<Row>[] = [{ key: "id", accessor: (row) => row.id }];
const rows = (count: number): Row[] =>
  Array.from({ length: count }, (_, index) => ({ id: String(index) }));

function windowed(
  count: number,
  extra: { readonly forceMobile?: boolean } = {}
) {
  return renderHook(() =>
    useDefaultWindow({
      columns,
      data: rows(count),
      rowKey: (row) => row.id,
      paginationMode: "infinite",
      ...extra,
    })
  );
}

describe("useDefaultWindow", () => {
  it("keeps a desktop table direct", () => {
    const { result } = windowed(5000);
    expect(result.current.features).toBeUndefined();
  });

  it("windows a phone table at 1,000 rows and not below", async () => {
    const below = windowed(999, { forceMobile: true });
    expect(below.result.current.features).toBeUndefined();
    const above = windowed(1000, { forceMobile: true });
    await waitFor(() => {
      expect(
        above.result.current.features?.some(
          (feature) => !Array.isArray(feature) && feature.id === "virtualize"
        )
      ).toBe(true);
    });
  });

  it("keeps an explicit virtualize(false)", () => {
    const held = renderHook(() =>
      useDefaultWindow({
        columns,
        data: rows(5000),
        rowKey: (row) => row.id,
        paginationMode: "infinite",
        forceMobile: true,
        features: [
          {
            id: "virtualize",
            apply: () => ({ virtualize: false }),
          },
        ],
      })
    );
    const feature = held.result.current.features?.[0];
    expect(
      feature && !Array.isArray(feature) ? feature.apply?.({}) : undefined
    ).toEqual({
      virtualize: false,
    });
  });
});
