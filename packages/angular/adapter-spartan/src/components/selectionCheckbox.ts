import { AdaptSelectionCheckboxHost } from "@adapttable/angular/adapter";
import { ChangeDetectionStrategy, Component } from "@angular/core";

import { SpartanSelection } from "../helm/controls";

/**
 * The checkbox that selects a row, or every row on the page.
 *
 * @internal
 */
@Component({
  selector: "adapt-selection-checkbox",
  imports: [SpartanSelection],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `<adapt-spartan-selection
    [class]="className()"
    [attrs]="attrs()"
  />`,
})
export class AdaptSelectionCheckbox extends AdaptSelectionCheckboxHost {}
