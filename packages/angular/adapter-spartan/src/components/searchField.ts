import {
  AdaptAttrs,
  AdaptIcon,
  AdaptSearchHost,
} from "@adapttable/angular/adapter";
import { ChangeDetectionStrategy, Component } from "@angular/core";

import { HlmInput } from "../helm/controls";

/**
 * The toolbar's search box.
 *
 * @internal
 */
@Component({
  selector: "adapt-search-field",
  imports: [AdaptAttrs, AdaptIcon, HlmInput],
  templateUrl: "./searchField.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class AdaptSearchField<TRow> extends AdaptSearchHost<TRow> {}
