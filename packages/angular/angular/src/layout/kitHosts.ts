import {
  ADAPTTABLE_FIND_STATE,
  ADAPTTABLE_VIEW_BODY,
  type FindInTableState,
  type ViewBodyOutlet,
} from "@adapttable/angular";
import type { ContextMenuRegionHandlers } from "@adapttable/core";
import {
  Directive,
  inject,
  type Provider,
  type Signal,
  signal,
  ViewChild,
  viewChild,
} from "@angular/core";

import {
  ADAPTTABLE_PALETTE_OPEN,
  type PaletteOpenState,
} from "../actions/paletteState";
import { ADAPTTABLE_CONTEXT_MENU } from "../actions/tableContextMenu";
import { AdaptDesktopStructure } from "./desktopStructure";
import { AdaptHeaderTemplateSlot } from "./headerTemplate";
import { AdaptMobileStructure } from "./mobileStructure";
import { AdaptTableSurface } from "./tableSurface";

/**
 * The table-wide state a kit's data table provides: the live find state, the
 * open palette, the armed context menu and a host view's body, each `null`
 * until composed.
 *
 * @public
 */
export function provideAdaptTableState(): Provider[] {
  return [
    {
      provide: ADAPTTABLE_FIND_STATE,
      useFactory: () => signal<FindInTableState | null>(null),
    },
    {
      provide: ADAPTTABLE_PALETTE_OPEN,
      useFactory: () => signal<PaletteOpenState | null>(null),
    },
    {
      provide: ADAPTTABLE_CONTEXT_MENU,
      useFactory: () => signal<ContextMenuRegionHandlers | null>(null),
    },
    {
      provide: ADAPTTABLE_VIEW_BODY,
      useFactory: () => signal<Signal<ViewBodyOutlet | null> | null>(null),
    },
  ];
}

/**
 * A kit's desktop table drawn through {@link AdaptDesktopStructure}. The kit
 * provides {@link AdaptHeaderTemplateSlot} and declares its header-cell
 * template; the structure's scroll box is the one the shell virtualizes.
 *
 * @public
 */
@Directive({})
export abstract class AdaptDesktopTableHost<
  TRow,
> extends AdaptTableSurface<TRow> {
  /**
   * The structure at the top of the kit's template. A signal query matches
   * into every row and cell the window inserts and walks them on its next
   * read, so it is asked only for a structure the kit draws later.
   */
  @ViewChild(AdaptDesktopStructure, { static: true })
  private readonly placed: AdaptDesktopStructure<TRow> | undefined;
  private readonly nested = viewChild(AdaptDesktopStructure);
  /** The header-cell template the table view registers. */
  protected readonly header = inject(AdaptHeaderTemplateSlot);

  override scrollElement(): HTMLElement | null {
    return (this.placed ?? this.nested())?.scrollElement() ?? null;
  }
}

/**
 * A kit's card list drawn through {@link AdaptMobileStructure}; the
 * structure's scroll box is the one the shell virtualizes.
 *
 * @public
 */
@Directive({})
export abstract class AdaptMobileCardsHost<
  TRow,
> extends AdaptTableSurface<TRow> {
  /** The structure at the top of the kit's template, found once. */
  @ViewChild(AdaptMobileStructure, { static: true })
  private readonly placed: AdaptMobileStructure<TRow> | undefined;
  private readonly nested = viewChild(AdaptMobileStructure);

  override scrollElement(): HTMLElement | null {
    return (this.placed ?? this.nested())?.scrollElement() ?? null;
  }
}
