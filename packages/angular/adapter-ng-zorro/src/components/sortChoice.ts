import { AdaptAttrs, AdaptSortChoiceHost } from "@adapttable/angular/adapter";
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  viewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NzSelectModule } from "ng-zorro-antd/select";

import { AdaptOverlayOrigin } from "./overlayPlacement";

/**
 * The toolbar's sort choice: the sorted column, and on cards its direction.
 *
 * @internal
 */
@Component({
  selector: "adapt-sort-choice",
  imports: [
    AdaptAttrs,
    AdaptOverlayOrigin,
    FormsModule,
    NzButtonModule,
    NzSelectModule,
  ],
  templateUrl: "./sortChoice.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class AdaptSortChoice<TRow> extends AdaptSortChoiceHost<TRow> {
  private readonly select = viewChild<
    ElementRef<HTMLElement>,
    ElementRef<HTMLElement>
  >("sortSelect", { read: ElementRef });

  /** Label the kit's real combobox, rather than only its host. */
  protected readonly sortInput = (): HTMLElement | null =>
    this.select()?.nativeElement.querySelector("input") ?? null;
}
