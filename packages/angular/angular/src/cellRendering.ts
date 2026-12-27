/**
 * How a column's cell is rendered: the context its renderer receives and the
 * renderer split by kind. Pure functions with no shared state, so the body
 * cell and a custom layout's cell read them from either entry.
 */
import {
  type CellContext,
  type ColumnDef,
  type Renderer,
} from "@adapttable/angular";
import { columnValue } from "@adapttable/core/binding";
import { cellValue } from "@adapttable/core/engine";
import { reflectComponentType, TemplateRef, type Type } from "@angular/core";

/**
 * A column renderer split by kind: the template to stamp, or the component
 * to create with the inputs it declares.
 *
 * @public
 */
export interface ResolvedRenderer<TContext> {
  /** The template, when the renderer is one. */
  readonly template: TemplateRef<TContext> | null;
  /** The component, when the renderer is one. */
  readonly component: Type<unknown> | null;
  /** The context fields the component declares as inputs. */
  readonly inputs: Record<string, unknown>;
}

/**
 * Split a renderer into the template to stamp or the component to create,
 * with only the context fields the component declares as inputs.
 *
 * @public
 */
export function resolveRenderer<TContext extends object>(
  renderer: Renderer<TContext> | undefined,
  context: TContext
): ResolvedRenderer<TContext> | null {
  if (!renderer) return null;
  if (renderer instanceof TemplateRef) {
    return { template: renderer, component: null, inputs: {} };
  }
  // A component is handed only the inputs it declares.
  const declared = new Set(
    (reflectComponentType(renderer)?.inputs ?? []).map(
      (entry) => entry.templateName
    )
  );
  const inputs: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(context)) {
    if (declared.has(name)) inputs[name] = value;
  }
  return { template: null, component: renderer, inputs };
}

/** What a column's cell renderer receives for `row` at `rowIndex`. */
export function cellContext<TRow>(
  column: ColumnDef<TRow>,
  row: TRow,
  rowIndex: number
): CellContext<TRow> {
  return {
    $implicit: row,
    row,
    rowIndex,
    column,
    // Without an accessor a column reads as core reads it: its plain text,
    // then its export or sort value, then its key's path.
    value: column.accessor ? columnValue(column, row) : cellValue(row, column),
  };
}
