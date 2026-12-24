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
  onOutsidePress,
  placeMenuAtPoint,
  type TableContextMenuOptions,
} from "@adapttable/angular/adapter";
import { ɵTAIGA_CONTROLS as TAIGA_CONTROLS } from "@adapttable/taiga-ui";
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  input,
  viewChild,
} from "@angular/core";

/**
 * The context menu, drawn with native controls.
 */

const SEPARATOR_PROPS = {};

/** One entry. */
@Component({
  imports: [...TAIGA_CONTROLS],
  selector: "adapt-context-menu-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      tuiButton
      size="s"
      appearance="secondary"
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
  imports: [...TAIGA_CONTROLS],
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
  imports: [AdaptMenuKeys, AdaptPanelFocus, ...TAIGA_CONTROLS, AdaptControl],
  template: `
    <div
      #menu
      role="menu"
      tabindex="-1"
      data-adapttable-part="context-menu"
      [attr.aria-label]="props().label"
      [class]="props().className"
      [style.position]="'fixed'"
      [style.z-index]="1000"
      [style.max-width.vw]="90"
      [style.max-height.vh]="80"
      [style.overflow]="'auto'"
      [style.min-width.px]="180"
      style="padding: 0.25rem; border: 1px solid var(--tui-border-normal); border-radius: var(--tui-radius-m); background: var(--tui-background-elevation-2); color: var(--tui-text-primary); box-shadow: var(--tui-shadow-medium)"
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
        <ng-container [adaptControl]="props().Item" [adaptControlProps]="row" />
      }
    </div>
  `,
})
export class AdaptContextMenuSurface {
  /** The chrome's surface props. */
  readonly props = input.required<ContextMenuSurfaceSlotProps>();
  private readonly menu = viewChild<ElementRef<HTMLElement>>("menu");
  /** The divider takes no fields. */
  protected readonly separatorProps = SEPARATOR_PROPS;

  constructor() {
    afterRenderEffect(() => {
      const menu = this.menu()?.nativeElement;
      if (menu) placeMenuAtPoint(menu, this.props().at);
    });
    inject(DestroyRef).onDestroy(
      onOutsidePress(
        () => this.menu()?.nativeElement,
        () => {
          this.props().onClose();
        }
      )
    );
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
  imports: [...TAIGA_CONTROLS, AdaptContextMenuChrome],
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
