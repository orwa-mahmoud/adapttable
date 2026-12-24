/**
 * The filters panel's body: the condition builder, then the simple fields
 * when the table asks for them. A kit hands over both, drawn with its own
 * controls.
 */
import type { ComponentType, CSSProperties, ReactElement } from "react";

import type { FilterWidget } from "../adapterFeatures/filterWidgets";
import type { FiltersFormSlotProps } from "./filterForm";

/** What both halves of the form read. */
type SharedFormProps = Pick<
  FiltersFormSlotProps<unknown>,
  "defs" | "source" | "labels" | "registry"
>;

/**
 * The props of a kit's condition builder in the filters panel.
 *
 * @public
 */
export type FiltersFormTreeProps = SharedFormProps &
  Pick<FiltersFormSlotProps<unknown>, "defaultExpanded">;

/**
 * The props of a kit's simple fields in the filters panel.
 *
 * @public
 */
export type FiltersFormFieldsProps = SharedFormProps & {
  /** The widgets the fields are drawn with. */
  readonly widgets: readonly FilterWidget[];
};

const STACK: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 16,
};

/**
 * Build a kit's filters form.
 *
 * @param Tree - The kit's condition builder.
 * @param Fields - The kit's simple fields.
 * @param widgets - The widgets those fields are drawn with.
 * @returns The panel's body.
 *
 * @public
 */
export function filtersFormOf(
  Tree: ComponentType<FiltersFormTreeProps>,
  Fields: ComponentType<FiltersFormFieldsProps>,
  widgets: readonly FilterWidget[]
): (props: Readonly<FiltersFormSlotProps<unknown>>) => ReactElement {
  return function FiltersForm({
    defs,
    source,
    labels,
    registry,
    defaultExpanded,
    showSimpleFields,
  }) {
    const shared = { defs, source, labels, registry };
    return (
      <div data-adapttable-part="filters-form" style={STACK}>
        <Tree {...shared} defaultExpanded={defaultExpanded} />
        {showSimpleFields ? <Fields {...shared} widgets={widgets} /> : null}
      </div>
    );
  };
}
