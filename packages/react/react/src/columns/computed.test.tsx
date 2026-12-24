/**
 * A computed column in a table: one value behind its text and its order.
 */
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { NativeTable, type Person } from "../kit/nativeKit.test-utils";
import { computedColumn } from "./computed";

const person = (id: string, name: string, age: number): Person => ({
  id,
  name,
  age,
  team: "core",
  active: true,
  tags: [],
});

it("shows its own words and sorts by the number behind them", () => {
  render(
    <NativeTable
      rows={[
        person("a", "Ada", 9),
        person("b", "Bob", 50),
        person("c", "Cy", 5),
      ]}
      url="sortBy=months&sortDir=asc"
      columns={[
        computedColumn<Person, number>({
          key: "months",
          deps: (row) => [row.age],
          value: (row) => row.age * 12,
          format: (months) => `${String(months)} months`,
          column: { sortable: true },
        }),
      ]}
    />
  );
  expect(
    screen.getByRole("columnheader", { name: /Months/ })
  ).toBeInTheDocument();
  // As text, 108 and 600 would come before 60.
  expect(
    [...document.querySelectorAll("[data-row-id]")].map((row) =>
      row.textContent?.trim()
    )
  ).toEqual(["60 months", "108 months", "600 months"]);
});
