import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createApp,
  defineComponent,
  effectScope,
  h,
  KeepAlive,
  nextTick,
  shallowRef,
} from "vue";

import { useBulkActionRunner } from "../src/actions/useBulkActionRunner";
import { useEditConflict } from "../src/editing/useEditConflict";
import {
  useIsMobile,
  useMediaQuery,
  usePrefersReducedMotion,
} from "../src/hooks/media";
import { useHighlight } from "../src/rows/useHighlight";
import { useTableData } from "../src/source/useTableData";
import { useTableVirtualization } from "../src/specialized/tableVirtualization";

type Listener = () => void;

/** A `matchMedia` whose answer the test moves, counting its listeners. */
function stubMatchMedia(initial: boolean) {
  const listeners = new Set<Listener>();
  let matches = initial;
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      get matches() {
        return matches;
      },
      media: "",
      addEventListener: (_: string, listener: Listener) =>
        listeners.add(listener),
      removeEventListener: (_: string, listener: Listener) =>
        listeners.delete(listener),
    }))
  );
  return {
    emit(next: boolean) {
      matches = next;
      for (const listener of listeners) listener();
    },
    listeners: () => listeners.size,
  };
}

/** Run a composable in a scope of its own, stopped by the returned `stop`. */
function inScope<T>(make: () => T): { value: T; stop: () => void } {
  const scope = effectScope();
  const value = scope.run(make) as T;
  return { value, stop: () => scope.stop() };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("useMediaQuery", () => {
  it("follows the query and lets go of it when the scope ends", () => {
    const media = stubMatchMedia(false);
    const { value, stop } = inScope(() => useMediaQuery("(max-width: 1px)"));
    expect(value.value).toBe(false);
    media.emit(true);
    expect(value.value).toBe(true);
    expect(media.listeners()).toBe(1);
    stop();
    expect(media.listeners()).toBe(0);
  });

  it("keeps its default where the browser cannot answer", () => {
    vi.stubGlobal("matchMedia", undefined);
    const { value, stop } = inScope(() =>
      useMediaQuery("(min-width: 0)", true)
    );
    expect(value.value).toBe(true);
    stop();
  });

  it("reads reduced motion and the phone breakpoint", () => {
    stubMatchMedia(true);
    const { value, stop } = inScope(() => ({
      reduced: usePrefersReducedMotion(),
      mobile: useIsMobile(600),
    }));
    expect(value.reduced.value).toBe(true);
    expect(typeof value.mobile.value).toBe("boolean");
    stop();
  });
});

describe("useHighlight", () => {
  it("marks rows and cells for a while, then lets them go", () => {
    vi.useFakeTimers();
    stubMatchMedia(false);
    const { value, stop } = inScope(() => useHighlight(true));
    value.flashRow("a");
    value.flashCell({ rowId: "b", columnKey: "name" });
    expect(value.isRowHighlighted("a")).toBe(true);
    expect(value.isCellHighlighted("b", "name")).toBe(true);
    expect(value.isCellHighlighted("b", "age")).toBe(false);
    expect(value.animated.value).toBe(true);
    vi.advanceTimersByTime(10_000);
    expect(value.isRowHighlighted("a")).toBe(false);
    value.flashRow("c");
    value.clear();
    expect(value.isRowHighlighted("c")).toBe(false);
    stop();
  });

  it("marks without moving when the reader asked for reduced motion, and follows being turned off", async () => {
    stubMatchMedia(true);
    const enabled = shallowRef(true);
    const { value, stop } = inScope(() => useHighlight(enabled));
    expect(value.animated.value).toBe(false);
    enabled.value = false;
    await nextTick();
    value.flashRow("a");
    expect(value.isRowHighlighted("a")).toBe(false);
    stop();
  });
});

describe("useEditConflict", () => {
  it("starts with nothing in conflict, in a store of its own outside a table", () => {
    const { value, stop } = inScope(() => useEditConflict<{ id: string }>());
    expect(value.value.current).toBeNull();
    expect(value.value.isConflict("a", "name")).toBe(false);
    expect(value.value.isRowConflict("a")).toBe(false);
    stop();
  });
});

describe("useBulkActionRunner", () => {
  it("runs an action on the ids, reports it pending and its outcome", async () => {
    const onComplete = vi.fn();
    let finish: () => void = () => undefined;
    const onClick = vi.fn<(ids: string[]) => Promise<void>>(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        })
    );
    const { value, stop } = inScope(() =>
      useBulkActionRunner({
        confirm: vi.fn(),
        cancelLabel: "Cancel",
        onComplete,
      })
    );
    value.run({ key: "archive", label: "Archive", onClick }, ["a", "b"]);
    expect(onClick.mock.calls[0]?.[0]).toEqual(["a", "b"]);
    expect(value.pending.value).toBe("archive");
    finish();
    await vi.waitFor(() => expect(value.pending.value).toBeNull());
    expect(value.error.value).toBeNull();
    expect(onComplete).toHaveBeenCalledWith({ status: "success" });
    stop();
  });

  it("keeps the error a failed run rejected with", async () => {
    const failure = new Error("offline");
    const options = shallowRef({ confirm: vi.fn(), cancelLabel: "Cancel" });
    const { value, stop } = inScope(() => useBulkActionRunner(options));
    options.value = { confirm: vi.fn(), cancelLabel: "Abbrechen" };
    value.run(
      { key: "send", label: "Send", onClick: () => Promise.reject(failure) },
      ["a"]
    );
    await vi.waitFor(() => expect(value.error.value).toBe(failure));
    stop();
  });
});

describe("useTableData", () => {
  interface Invoice {
    id: string;
    customer: string;
  }
  const rows: Invoice[] = ["Ada", "Grace", "Alan"].map((customer, index) => ({
    id: `r${String(index)}`,
    customer,
  }));

  it("serves rows through the frontend tier and searches them", async () => {
    const onViewChange = vi.fn();
    const { value, stop } = inScope(() =>
      useTableData<Invoice>({
        data: rows,
        columns: [{ key: "customer" }],
        getRowId: (row) => row.id,
        urlSync: false,
        onViewChange,
      })
    );
    expect(value.source.value.total).toBe(3);
    expect(value.runtime.value.defs).toEqual([]);
    value.source.value.setSearch("a");
    await vi.waitFor(() =>
      expect(value.source.value.rows.map((row) => row.customer)).toEqual([
        "Ada",
        "Grace",
        "Alan",
      ])
    );
    value.source.value.setSearch("gr");
    await vi.waitFor(() =>
      expect(value.source.value.rows.map((row) => row.customer)).toEqual([
        "Grace",
      ])
    );
    stop();
  });

  it("filters its rows by the filters it is given", async () => {
    const { value, stop } = inScope(() =>
      useTableData<Invoice>({
        data: rows,
        columns: [{ key: "customer" }],
        filters: [{ key: "customer", type: "text", label: "Customer" }],
        getRowId: (row) => row.id,
        urlSync: false,
      })
    );
    value.source.value.setExtra("customer", "Grace");
    await vi.waitFor(() =>
      expect(value.source.value.rows.map((row) => row.customer)).toEqual([
        "Grace",
      ])
    );
    stop();
  });

  it("hands the table a prebuilt source and keeps the frontend tier quiet", () => {
    const { value: frontend, stop: stopFrontend } = inScope(() =>
      useTableData<Invoice>({
        data: rows,
        columns: [{ key: "customer" }],
        urlSync: false,
      })
    );
    const prebuilt = frontend.source.value;
    const { value, stop } = inScope(() =>
      useTableData<Invoice>({
        source: prebuilt,
        data: rows,
        columns: [{ key: "customer" }],
        urlSync: false,
      })
    );
    expect(value.source.value.rows).toEqual(prebuilt.rows);
    stop();
    stopFrontend();
  });
});

describe("useTableVirtualization", () => {
  const rows = Array.from({ length: 200 }, (_, index) => ({
    id: `r${String(index)}`,
  }));

  /** A scroll box 200 px tall, as a laid-out page would give it. */
  function scrollBox(): HTMLElement {
    const box = document.createElement("div");
    for (const [name, value] of [
      ["offsetHeight", 200],
      ["offsetWidth", 400],
      ["clientHeight", 200],
      ["clientWidth", 400],
    ] as const) {
      Object.defineProperty(box, name, { configurable: true, value });
    }
    box.getBoundingClientRect = () =>
      ({ top: 0, left: 0, width: 400, height: 200 }) as DOMRect;
    document.body.append(box);
    return box;
  }

  it("renders every row while windowing is off", () => {
    const { value, stop } = inScope(() =>
      useTableVirtualization({ rows, rowKey: (row) => row.id })
    );
    expect(value.value.enabled).toBe(false);
    expect(value.value.rows).toHaveLength(200);
    expect(value.value.measureRowPair).toBeUndefined();
    stop();
  });

  it("windows the rows inside a scroll box and says when the end is reached", async () => {
    const box = scrollBox();
    const onEndReached = vi.fn();
    const list = shallowRef(rows);
    const { value, stop } = inScope(() =>
      useTableVirtualization({
        rows: list,
        rowKey: (row) => row.id,
        enabled: true,
        estimateSize: 20,
        overscan: 2,
        getScrollElement: () => box,
        onEndReached,
        expandable: true,
      })
    );
    await vi.waitFor(() => {
      expect(value.value.rows.length).toBeGreaterThan(0);
      expect(value.value.rows.length).toBeLessThan(200);
    });
    expect(value.value.enabled).toBe(true);
    expect(value.value.paddingBottom).toBeGreaterThan(0);
    expect(value.value.measureRowPair).toBeDefined();
    value.value.measureElement?.(null);
    value.value.measureRowPair?.row(0)(null);
    value.value.measureRowPair?.detail(0)(null);
    expect(onEndReached).not.toHaveBeenCalled();
    list.value = rows.slice(0, 3);
    await vi.waitFor(() => expect(onEndReached).toHaveBeenCalledTimes(1));
    stop();
    value.value.measureElement?.(null);
    box.remove();
  });

  it("asks for nothing while its component is put away", async () => {
    const box = scrollBox();
    const onEndReached = vi.fn();
    const list = shallowRef(rows);
    const shown = shallowRef(true);
    const List = defineComponent({
      setup() {
        const virtual = useTableVirtualization({
          rows: list,
          rowKey: (row) => row.id,
          enabled: true,
          estimateSize: 20,
          getScrollElement: () => box,
          onEndReached,
        });
        return () => h("output", virtual.value.rows.length);
      },
    });
    const root = document.createElement("div");
    const app = createApp({
      render: () =>
        h(KeepAlive, null, { default: () => (shown.value ? h(List) : null) }),
    });
    app.mount(root);
    await vi.waitFor(() => expect(Number(root.textContent)).toBeGreaterThan(0));
    shown.value = false;
    await nextTick();
    list.value = rows.slice(0, 3);
    await nextTick();
    await nextTick();
    expect(onEndReached).not.toHaveBeenCalled();
    shown.value = true;
    await vi.waitFor(() => expect(onEndReached).toHaveBeenCalledTimes(1));
    app.unmount();
    box.remove();
  });
});
