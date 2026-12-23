/** A failed load offers its retry under the part name every kit shares. */
import { screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { DataTable, useFrontendData } from "./index";
import { renderMantine } from "./test-utils";

function Failed() {
  const source = useFrontendData<{ id: string }>({
    data: [],
    columns: [{ key: "id" }],
    error: new Error("offline"),
    refetch: () => undefined,
  });
  return (
    <DataTable
      source={source}
      columns={[{ key: "id" }]}
      rowKey={(row) => row.id}
    />
  );
}

it("names its retry button", () => {
  renderMantine(<Failed />);
  expect(screen.getByRole("button", { name: "Retry" })).toHaveAttribute(
    "data-adapttable-part",
    "retry-button"
  );
});
