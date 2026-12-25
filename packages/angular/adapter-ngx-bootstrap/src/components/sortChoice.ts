// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import { AdaptSortChoiceHost } from "@adapttable/angular/adapter";
import { ChangeDetectionStrategy, Component } from "@angular/core";

/**
 * The toolbar's sort choice: the sorted column, and on cards its direction.
 *
 * @internal
 */
@Component({
  selector: "adapt-sort-choice",
  templateUrl: "./sortChoice.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class AdaptSortChoice<TRow> extends AdaptSortChoiceHost<TRow> {}
