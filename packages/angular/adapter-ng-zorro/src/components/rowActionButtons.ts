/**
 * One row's actions: a strip of buttons, or the menu `rowActions()` brings.
 */
import type {
  ConfirmHandler,
  RowAction,
  RowActionParts,
  RowActionsContext,
  RowActionsLayout,
  RowActionsRenderer,
  TableLabels,
} from "@adapttable/angular";
import {
  AdaptActionIcon,
  resolveDisabledReason,
  resolveRenderer,
  rowActionItems,
  runRowAction,
} from "@adapttable/angular/adapter";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NzTooltipModule } from "ng-zorro-antd/tooltip";

import type { DataTableClassNames } from "../types";

/**
 * One row's actions: a strip of buttons, or the menu `rowActions()` brings.
 *
 * @internal
 */
@Component({
  selector: "adapt-row-actions",
  imports: [
    AdaptActionIcon,
    NgComponentOutlet,
    NgTemplateOutlet,
    NzButtonModule,
    NzTooltipModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  templateUrl: "./rowActionButtons.html",
})
export class AdaptRowActions<TRow> {
  /** Minimum native control size for the mobile card surface. */
  readonly minTargetSize = input<number>();
  /** The row. */
  readonly row = input.required<TRow>();
  /** Its actions. */
  readonly actions = input.required<readonly RowAction<TRow>[]>();
  /** Asks before an action that declares a `confirm`. */
  readonly confirm = input.required<ConfirmHandler>();
  /** Resolved labels. */
  readonly labels = input.required<Required<TableLabels>>();
  /** A strip of buttons, or the menu. */
  readonly layout = input<RowActionsLayout | undefined>();
  /**
   * What `rowActions()` brings: the menu. Without it the actions are a strip
   * of buttons.
   */
  readonly parts = input<RowActionParts>();

  /** Host override, handed the same resolved actions and confirmation gate. */
  readonly render = input<RowActionsRenderer<TRow>>();
  /** Class hooks shared by desktop and mobile actions. */
  readonly classNames = input<DataTableClassNames>({});

  protected readonly context = computed<RowActionsContext<TRow>>(() => ({
    $implicit: this.row(),
    row: this.row(),
    actions: this.actions(),
    confirm: this.confirm(),
    labels: this.labels(),
  }));

  protected readonly renderer = computed(() =>
    resolveRenderer(this.render(), this.context())
  );

  protected readonly items = computed(() =>
    rowActionItems(this.actions(), this.row())
  );

  /** Run an action, behind its confirmation. */
  protected readonly runAction = (action: RowAction<TRow>): void => {
    if (
      resolveDisabledReason(action.disabledReason?.(this.row())) !==
        undefined ||
      action.isDisabled?.(this.row())
    )
      return;
    runRowAction(action, this.row(), this.confirm(), this.labels().cancel);
  };

  protected run(event: Event, action: RowAction<TRow>): void {
    event.stopPropagation();
    this.runAction(action);
  }
}
