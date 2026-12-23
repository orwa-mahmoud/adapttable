/** The card list, drawn by the binding with Chakra's cards. */
import {
  createMobileCards,
  type KitCardRegions,
  type KitCardSelectProps,
  type KitCardsLook,
  type KitCardTextProps,
  type KitMobileCardsProps,
  type KitSummaryField,
} from "@adapttable/react/adapter";
import { Box, Card, HStack, Stack, Text } from "@chakra-ui/react";
import {
  type ComponentProps,
  createContext,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  useContext,
} from "react";

import { subtleText } from "../styles";
import { useAccentColor } from "./accent";
import { Checkbox } from "./primitives";
import { RowActionButtons } from "./RowActionButtons";

/** The card class the host gave, for the summary card the binding draws. */
const CardClass = createContext<string | undefined>(undefined);

/** Whether a region drew anything. */
const drawn = (node: ReactNode): boolean =>
  node !== null && node !== undefined && node !== false;

/**
 * A card in Chakra's own parts: `Card.Header` with the tree and select
 * controls, the row's `Card.Title` and the expand toggle; the fields in
 * `Card.Body`; reordering, editing and the row's actions in `Card.Footer`
 * under a border; then the detail.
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
  const pad = compact ? 3 : 4;
  return (
    <>
      {header && (
        <Card.Header
          p={pad}
          pb={0}
          flexDirection="row"
          alignItems="center"
          gap={2}
        >
          {tree}
          {select}
          <Card.Title
            as="div"
            flex="1"
            minW={0}
            fontSize="md"
            fontWeight="semibold"
          >
            {title}
          </Card.Title>
          {expand}
        </Card.Header>
      )}
      <Card.Body p={pad}>{body}</Card.Body>
      {footer && (
        <Card.Footer
          px={pad}
          py={compact ? 1 : 2}
          borderTopWidth="1px"
          flexWrap="wrap"
          gap={2}
        >
          {reorder}
          <HStack gap={2} wrap="wrap" ms="auto">
            {rowEdit}
            {actions}
          </HStack>
        </Card.Footer>
      )}
      {drawn(detail) && (
        <Card.Body p={pad} pt={0}>
          {detail}
        </Card.Body>
      )}
    </>
  );
}

function FieldLabel({
  labelled: _labelled,
  ...rest
}: Readonly<KitCardTextProps>) {
  return <Text fontSize="xs" {...subtleText} {...rest} />;
}

/**
 * Cells are any React node, often block elements, so the value is a div. An
 * unlabelled value takes the type of where it sits: the title's in the
 * header, the body's among the fields.
 */
function FieldValue({ labelled, ...rest }: Readonly<KitCardTextProps>) {
  return labelled ? (
    <Text as="div" fontSize="sm" {...rest} />
  ) : (
    <Box {...rest} />
  );
}

function Select({
  checked,
  onToggle,
  "aria-label": label,
}: Readonly<KitCardSelectProps>) {
  return <Checkbox aria-label={label} checked={checked} onToggle={onToggle} />;
}

function SummaryCard({
  fields,
  compact,
}: Readonly<{ fields: readonly KitSummaryField[]; compact: boolean }>) {
  return (
    <Card.Root
      data-adapttable-part="summary-card"
      variant="outline"
      role="listitem"
      className={useContext(CardClass)}
    >
      <Card.Body p={compact ? 3 : 4}>
        {fields.map(({ key, label, value }) => (
          <Box key={key} data-adapttable-part="card-row" mb={compact ? 1 : 2}>
            {label && (
              <Text
                data-adapttable-part="card-label"
                fontSize="xs"
                {...subtleText}
                textTransform="uppercase"
              >
                {label}
              </Text>
            )}
            <Text fontSize="sm" fontWeight="semibold">
              {value}
            </Text>
          </Box>
        ))}
      </Card.Body>
    </Card.Root>
  );
}

const LOOK: KitCardsLook = {
  // One field to a line, at body size.
  grid: (compact) => ({
    display: "grid",
    gap: compact ? "0.25rem" : "0.5rem",
    minWidth: 0,
    fontSize: "var(--chakra-font-sizes-sm)",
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
  actions: { display: "flex", flexWrap: "wrap", gap: "0.5rem" },
  detail: {},
};

const useLook = (): KitCardsLook => LOOK;

/**
 * Stable list elements. A spacer stays a plain box, and a group card already
 * draws its own surface, so it is not wrapped again.
 */
function CardHost(props: {
  readonly children?: ReactNode;
  readonly style?: CSSProperties;
  readonly "data-passthrough"?: string;
  readonly "data-adapttable-part"?: string;
}) {
  if (props["data-adapttable-part"] === "virtual-spacer") {
    const height = props.style?.height;
    return <Box aria-hidden h={height == null ? undefined : `${height}px`} />;
  }
  if (props["data-passthrough"] != null) return <>{props.children}</>;
  return <SelectableCard {...props} />;
}

const SELECTED = { borderColor: "colorPalette.solid" } as const;

/** A row's card; a selected one takes the accent colour on its border. */
function SelectableCard(props: Readonly<ComponentProps<typeof Card.Root>>) {
  return (
    <Card.Root
      colorPalette={useAccentColor()}
      _selected={SELECTED}
      {...props}
    />
  );
}

interface ChakraCardsProps {
  readonly size: "sm" | "md" | "lg";
  /** Class hook for each card. */
  readonly className?: string;
}

const Cards = /* @__PURE__ */ createMobileCards<ChakraCardsProps>({
  CardFrame,
  FieldLabel,
  FieldValue,
  Select,
  RowActions: RowActionButtons,
  SummaryCard,
  summaryPlacement: "after-list",
  useLook,
  splitTitle: true,
  compact: (props) => props.size === "sm",
  cardProps: (entry, props) => ({
    variant: "outline",
    className:
      [props.className, entry.rowClass].filter(Boolean).join(" ") || undefined,
  }),
  extraCell: (part, content) => (
    <Card.Body data-adapttable-part={part}>{content}</Card.Body>
  ),
  useChrome: (props, compact) => ({
    hosts: { List: Stack, Card: CardHost },
    listProps: {
      gap: compact ? 2 : 3,
      role: "list",
      "aria-label": props.table.getTableProps()["aria-label"],
    },
    listStyle: { margin: undefined, padding: undefined },
  }),
});

/** Mobile Chakra card list. */
export function MobileCards<TRow>(
  props: Readonly<KitMobileCardsProps<TRow, ChakraCardsProps>>
): ReactElement {
  return (
    <CardClass.Provider value={props.className}>
      <Cards {...props} />
    </CardClass.Provider>
  );
}
