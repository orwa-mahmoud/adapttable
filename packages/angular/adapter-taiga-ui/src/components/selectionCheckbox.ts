import {
  AdaptAttrs,
  AdaptSelectionCheckboxHost,
} from "@adapttable/angular/adapter";
import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, computed } from "@angular/core";

import { TAIGA_CONTROLS } from "../taigaControls";

/**
 * The checkbox that selects a row, or every row on the page.
 *
 * @internal
 */
@Component({
  selector: "adapt-selection-checkbox",
  imports: [...TAIGA_CONTROLS, AdaptAttrs, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <ng-template #box>
      <input
        tuiCheckbox
        type="checkbox"
        data-taiga-part="checkbox"
        [class]="className()"
        [adaptAttrs]="attrs()"
        [ngModel]="checked()"
        [ngModelOptions]="{ standalone: true }"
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
export class AdaptSelectionCheckbox extends AdaptSelectionCheckboxHost {
  /** Taiga UI reads `null` as neither checked nor clear. */
  protected readonly checked = computed(() =>
    this.attrs().indeterminate === true ? null : this.attrs().checked === true
  );
}
