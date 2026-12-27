/**
 * An export feature on its own, exactly as a consumer writes it.
 *
 * This must compile without a type argument, cast or ignore directive. The
 * script compiles it once for each kit, with the kit's name in place of `mui`.
 */
import { type ColumnDef, DataTable } from "@adapttable/mui";
import { exportCsv } from "@adapttable/mui/export";
import { exportPdf } from "@adapttable/react/pdf";
import { exportXlsx } from "@adapttable/react/xlsx";

interface Person {
  id: string;
  name: string;
}

const table = {
  data: [{ id: "1", name: "Ada" }] as readonly Person[],
  columns: [
    { key: "name", header: "Name", accessor: (row) => row.name },
  ] satisfies ColumnDef<Person>[],
  rowKey: (row: Person) => row.id,
};
const kept = [exportCsv({ filename: "people.csv" })];

export const bare = <DataTable {...table} features={[exportCsv()]} />;
export const off = <DataTable {...table} features={[exportCsv(false)]} />;
export const named = (
  <DataTable {...table} features={[exportCsv({ filename: "people.csv" })]} />
);
export const typed = <DataTable {...table} features={[exportCsv<Person>()]} />;
export const constant = <DataTable {...table} features={kept} />;
export const sheet = <DataTable {...table} features={[exportXlsx()]} />;
export const page = (
  <DataTable {...table} features={[exportPdf({ filename: "people.pdf" })]} />
);
