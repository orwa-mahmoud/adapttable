import { afterEach, expect, it, vi } from "vitest";

import { mountTable } from "../../vue/test/kit/harness";
import { DataTable } from "../src";
import { filters } from "../src/filters";

afterEach(() => {
  vi.restoreAllMocks();
});

it("draws a table with a filters drawer without a word on the console", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const { unmount } = await mountTable(
    { DataTable },
    {
      data: [{ id: "a" }],
      columns: [{ key: "id", header: "Id" }],
      features: [
        filters([{ key: "id", type: "text", label: "Id" }], { mode: "drawer" }),
      ],
    }
  );
  expect(warn).not.toHaveBeenCalled();
  unmount();
});
