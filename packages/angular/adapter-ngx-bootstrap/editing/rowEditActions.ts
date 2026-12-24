// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Native row-edit actions — the kit fill for {@link ROW_EDIT_ACTIONS}.
 */
import {
  AdaptIcon,
  AdaptRowEditActionsChrome,
  type RowEditActionsProps,
  type RowEditActionsSlots,
  rowEditButtonFace,
  type RowEditButtonProps,
} from "@adapttable/angular/adapter";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";

/** One row-mode control: its glyph, the host's icon, or its label. */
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
    @let face = content();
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
class AdaptRowEditButton {
  readonly props = input.required<RowEditButtonProps>();

  protected readonly content = computed(() => rowEditButtonFace(this.props()));
}

/**
 * Edit, save and cancel for one row.
 *
 * @public
 */
@Component({
  selector: "adapt-row-edit-actions",
  imports: [AdaptRowEditActionsChrome],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let p = props();
    <adapt-row-edit-actions-chrome
      [rowEditing]="p.rowEditing"
      [row]="p.row"
      [rowId]="p.rowId"
      [labels]="p.labels"
      [className]="p.className"
      [buttonClassName]="p.buttonClassName"
      [icons]="p.icons"
      [conflict]="p.conflict"
      [showBegin]="p.showBegin ?? true"
      [slots]="slots"
    />
  `,
})
export class AdaptRowEditActions<TRow> {
  /** Slot props from the table's row-edit-actions fill. */
  readonly props = input.required<RowEditActionsProps<TRow>>();
  /** The required button slot, without exposing the private implementation. */
  protected readonly slots: RowEditActionsSlots = {
    Button: AdaptRowEditButton,
  };
}
