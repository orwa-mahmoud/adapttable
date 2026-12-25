import { AdaptSortChoiceHost } from "@adapttable/angular/adapter";
import { ChangeDetectionStrategy, Component } from "@angular/core";

import { TAIGA_CONTROLS } from "../taigaControls";

/**
 * The toolbar's sort choice: the sorted column, and on cards its direction.
 *
 * @internal
 */
@Component({
  selector: "adapt-sort-choice",
  imports: [...TAIGA_CONTROLS],
  templateUrl: "./sortChoice.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class AdaptSortChoice<TRow> extends AdaptSortChoiceHost<TRow> {}
