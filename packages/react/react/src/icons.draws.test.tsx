/** A chevron is drawn in every row, so it is drawn once for each drawing. */
import type * as Binding from "@adapttable/core/binding";
import { expandChevronIcon } from "@adapttable/core/binding";
import { render } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { ExpandChevron } from "./icons";

vi.mock("@adapttable/core/binding", async (importOriginal) => {
  const actual = await importOriginal<typeof Binding>();
  return {
    ...actual,
    expandChevronIcon: vi.fn(actual.expandChevronIcon),
  };
});

const draws = vi.mocked(expandChevronIcon);

beforeEach(() => {
  draws.mockClear();
});

it("draws the expand chevron once while the direction stays", () => {
  const { rerender } = render(<ExpandChevron open={false} />);
  expect(draws).toHaveBeenCalledTimes(1);
  rerender(<ExpandChevron open />);
  expect(draws).toHaveBeenCalledTimes(2);
});

it("draws it again when the text around it reads the other way", () => {
  render(
    <div dir="rtl">
      <ExpandChevron open={false} />
    </div>
  );
  expect(draws).toHaveBeenCalledTimes(2);
  expect(draws).toHaveBeenLastCalledWith({ open: false, dir: "rtl" });
});
