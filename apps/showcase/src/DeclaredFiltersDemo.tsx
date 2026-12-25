/**
 * A table whose filter engine is only the text specs it declares.
 */
import type { ColumnDef } from "@adapttable/react";
import { textFilterSpecs } from "@adapttable/react/adapter";
import { DataTable } from "@adapttable/unstyled";
import { cards } from "@adapttable/unstyled/cards";
import { search } from "@adapttable/unstyled/search";
import {
  filtersDeclared,
  textFilterWidget,
} from "@adapttable/unstyled/filters";

interface Person {
  id: string;
  name: string;
}

const ROWS: Person[] = [
  { id: "1", name: "Ada" },
  { id: "2", name: "Grace" },
];

const COLUMNS: ColumnDef<Person>[] = [{ key: "name" }];

const filters = filtersDeclared([textFilterWidget], textFilterSpecs());

/** The React declared-filters lab. */
export function DeclaredFiltersDemo() {
  return (
    <DataTable
      data={ROWS}
      columns={COLUMNS}
      rowKey={(row) => row.id}
      tableLabel="People"
      features={[
        search(),
        cards(),
        filters<Person>([{ key: "name", label: "Name", type: "text" }]),
      ]}
    />
  );
}
