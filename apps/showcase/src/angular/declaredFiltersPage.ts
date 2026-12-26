/**
 * A table whose filter engine is only the text specs it declares.
 */
import type { ColumnDef } from "@adapttable/angular";
import { textFilterSpecs } from "@adapttable/angular/adapter";
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import { cards } from "@adapttable/angular-unstyled/cards";
import {
  filtersDeclared,
  textFilterWidget,
} from "@adapttable/angular-unstyled/filters";
import { search } from "@adapttable/angular-unstyled/search";
import { ChangeDetectionStrategy, Component } from "@angular/core";

interface Person {
  id: string;
  name: string;
}

const COLUMNS: ColumnDef<Person>[] = [{ key: "name" }];

/** The Angular declared-filters lab. */
@Component({
  selector: "adapt-declared-filters-page",
  imports: [AdaptDataTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="host-controls">
      <header>
        <h1>Declared filters</h1>
        <p>
          A table whose filter engine holds only the text specs it declares.
        </p>
      </header>
      <main>
        <adapt-data-table
          [data]="rows"
          [columns]="columns"
          [rowKey]="rowKey"
          [features]="features"
          tableLabel="People"
        />
      </main>
    </div>
  `,
})
export class AdaptDeclaredFiltersPage {
  protected readonly rows: Person[] = [
    { id: "1", name: "Ada" },
    { id: "2", name: "Grace" },
  ];
  protected readonly columns = COLUMNS;
  protected readonly rowKey = (row: Person) => row.id;
  protected readonly features = [
    search(),
    cards(),
    filtersDeclared(
      [textFilterWidget],
      textFilterSpecs()
    )<Person>([{ key: "name", type: "text" }]),
  ];
}
