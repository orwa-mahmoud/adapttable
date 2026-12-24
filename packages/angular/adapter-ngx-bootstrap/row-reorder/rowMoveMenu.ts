/**
 * Native destination menu for row reorder: targets and a confirmation
 * dialog when the move policy asks for one.
 */
import {
  AdaptMenuKeys,
  AdaptPanelFocus,
  injectRowMoveMenuSession,
  type RowMoveMenuSlotProps,
} from "@adapttable/angular/adapter";
import { ɵinjectBootstrapOverlayContainer as injectBootstrapOverlayContainer } from "@adapttable/ngx-bootstrap";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  input,
  signal,
  viewChild,
} from "@angular/core";
import {
  BsDropdownDirective,
  BsDropdownMenuDirective,
  BsDropdownToggleDirective,
} from "ngx-bootstrap/dropdown";

const REORDER_BUTTON = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "1.75em",
  height: "1.75em",
  flexShrink: "0",
  padding: "0",
  border: "none",
  background: "transparent",
  color: "inherit",
  cursor: "pointer",
} as const;

/**
 * Nested-row destination menu and confirmation, drawn with an ngx-bootstrap dropdown.
 *
 * @public
 */
@Component({
  selector: "adapt-row-move-menu",
  imports: [
    AdaptMenuKeys,
    AdaptPanelFocus,
    BsDropdownDirective,
    BsDropdownMenuDirective,
    BsDropdownToggleDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let p = props();
    <div
      dropdown
      [isAnimated]="false"
      [container]="overlayContainer()"
      [autoClose]="true"
      [insideClick]="true"
      #details="bs-dropdown"
      (isOpenChange)="session.openChanged($event)"
      [isOpen]="ready() && p.confirmation !== undefined"
      data-adapttable-part="row-move-menu"
      style="display: inline-block; position: relative"
    >
      <button
        type="button"
        dropdownToggle
        class="btn btn-outline-secondary btn-sm"
        #trigger
        [attr.aria-label]="p.label"
        data-adapttable-part="row-move-menu-trigger"
        [style]="triggerStyle"
      >
        ⋮
      </button>
      <div
        class="dropdown-menu"
        *dropdownMenu
        (keydown.escape)="
          $event.preventDefault();
          $event.stopPropagation();
          p.confirmation
            ? session.finish(p.confirmation.onCancel)
            : details.hide();
          trigger.focus()
        "
        [attr.role]="p.confirmation ? null : 'menu'"
        [attr.aria-label]="p.confirmation ? null : p.label"
        data-adapttable-part="row-move-menu-content"
        adaptMenuKeys
        adaptPanelFocus
        style="min-width: 12rem; padding: 0.5rem"
      >
        @if (p.confirmation; as confirmation) {
          <div
            role="alertdialog"
            [attr.aria-label]="confirmation.title"
            data-adapttable-part="row-move-confirmation"
          >
            <strong>{{ confirmation.title }}</strong>
            <p>{{ confirmation.description }}</p>
            <button
              class="btn btn-outline-secondary btn-sm"
              type="button"
              (click)="session.finish(confirmation.onConfirm)"
            >
              {{ confirmation.confirmLabel }}
            </button>
            <button
              adaptPanelFocus
              class="btn btn-outline-secondary btn-sm"
              type="button"
              (click)="session.finish(confirmation.onCancel)"
            >
              {{ confirmation.cancelLabel }}
            </button>
          </div>
        } @else {
          @for (item of p.items; track item.id) {
            <button
              class="dropdown-item"
              type="button"
              role="menuitem"
              [disabled]="item.disabled"
              [attr.title]="item.disabledReason ?? null"
              data-adapttable-part="row-move-menu-item"
              style="display: block; width: 100%; min-height: 2.75rem; text-align: start"
              (click)="session.select(item.onSelect)"
            >
              {{ item.label }}
            </button>
          }
        }
      </div>
    </div>
  `,
})
export class AdaptRowMoveMenu {
  protected readonly overlayContainer = injectBootstrapOverlayContainer();
  protected readonly ready = signal(false);
  /** Menu label, targets and optional confirmation. */
  readonly props = input.required<RowMoveMenuSlotProps>();

  protected readonly triggerStyle = {
    ...REORDER_BUTTON,
    cursor: "pointer",
    listStyle: "none",
  };

  private readonly details = viewChild(BsDropdownDirective);
  private readonly trigger = viewChild<ElementRef<HTMLElement>>("trigger");

  /** One answer to a question, however the menu closes. */
  protected readonly session = injectRowMoveMenuSession({
    props: this.props,
    close: () => {
      this.details()?.hide();
    },
    trigger: () => this.trigger()?.nativeElement,
  });

  constructor() {
    afterNextRender(() => this.ready.set(true));
  }
}
