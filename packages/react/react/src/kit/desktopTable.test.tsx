/**
 * The shared desktop table drawn with native elements: which cells draw again
 * when something else on the table changes, and what each cell's style holds.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { type CSSProperties, useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";

import type { ColumnDef } from "../columnDef";
import { useTableFeatures } from "../features/featureHost";
import { FeatureProviders } from "../features/providers";
import { useFrontendData } from "../source/useFrontendData";
import { createMemoryAdapter } from "../url/adapter";
import { createDesktopTable, type KitDesktopPaint } from "./desktopTable";
import {
  type KitTable,
  type KitTableProps,
  TableComposition,
} from "./tableComposition";

interface Row {
  id: string;
  name: string;
  city: string;
}

const ROWS: Row[] = [
  { id: "a", name: "Ada", city: "Dubai" },
  { id: "b", name: "Bob", city: "Doha" },
];
const COLUMNS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (row) => row.name },
  { key: "city", header: "City", accessor: (row) => row.city, align: "end" },
];
const rowKey = (row: Row) => row.id;

const PAINT: KitDesktopPaint = {
  rail: () => undefined,
  cell: (pin) => (pin ? { ...pin, background: "Canvas" } : undefined),
  selectedCell: {},
  headRail: () => undefined,
  leaf: (leaf) => leaf.style,
  group: () => ({}),
  resizeHandle: (style) => style,
};

/** The style of every data cell drawn since the last reset. */
const drawn: (CSSProperties | undefined)[] = [];

const DesktopTable = createDesktopTable<object>({
  widths: { expansion: 40, selection: 40, actions: 80 },
  Row: ({ kind: _kind, elementRef, selected: _selected, ...rest }) => (
    <tr ref={elementRef} {...rest} />
  ),
  Cell: ({ kind, ...rest }) => {
    if (kind === "data") drawn.push(rest.style);
    return <td {...rest} />;
  },
  HeaderCell: ({ kind: _kind, railWidth: _railWidth, ...rest }) => (
    <th {...rest} />
  ),
  Foot: (props) => <tfoot {...props} />,
  Checkbox: ({ checked, onCheckedChange, "aria-label": label }) => (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      onChange={(event) => onCheckedChange(event.currentTarget.checked)}
    />
  ),
  SortLabel: ({ buttonProps, children }) => (
    <button {...buttonProps} type="button">
      {children}
    </button>
  ),
  RowActions: () => null,
  usePaint: () => PAINT,
  useChrome: () => ({}),
});

const kit: KitTable = {
  Frame: ({ rootProps, rootRef, toolbar, main }) => (
    <div ref={rootRef} {...rootProps}>
      {toolbar}
      {main}
    </div>
  ),
  toolbar: (props) => <input {...props.table.getSearchInputProps()} />,
  body: (view) => <DesktopTable {...view.tableProps} />,
  skeleton: () => null,
  empty: () => null,
  error: () => null,
  footer: () => null,
};

type Override = Partial<Omit<KitTableProps<Row>, "mode" | "source">>;

function Table({ override }: { readonly override?: Override }) {
  const [urlAdapter] = useState(() => createMemoryAdapter(""));
  const source = useFrontendData<Row>({
    data: ROWS,
    urlAdapter,
    columns: COLUMNS,
  });
  const props = useTableFeatures<KitTableProps<Row>>({
    columns: COLUMNS,
    rowKey,
    source,
    forceMobile: false,
    ...override,
  });
  return (
    <FeatureProviders props={props}>
      <TableComposition<Row> props={props} kit={kit} />
    </FeatureProviders>
  );
}

const cellOf = (text: string) => screen.getByText(text).closest("td")!;

beforeEach(() => {
  drawn.length = 0;
});

describe("the shared desktop table", () => {
  it("draws no data cell again for a search keystroke", () => {
    render(<Table />);
    expect(drawn.length).toBeGreaterThan(0);
    drawn.length = 0;
    const search = screen.getByRole("searchbox");
    act(() => {
      fireEvent.change(search, { target: { value: "a" } });
    });
    expect(search).toHaveValue("a");
    expect(drawn).toHaveLength(0);
  });

  it("gives every cell of a plain column the same style object", () => {
    render(<Table />);
    const styles = new Set(drawn);
    // One for the Name column (none of its own) and one for the City
    // column's alignment: four cells, two styles.
    expect(drawn).toHaveLength(4);
    expect(styles.size).toBe(2);
    expect(cellOf("Dubai").style.textAlign).toBe("end");
    expect(cellOf("Doha").style.textAlign).toBe("end");
  });
});
