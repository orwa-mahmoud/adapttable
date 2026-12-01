import { describe, expect, it } from "vitest";

import type { TableRuntimeView } from "../features/tableRuntime";
import { createTableLink } from "./tableLink";

describe("createTableLink", () => {
  it("publishes a new view and skips an unchanged one", () => {
    const link = createTableLink<{ id: string }>();
    const seen: number[] = [];
    link.subscribe(() => seen.push(link.revision()));
    const first = { rows: [] } as unknown as TableRuntimeView<{ id: string }>;
    link.publish(first);
    link.publish(first);
    const second = { rows: [{ id: "1" }] } as unknown as TableRuntimeView<{
      id: string;
    }>;
    link.publish(second);
    expect(link.current()).toBe(second);
    expect(link.revision()).toBe(2);
    expect(seen).toEqual([1, 2]);
  });

  it("runs a listener added during a notify on the next publish", () => {
    const link = createTableLink<unknown>();
    const heard: string[] = [];
    link.subscribe(() => {
      link.subscribe(() => heard.push("late"));
      heard.push("first");
    });
    link.publish({ rows: [] } as unknown as TableRuntimeView);
    expect(heard).toEqual(["first"]);
    link.publish({ rows: [{ id: "1" }] } as unknown as TableRuntimeView);
    expect(heard).toEqual(["first", "first", "late"]);
  });

  it("lets one owner claim the link and refuses a second", () => {
    const link = createTableLink<unknown>();
    const first = {};
    const second = {};
    link.claim(first);
    link.claim(first);
    expect(() => link.claim(second)).toThrow(
      "tableLink: this link is already composed into another table"
    );
    link.release(second);
    expect(() => link.claim(second)).toThrow(
      "tableLink: this link is already composed into another table"
    );
    link.release(first);
    link.claim(second);
  });

  it("drops a listener that unsubscribes", () => {
    const link = createTableLink<unknown>();
    let calls = 0;
    const stop = link.subscribe(() => {
      calls += 1;
    });
    stop();
    link.publish({ rows: [] } as unknown as TableRuntimeView);
    expect(calls).toBe(0);
    expect(link.revision()).toBe(1);
  });
});
