import {
  AdaptMobileCardsHost,
  AdaptMobileStructure,
} from "@adapttable/angular/adapter";
import { NgTemplateOutlet } from "@angular/common";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  inject,
  ViewEncapsulation,
} from "@angular/core";
import { NzCardModule } from "ng-zorro-antd/card";
import { NzDescriptionsModule } from "ng-zorro-antd/descriptions";

import { AdaptRowActions } from "./rowActionButtons";
import { AdaptSelectionCheckbox } from "./selectionCheckbox";

/**
 * NG-ZORRO draws a card's action bar as a list with one entry. The card is
 * itself an entry of the table's list, so the bar is plain layout to a screen
 * reader.
 */
@Directive({ selector: "[adaptPlainActionBar]" })
export class AdaptPlainActionBar {
  constructor() {
    const bar = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      const entry = bar.closest("li");
      entry?.setAttribute("role", "none");
      entry?.parentElement?.setAttribute("role", "none");
    });
  }
}

/**
 * The phone card list. Layout comes from `AdaptMobileStructure`; this
 * kit fills the slots and keeps its own card styles.
 *
 * @internal
 */
@Component({
  selector: "adapt-mobile-cards",
  imports: [
    AdaptMobileStructure,
    AdaptPlainActionBar,
    AdaptRowActions,
    AdaptSelectionCheckbox,
    NgTemplateOutlet,
    NzCardModule,
    NzDescriptionsModule,
  ],
  templateUrl: "./mobileCards.html",
  styleUrl: "./mobileCards.css",
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents", class: "adapt-ng-zorro-mobile" },
})
export class AdaptMobileCards<TRow> extends AdaptMobileCardsHost<TRow> {}
