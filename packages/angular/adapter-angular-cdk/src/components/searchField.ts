import {
  AdaptAttrs,
  AdaptIcon,
  AdaptSearchHost,
} from "@adapttable/angular/adapter";
import { A11yModule } from "@angular/cdk/a11y";
import { ChangeDetectionStrategy, Component } from "@angular/core";

/**
 * The toolbar's search box.
 *
 * @internal
 */
@Component({
  selector: "adapt-search-field",
  imports: [AdaptAttrs, AdaptIcon, A11yModule],
  templateUrl: "./searchField.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class AdaptSearchField<TRow> extends AdaptSearchHost<TRow> {}
