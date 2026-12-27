/** The buttons of row and batch editing, as both Bootstrap kits draw them. */
import type { BatchEditButtonProps } from "@adapttable/core/binding";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";

import type { RowEditButtonSlotProps } from "../editing/rowEditGlyphs";
import { AdaptIcon } from "../icon";

/** One row-mode control: its glyph, the host's icon, or its label. @public */
@Component({
  selector: "adapt-row-edit-button",
  imports: [AdaptIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  styles: `
    :host-context([data-adapttable-part="card"]) button {
      min-width: 44px;
      min-height: 44px;
      flex-shrink: 0;
    }
  `,
  template: `
    @let p = props();
    @let face = p.face;
    <button
      class="btn btn-outline-secondary btn-sm"
      type="button"
      [attr.data-adapttable-part]="p.part"
      [class]="p.className"
      [attr.aria-label]="p.label"
      [attr.title]="face.kind === 'label' ? null : p.label"
      (click)="p.onClick($event)"
    >
      @switch (face.kind) {
        @case ("glyph") {
          <svg [adaptIcon]="face.glyph"></svg>
        }
        @case ("host") {
          {{ face.icon }}
        }
        @default {
          {{ p.label }}
        }
      }
    </button>
  `,
})
export class AdaptBootstrapRowEditButton {
  /** The control, and what to draw in it. */
  readonly props = input.required<RowEditButtonSlotProps>();
}

/** Saves or discards a batch of edits. @public */
@Component({
  selector: "adapt-batch-edit-button",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let p = props();
    <button
      class="btn btn-outline-secondary btn-sm"
      type="button"
      [attr.data-adapttable-part]="p.part"
      [class]="p.className"
      (click)="p.onClick()"
    >
      {{ p.label }}
    </button>
  `,
})
export class AdaptBootstrapBatchEditButton {
  /** The label, the part and the press. */
  readonly props = input.required<BatchEditButtonProps>();
}
