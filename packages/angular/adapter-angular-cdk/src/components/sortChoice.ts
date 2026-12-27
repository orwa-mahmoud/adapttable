import { AdaptSortChoiceHost } from "@adapttable/angular/adapter";
import { A11yModule } from "@angular/cdk/a11y";
import { ChangeDetectionStrategy, Component } from "@angular/core";

/**
 * The toolbar's sort choice: the sorted column, and on cards its direction.
 *
 * @internal
 */
@Component({
  selector: "adapt-sort-choice",
  imports: [A11yModule],
  templateUrl: "./sortChoice.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class AdaptSortChoice<TRow> extends AdaptSortChoiceHost<TRow> {}
