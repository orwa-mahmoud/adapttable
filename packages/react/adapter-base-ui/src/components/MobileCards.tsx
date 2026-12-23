/** The card list, drawn by the binding with Base UI's cards. */
import {
  createMobileCards,
  type KitCardRegions,
  type KitCardSelectProps,
  type KitCardsLook,
  type KitCardTextProps,
  type KitMobileCardsProps,
  type KitSummaryField,
} from "@adapttable/react/adapter";
import {
  type ComponentProps,
  createContext,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  useContext,
  useId,
} from "react";

import { Box, Card, Flex, Separator, Text } from "../ui";
import { Checkbox } from "./primitives";
import { RowActionButtons } from "./RowActionButtons";

/** The card class the host gave, for the summary card the binding draws. */
const CardClass = createContext<string | undefined>(undefined);

/** Whether a region drew anything. */
const drawn = (node: ReactNode): boolean =>
  node !== null && node !== undefined && node !== false;

/**
 * A card in three parts: a header line with the tree and select controls,
 * the row's title and the expand toggle; the fields; then reordering,
 * editing and the row's actions on one line under a separator, and the
 * detail.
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
  return (
    <Flex direction="column" gap={compact ? "2" : "3"}>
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
          <Separator />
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

const TITLE: CSSProperties = { flex: 1, minWidth: 0, fontSize: "1rem" };

/** Edit and the row's actions sit together at the line's end. */
const AT_END: CSSProperties = { marginInlineStart: "auto" };

const INHERIT_COLOR: CSSProperties = { color: "inherit" };

function FieldLabel({
  labelled: _labelled,
  ...rest
}: Readonly<KitCardTextProps>) {
  return <Text as="div" size="1" style={INHERIT_COLOR} {...rest} />;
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

const UPPERCASE: CSSProperties = { textTransform: "uppercase" };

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
      {fields.map(({ key, label, value }) => (
        <Box key={key} data-adapttable-part="card-row" mb={compact ? "1" : "2"}>
          {label && (
            <Text
              data-adapttable-part="card-label"
              as="div"
              size="1"
              color="gray"
              style={UPPERCASE}
            >
              {label}
            </Text>
          )}
          <Text as="div" size="2" weight="bold">
            {value}
          </Text>
        </Box>
      ))}
    </Card>
  );
}

const LOOK: KitCardsLook = {
  // One field to a line, 8 px apart, at body size.
  grid: (compact) => ({
    display: "grid",
    gap: compact ? "0.25rem" : "0.5rem",
    minWidth: 0,
    fontSize: "0.875rem",
  }),
  // The label beside its value; an unlabelled value spans the line.
  field: (labelled, compact) =>
    labelled
      ? {
          display: "grid",
          gridTemplateColumns: "minmax(6rem, 2fr) minmax(0, 3fr)",
          columnGap: compact ? "0.5rem" : "1rem",
          alignItems: "baseline",
          minWidth: 0,
          overflowWrap: "anywhere",
        }
      : { minWidth: 0, overflowWrap: "anywhere" },
  actions: { display: "flex", flexWrap: "wrap", gap: "var(--adapttable-gap)" },
  detail: {},
};

const useLook = (): KitCardsLook => LOOK;

/**
 * Stable list elements. A spacer stays a plain box, and a group card already
 * draws its own surface, so it is not wrapped again.
 */
function CardHost(
  props: ComponentProps<typeof Card> & {
    readonly "data-passthrough"?: string;
    readonly "data-adapttable-part"?: string;
  }
) {
  if (props["data-adapttable-part"] === "virtual-spacer") {
    return <Box aria-hidden style={{ height: props.style?.height }} />;
  }
  if (props["data-passthrough"] != null) return <>{props.children}</>;
  return <Card {...props} />;
}

interface BaseUiCardsProps {
  readonly size: "1" | "2" | "3";
  /** Class hook for each card. */
  readonly className?: string;
}

const Cards = /* @__PURE__ */ createMobileCards<BaseUiCardsProps>({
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

/** Mobile Base UI card list. */
export function MobileCards<TRow>(
  props: Readonly<KitMobileCardsProps<TRow, BaseUiCardsProps>>
): ReactElement {
  return (
    <CardClass.Provider value={props.className}>
      <Cards {...props} />
    </CardClass.Provider>
  );
}
