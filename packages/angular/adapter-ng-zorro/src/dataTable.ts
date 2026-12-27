/**
 * The NG-ZORRO Angular table, over the headless `@adapttable/angular` binding.
 * State and callbacks stay in the binding; NG-ZORRO owns the visible controls.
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
import { BidiModule, Directionality } from "@angular/cdk/bidi";
import {
  FullscreenOverlayContainer,
  OverlayContainer,
  OverlayKeyboardDispatcher,
} from "@angular/cdk/overlay";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NZ_CONFIG } from "ng-zorro-antd/core/config";
import { NzEmptyModule } from "ng-zorro-antd/empty";
import { NzFlexModule } from "ng-zorro-antd/flex";
import { NZ_I18N } from "ng-zorro-antd/i18n";
import { NzSpinModule } from "ng-zorro-antd/spin";

import { AdaptDesktopTable } from "./components/desktopTable";
import { AdaptErrorState } from "./components/errorState";
import { AdaptPaginationFooter } from "./components/paginationFooter";
import { AdaptTableRegion } from "./components/tableRegion";
import { AdaptTableSkeleton } from "./components/tableSkeleton";
import { ngZorroLibrary } from "./libraryEnvironment";

export type {
  BodyCellView,
  BodyRow,
  BodySlot,
  RowActionsCell,
  TableView,
} from "@adapttable/angular/adapter";

@Component({
  selector: "adapt-data-table",
  imports: [
    NzButtonModule,
    BidiModule,
    NzEmptyModule,
    NzFlexModule,
    NzSpinModule,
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
    provideAdaptTableState(),
  ],
})
export class AdaptDataTable<TRow> extends AdaptDataTableShell<TRow> {
  private readonly inheritedDirection = inject(Directionality, {
    optional: true,
  });
  private readonly i18n = inject(NZ_I18N, { optional: true });
  private readonly config = inject(NZ_CONFIG, { optional: true });

  protected override kitEnvironment(): KitEnvironment {
    return ngZorroLibrary({
      dir: this.inheritedDirection?.valueSignal(),
      locale: this.i18n?.locale,
      size: this.config?.table?.nzSize,
    });
  }
}
