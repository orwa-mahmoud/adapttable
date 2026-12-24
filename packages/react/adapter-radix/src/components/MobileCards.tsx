/** The card list, drawn by the binding with Radix Themes' cards. */
import {
  createMobileCards,
  type KitCardRegions,
  type KitCardSelectProps,
  type KitCardsLook,
  type KitCardTextProps,
  type KitMobileCardsProps,
  type KitSummaryField,
} from "@adapttable/react/adapter";
import { Box, Card, Flex, Separator, Text } from "@radix-ui/themes";
import {
  type ComponentPropsWithoutRef,
  createContext,
  type CSSProperties,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useContext,
  useId,
} from "react";

import { Checkbox } from "./primitives";
import { RowActionButtons } from "./RowActionButtons";

/** The card class the host gave, for the summary card the binding draws. */
const CardClass = createContext<string | undefined>(undefined);

/** Whether a region drew anything. */
const drawn = (node: ReactNode): boolean =>
  node !== null && node !== undefined && node !== false;

/**
 * A card in Radix Themes' own parts: a header `Flex` with the tree and select
 * controls, the row's title at `size="3"` and the expand toggle; the fields;
 * reordering, editing and the row's actions on one line under a `Separator`;
 * then the detail.
 */
function CardFrame({
  tree,
  select,
  expand,
  title,
  body,
  reorder,
  rowEdit,
  actions,
  detail,
  compact,
}: Readonly<KitCardRegions>) {
  const header = drawn(tree) || drawn(select) || drawn(title) || drawn(expand);
  const footer = drawn(reorder) || drawn(rowEdit) || drawn(actions);
  const gap = compact ? "2" : "3";
  return (
    <Flex direction="column" gap={gap}>
      {header && (
        <Flex align="center" gap="2">
          {tree}
          {select}
          <Text as="div" size="3" weight="bold" style={TITLE}>
            {title}
          </Text>
          {expand}
        </Flex>
      )}
      {body}
      {footer && (
        <>
          <Separator size="4" />
          <Flex align="center" gap="2" wrap="wrap">
            {reorder}
            <Flex align="center" gap="2" wrap="wrap" style={AT_END}>
              {rowEdit}
              {actions}
            </Flex>
          </Flex>
        </>
      )}
      {detail}
    </Flex>
  );
}

const TITLE: CSSProperties = { flex: 1, minWidth: 0 };

/** Edit and the row's actions sit together at the line's end. */
const AT_END: CSSProperties = { marginInlineStart: "auto" };

function FieldLabel({
  labelled: _labelled,
  ...rest
}: Readonly<KitCardTextProps>) {
  return <Text as="div" size="1" color="gray" {...rest} />;
}

/**
 * Cells are any React node, often block elements, so the value is a div. An
 * unlabelled value takes the type of where it sits: the title's in the
 * header, the body's among the fields.
 */
function FieldValue({ labelled, ...rest }: Readonly<KitCardTextProps>) {
  return labelled ? <Text as="div" size="2" {...rest} /> : <Box {...rest} />;
}

const SELECT_TARGET: CSSProperties = {
  display: "inline-flex",
  minWidth: 44,
  minHeight: 44,
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
};

/** The row's checkbox inside a 44 px label, so the whole target toggles it. */
function Select({
  checked,
  onToggle,
  "aria-label": label,
}: Readonly<KitCardSelectProps>) {
  const id = useId();
  return (
    <label htmlFor={id} style={SELECT_TARGET}>
      <Checkbox
        id={id}
        aria-label={label}
        checked={checked}
        onToggle={onToggle}
      />
    </label>
  );
}

/** A total stands out from the rows' values. */
const TOTAL: CSSProperties = { fontWeight: 600 };

function SummaryCard({
  fields,
  compact,
}: Readonly<{ fields: readonly KitSummaryField[]; compact: boolean }>) {
  return (
    <Card
      data-adapttable-part="summary-card"
      size={compact ? "1" : "2"}
      role="listitem"
      className={useContext(CardClass)}
    >
      <div style={LOOK.grid(compact)}>
        {fields.map(({ key, label, value }) => (
          <div
            key={key}
            data-adapttable-part="card-row"
            style={LOOK.field(Boolean(label), compact)}
          >
            {label && (
              <FieldLabel labelled data-adapttable-part="card-label">
                {label}
              </FieldLabel>
            )}
            <FieldValue
              labelled={Boolean(label)}
              data-adapttable-part="card-value"
            >
              <div style={TOTAL}>{value}</div>
            </FieldValue>
          </div>
        ))}
      </div>
    </Card>
  );
}

const LOOK: KitCardsLook = {
  // One field to a line, 8 px apart, at body size.
  grid: (compact) => ({
    display: "grid",
    gap: compact ? "var(--space-1)" : "var(--space-2)",
    minWidth: 0,
    fontSize: "var(--font-size-2)",
    lineHeight: "var(--line-height-2)",
  }),
  // The label beside its value; an unlabelled value spans the line.
  field: (labelled, compact) =>
    labelled
      ? {
          display: "grid",
          gridTemplateColumns: "minmax(6rem, 2fr) minmax(0, 3fr)",
          columnGap: compact ? "var(--space-2)" : "var(--space-4)",
          alignItems: "baseline",
          minWidth: 0,
          overflowWrap: "anywhere",
        }
      : { minWidth: 0, overflowWrap: "anywhere" },
  actions: { display: "flex", flexWrap: "wrap", gap: "var(--space-2)" },
  detail: {},
};

const useLook = (): KitCardsLook => LOOK;

/** A row's card; a selected one takes the accent colour around its own edge. */
const CardHost = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  ComponentPropsWithoutRef<typeof Card> & { readonly "data-selected"?: string }
>(function CardHost(props, ref) {
  if (props["data-selected"] == null) return <Card ref={ref} {...props} />;
  return <Card ref={ref} {...props} style={{ ...props.style, ...SELECTED }} />;
});

const SELECTED: CSSProperties = { boxShadow: "0 0 0 2px var(--accent-9)" };

interface RadixCardsProps {
  readonly size: "1" | "2" | "3";
  /** Class hook for each card. */
  readonly className?: string;
}

const Cards = /* @__PURE__ */ createMobileCards<RadixCardsProps>({
  CardFrame,
  FieldLabel,
  FieldValue,
  Select,
  RowActions: RowActionButtons,
  SummaryCard,
  summaryPlacement: "after-list",
  useLook,
  splitTitle: true,
  compact: (props) => props.size === "1",
  cardProps: (entry, props) => ({
    size: props.size === "1" ? "1" : "2",
    className:
      [props.className, entry.rowClass].filter(Boolean).join(" ") || undefined,
  }),
  extraCell: (part, content) => (
    <Box data-adapttable-part={part}>{content}</Box>
  ),
  useChrome: (props, compact) => ({
    hosts: { List: Flex, Card: CardHost },
    listProps: {
      direction: "column",
      gap: compact ? "2" : "3",
      role: "list",
      "aria-label": props.table.getTableProps()["aria-label"],
    },
    listStyle: { margin: undefined, padding: undefined },
  }),
});

/** Mobile Radix Themes card list. */
export function MobileCards<TRow>(
  props: Readonly<KitMobileCardsProps<TRow, RadixCardsProps>>
): ReactElement {
  return (
    <CardClass.Provider value={props.className}>
      <Cards {...props} />
    </CardClass.Provider>
  );
}
