// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Why a row action is blocked, in the kit's own tooltip. `rowActions()` brings
 * it, so a table without row actions never loads the library's tooltip.
 */
import { NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  input,
  type TemplateRef,
} from "@angular/core";

import { AdaptTooltip } from "./kitTooltip";

/**
 * A disabled button takes no pointer, so the tooltip sits around it.
 *
 * @internal
 */
@Component({
  selector: "adapt-row-action-hint",
  imports: [AdaptTooltip, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <span
      [adaptTooltip]="reason()"
      style="display: inline-flex; cursor: not-allowed"
    >
      <ng-container
        [ngTemplateOutlet]="button()"
        [ngTemplateOutletContext]="{ $implicit: item() }"
      />
    </span>
  `,
})
export class AdaptRowActionHint {
  /** What the button waits for. */
  readonly reason = input.required<string>();
  /** The strip's button. */
  readonly button = input.required<TemplateRef<unknown>>();
  /** The action the button draws. */
  readonly item = input.required<unknown>();
}
