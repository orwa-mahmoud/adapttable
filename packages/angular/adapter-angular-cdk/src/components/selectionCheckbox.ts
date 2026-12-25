import {
  AdaptAttrs,
  AdaptSelectionCheckboxHost,
} from "@adapttable/angular/adapter";
import { A11yModule } from "@angular/cdk/a11y";
import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component } from "@angular/core";

/**
 * The checkbox that selects a row, or every row on the page.
 *
 * @internal
 */
@Component({
  selector: "adapt-selection-checkbox",
  imports: [A11yModule, AdaptAttrs, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <ng-template #box>
      <input
        cdkMonitorElementFocus
        data-adapttable-cdk-control
        data-adapttable-part="checkbox"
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
