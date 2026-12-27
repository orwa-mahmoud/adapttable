/**
 * The shared desktop table drawn with native elements: which cells draw again
 * when something else on the table changes, and what each cell's style holds.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { type CSSProperties, useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";

import { createAdapterSearchFeature } from "../adapterFeatures/search";
import { createAdapterSelectionFeature } from "../adapterFeatures/selection";
import type { ColumnDef } from "../columnDef";
import { useTableFeatures } from "../features/featureHost";
import {
  extendFeature,
  FeatureProviders,
  FeatureSlot,
  slotRender,
} from "../features/providers";
import { rowReorder } from "../features/row-reorder";
import { ROW_REORDER_HANDLE } from "../features/slotKeys";
import { useFrontendData } from "../source/useFrontendData";
import { createMemoryAdapter } from "../url/adapter";
import { createDesktopTable, type KitDesktopPaint } from "./desktopTable";
import { SEARCH_FIELD } from "./searchRegion";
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

/** A rail with a surface of its own, one object for every row. */
const RAIL: CSSProperties = { background: "Canvas", boxShadow: "0 1px 0 gray" };

const PAINT: KitDesktopPaint = {
  rail: () => RAIL,
  cell: (pin) => (pin ? { ...pin, background: "Canvas" } : undefined),
  selectedCell: {},
  headRail: () => undefined,
  leaf: (leaf) => leaf.style,
  group: () => ({}),
  resizeHandle: (style) => style,
};

/** The style of every data cell drawn since the last reset. */
const drawn: (CSSProperties | undefined)[] = [];
/** The id of every body row drawn since the last reset. */
const drawnRows: unknown[] = [];

const selection = createAdapterSelectionFeature(
  ({ checked, onCheckedChange, "aria-label": label }) => (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      onChange={(event) => onCheckedChange(event.currentTarget.checked)}
    />
  )
);

const DesktopTable = createDesktopTable<object>({
  widths: { expansion: 40, selection: 40, actions: 80 },
  Row: ({ kind, elementRef, selected: _selected, ...rest }) => {
    if (kind === "body") drawnRows.push(rest["data-row-id"]);
    return <tr ref={elementRef} {...rest} />;
  },
  Cell: ({ kind, ...rest }) => {
    if (kind === "data") drawn.push(rest.style);
    return <td {...rest} />;
  },
  HeaderCell: ({ kind: _kind, railWidth: _railWidth, ...rest }) => (
    <th {...rest} />
  ),
  Foot: (props) => <tfoot {...props} />,
  SortLabel: ({ buttonProps, children }) => (
    <button {...buttonProps} type="button">
      {children}
    </button>
  ),
  HeaderCaption: ({ title, children }) => (
    <span data-testid="kit-caption" data-tooltip={title}>
      {children}
    </span>
  ),
  usePaint: () => PAINT,
  useChrome: () => ({}),
});

const searchField = createAdapterSearchFeature(({ input }) => (
  <input {...input} />
));

const kit: KitTable = {
  Frame: ({ rootProps, rootRef, toolbar, main }) => (
    <div ref={rootRef} {...rootProps}>
      {toolbar}
      {main}
    </div>
  ),
  toolbar: ({ table }) => <FeatureSlot slot={SEARCH_FIELD} props={{ table }} />,
  body: (view) => <DesktopTable {...view.tableProps} />,
  skeleton: () => null,
  empty: () => null,
  error: () => null,
  footer: () => null,
};

type Override = Partial<Omit<KitTableProps<Row>, "mode" | "source">>;

const SELECTABLE: Override = { features: [searchField(), selection()] };

function Table({
  override,
  inline,
}: {
  readonly override?: Override;
  /** Builds the features anew on every render, as an inline array does. */
  readonly inline?: () => Override["features"];
}) {
  const [urlAdapter] = useState(() => createMemoryAdapter(""));
  const [data, setData] = useState(ROWS);
  const source = useFrontendData<Row>({
    data,
    urlAdapter,
    columns: COLUMNS,
  });
  const props = useTableFeatures<KitTableProps<Row>>({
    columns: COLUMNS,
    rowKey,
    source,
    forceMobile: false,
    ...override,
    ...(inline ? { features: inline() } : undefined),
  });
  return (
    <FeatureProviders props={props}>
      <button
        type="button"
        onClick={() =>
          setData((rows) =>
            rows.map((row) =>
              row.id === "a" ? { ...row, name: "Adele" } : row
            )
          )
        }
      >
        Rename Ada
      </button>
      <TableComposition<Row> props={props} kit={kit} />
    </FeatureProviders>
  );
}

const cellOf = (text: string) => screen.getByText(text).closest("td")!;

const reset = (): void => {
  drawn.length = 0;
  drawnRows.length = 0;
};

beforeEach(reset);

describe("the shared desktop table", () => {
  it("draws no data cell again for a search keystroke", () => {
    render(<Table override={{ features: [searchField()] }} />);
    expect(drawn.length).toBeGreaterThan(0);
    reset();
    const search = screen.getByRole("searchbox");
    act(() => {
      fireEvent.change(search, { target: { value: "a" } });
    });
    expect(search).toHaveValue("a");
    expect(drawn).toHaveLength(0);
    expect(drawnRows).toHaveLength(0);
  });

  it("draws only the row whose selection changed", () => {
    render(<Table override={SELECTABLE} />);
    reset();
    fireEvent.click(screen.getAllByLabelText("Select row")[0]!);
    expect(screen.getAllByLabelText("Select row")[0]).toBeChecked();
    expect(drawnRows).toEqual(["a"]);
  });

  it("draws only the row the host replaced, with its new value", () => {
    render(<Table />);
    reset();
    fireEvent.click(screen.getByRole("button", { name: "Rename Ada" }));
    expect(screen.getByText("Adele")).toBeInTheDocument();
    expect(screen.queryByText("Ada")).toBeNull();
    expect(drawnRows).toEqual(["a"]);
  });

  it("draws only that row when the host writes its features inline", () => {
    render(<Table inline={() => [selection()]} />);
    reset();
    fireEvent.click(screen.getByRole("button", { name: "Rename Ada" }));
    expect(screen.getByText("Adele")).toBeInTheDocument();
    expect(drawnRows).toEqual(["a"]);
  });

  it("draws an unsortable header's tooltip with the kit's caption", () => {
    render(
      <Table
        override={{
          columns: [
            { ...COLUMNS[0]!, headerTooltip: "Full name" },
            { ...COLUMNS[1]!, sortable: true },
          ],
        }}
      />
    );
    const caption = screen.getByTestId("kit-caption");

    expect(caption).toHaveTextContent("Name");
    expect(caption).toHaveAttribute("data-tooltip", "Full name");
    expect(caption.closest("[title]")).toBeNull();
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

  it("draws a drop line over a painted rail, and only on the row it lands on", () => {
    const reorder = extendFeature(
      rowReorder<Row>(() => undefined),
      [
        slotRender(
          ROW_REORDER_HANDLE,
          ({ reorder: state, rowId, localIndex }) => (
            <span {...state.dragProps(rowId, localIndex)}>grip</span>
          )
        ),
      ]
    );
    render(<Table override={{ features: [reorder] }} />);
    const railOf = (text: string) =>
      cellOf(text)
        .closest("tr")!
        .querySelector<HTMLElement>('[data-adapttable-part="reorder-cell"]')!;
    const store: Record<string, string> = {};
    const dataTransfer = {
      dropEffect: "none",
      effectAllowed: "all",
      setData: (type: string, value: string) => {
        store[type] = value;
      },
      getData: (type: string) => store[type] ?? "",
    };
    fireEvent.dragStart(screen.getAllByText("grip")[0]!, { dataTransfer });
    fireEvent.dragOver(cellOf("Bob").closest("tr")!, { dataTransfer });

    expect(cellOf("Bob").closest("tr")).toHaveAttribute("data-drop");
    // The kit's own shadow stays under the line.
    expect(railOf("Bob").style.boxShadow).toMatch(/^inset .+, 0 1px 0 gray$/);
    // A cell without a surface shows the line its row draws.
    expect(cellOf("Bob").style.boxShadow).toBe("");
    expect(railOf("Ada").style.boxShadow).toBe("0 1px 0 gray");
  });
});
