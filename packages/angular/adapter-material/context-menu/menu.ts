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
  injectOutsidePress,
  type TableContextMenuOptions,
} from "@adapttable/angular/adapter";
import { AdaptMaterialPopover } from "@adapttable/angular-material";
import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  input,
  viewChild,
} from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { MatDividerModule } from "@angular/material/divider";

const SEPARATOR_PROPS = {};

/** One entry. */
@Component({
  imports: [MatButtonModule],
  selector: "adapt-context-menu-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      mat-button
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
  imports: [MatDividerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <mat-divider data-adapttable-part="context-menu-separator" /> `,
})
export class AdaptContextMenuSeparator {
  /** Present so the chrome can hand every slot a props input. */
  readonly props = input.required<object>();
}

/** The menu surface: focus, the arrow walk, and the outside press. */
@Component({
  selector: "adapt-context-menu-surface",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdaptMenuKeys, AdaptPanelFocus, AdaptControl, AdaptMaterialPopover],
  template: `
    <span
      #origin
      [style.position]="'fixed'"
      [style.left.px]="props().at.x"
      [style.top.px]="props().at.y"
    ></span>
    <adapt-material-popover
      [origin]="origin"
      align="start"
      (dismiss)="props().onClose()"
    >
      <div
        #menu
        role="menu"
        tabindex="-1"
        data-adapttable-part="context-menu"
        [attr.aria-label]="props().label"
        [class]="props().className"
        [style.min-width.px]="180"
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
    </adapt-material-popover>
  `,
})
export class AdaptContextMenuSurface {
  /** The chrome's surface props. */
  readonly props = input.required<ContextMenuSurfaceSlotProps>();
  private readonly menu = viewChild<ElementRef<HTMLElement>>("menu");
  /** The divider takes no fields. */
  protected readonly separatorProps = SEPARATOR_PROPS;

  constructor() {
    injectOutsidePress(
      () => this.menu()?.nativeElement,
      () => {
        this.props().onClose();
      }
    );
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
