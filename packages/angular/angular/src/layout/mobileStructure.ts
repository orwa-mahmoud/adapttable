/**
 * The one mobile card list every Angular kit renders.
 *
 * The list, the virtual spacer, the group and summary cards, and the field
 * loop live here. A kit fills the slots that are actually its own elements:
 * the spacer mark, the card surface, the checkbox, a field row when the kit
 * draws one, and the row actions.
 */
import { NgComponentOutlet, NgTemplateOutlet } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  input,
  type TemplateRef,
  ViewChild,
} from "@angular/core";

import { AdaptAttrs } from "../attrs";
import { AdaptCell } from "../cell";
import { AdaptExtraRowContent } from "../rows/extraRowContent";
import { AdaptSlot } from "../slots";
import { AdaptRowDetail } from "../tree/nestedTable";
import { AdaptMobileCardsModel } from "./mobileCardsModel";

/**
 * The elements a kit draws inside {@link AdaptMobileStructure}.
 *
 * `card` wraps one card's interior. Absent, the interior is the card. Its
 * context holds the whole interior as `content`, and the same interior in
 * regions a kit's own card can place: `controls` (tree toggle, select,
 * detail toggle), `title` (the row's first field without a label), `body`
 * (the other fields, or the host's own card), `footer` (reorder buttons and
 * row actions) and `detail` (an open row's), with `selected` and `expanded`
 * beside them. Each region is a template, or `null` when the card has nothing
 * for it; `body` always has one. A kit draws `content`, or the regions, never
 * both.
 * `field` replaces one field row. Absent, the row is the shared div.
 *
 * @public
 */
export interface AdaptMobileSlots {
  readonly spacer: TemplateRef<unknown>;
  readonly checkbox: TemplateRef<unknown>;
  readonly rowActions: TemplateRef<unknown>;
  readonly card?: TemplateRef<unknown>;
  readonly field?: TemplateRef<unknown>;
}

/**
 * Layout and part names for the phone cards. Kits supply the elements.
 *
 * @public
 */
@Component({
  selector: "adapt-mobile-structure",
  imports: [
    AdaptAttrs,
    AdaptCell,
    AdaptExtraRowContent,
    AdaptRowDetail,
    AdaptSlot,
    NgComponentOutlet,
    NgTemplateOutlet,
  ],
  templateUrl: "./mobileStructure.html",
  // The kit draws the spacer; it takes a whole line of the list all the same.
  // The list's reset is a rule, so a kit's own gutter wins over it.
  styles: [
    `
      ul {
        margin: 0;
        padding: 0;
      }
      :host ::ng-deep [data-adapttable-part="virtual-spacer"] {
        grid-column: 1 / -1;
      }
      /* What a reader presses in a card takes a whole fingertip. */
      :host
        ::ng-deep
        [data-adapttable-part="group-card"]
        [data-adapttable-part="group-toggle"],
      :host
        ::ng-deep
        [data-adapttable-part="card"]
        [data-adapttable-part="row-move-menu-trigger"] {
        min-width: 44px;
        min-height: 44px;
      }
      /* The label around a checkbox: a press beside the box toggles it. */
      :host ::ng-deep .adapt-fingertip {
        display: inline-flex;
        min-width: 44px;
        min-height: 44px;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class AdaptMobileStructure<TRow> extends AdaptMobileCardsModel<TRow> {
  /** The kit's card elements. */
  readonly slots = input.required<AdaptMobileSlots>();
  /**
   * Who lays the list out. `grid` fits as many equal cards on a line as the
   * list is wide. `host` leaves a list that carries the host's own `cards`
   * class to the host: what a kit with no look of its own asks for.
   */
  readonly listLayout = input<"grid" | "host">("grid");

  protected override hostOwnsList(): boolean {
    return this.listLayout() === "host";
  }
  /** Static: the list is at the top of this view, so no card dirties it. */
  @ViewChild("scrollBox", { static: true })
  private readonly list: ElementRef<HTMLElement> | undefined;

  override scrollElement(): HTMLElement | null {
    return this.list?.nativeElement ?? null;
  }
}
