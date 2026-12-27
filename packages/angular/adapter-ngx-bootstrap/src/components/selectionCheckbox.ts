// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import {
  AdaptAttrs,
  AdaptSelectionCheckboxHost,
} from "@adapttable/angular/adapter";
import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component } from "@angular/core";

/**
 * The checkbox that selects a row, or every row on the page.
 *
 * @internal
 */
@Component({
  selector: "adapt-selection-checkbox",
  imports: [AdaptAttrs, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <ng-template #box>
      <input
        class="form-check-input"
        data-ngx-bootstrap-part="checkbox"
        [class]="className()"
        [adaptAttrs]="attrs()"
      />
    </ng-template>
    @if (card()) {
      <label class="adapt-fingertip">
        <ng-container [ngTemplateOutlet]="box" />
      </label>
    } @else {
      <ng-container [ngTemplateOutlet]="box" />
    }
  `,
})
export class AdaptSelectionCheckbox extends AdaptSelectionCheckboxHost {}
