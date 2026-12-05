/**
 * A table whose filter engine is only the text specs it declares.
 */
import { textFilterSpecs } from "@adapttable/react/adapter";
import type { ColumnDef } from "@adapttable/react";
import { DataTable } from "@adapttable/unstyled";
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

const COLUMNS: ColumnDef<Person>[] = [{ key: "name", header: "Name" }];

const filters = filtersDeclared([textFilterWidget], textFilterSpecs());

/** The React declared-filters lab. */
export function DeclaredFiltersDemo() {
  return (
    <DataTable
      data={ROWS}
      columns={COLUMNS}
      rowKey={(row) => row.id}
      urlSync={false}
      tableLabel="People"
      features={[
        filters<Person>([{ key: "name", label: "Name", type: "text" }]),
      ]}
    />
  );
}
