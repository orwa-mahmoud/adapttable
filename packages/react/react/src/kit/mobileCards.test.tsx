/**
 * The shared card list drawn with native elements: which cards draw again
 * when something else on the table changes.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";

import { createAdapterCardsFeature } from "../adapterFeatures/cards";
import { createAdapterSearchFeature } from "../adapterFeatures/search";
import type { ColumnDef } from "../columnDef";
import { selection } from "../features/factories";
import { useTableFeatures } from "../features/featureHost";
import { FeatureProviders, FeatureSlot } from "../features/providers";
import { useFrontendData } from "../source/useFrontendData";
import { createMemoryAdapter } from "../url/adapter";
import {
  createMobileCards,
  type KitCardsLook,
  type KitMobileCards,
} from "./mobileCards";
import { SEARCH_FIELD } from "./searchRegion";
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
  body: () => null,
  skeleton: () => null,
  empty: () => null,
  error: () => null,
  footer: () => null,
};

const cards = createAdapterCardsFeature({
  Cards: ({ view }) => <MobileCards {...view.tableProps} />,
  SortChoice: () => null,
});

const FEATURES = [cards(), searchField(), selection()];

function Table({
  features = () => FEATURES,
}: {
  readonly features?: () => typeof FEATURES;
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
    forceMobile: true,
    features: features(),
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

  it("draws only that card when the host writes its features inline", () => {
    render(<Table features={() => [cards(), searchField(), selection()]} />);
    drawn.cards = 0;
    fireEvent.click(screen.getByRole("button", { name: "Rename Ada" }));
    expect(screen.getByText("Adele")).toBeInTheDocument();
    expect(drawn.cards).toBe(1);
  });
});

describe("a card's title line", () => {
  const TITLED: ColumnDef<Row>[] = [
    { key: "id", header: "Id", accessor: (row) => row.id },
    {
      key: "name",
      header: "Name",
      mobileLabel: "",
      accessor: (row) => row.name,
    },
  ];

  /** A card list whose frame puts the title above the body. */
  function cardsOf(
    splitTitle: boolean | undefined,
    over: Partial<KitMobileCards<object>> = {}
  ) {
    return createMobileCards<object>({
      CardFrame: ({ title, body }) => (
        <>
          <header data-testid="title">{title}</header>
          <div data-testid="body">{body}</div>
        </>
      ),
      splitTitle,
      FieldLabel: ({ labelled: _labelled, ...rest }) => <span {...rest} />,
      FieldValue: ({ labelled: _labelled, ...rest }) => <span {...rest} />,
      Select: () => null,
      RowActions: () => null,
      SummaryCard: () => null,
      summaryPlacement: "after-list",
      useLook: () => LOOK,
      compact: () => false,
      cardProps: () => ({}),
      extraCell: (_part, content) => content,
      useChrome: () => ({}),
      ...over,
    });
  }

  function TitledTable({
    cards: Cards,
    renderCard,
    summaryRow,
  }: Readonly<{
    cards: ReturnType<typeof cardsOf>;
    summaryRow?: NonNullable<KitTableProps<Row>["summaryRow"]>;
    renderCard?: NonNullable<KitTableProps<Row>["renderCard"]>;
  }>) {
    const [urlAdapter] = useState(() => createMemoryAdapter(""));
    const source = useFrontendData<Row>({
      data: ROWS.slice(0, 1),
      urlAdapter,
      columns: TITLED,
    });
    const props = useTableFeatures<KitTableProps<Row>>({
      columns: TITLED,
      rowKey,
      source,
      forceMobile: true,
      renderCard,
      summaryRow,
    });
    return (
      <FeatureProviders props={props}>
        <TableComposition<Row>
          props={props}
          kit={{ ...kit, body: (view) => <Cards {...view.tableProps} /> }}
        />
      </FeatureProviders>
    );
  }

  it("hands a kit that splits it the first field without a label, in a field's own parts", () => {
    render(<TitledTable cards={cardsOf(true)} />);
    const title = screen.getByTestId("title");
    expect(title).toHaveTextContent("Ada");
    expect(
      title.querySelector('[data-adapttable-part="card-row"]')
    ).not.toBeNull();
    expect(
      title.querySelector('[data-adapttable-part="card-value"]')
    ).not.toBeNull();
    const body = screen.getByTestId("body");
    expect(body).toHaveTextContent("a");
    expect(body).not.toHaveTextContent("Ada");
    expect(
      body.querySelectorAll('[data-adapttable-part="card-row"]')
    ).toHaveLength(1);
  });

  it("keeps that field in the body for a kit that does not split it", () => {
    render(<TitledTable cards={cardsOf(undefined)} />);
    expect(screen.getByTestId("title")).toBeEmptyDOMElement();
    expect(screen.getByTestId("body")).toHaveTextContent("Ada");
    expect(
      screen
        .getByTestId("body")
        .querySelectorAll('[data-adapttable-part="card-row"]')
    ).toHaveLength(2);
  });

  it("gives a card the host draws itself no title", () => {
    render(
      <TitledTable
        cards={cardsOf(true)}
        renderCard={(row) => <p>{`own card of ${row.name}`}</p>}
      />
    );
    expect(screen.getByTestId("title")).toBeEmptyDOMElement();
    expect(screen.getByTestId("body")).toHaveTextContent("own card of Ada");
  });

  it("ends the list with the summary card for a kit that asks for it there", () => {
    const SummaryCard: KitMobileCards<object>["SummaryCard"] = ({ totals }) => (
      <section aria-label="Totals">{totals}</section>
    );
    const totals = () => screen.getByRole("region", { name: "Totals" });
    const summaryRow = () => ({ id: "1 row" });
    const { unmount } = render(
      <TitledTable
        cards={cardsOf(undefined, {
          SummaryCard,
          summaryPlacement: "last-card",
        })}
        summaryRow={summaryRow}
      />
    );
    const card = totals().closest("li")!;
    expect(card).toHaveAttribute("data-adapttable-part", "card");
    expect(card.nextElementSibling).toBeNull();
    unmount();
    render(
      <TitledTable
        cards={cardsOf(undefined, { SummaryCard })}
        summaryRow={summaryRow}
      />
    );
    expect(totals().closest("li")).toBeNull();
  });

  it("hands the summary card its totals in a field's own parts", () => {
    const cards = cardsOf(undefined, {
      SummaryCard: ({ totals }) => (
        <section aria-label="Totals">{totals}</section>
      ),
      useLook: () => ({ ...LOOK, total: { fontWeight: 600 } }),
    });
    render(<TitledTable cards={cards} summaryRow={() => ({ id: "1 row" })} />);
    const totals = screen.getByRole("region", { name: "Totals" });
    expect(
      totals.querySelectorAll('[data-adapttable-part="card-row"]')
    ).toHaveLength(1);
    expect(
      totals.querySelector('[data-adapttable-part="card-label"]')
    ).toHaveTextContent("Id");
    expect(screen.getByText("1 row")).toHaveStyle({ fontWeight: 600 });
  });
});
