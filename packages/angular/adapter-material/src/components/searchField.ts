import {
  AdaptAttrs,
  AdaptIcon,
  AdaptSearchHost,
} from "@adapttable/angular/adapter";
import { ChangeDetectionStrategy, Component } from "@angular/core";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";

/**
 * The toolbar's search box.
 *
 * @internal
 */
@Component({
  selector: "adapt-search-field",
  imports: [AdaptAttrs, AdaptIcon, MatFormFieldModule, MatInputModule],
  templateUrl: "./searchField.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
})
export class AdaptSearchField<TRow> extends AdaptSearchHost<TRow> {}
