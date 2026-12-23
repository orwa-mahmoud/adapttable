/** The card list, drawn by the binding with native list items. */
import {
  createMobileCards,
  type KitCardRegions,
  type KitCardSelectProps,
  type KitCardsLook,
  type KitCardTextProps,
  type KitSummaryField,
} from "@adapttable/react/adapter";
import type { CSSProperties, LiHTMLAttributes, ReactNode } from "react";

import { cx } from "../cx";
import type { DataTableClassNames } from "../types";
import {
  useClassNames,
  useClassOfPart,
  usePartClass,
} from "./classNamesContext";
import { RowActionButtons } from "./RowActionButtons";

/** Whether a region drew anything. */
const drawn = (node: ReactNode): boolean =>
  node !== null && node !== undefined && node !== false;

const LINE: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "0.5rem",
};

/** The row's title takes the rest of the header line. */
const TITLE: CSSProperties = { flex: "1 1 auto", minWidth: 0 };

/** Edit and the row's actions sit together at the line's end. */
const AT_END: CSSProperties = { ...LINE, marginInlineStart: "auto" };

/**
 * A card's regions in reading order, straight inside the list item: a
 * header line with the tree and select controls, the row's title and the
 * expand toggle; the fields; a rule, then one line with reordering at its
 * start and editing and the row's actions at its end; then the detail.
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
}: Readonly<KitCardRegions>) {
  const header = drawn(tree) || drawn(select) || drawn(title) || drawn(expand);
  const footer = drawn(reorder) || drawn(rowEdit) || drawn(actions);
  return (
    <>
      {header && (
        <div style={LINE}>
          {tree}
          {select}
          <div style={TITLE}>{title}</div>
          {expand}
        </div>
      )}
      {body}
      {footer && (
        <>
          <hr />
          <div style={LINE}>
            {reorder}
            <div style={AT_END}>
              {rowEdit}
              {actions}
            </div>
          </div>
        </>
      )}
      {detail}
    </>
  );
}

function FieldLabel({
  labelled: _labelled,
  ...rest
}: Readonly<KitCardTextProps>) {
  return <span className={useClassNames().cardLabel} {...rest} />;
}

function FieldValue({
  labelled: _labelled,
  ...rest
}: Readonly<KitCardTextProps>) {
  return <span className={useClassNames().cardValue} {...rest} />;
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
  return (
    <label style={SELECT_TARGET}>
      <input
        type="checkbox"
        data-adapttable-part="checkbox"
        aria-label={label}
        checked={checked}
        onChange={onToggle}
        className={useClassNames().checkbox}
      />
    </label>
  );
}

const BLOCK: CSSProperties = { display: "block" };

/** The totals, after the cards, with a row for each column that has one. */
function SummaryCard({
  fields,
}: Readonly<{ fields: readonly KitSummaryField[]; compact: boolean }>) {
  const classNames = useClassNames();
  return (
    <li
      data-adapttable-part="summary-card"
      className={cx(classNames.card, classNames.summaryCard)}
      style={BLOCK}
    >
      {fields.map(({ key, label, value }) =>
        value == null ? null : (
          <div
            key={key}
            data-adapttable-part="card-row"
            className={classNames.cardRow}
          >
            {label && (
              <span
                data-adapttable-part="card-label"
                className={classNames.cardLabel}
              >
                {label}
              </span>
            )}
            <span
              data-adapttable-part="card-value"
              className={classNames.cardValue}
            >
              {value}
            </span>
          </div>
        )
      )}
    </li>
  );
}

const LOOK: KitCardsLook = {
  // One field to a line.
  grid: () => ({ display: "grid", gap: "0.5rem", minWidth: 0 }),
  // The label beside its value; an unlabelled value spans the line.
  field: (labelled) =>
    labelled
      ? {
          display: "grid",
          gridTemplateColumns: "minmax(6rem, 2fr) minmax(0, 3fr)",
          columnGap: "1rem",
          alignItems: "baseline",
          minWidth: 0,
          overflowWrap: "anywhere",
        }
      : { minWidth: 0, overflowWrap: "anywhere" },
  actions: {},
  detail: {},
};

const useLook = (): KitCardsLook => LOOK;

/** The cell of an extra row, with the class of its part. */
function ExtraCell({
  part,
  children,
}: Readonly<{ part: string; children: ReactNode }>) {
  return (
    <div data-adapttable-part={part} className={useClassOfPart(part)}>
      {children}
    </div>
  );
}

/**
 * A list item; one the binding gave no class (an extra row) takes the class
 * of its part.
 */
function CardHost({
  className,
  ...rest
}: Readonly<
  LiHTMLAttributes<HTMLLIElement> & { "data-adapttable-part"?: string }
>) {
  const own = useClassOfPart(rest["data-adapttable-part"]);
  return <li className={className ?? own} {...rest} />;
}

const HOSTS = { Card: CardHost };

/** The kit's own card props: the class map rides with the table. */
interface UnstyledCardsProps {
  readonly classNames: DataTableClassNames;
}

/** Mobile card-list rendering. */
export const MobileCards =
  /* @__PURE__ */ createMobileCards<UnstyledCardsProps>({
    CardFrame,
    FieldLabel,
    FieldValue,
    Select,
    RowActions: RowActionButtons,
    SummaryCard,
    summaryPlacement: "after-list",
    useLook,
    usePartClass,
    splitTitle: true,
    compact: () => false,
    cardProps: (entry, { classNames }) => ({
      // The native list item is already a list item.
      role: undefined,
      style: { display: "block", ...entry.itemProps.style },
      "data-clickable": entry.body.onRowClick === undefined ? undefined : "",
      className: cx(classNames.card, entry.rowClass),
    }),
    extraCell: (part, content) => <ExtraCell part={part}>{content}</ExtraCell>,
    extraProps: (kind) => ({
      // A full-width row is a native list item already.
      role: kind === "separator" ? "separator" : undefined,
      className: undefined,
      style: BLOCK,
    }),
    groupProps: {
      "data-adapttable-part": undefined,
      className: undefined,
      style: BLOCK,
    },
    useChrome: (props) => ({
      hosts: HOSTS,
      classNames: { ...props.classNames },
      dir: props.table.getTableProps().dir,
      listProps: props.table.getTableProps({ role: undefined }),
    }),
  });
