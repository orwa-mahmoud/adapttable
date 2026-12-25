/**
 * One row's actions: a strip of buttons, or a menu behind a "more" button.
 */
import type { RowAction } from "@adapttable/angular";
import {
  AdaptActionIcon,
  AdaptRowActionsHost,
  runRowAction,
} from "@adapttable/angular/adapter";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, viewChild } from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { MatMenuModule, MatMenuTrigger } from "@angular/material/menu";

/**
 * One row's actions: a strip of buttons, or a menu behind a "more" button.
 *
 * @internal
 */
@Component({
  selector: "adapt-row-actions",
  imports: [
    AdaptActionIcon,
    MatMenuModule,
    MatButtonModule,
    NgComponentOutlet,
    NgTemplateOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  templateUrl: "./rowActionButtons.html",
})
export class AdaptRowActions<TRow> extends AdaptRowActionsHost<TRow> {
  private readonly menu = viewChild(MatMenuTrigger);

  protected run(event: Event, action: RowAction<TRow>): void {
    event.stopPropagation();
    this.menu()?.closeMenu();
    runRowAction(action, this.row(), this.confirm(), this.labels().cancel);
  }
}
