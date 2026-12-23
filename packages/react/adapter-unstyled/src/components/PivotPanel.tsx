/** The pivot configuration panel, in native HTML. */
import {
  type PivotAddProps,
  type PivotAggProps,
  type PivotFieldProps,
  PivotPanelChrome,
  type PivotPanelChromeProps,
  type PivotPanelSlots,
  type PivotPanelSurfaceProps,
  type PivotZoneProps,
} from "@adapttable/react/adapter";
import type { CSSProperties } from "react";

import { cx } from "../cx";
import type { DataTableClassNames } from "../types";
import { ClassNamesProvider, useClassNames } from "./classNamesContext";

/** A zone stacks its fields; native has no stack of its own. */
const ZONE: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 6,
  minWidth: 0,
};

/** A field's name takes the line, its controls sit together at the end. */
const FIELD: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 4,
  minWidth: 0,
};

const FIELD_NAME: CSSProperties = {
  flex: "1 1 auto",
  minWidth: 0,
  overflowWrap: "anywhere",
};

/**
 * The `<fieldset>` and `<legend>` are not decoration: they are what tells a
 * screen reader which zone a field belongs to, which is the whole question
 * this panel answers.
 */
function Zone({ label, children, zone, ...rest }: PivotZoneProps) {
  const { pivotZone, pivotZoneLabel } = useClassNames();
  return (
    <fieldset
      className={pivotZone}
      data-pivot-zone={zone}
      style={ZONE}
      {...rest}
    >
      <legend className={pivotZoneLabel}>{label}</legend>
      {children}
    </fieldset>
  );
}

function Field({
  label,
  onMoveUp,
  onMoveDown,
  onRemove,
  moveUpLabel,
  moveDownLabel,
  removeLabel,
  aggregation,
  ...rest
}: PivotFieldProps) {
  const { pivotField, pivotButton } = useClassNames();
  return (
    <div className={pivotField} style={FIELD} {...rest}>
      <span style={FIELD_NAME}>{label}</span>
      {aggregation}
      <button
        type="button"
        className={pivotButton}
        aria-label={`${moveUpLabel}: ${label}`}
        disabled={!onMoveUp}
        onClick={onMoveUp}
      >
        {"↑"}
      </button>
      <button
        type="button"
        className={pivotButton}
        aria-label={`${moveDownLabel}: ${label}`}
        disabled={!onMoveDown}
        onClick={onMoveDown}
      >
        {"↓"}
      </button>
      <button
        type="button"
        className={pivotButton}
        aria-label={`${removeLabel}: ${label}`}
        onClick={onRemove}
      >
        {"✕"}
      </button>
    </div>
  );
}

function Add({ label, options, onAdd }: PivotAddProps) {
  const { pivotSelect } = useClassNames();
  return (
    <select
      className={pivotSelect}
      aria-label={label}
      value=""
      disabled={options.length === 0}
      onChange={(event) => {
        if (event.target.value) onAdd(event.target.value);
      }}
    >
      <option value="">{label}</option>
      {options.map((option) => (
        <option key={option.key} value={option.key}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

function Agg({ label, value, options, optionLabels, onChange }: PivotAggProps) {
  const { pivotSelect } = useClassNames();
  return (
    <select
      className={pivotSelect}
      aria-label={label}
      value={value}
      onChange={(event) => {
        onChange(event.target.value as (typeof options)[number]);
      }}
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {optionLabels[option]}
        </option>
      ))}
    </select>
  );
}

/** Native controls, because native IS this adapter's kit. */
const slots: PivotPanelSlots = {
  Surface: ({ children, className, ...rest }: PivotPanelSurfaceProps) => (
    <div className={className} {...rest}>
      {children}
    </div>
  ),
  Zone,
  Field,
  Add,
  Agg,
};

/**
 * Configure a pivot: three zones, and buttons that move fields between them.
 *
 * Native markup carries no look of its own, so the panel takes the same
 * `classNames` map the table does and honors the `pivot*` keys.
 *
 * @public
 */
export function PivotPanel(
  props: Readonly<
    Omit<PivotPanelChromeProps, "slots"> & {
      classNames?: DataTableClassNames;
    }
  >
) {
  const { classNames, className, ...rest } = props;
  return (
    <ClassNamesProvider classNames={classNames}>
      <PivotPanelChrome
        {...rest}
        className={cx(classNames?.pivotPanel, className) || undefined}
        slots={slots}
      />
    </ClassNamesProvider>
  );
}
