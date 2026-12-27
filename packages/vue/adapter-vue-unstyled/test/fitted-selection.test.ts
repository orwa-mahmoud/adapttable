import { expect, it } from "vitest";

import { mountTable, part } from "../../vue/test/kit/harness";
import { DataTable } from "../src";
import { fitColumns } from "../src/fit-columns";
import { selection } from "../src/selection";

/** The width the checkbox column asks for, in the header and in a row. */
async function widths(fit: boolean) {
  const { root, unmount } = await mountTable(
    { DataTable },
    {
      data: [{ id: "1", name: "Ada" }],
      columns: [{ key: "name" }],
      forceMobile: false,
      features: [selection(), ...(fit ? [fitColumns()] : [])],
    }
  );
  const asked = ["selection-header", "selection-cell"].map(
    (name) => root.querySelector<HTMLElement>(part(name))!.style.width
  );
  unmount();
  return asked;
}

it("gives the checkbox its room in a table that fits its container", async () => {
  expect(await widths(true)).toEqual(["48px", "48px"]);
  expect(await widths(false)).toEqual(["1%", "1%"]);
});
