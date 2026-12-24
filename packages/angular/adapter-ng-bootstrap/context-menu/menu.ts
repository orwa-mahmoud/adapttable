/**
 * The context menu, drawn with native controls.
 */
import {
  AdaptContextMenuChrome,
  AdaptControl,
  AdaptMenuKeys,
  ADAPTTABLE_CONTEXT_MENU,
  type ContextMenuItemSlotProps,
  type ContextMenuSlots,
  type ContextMenuSurfaceSlotProps,
  injectTableContextMenu,
  type TableContextMenuOptions,
} from "@adapttable/angular/adapter";
import { ɵbootstrapPopperOptions as bootstrapPopperOptions } from "@adapttable/ng-bootstrap";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  viewChild,
} from "@angular/core";
import {
  NgbDropdown,
  NgbDropdownAnchor,
  NgbDropdownButtonItem,
  NgbDropdownItem,
  NgbDropdownMenu,
} from "@ng-bootstrap/ng-bootstrap/dropdown";

const SEPARATOR_PROPS = {};

/** One entry. */
@Component({
  selector: "adapt-context-menu-item",
  imports: [NgbDropdownButtonItem, NgbDropdownItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      class="dropdown-item"
      ngbDropdownItem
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

/** The menu surface: focus, the arrow walk, and the outside press. */
@Component({
  selector: "adapt-context-menu-surface",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AdaptMenuKeys,
    AdaptControl,
    NgbDropdown,
    NgbDropdownAnchor,
    NgbDropdownMenu,
  ],
  template: `
    <div
      ngbDropdown
      [popperOptions]="popperOptions"
      autoClose="outside"
      (openChange)="closed($event)"
    >
      <span
        ngbDropdownAnchor
        tabindex="-1"
        [style.position]="'fixed'"
        [style.left.px]="props().at.x"
        [style.top.px]="props().at.y"
        [style.inline-size.px]="0"
        [style.block-size.px]="0"
        [style.overflow]="'hidden'"
      ></span>
      <div
        ngbDropdownMenu
        #keys="adaptMenuKeys"
        adaptMenuKeys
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
  protected readonly popperOptions = bootstrapPopperOptions;
  /** The chrome's surface props. */
  readonly props = input.required<ContextMenuSurfaceSlotProps>();
  private readonly dropdown = viewChild.required(NgbDropdown);
  private readonly keys = viewChild.required(AdaptMenuKeys);
  /** The divider takes no fields. */
  protected readonly separatorProps = SEPARATOR_PROPS;

  constructor() {
    // Opening through the dropdown is what places it: one that is open from the
    // start stays where the page put it.
    afterNextRender(() => {
      this.dropdown().open();
      // Opening gives the focus to the anchor.
      this.keys().focusFirst();
    });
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
