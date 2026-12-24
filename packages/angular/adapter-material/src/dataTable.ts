/**
 * The Angular Material table: semantic HTML with `data-adapttable-part`
 * hooks and Material controls, over `@adapttable/angular`. Angular owns
 * the structure; Material supplies the visible controls and overlays.
 */
import {
  AdaptAttrs,
  AdaptDataTableShell,
  AdaptGridFocusAnnouncer,
  AdaptIcon,
  AdaptSlot,
  AdaptTableStatusAnnouncer,
  type KitEnvironment,
  provideAdaptTableState,
} from "@adapttable/angular/adapter";
import { Directionality } from "@angular/cdk/bidi";
import {
  FullscreenOverlayContainer,
  OverlayContainer,
} from "@angular/cdk/overlay";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  type Type,
} from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";

import { AdaptDesktopTable } from "./components/desktopTable";
import { AdaptErrorState } from "./components/errorState";
import { AdaptMobileCards } from "./components/mobileCards";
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
    MatFormFieldModule,
    MatInputModule,
    NgComponentOutlet,
    NgTemplateOutlet,
    AdaptAttrs,
    AdaptDesktopTable,
    AdaptIcon,
    AdaptErrorState,
    AdaptGridFocusAnnouncer,
    AdaptMobileCards,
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
