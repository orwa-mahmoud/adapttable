import { render } from "@testing-library/react";
import { expect, it } from "vitest";

import { DataTable } from "./data-table.test-utils";

const LONG =
  "A name that needs more than the one line antd leaves a card title";

it("shows a card's long title whole, on as many lines as it needs", () => {
  render(
    <DataTable
      data={[{ id: "1", name: LONG, city: "York" }]}
      columns={[
        { key: "name", header: "Name", mobileLabel: "" },
        { key: "city", header: "City" },
      ]}
      rowKey={(row) => row.id}
      urlSync={false}
      forceMobile
    />
  );
  const title = document.querySelector(".ant-card-head-title");
  expect(title).toHaveTextContent(LONG);
  expect(title).toHaveStyle({ whiteSpace: "normal" });
});
