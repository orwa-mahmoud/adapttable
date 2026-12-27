import { type CDPSession, expect, test } from "@playwright/test";

/**
 * A long phone list lets go of the rows it no longer shows: sorting it leaves
 * one set of rows in memory, not the old set beside the new one.
 */

const LIST =
  "scale/?locale=en&rows=10000&cols=12&virtualize=1&all=1&maxHeight=600";

const LISTS = [
  { name: "React", path: `/tailwind/${LIST}` },
  { name: "Vue", path: `/vue/unstyled/${LIST}` },
  { name: "Angular", path: `/unstyled/${LIST}` },
];

/** What sorting may add for the order itself, as a share of the whole. */
const ROOM = 1.25;

/** What the page holds once everything unused is collected, in bytes. */
async function heldBytes(session: CDPSession): Promise<number> {
  // What the first pass frees can hold more that only the next one can.
  for (let pass = 0; pass < 3; pass += 1)
    await session.send("HeapProfiler.collectGarbage");
  return (await session.send("Runtime.getHeapUsage")).usedSize;
}

for (const { name, path } of LISTS) {
  test(`${name}: sorting a long phone list keeps one set of rows`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    const first = page.locator('[data-adapttable-part="card"]').first();
    await expect(first).toBeVisible();
    const session = await page.context().newCDPSession(page);
    const sortBy = page.getByRole("combobox", { name: "Sort by", exact: true });
    await expect(sortBy).toBeVisible();
    const before = await heldBytes(session);

    const unsorted = await first.textContent();
    await sortBy.selectOption({ label: "Budget" });
    await expect(first).not.toHaveText(unsorted ?? "");

    await expect
      .poll(async () => (await heldBytes(session)) / before)
      .toBeLessThan(ROOM);
  });
}
