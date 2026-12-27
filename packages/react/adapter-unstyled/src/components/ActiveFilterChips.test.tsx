import { defaultLabels } from "@adapttable/react/adapter";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { activeFilterChipsTests } from "../../../react/test/kit/suites/activeFilterChips";
import { kit } from "../data-table.test-utils";
import { Chips } from "./ActiveFilterChips";

for (const test of activeFilterChipsTests(kit)) it(test.name, test.run);

it("draws the chips without list bullets", () => {
  render(
    <Chips
      chips={[{ key: "k", label: "Status: Active", onRemove: () => undefined }]}
      onClearAll={() => undefined}
      labels={defaultLabels}
      classNames={{}}
    />
  );
  expect(screen.getByRole("list").style.listStyle).toContain("none");
});
