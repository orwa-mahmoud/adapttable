/**
 * The context menu, drawn with native controls.
 */
import {
  AdaptContextMenuChrome,
  AdaptControl,
  AdaptMenuKeys,
  AdaptPanelFocus,
  closeOnEscape,
  type ContextMenuItemSlotProps,
  type ContextMenuSlots,
  type ContextMenuSurfaceSlotProps,
  injectLiveContextMenu,
  type TableContextMenuOptions,
} from "@adapttable/angular/adapter";
import { A11yModule } from "@angular/cdk/a11y";
import { Directionality } from "@angular/cdk/bidi";
import {
  CdkConnectedOverlay,
  type ConnectedPosition,
  OverlayModule,
} from "@angular/cdk/overlay";
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  viewChild,
} from "@angular/core";

const SEPARATOR_PROPS = {};

/** One entry. */
@Component({
  imports: [A11yModule],
  selector: "adapt-context-menu-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      cdkMonitorElementFocus
      data-adapttable-cdk-control
      type="button"
      role="menuitem"
      tabindex="-1"
      data-adapttable-part="context-menu-item"
      [disabled]="props().item.disabled === true"
      [attr.data-danger]="props().item.danger === true ? '' : null"
      style="display: block; width: 100%; text-align: start; border: 0; background: transparent; color: inherit; font: inherit; padding: 0.4em 0.6em; cursor: pointer"
      (click)="props().onSelect()"
    >
      {{ props().item.label }}
    </button>
  `,
})
export class AdaptContextMenuItem {
  /** The entry and the action that closes the menu first. */
  readonly props = input.required<ContextMenuItemSlotProps>();
}

/** The divider between groups of entries. */
@Component({
  selector: "adapt-context-menu-separator",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <hr
      data-adapttable-part="context-menu-separator"
      style="border: 0; border-top: 1px solid currentColor"
    />
  `,
})
export class AdaptContextMenuSeparator {
  /** Present so the chrome can hand every slot a props input. */
  readonly props = input.required<object>();
}

/** The menu surface: focus, the arrow walk, and the outside press. */
@Component({
  selector: "adapt-context-menu-surface",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdaptMenuKeys, AdaptPanelFocus, OverlayModule, AdaptControl],
  template: `
    <span
      cdkOverlayOrigin
      #origin="cdkOverlayOrigin"
      style="position:fixed"
      [style.left.px]="props().at.x"
      [style.top.px]="props().at.y"
    ></span>
    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="true"
      [cdkConnectedOverlayHasBackdrop]="false"
      [cdkConnectedOverlayDisableClose]="true"
      [cdkConnectedOverlayPositions]="positions"
      [cdkConnectedOverlayViewportMargin]="8"
      [cdkConnectedOverlayPush]="true"
      cdkConnectedOverlayPanelClass="adapt-cdk-overlay"
      (overlayOutsideClick)="props().onClose()"
    >
      <div
        class="adapt-cdk-surface"
        role="menu"
        tabindex="-1"
        data-adapttable-part="context-menu"
        [attr.aria-label]="props().label"
        [class]="props().className"
        [style.min-width.px]="180"
        [style.background]="'canvas'"
        [style.color]="'canvastext'"
        adaptMenuKeys
        adaptPanelFocus
        (keydown.escape)="escape($event)"
      >
        @for (row of props().rows; track row.item.key) {
          @if (row.item.separatorBefore === true) {
            <ng-container
              [adaptControl]="props().Separator"
              [adaptControlProps]="separatorProps"
            />
          }
          <ng-container
            [adaptControl]="props().Item"
            [adaptControlProps]="row"
          />
        }
      </div>
    </ng-template>
  `,
})
export class AdaptContextMenuSurface {
  protected readonly positions: ConnectedPosition[] = [
    { originX: "start", originY: "top", overlayX: "start", overlayY: "top" },
    { originX: "start", originY: "top", overlayX: "end", overlayY: "bottom" },
  ];
  /** The chrome's surface props. */
  readonly props = input.required<ContextMenuSurfaceSlotProps>();
  private readonly direction = inject(Directionality);
  private readonly connectedOverlay = viewChild(CdkConnectedOverlay);
  /** The divider takes no fields. */
  protected readonly separatorProps = SEPARATOR_PROPS;

  constructor() {
    afterRenderEffect(() => {
      this.direction.valueSignal();
      const overlay = this.connectedOverlay()?.overlayRef;
      if (!overlay?.hasAttached()) return;
      overlay.setDirection(this.direction);
      overlay.updatePosition();
    });
  }

  /** Escape closes the menu and goes no further. */
  protected escape(event: Event): void {
    closeOnEscape(event, this.props().onClose);
  }
}

const SLOTS: ContextMenuSlots = {
  Surface: AdaptContextMenuSurface,
  Item: AdaptContextMenuItem,
  Separator: AdaptContextMenuSeparator,
};

/**
 * The live menu: `injectLiveContextMenu` hands the table its region
 * handlers, and the chrome draws what is open.
 */
@Component({
  selector: "adapt-context-menu-live",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdaptContextMenuChrome],
  template: `
    <adapt-context-menu-chrome
      [items]="menu().items"
      [at]="menu().at"
      [onClose]="menu().close"
      [labels]="props().labels"
      [slots]="slots"
    />
  `,
})
export class AdaptContextMenuLive<TRow> {
  /** The table's menu options. */
  readonly props = input.required<TableContextMenuOptions<TRow>>();
  /** The open state, the entries and the region handlers. */
  readonly menu = injectLiveContextMenu(this.props);
  /** The kit's surface, entries and divider. */
  readonly slots = SLOTS;
}
