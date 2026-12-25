/**
 * One row's actions: a strip of buttons, or a menu behind a "more" button.
 */
import type { RowAction } from "@adapttable/angular";
import {
  AdaptActionIcon,
  AdaptRowActionsHost,
  runRowAction,
} from "@adapttable/angular/adapter";
import { A11yModule } from "@angular/cdk/a11y";
import { CdkMenuModule, CdkMenuTrigger } from "@angular/cdk/menu";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, viewChild } from "@angular/core";

import { AdaptCdkMenuDirection } from "./cdkMenuDirection";

/**
 * One row's actions: a strip of buttons, or a menu behind a "more" button.
 *
 * @internal
 */
@Component({
  selector: "adapt-row-actions",
  imports: [
    AdaptActionIcon,
    CdkMenuModule,
    A11yModule,
    AdaptCdkMenuDirection,
    NgComponentOutlet,
    NgTemplateOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  templateUrl: "./rowActionButtons.html",
})
export class AdaptRowActions<TRow> extends AdaptRowActionsHost<TRow> {
  private readonly menu = viewChild(CdkMenuTrigger);

  protected run(event: Event, action: RowAction<TRow>): void {
    event.stopPropagation();
    this.menu()?.close();
    runRowAction(action, this.row(), this.confirm(), this.labels().cancel);
  }
}
