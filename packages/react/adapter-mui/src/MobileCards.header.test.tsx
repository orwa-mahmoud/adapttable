import { render } from "@testing-library/react";
import { expect, it } from "vitest";

import { DataTable } from "./data-table.test-utils";

it("spaces a card's header by the reading direction, not by left and right", () => {
  render(
    <DataTable
      data={[{ id: "1", name: "Ada" }]}
      columns={[{ key: "name", header: "Name" }]}
      rowKey={(row) => row.id}
      urlSync={false}
      forceMobile
      dir="rtl"
      bulkActions={[{ key: "x", label: "Archive", onClick: () => undefined }]}
      renderRowDetail={() => "Detail"}
    />
  );
  // MUI's own right margins would sit on the outer side here.
  for (const end of ["avatar", "action"]) {
    expect(document.querySelector(`.MuiCardHeader-${end}`)).toHaveStyle({
      marginRight: "0px",
    });
  }
});
