/**
 * The Angular Material table: semantic HTML with `data-adapttable-part`
 * hooks and Material controls, over `@adapttable/angular`. Angular owns
 * the structure; Material supplies the visible controls and overlays.
 */
import {
  AdaptAttrs,
  AdaptDataTableShell,
  AdaptGridFocusAnnouncer,
  AdaptSlot,
  AdaptTableStatusAnnouncer,
  closeWithTable,
  type KitEnvironment,
  provideAdaptTableState,
} from "@adapttable/angular/adapter";
import { Directionality } from "@angular/cdk/bidi";
import { Dialog } from "@angular/cdk/dialog";
import {
  FullscreenOverlayContainer,
  OverlayContainer,
  OverlayKeyboardDispatcher,
} from "@angular/cdk/overlay";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  type Type,
} from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { MatDialog } from "@angular/material/dialog";

import { AdaptDesktopTable } from "./components/desktopTable";
import { AdaptErrorState } from "./components/errorState";
import { AdaptPaginationFooter } from "./components/paginationFooter";
import { AdaptTableRegion } from "./components/tableRegion";
import { AdaptTableSkeleton } from "./components/tableSkeleton";

export type {
  BodyCellView,
  BodyRow,
  BodySlot,
  RowActionsCell,
  TableView,
} from "@adapttable/angular/adapter";

@Component({
  selector: "adapt-data-table",
  host: { class: "adapt-material" },
  imports: [
    MatButtonModule,
    NgComponentOutlet,
    NgTemplateOutlet,
    AdaptAttrs,
    AdaptDesktopTable,
    AdaptErrorState,
    AdaptGridFocusAnnouncer,
    AdaptPaginationFooter,
    AdaptSlot,
    AdaptTableRegion,
    AdaptTableSkeleton,
    AdaptTableStatusAnnouncer,
  ],
  templateUrl: "./dataTable.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    // The Fullscreen API hides everything outside the promoted element, so
    // the table's selects, menus and popovers render into a CDK overlay
    // container that follows the page into fullscreen.
    { provide: OverlayContainer, useClass: FullscreenOverlayContainer },
    {
      provide: OverlayKeyboardDispatcher,
      useFactory: () =>
        closeWithTable(inject(OverlayKeyboardDispatcher, { skipSelf: true })),
    },
    // Dialogs open through the two services above, as the table has them.
    Dialog,
    MatDialog,
    provideAdaptTableState(),
  ],
})
export class AdaptDataTable<TRow> extends AdaptDataTableShell<TRow> {
  private readonly inheritedDirection = inject(Directionality, {
    optional: true,
  });

  protected override loadRefreshBar(): Promise<Type<unknown>> {
    return import("./components/refreshBar").then((mod) => mod.AdaptRefreshBar);
  }

  /**
   * Material takes direction from CDK `Directionality`. It has no runtime
   * locale, density, or motion setting for the table's chrome.
   */
  protected override kitEnvironment(): KitEnvironment {
    const dir = this.inheritedDirection?.valueSignal();
    return dir === undefined ? {} : { dir };
  }
}
