/** The mobile card list, drawn by the binding with MUI's cards. */
import {
  createMobileCards,
  type KitCardRegions,
  type KitCardSelectProps,
  type KitCardsLook,
  type KitCardTextProps,
  type KitSummaryField,
} from "@adapttable/react/adapter";
import {
  Box,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  Checkbox,
  Divider,
  Stack,
  Typography,
  useTheme,
} from "@mui/material";
import type { CSSProperties, ReactNode } from "react";

import { RowActionButtons } from "./RowActionButtons";

const COMPACT_CONTENT = { p: 1.25, "&:last-child": { pb: 1.25 } } as const;

/** Whether a region drew anything. */
const drawn = (node: ReactNode): boolean =>
  node !== null && node !== undefined && node !== false;

/** The title line: the header's text is the row's first unlabelled value. */
const TITLE_SX = { fontWeight: 600, minWidth: 0 } as const;

/**
 * MUI spaces a header's ends by left and right, which only its style plugin
 * turns round. These follow the reading direction with or without it.
 */
const HEADER_SX = {
  alignItems: "center",
  "& .MuiCardHeader-avatar": { marginRight: 0, marginInlineEnd: 2 },
  "& .MuiCardHeader-action": { marginRight: 0, marginInlineEnd: -1 },
} as const;

/** Edit and the row's actions sit together at the line's end. */
const FOOTER_END_SX = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: 1,
  marginInlineStart: "auto",
} as const;

/**
 * A card in MUI's own parts: a `CardHeader` with the tree and select
 * controls, the row's title and the expand toggle; the fields in
 * `CardContent`; reordering, editing and the row's actions in `CardActions`
 * under a divider; then the detail.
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
  const lead = drawn(tree) || drawn(select);
  const header = lead || drawn(title) || drawn(expand);
  const footer = drawn(reorder) || drawn(rowEdit) || drawn(actions);
  const pad = compact ? 1.25 : 2;
  return (
    <>
      {header && (
        <CardHeader
          disableTypography
          sx={{ ...HEADER_SX, p: pad, pb: 0 }}
          avatar={
            lead ? (
              <Box sx={{ display: "flex", alignItems: "center" }}>
                {tree}
                {select}
              </Box>
            ) : undefined
          }
          title={
            drawn(title) ? (
              <Typography component="div" variant="subtitle1" sx={TITLE_SX}>
                {title}
              </Typography>
            ) : undefined
          }
          action={expand}
        />
      )}
      <CardContent sx={compact ? COMPACT_CONTENT : undefined}>
        {body}
      </CardContent>
      {footer && (
        <>
          <Divider />
          <CardActions
            disableSpacing
            sx={{ flexWrap: "wrap", gap: 1, px: pad, py: compact ? 0.5 : 1 }}
          >
            {reorder}
            <Box sx={FOOTER_END_SX}>
              {rowEdit}
              {actions}
            </Box>
          </CardActions>
        </>
      )}
      {drawn(detail) && (
        <CardContent sx={compact ? COMPACT_CONTENT : undefined}>
          {detail}
        </CardContent>
      )}
    </>
  );
}

function FieldLabel({
  labelled: _labelled,
  ...rest
}: Readonly<KitCardTextProps>) {
  return <Typography variant="caption" color="text.secondary" {...rest} />;
}

/**
 * Cells are any React node, often block elements, so the value is a div. An
 * unlabelled value takes the type of where it sits: the title's in the
 * header, the body's among the fields.
 */
function FieldValue({ labelled, ...rest }: Readonly<KitCardTextProps>) {
  return (
    <Typography
      component="div"
      variant={labelled ? "body2" : "inherit"}
      {...rest}
    />
  );
}

const SELECT_TARGET: CSSProperties = {
  minWidth: 44,
  minHeight: 44,
  alignItems: "center",
};

function Select({
  checked,
  onToggle,
  "aria-label": label,
}: Readonly<KitCardSelectProps>) {
  return (
    <Checkbox
      style={SELECT_TARGET}
      slotProps={{ input: { "aria-label": label } }}
      checked={checked}
      onChange={onToggle}
    />
  );
}

function SummaryCard({
  fields,
  compact,
}: Readonly<{ fields: readonly KitSummaryField[]; compact: boolean }>) {
  const look = useLook();
  return (
    <Card
      data-adapttable-part="summary-card"
      variant="outlined"
      role="listitem"
    >
      <CardContent sx={compact ? COMPACT_CONTENT : undefined}>
        <div style={look.grid(compact)}>
          {fields.map(({ key, label, value }) => (
            <div
              key={key}
              data-adapttable-part="card-row"
              style={look.field(Boolean(label), compact)}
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
                {value}
              </FieldValue>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function useLook(): KitCardsLook {
  const theme = useTheme();
  const { fontSize, lineHeight } = theme.typography.body2;
  return {
    // One field to a line, 8 px apart, at body size.
    grid: (compact) => ({
      display: "grid",
      gap: theme.spacing(compact ? 0.5 : 1),
      minWidth: 0,
      fontSize,
      lineHeight,
    }),
    // The label beside its value; an unlabelled value spans the line.
    field: (labelled, compact) =>
      labelled
        ? {
            display: "grid",
            gridTemplateColumns: "minmax(6rem, 2fr) minmax(0, 3fr)",
            columnGap: theme.spacing(compact ? 1 : 2),
            alignItems: "baseline",
            minWidth: 0,
            overflowWrap: "anywhere",
          }
        : { minWidth: 0, overflowWrap: "anywhere" },
    actions: { display: "flex", flexWrap: "wrap", gap: theme.spacing(1) },
    detail: {},
  };
}

/** Mobile rendering: one MUI Card per row with labelled fields. */
export const MobileCards = /* @__PURE__ */ createMobileCards<{
  readonly size: "small" | "medium";
  readonly cardClassName?: string;
}>({
  CardFrame,
  FieldLabel,
  FieldValue,
  Select,
  RowActions: RowActionButtons,
  SummaryCard,
  summaryPlacement: "last-card",
  useLook,
  compact: (props) => props.size === "small",
  splitTitle: true,
  cardProps: (entry, props) => ({
    variant: "outlined",
    // A selected card takes the theme's primary colour on its own border.
    sx: entry.selected ? { borderColor: "primary.main" } : undefined,
    className:
      [props.cardClassName, entry.rowClass].filter(Boolean).join(" ") ||
      undefined,
  }),
  extraCell: (part, content) => (
    <CardContent data-adapttable-part={part}>{content}</CardContent>
  ),
  useChrome: (props, compact) => ({
    hosts: { List: Stack, Card },
    listProps: {
      // A gap, not margins, so the cards line up in the grid.
      useFlexGap: true,
      spacing: compact ? 1 : 1.5,
      role: "list",
      "aria-label": props.table.getTableProps()["aria-label"],
    },
    listStyle: { margin: undefined, padding: undefined },
  }),
});
