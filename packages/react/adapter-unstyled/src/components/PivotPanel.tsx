/** The pivot configuration panel, in native HTML. */
import {
  createPivotField,
  type KitPivotFieldButtonProps,
  type KitPivotFieldRowProps,
  type PivotAddProps,
  type PivotAggProps,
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

function FieldRow({ label, children, ...rest }: KitPivotFieldRowProps) {
  const { pivotField } = useClassNames();
  return (
    <div className={pivotField} style={FIELD} {...rest}>
      <span style={FIELD_NAME}>{label}</span>
      {children}
    </div>
  );
}

function FieldButton(props: KitPivotFieldButtonProps) {
  const { pivotButton } = useClassNames();
  return <button type="button" className={pivotButton} {...props} />;
}

const Field = /* @__PURE__ */ createPivotField(FieldRow, FieldButton);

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
          {optionLabels?.[option] ?? option}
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
