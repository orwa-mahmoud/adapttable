import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";

import {
  useKeyedVirtualization,
  useTableVirtualization,
} from "./useTableVirtualization";

const ROWS = Array.from({ length: 100 }, (_, index) => `row ${index}`);
const rowKey = (row: string) => row;

function Rows({ enabled = true }: Readonly<{ enabled?: boolean }>) {
  const window = useTableVirtualization({
    rows: ROWS,
    rowKey,
    enabled,
    estimateSize: 100,
    overscan: 2,
    gap: 10,
  });
  return (
    <ul style={{ paddingBottom: window.paddingBottom }}>
      {window.rows.map(({ row }) => (
        <li key={row}>{row}</li>
      ))}
    </ul>
  );
}

function Keys() {
  const { indices, paddingTop, paddingBottom } = useKeyedVirtualization({
    keys: ROWS,
    enabled: true,
    estimateSize: 100,
    overscan: 2,
  });
  return (
    <p>{`${indices.length} drawn, ${paddingTop} above, ${paddingBottom} below`}</p>
  );
}

it("serves the first screenful, with the rest of the list as space", () => {
  const html = renderToString(<Rows />);
  // 800 px of rows 100 px high, and two past them.
  expect(html.match(/<li>/gu)).toHaveLength(10);
  expect(html).toContain("row 9");
  // Ninety rows and the gaps between them.
  expect(html).toContain("padding-bottom:9890px");
  expect(renderToString(<Keys />)).toContain("10 drawn, 0 above, 9000 below");
});

it("serves every row of a list that does not window", () => {
  expect(renderToString(<Rows enabled={false} />).match(/<li>/gu)).toHaveLength(
    100
  );
});

it("is taken over by the browser as it was served", async () => {
  const host = document.createElement("div");
  host.innerHTML = renderToString(<Rows />);
  document.body.append(host);
  const wrong = vi.fn();
  const root = await act(() =>
    Promise.resolve(hydrateRoot(host, <Rows />, { onRecoverableError: wrong }))
  );
  expect(wrong).not.toHaveBeenCalled();
  act(() => {
    root.unmount();
  });
  host.remove();
});
