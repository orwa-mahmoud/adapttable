import { describe, expect, it, vi } from "vitest";

import type { TableQueryListener } from "./dataTier";
import type { TableSource } from "./TableSource";
import { createViewNotifier } from "./viewNotifier";

interface Row {
  readonly id: string;
}

const view = (search: string): TableSource<Row> =>
  ({
    rows: [],
    page: 1,
    limit: 10,
    search,
    extra: {},
  }) as unknown as TableSource<Row>;

describe("a frontend table's change notices", () => {
  it("tells each change once, and never the mount", () => {
    const listener = vi.fn<TableQueryListener>();
    const notifier = createViewNotifier<Row>();
    notifier.commit(listener);
    notifier.note(view(""));
    notifier.commit(listener);
    expect(listener).not.toHaveBeenCalled();

    notifier.note(view("ada"));
    notifier.commit(listener);
    notifier.note(view("ada"));
    notifier.commit(listener);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0]?.[0]).toMatchObject({
      search: "ada",
      sortLevels: [],
    });
  });

  it("counts a view passed without a listener as told", () => {
    const listener = vi.fn<TableQueryListener>();
    const notifier = createViewNotifier<Row>();
    notifier.note(view(""));
    notifier.note(view("ada"));
    notifier.commit(undefined);
    notifier.commit(listener);
    expect(listener).not.toHaveBeenCalled();
  });

  it("aborts the notice in flight when the table goes away", () => {
    const listener = vi.fn<TableQueryListener>();
    const notifier = createViewNotifier<Row>();
    notifier.note(view(""));
    notifier.note(view("ada"));
    notifier.commit(listener);
    const signal = listener.mock.calls[0]?.[1].signal;
    expect(signal?.aborted).toBe(false);
    notifier.dispose();
    expect(signal?.aborted).toBe(true);
  });
});
