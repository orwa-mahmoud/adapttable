/** A chevron turns at once for a reader who asked for less motion. */
import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "./data-table.test-utils";
import { renderMantine } from "./test-utils";

function preferReducedMotion(reduce: boolean): void {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query.includes("prefers-reduced-motion"),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
  }));
}

/** The transitions drawn on or inside a button. */
const transitionsOf = (button: HTMLElement) =>
  [...button.querySelectorAll("*")]
    .map((node) => getComputedStyle(node).transition)
    .filter((transition) => transition.includes("transform"));

function mountTable(): void {
  renderMantine(
    <DataTable
      data={[{ id: "a", name: "Alice", team: "Core" }]}
      columns={[{ key: "name" }, { key: "team" }]}
      rowKey={(row) => row.id}
      urlSync={false}
      forceMobile={false}
      groupBy="team"
      renderRowDetail={(row) => row.name}
    />
  );
}

const TOGGLES = ["Collapse group: Core", "Expand row"];

describe("chevron motion (mantine)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stands still when motion is reduced", () => {
    preferReducedMotion(true);
    mountTable();
    for (const name of TOGGLES) {
      const toggle = screen.getByRole("button", { name });
      expect(transitionsOf(toggle)).toEqual([]);
    }
  });

  it("turns otherwise", () => {
    preferReducedMotion(false);
    mountTable();
    const toggle = screen.getByRole("button", { name: "Collapse group: Core" });
    expect(transitionsOf(toggle)).toHaveLength(1);
  });
});
