/** Placeholder rows in the columns of a table that keeps its header. */
import { render } from "@testing-library/react";
import { expect, it } from "vitest";

import { LoadingRows } from "./LoadingRows";

const parts = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-adapttable-part="${name}"]`),
];

/** antd gives a table without rows one cell across all of its columns. */
function mount(cells: number, hasActions: boolean) {
  render(
    <table>
      <tbody>
        <tr data-testid="empty">
          <td colSpan={cells}>
            <LoadingRows
              columnCount={2}
              rowCount={3}
              loadingLabel="Loading"
              hasActions={hasActions}
            />
          </td>
        </tr>
      </tbody>
    </table>
  );
}

const lines = () =>
  parts("loading-cell").map(
    (cell) => cell.querySelector<HTMLElement>(".ant-skeleton-input") !== null
  );

it("leaves the selection column blank and gives the actions a short line", () => {
  mount(4, true);
  expect(parts("loading-row")).toHaveLength(3);
  expect(lines().slice(0, 4)).toEqual([false, true, true, true]);
  const actions = parts("loading-cell")[3]!;
  expect(
    actions.querySelector<HTMLElement>(".ant-skeleton-input")!.style.width
  ).toBe("72px");
});

it("fills every cell of a table with data columns alone", () => {
  mount(2, false);
  expect(lines()).toEqual([true, true, true, true, true, true]);
  // antd's own empty cell gives way to the rows.
  expect(document.querySelector('[data-testid="empty"]')).toHaveAttribute(
    "hidden"
  );
  expect(parts("loading-row")[0]).toHaveTextContent("Loading");
});
