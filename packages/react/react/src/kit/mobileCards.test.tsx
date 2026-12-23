/**
 * The shared card list drawn with native elements: which cards draw again
 * when something else on the table changes.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";

import type { ColumnDef } from "../columnDef";
import { selection } from "../features/factories";
import { useTableFeatures } from "../features/featureHost";
import { FeatureProviders } from "../features/providers";
import { useFrontendData } from "../source/useFrontendData";
import { createMemoryAdapter } from "../url/adapter";
import { createMobileCards, type KitCardsLook } from "./mobileCards";
import {
  type KitTable,
  type KitTableProps,
  TableComposition,
} from "./tableComposition";

interface Row {
  id: string;
  name: string;
}

const ROWS: Row[] = [
  { id: "a", name: "Ada" },
  { id: "b", name: "Bob" },
  { id: "c", name: "Cy" },
];
const COLUMNS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (row) => row.name },
];
const rowKey = (row: Row) => row.id;

const LOOK: KitCardsLook = {
  grid: () => ({}),
  field: () => ({}),
  actions: {},
  detail: {},
};

/** How many cards have drawn their regions since the last reset. */
const drawn = { cards: 0 };

const MobileCards = createMobileCards<object>({
  CardFrame: ({ select, body }) => {
    drawn.cards += 1;
    return (
      <>
        {select}
        {body}
      </>
    );
  },
  FieldLabel: ({ labelled: _labelled, ...rest }) => <span {...rest} />,
  FieldValue: ({ labelled: _labelled, ...rest }) => <span {...rest} />,
  Select: ({ checked, onToggle, "aria-label": label }) => (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      onChange={onToggle}
    />
  ),
  RowActions: () => null,
  SummaryCard: () => null,
  summaryPlacement: "after-list",
  useLook: () => LOOK,
  compact: () => false,
  cardProps: () => ({}),
  extraCell: (_part, content) => content,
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
  body: (view) => <MobileCards {...view.tableProps} />,
  skeleton: () => null,
  empty: () => null,
  error: () => null,
  footer: () => null,
};

const FEATURES = [selection()];

function Table() {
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
    forceMobile: true,
    features: FEATURES,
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

beforeEach(() => {
  drawn.cards = 0;
});

describe("the shared card list", () => {
  it("draws a card for each row", () => {
    render(<Table />);
    expect(screen.getByText("Ada")).toBeInTheDocument();
    expect(drawn.cards).toBe(3);
  });

  it("draws no card again for a search keystroke", () => {
    render(<Table />);
    drawn.cards = 0;
    const search = screen.getByRole("searchbox");
    act(() => {
      fireEvent.change(search, { target: { value: "a" } });
    });
    expect(search).toHaveValue("a");
    expect(drawn.cards).toBe(0);
  });

  it("draws only the card whose selection changed", () => {
    render(<Table />);
    drawn.cards = 0;
    fireEvent.click(screen.getAllByLabelText("Select row")[0]!);
    expect(screen.getAllByLabelText("Select row")[0]).toBeChecked();
    expect(drawn.cards).toBe(1);
  });

  it("draws only the card of the row the host replaced, with its new value", () => {
    render(<Table />);
    drawn.cards = 0;
    fireEvent.click(screen.getByRole("button", { name: "Rename Ada" }));
    expect(screen.getByText("Adele")).toBeInTheDocument();
    expect(screen.queryByText("Ada")).toBeNull();
    expect(drawn.cards).toBe(1);
  });
});
