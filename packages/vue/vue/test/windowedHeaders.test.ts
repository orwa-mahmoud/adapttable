import { expect, it } from "vitest";
import { effectScope } from "vue";

import { bodyWindowModelKey } from "../src/specialized/contracts";
import { useDataTableShell } from "../src/useDataTableShell";

interface Row {
  id: string;
  name: string;
}

it("builds the headers once for every step of a scroll", () => {
  const scope = effectScope();
  const shell = scope.run(() =>
    useDataTableShell<Row>({
      data: [
        { id: "a", name: "Ada" },
        { id: "b", name: "Bea" },
      ],
      columns: [{ key: "name", header: "Name" }],
      rowKey: (row) => row.id,
      urlSync: false,
      forceMobile: false,
    })
  )!;
  /** What the window publishes with each step: the body cut to other rows. */
  const step = (from: number): void => {
    const { desktop, mobile } = shell.bodyProjection.value;
    shell.state.set(bodyWindowModelKey<Row>(), {
      projection: {
        desktop: { ...desktop, rows: desktop.rows.slice(from) },
        mobile,
      },
      logicalRows: desktop.rows,
      scrollToRow: () => undefined,
      scrollToColumn: () => undefined,
    });
  };
  step(0);
  const { headers, rows } = shell.desktop.value;
  expect(rows).toHaveLength(2);
  step(1);
  expect(shell.desktop.value.rows).toHaveLength(1);
  expect(shell.desktop.value.headers).toBe(headers);
  scope.stop();
});
