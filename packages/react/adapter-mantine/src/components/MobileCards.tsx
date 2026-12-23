/** The mobile card list, drawn by the binding with Mantine's cards. */
import {
  createMobileCards,
  type KitCardRegions,
  type KitCardSelectProps,
  type KitCardsLook,
  type KitCardTextProps,
  type KitSummaryField,
} from "@adapttable/react/adapter";
import { Card, Checkbox, Group, Stack, Text } from "@mantine/core";
import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useId,
} from "react";

import type { Density } from "../density";
import { RowActionButtons } from "./RowActionButtons";

/** The space between a card's regions, and between its fields. */
const gapOf = (compact: boolean): number | "xs" => (compact ? 4 : "xs");

const cssGap = (gap: number | "xs"): string | number =>
  typeof gap === "number" ? gap : `var(--mantine-spacing-${gap})`;

/** Whether a region drew anything. */
const drawn = (node: ReactNode): boolean =>
  node !== null && node !== undefined && node !== false;

const FOOTER: CSSProperties = {
  paddingTop: "var(--mantine-spacing-xs)",
  borderTop: "1px solid var(--mantine-color-default-border)",
};

/**
 * A card: a header line with the tree and select controls, the row's title
 * and the expand toggle; the fields; a footer under a border with
 * reordering at its start and editing and the row's actions at its end; then
 * the detail.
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
    <Stack gap={gapOf(compact)}>
      {header && (
        <Group wrap="nowrap" gap="xs">
          {tree}
          {select}
          <Text component="div" fz="md" fw={600} flex={1} miw={0}>
            {title}
          </Text>
          {expand}
        </Group>
      )}
      {body}
      {footer && (
        <Group justify="space-between" gap="xs" style={FOOTER}>
          {reorder}
          <Group gap="xs" ms="auto">
            {rowEdit}
            {actions}
          </Group>
        </Group>
      )}
      {detail}
    </Stack>
  );
}

function FieldLabel({
  labelled: _labelled,
  ...rest
}: Readonly<KitCardTextProps>) {
  return <Text fz="xs" c="var(--mantine-color-text)" fw={500} {...rest} />;
}

/**
 * Cells are any React node, often block elements, so the value is a div. An
 * unlabelled value takes the type of where it sits: the title's in the
 * header, the body's among the fields.
 */
function FieldValue({ labelled, ...rest }: Readonly<KitCardTextProps>) {
  return labelled ? (
    <Text component="div" fz="sm" {...rest} />
  ) : (
    <Text component="div" inherit {...rest} />
  );
}

const SELECT_TARGET: CSSProperties = {
  display: "inline-flex",
  minWidth: 44,
  minHeight: 44,
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
};

/** The checkbox inside a whole 44 px label, so a thumb finds it. */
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
        onChange={onToggle}
        styles={{
          body: { minHeight: 44, alignItems: "center" },
          input: { cursor: "pointer" },
        }}
      />
    </label>
  );
}

function SummaryCard({
  fields,
  compact,
}: Readonly<{ fields: readonly KitSummaryField[]; compact: boolean }>) {
  return (
    <Card
      data-adapttable-part="summary-card"
      withBorder
      radius="md"
      padding={compact ? "sm" : "md"}
      role="listitem"
    >
      <Stack gap={gapOf(compact)}>
        {fields.map(({ key, label, value }) => (
          <div key={key} data-adapttable-part="card-row">
            {label && (
              <Text
                data-adapttable-part="card-label"
                fz="xs"
                c="dimmed"
                tt="uppercase"
                fw={500}
              >
                {label}
              </Text>
            )}
            <Text component="div" fz="sm" fw={600}>
              {value}
            </Text>
          </div>
        ))}
      </Stack>
    </Card>
  );
}

const LOOK: KitCardsLook = {
  // One field to a line, at body size.
  grid: (compact) => ({
    display: "grid",
    gap: cssGap(gapOf(compact)),
    fontSize: "var(--mantine-font-size-sm)",
  }),
  // The label beside its value; an unlabelled value spans the line.
  field: (labelled, compact) =>
    labelled
      ? {
          display: "grid",
          gridTemplateColumns: "minmax(6rem, 2fr) minmax(0, 3fr)",
          columnGap: compact
            ? "var(--mantine-spacing-xs)"
            : "var(--mantine-spacing-md)",
          alignItems: "baseline",
          minWidth: 0,
          overflowWrap: "anywhere",
        }
      : { minWidth: 0, overflowWrap: "anywhere" },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: "var(--mantine-spacing-xs)",
  },
  detail: {},
};

const useLook = (): KitCardsLook => LOOK;

function CardHost(props: {
  readonly children?: ReactNode;
  readonly style?: CSSProperties;
  readonly "data-passthrough"?: string;
  readonly "data-adapttable-part"?: string;
}) {
  if (props["data-adapttable-part"] === "virtual-spacer") {
    return <div aria-hidden style={{ height: props.style?.height }} />;
  }
  if (props["data-passthrough"] != null) return <>{props.children}</>;
  return <Card {...props} />;
}

/** Mobile rendering: one Mantine Card per row with labelled key/value rows. */
export const MobileCards = /* @__PURE__ */ createMobileCards<{
  readonly bodyRef: RefObject<HTMLDivElement | null>;
  readonly className?: string;
  readonly density?: Density;
}>({
  CardFrame,
  FieldLabel,
  FieldValue,
  Select,
  RowActions: RowActionButtons,
  SummaryCard,
  summaryPlacement: "after-list",
  useLook,
  splitTitle: true,
  compact: (props) => props.density === "compact",
  cardProps: (entry, props) => ({
    style: {
      borderColor: entry.selected
        ? "var(--mantine-primary-color-filled)"
        : undefined,
      ...entry.itemProps.style,
    },
    className: entry.rowClass,
    withBorder: true,
    radius: "md",
    padding: props.density === "compact" ? "sm" : "md",
  }),
  extraCell: (part, content) => (
    <div data-adapttable-part={part}>{content}</div>
  ),
  useChrome: (props, compact) => ({
    classNames: { cards: props.className },
    hosts: { List: Stack, Card: CardHost },
    listProps: {
      gap: compact ? "xs" : "sm",
      ref: props.bodyRef,
      ...props.table.getTableProps({ role: "list" }),
    },
    listStyle: { margin: undefined, padding: undefined },
  }),
});
