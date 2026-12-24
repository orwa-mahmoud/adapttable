/**
 * One row's actions as a menu behind a "more" button. `rowActions()` brings
 * it, so a table without row actions never loads the menu's popover code.
 */
import type { RowAction, TableLabels } from "@adapttable/angular";
import { type ActionItem, AdaptActionIcon } from "@adapttable/angular/adapter";
import {
  ChangeDetectionStrategy,
  Component,
  input,
  type Signal,
  viewChild,
} from "@angular/core";
import {
  BrnPopover,
  BrnPopoverContent,
  BrnPopoverTrigger,
} from "@spartan-ng/brain/popover";

import { HlmButton } from "../helm/controls";
import { HlmPopoverLabel } from "../helm/popover";
import type { DataTableClassNames } from "../types";

/**
 * One row's actions behind a "more" button.
 *
 * @internal
 */
@Component({
  selector: "adapt-row-actions-menu",
  imports: [
    AdaptActionIcon,
    BrnPopover,
    BrnPopoverContent,
    BrnPopoverTrigger,
    HlmButton,
    HlmPopoverLabel,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  templateUrl: "./rowActionsMenu.html",
})
export class AdaptRowActionsMenu {
  /** Minimum native control size for the mobile card surface. */
  readonly minTargetSize = input<number>();
  /** The row's actions, read once the menu draws them. */
  readonly items =
    input.required<Signal<readonly ActionItem<RowAction<never>>[]>>();
  /** Resolved labels. */
  readonly labels = input.required<Required<TableLabels>>();
  /** Class hooks shared by desktop and mobile actions. */
  readonly classNames = input<DataTableClassNames>({});
  /** Runs an action, behind its confirmation. */
  readonly onRun = input.required<(action: RowAction<never>) => void>();

  private readonly menu = viewChild<BrnPopover>("menu");

  protected run(event: Event, action: RowAction<never>): void {
    event.stopPropagation();
    this.menu()?.close();
    this.onRun()(action);
  }
}
