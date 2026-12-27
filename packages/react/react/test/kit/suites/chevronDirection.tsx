import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { fireEvent, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/** The turns drawn on or inside a button. */
const turnsOf = (button: HTMLElement) =>
  [...button.querySelectorAll("*")]
    .map((node) => getComputedStyle(node).transform)
    .filter((transform) => transform.startsWith("rotate"));

/** A table with one group and one row's detail. */
function tableReading(
  { DataTable }: ReactKitUnderTest,
  dir: "ltr" | "rtl"
): ReactElement {
  return (
    <DataTable
      data={[{ id: "a", name: "Alice", team: "Core" }]}
      columns={[{ key: "name" }, { key: "team" }]}
      rowKey={(row) => row.id}
      urlSync={false}
      forceMobile={false}
      dir={dir}
      groupBy="team"
      renderRowDetail={(row) => row.name}
    />
  );
}

/** The same table, reading right to left. */
function mountRtl(kit: ReactKitUnderTest): void {
  kit.render(tableReading(kit, "rtl"));
}

/**
 * The shared `chevronDirection.test.tsx` suite for a group: closed, its
 * chevron points into the table, whichever way the table reads.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function groupChevronDirectionTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it("points a closed group into the table right to left", () => {
      mountRtl(kit);
      const group = screen.getByRole("button", {
        name: "Collapse group: Core",
      });
      expect(turnsOf(group)).toEqual(["rotate(90deg)"]);
      fireEvent.click(group);
      expect(
        turnsOf(screen.getByRole("button", { name: "Expand group: Core" }))
      ).toEqual(["rotate(180deg)"]);
    });

    it("turns a closed group when the table's direction changes", () => {
      const { rerender } = kit.render(tableReading(kit, "ltr"));
      fireEvent.click(
        screen.getByRole("button", { name: "Collapse group: Core" })
      );
      const group = () =>
        screen.getByRole("button", { name: "Expand group: Core" });
      expect(turnsOf(group())).toEqual([]);
      rerender(tableReading(kit, "rtl"));
      expect(turnsOf(group())).toEqual(["rotate(180deg)"]);
    });
  });
}

/**
 * The same for a row's detail, in a kit that turns that chevron itself.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function rowChevronDirectionTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it("points a closed row into the table right to left", () => {
      mountRtl(kit);
      expect(
        turnsOf(screen.getByRole("button", { name: "Expand row" }))
      ).toEqual(["rotate(180deg)"]);
    });
  });
}
