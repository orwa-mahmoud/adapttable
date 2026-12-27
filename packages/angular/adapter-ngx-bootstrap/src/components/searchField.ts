// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import {
  AdaptAttrs,
  AdaptIcon,
  AdaptSearchHost,
} from "@adapttable/angular/adapter";
import { ChangeDetectionStrategy, Component } from "@angular/core";

/**
 * The toolbar's search box.
 *
 * @internal
 */
@Component({
  selector: "adapt-search-field",
  imports: [AdaptAttrs, AdaptIcon],
  templateUrl: "./searchField.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class AdaptSearchField<TRow> extends AdaptSearchHost<TRow> {}
