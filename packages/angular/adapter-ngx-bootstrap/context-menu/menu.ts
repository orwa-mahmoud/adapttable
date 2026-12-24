/**
 * The context menu, drawn with native controls.
 */
import {
  AdaptContextMenuChrome,
  AdaptControl,
  AdaptMenuKeys,
  AdaptPanelFocus,
  ADAPTTABLE_CONTEXT_MENU,
  type ContextMenuItemSlotProps,
  type ContextMenuSlots,
  type ContextMenuSurfaceSlotProps,
  injectTableContextMenu,
  type TableContextMenuOptions,
} from "@adapttable/angular/adapter";
import { ɵinjectBootstrapOverlayContainer as injectBootstrapOverlayContainer } from "@adapttable/ngx-bootstrap";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import {
  BsDropdownDirective,
  BsDropdownMenuDirective,
  BsDropdownToggleDirective,
} from "ngx-bootstrap/dropdown";

const SEPARATOR_PROPS = {};

/** One entry. */
@Component({
  selector: "adapt-context-menu-item",

  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      class="dropdown-item"
      type="button"
      role="menuitem"
      tabindex="-1"
      data-adapttable-part="context-menu-item"
      [disabled]="props().item.disabled === true"
      [attr.data-danger]="props().item.danger === true ? '' : null"
      style="text-align: start"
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
      class="dropdown-divider"
      data-adapttable-part="context-menu-separator"
    />
  `,
})
export class AdaptContextMenuSeparator {
  /** Present so the chrome can hand every slot a props input. */
  readonly props = input.required<object>();
}

/** The menu surface: where it opens, and the outside press. */
@Component({
  selector: "adapt-context-menu-surface",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AdaptMenuKeys,
    AdaptPanelFocus,

    AdaptControl,
    BsDropdownDirective,
    BsDropdownToggleDirective,
    BsDropdownMenuDirective,
  ],
  template: `
    <div
      dropdown
      [style.position]="'fixed'"
      [style.left.px]="props().at.x"
      [style.top.px]="props().at.y"
      [isAnimated]="false"
      [container]="overlayContainer()"
      [isOpen]="ready()"
      [autoClose]="true"
      [insideClick]="true"
      (isOpenChange)="closed($event)"
    >
      <span
        dropdownToggle
        tabindex="-1"
        [style.position]="'fixed'"
        [style.left.px]="props().at.x"
        [style.top.px]="props().at.y"
      ></span>
      <div
        class="dropdown-menu"
        *dropdownMenu
        adaptMenuKeys
        adaptPanelFocus
        (keydown.escape)="escape($event)"
        role="menu"
        tabindex="-1"
        data-adapttable-part="context-menu"
        [attr.aria-label]="props().label"
        [class]="props().className"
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
    </div>
  `,
})
export class AdaptContextMenuSurface {
  protected readonly overlayContainer = injectBootstrapOverlayContainer();
  protected readonly ready = signal(false);
  /** The chrome's surface props. */
  readonly props = input.required<ContextMenuSurfaceSlotProps>();
  /** The divider takes no fields. */
  protected readonly separatorProps = SEPARATOR_PROPS;

  constructor() {
    // The portal boundary is selected after rendering. Opening before then
    // makes ngx-bootstrap create an inline view that cannot move with it.
    afterNextRender(() => this.ready.set(true));
  }

  protected closed(open: boolean): void {
    if (!open) this.props().onClose();
  }

  /** Escape closes the menu and goes no further. */
  protected escape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.props().onClose();
  }
}

const SLOTS: ContextMenuSlots = {
  Surface: AdaptContextMenuSurface,
  Item: AdaptContextMenuItem,
  Separator: AdaptContextMenuSeparator,
};

/**
 * The live menu: it follows `injectTableContextMenu`, publishes the
 * region handlers, and draws the chrome.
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
export class AdaptContextMenuLive<TRow = unknown> {
  /** The table's menu options. */
  readonly props = input.required<TableContextMenuOptions<TRow>>();
  private readonly options = computed(() => this.props());
  /** The open state, the entries and the region handlers. */
  readonly menu = injectTableContextMenu(this.options);
  /** The kit's surface, entries and divider. */
  readonly slots = SLOTS;
  private readonly region = inject(ADAPTTABLE_CONTEXT_MENU, { optional: true });

  constructor() {
    effect((onCleanup) => {
      this.region?.set(this.menu().region);
      onCleanup(() => {
        this.region?.set(null);
      });
    });
  }
}
