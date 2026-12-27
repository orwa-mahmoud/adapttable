import {
  type ConfirmHandler,
  type DataTableClassNames,
  type RowActionsContext,
  type RowActionsLayout,
} from "@adapttable/angular";
import type { RowAction, TableLabels } from "@adapttable/core";
import { computed, Directive, input, type Type } from "@angular/core";

import { resolveRenderer } from "../cell";
import type { TableView } from "../layout/dataTableShell";
import { rowActionItems } from "./rowActionIcon";

/**
 * What a kit's row actions read: one row, its actions and the table's view.
 * The kit draws the strip and the menu; `rowActionsFeature` brings them to
 * the table.
 *
 * @public
 */
@Directive({})
export abstract class AdaptRowActionsHost<TRow> {
  /** The table's view. */
  readonly view = input.required<TableView<TRow>>();
  /** The row. */
  readonly row = input.required<TRow>();
  /** Its actions. */
  readonly actions = input.required<readonly RowAction<TRow>[]>();
  /** The smallest control size, in pixels, while the row is a card. */
  readonly minTargetSize = input<number>();

  /** What the host's own renderer is handed. */
  protected readonly context = computed<RowActionsContext<TRow>>(() => ({
    $implicit: this.row(),
    row: this.row(),
    actions: this.actions(),
    confirm: this.confirm(),
    labels: this.labels(),
  }));

  /** The host's own renderer, when it draws in place of the kit. */
  protected readonly renderer = computed(() =>
    resolveRenderer(this.view().renderRowActions(), this.context())
  );

  /** Each action with its icon, and why it is blocked. */
  protected readonly items = computed(() =>
    rowActionItems(this.actions(), this.row())
  );

  /** Asks before an action that declares a `confirm`. */
  protected confirm(): ConfirmHandler {
    return this.view().confirm;
  }

  /** Resolved labels. */
  protected labels(): Required<TableLabels> {
    return this.view().table.labels();
  }

  /** A strip of buttons, or a menu. */
  protected layout(): RowActionsLayout | undefined {
    return this.view().rowActionsLayout;
  }

  /** The host's classes for the parts. */
  protected classNames(): DataTableClassNames {
    return this.view().classNames();
  }

  /**
   * Draws why an action is blocked, when `rowActions()` brings it. Without one
   * the button's title says so, and the button has to take the pointer.
   */
  protected hint(): Type<unknown> | undefined {
    return this.view().rowActionHint;
  }
}
