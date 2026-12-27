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
import { AdaptCdkPopover } from "@adapttable/angular-cdk";
import { A11yModule } from "@angular/cdk/a11y";
import { Directionality } from "@angular/cdk/bidi";
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  type ElementRef,
  inject,
  input,
  viewChild,
} from "@angular/core";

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
 * Nested-row destination menu and confirmation, drawn with native details.
 *
 * @public
 */
@Component({
  imports: [AdaptMenuKeys, AdaptPanelFocus, AdaptCdkPopover, A11yModule],
  selector: "adapt-row-move-menu",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @let p = props();
    <span data-adapttable-part="row-move-menu">
      <adapt-cdk-popover
        [dir]="inheritedDirection.valueSignal()"
        #popover
        [trigger]="triggerTemplate"
        [content]="content"
        (openChange)="session.openChanged($event)"
      />
      <ng-template #triggerTemplate let-toggle let-open="open">
        <button
          cdkMonitorElementFocus
          data-adapttable-cdk-control
          type="button"
          [attr.aria-expanded]="open"
          (click)="toggle()"
          #trigger
          [attr.aria-label]="p.label"
          aria-haspopup="menu"
          data-adapttable-part="row-move-menu-trigger"
          [style]="triggerStyle"
        >
          ⋮
        </button>
      </ng-template>
      <ng-template #content>
        <div
          [attr.role]="p.confirmation ? null : 'menu'"
          [attr.aria-label]="p.confirmation ? null : p.label"
          data-adapttable-part="row-move-menu-content"
          adaptMenuKeys
          adaptPanelFocus
          style="min-width: 12rem; padding: 0.5rem; border: 1px solid color-mix(in srgb, currentColor 20%, transparent); border-radius: 0.375rem; background: Canvas; color: CanvasText"
        >
          @if (p.confirmation; as confirmation) {
            <div
              role="alertdialog"
              cdkTrapFocus
              [cdkTrapFocusAutoCapture]="true"
              [attr.aria-label]="confirmation.title"
              data-adapttable-part="row-move-confirmation"
            >
              <strong>{{ confirmation.title }}</strong>
              <p>{{ confirmation.description }}</p>
              <button
                cdkMonitorElementFocus
                data-adapttable-cdk-control
                type="button"
                (click)="session.finish(confirmation.onConfirm)"
              >
                {{ confirmation.confirmLabel }}
              </button>
              <button
                cdkFocusInitial
                cdkMonitorElementFocus
                data-adapttable-cdk-control
                type="button"
                (click)="session.finish(confirmation.onCancel)"
              >
                {{ confirmation.cancelLabel }}
              </button>
            </div>
          } @else {
            @for (item of p.items; track item.id) {
              <button
                cdkMonitorElementFocus
                data-adapttable-cdk-control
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
      </ng-template>
    </span>
  `,
})
export class AdaptRowMoveMenu {
  protected readonly inheritedDirection = inject(Directionality);
  /** Menu label, targets and optional confirmation. */
  readonly props = input.required<RowMoveMenuSlotProps>();

  protected readonly triggerStyle = {
    ...REORDER_BUTTON,
    cursor: "pointer",
    listStyle: "none",
  };

  private readonly popover = viewChild(AdaptCdkPopover);
  private readonly trigger = viewChild<ElementRef<HTMLElement>>("trigger");

  /** One answer to a question, however the menu closes. */
  protected readonly session = injectRowMoveMenuSession({
    props: this.props,
    close: () => {
      this.popover()?.close();
    },
    trigger: () => this.trigger()?.nativeElement,
    takesEscape: (event) =>
      !event.defaultPrevented && this.popover()?.open() === true,
  });

  constructor() {
    effect(() => {
      const confirmation = this.props().confirmation;
      const popover = this.popover();
      if (confirmation && popover) popover.open.set(true);
    });
  }
}
