/**
 * The Spartan Angular table: semantic HTML with `data-adapttable-part`
 * hooks and an owned Helm layer over `@adapttable/angular`. Spartan Brain
 * owns controls and overlays; the binding owns the headless table model.
 */
import {
  AdaptAttrs,
  AdaptDataTableShell,
  AdaptGridFocusAnnouncer,
  AdaptSlot,
  AdaptTableStatusAnnouncer,
  type KitEnvironment,
  provideAdaptTableState,
} from "@adapttable/angular/adapter";
import { Directionality } from "@angular/cdk/bidi";
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  type Type,
} from "@angular/core";

import { AdaptDesktopTable } from "./components/desktopTable";
import { AdaptErrorState } from "./components/errorState";
import { AdaptPaginationFooter } from "./components/paginationFooter";
import { AdaptTableRegion } from "./components/tableRegion";
import { AdaptTableSkeleton } from "./components/tableSkeleton";
import { HlmButton } from "./helm/controls";
import { provideTableOverlays } from "./helm/tableOverlays";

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
    HlmButton,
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
  providers: [provideTableOverlays(), provideAdaptTableState()],
})
export class AdaptDataTable<TRow> extends AdaptDataTableShell<TRow> {
  private readonly inheritedDirection = inject(Directionality, {
    optional: true,
  });

  protected override loadRefreshBar(): Promise<Type<unknown>> {
    return import("./components/refreshBar").then((mod) => mod.AdaptRefreshBar);
  }

  /**
   * Spartan primitives take direction from CDK `Directionality`. Spartan
   * has no app-wide locale, size, or motion setting for the table's chrome.
   */
  protected override kitEnvironment(): KitEnvironment {
    const dir = this.inheritedDirection?.valueSignal();
    return dir === undefined ? {} : { dir };
  }
}
