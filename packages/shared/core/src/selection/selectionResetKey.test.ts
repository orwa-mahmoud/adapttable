import { describe, expect, it } from "vitest";

import { selectionResetKey } from "./selectionBindingState";

const QUERY = {
  search: "ada",
  extra: { team: ["core"] },
  filterTree: undefined,
  groupBy: undefined,
};

describe("selectionResetKey", () => {
  it("changes when the advanced filter tree changes", () => {
    const tree = {
      combinator: "and" as const,
      conditions: [{ key: "team", op: "eq", value: "core" }],
    };
    expect(selectionResetKey({ ...QUERY, filterTree: tree })).not.toBe(
      selectionResetKey(QUERY)
    );
  });

  it("changes with the search, a filter value or the grouping", () => {
    const base = selectionResetKey(QUERY);
    expect(selectionResetKey({ ...QUERY, search: "grace" })).not.toBe(base);
    expect(selectionResetKey({ ...QUERY, extra: { team: ["web"] } })).not.toBe(
      base
    );
    expect(selectionResetKey({ ...QUERY, groupBy: "team" })).not.toBe(base);
  });

  it("is the same for an equal query rebuilt", () => {
    expect(selectionResetKey({ ...QUERY, extra: { team: ["core"] } })).toBe(
      selectionResetKey(QUERY)
    );
  });
});

describe("selectionResetKey with operands that are not plain values", () => {
  const withValue = (value: unknown) =>
    selectionResetKey({
      ...QUERY,
      filterTree: {
        combinator: "and",
        conditions: [{ key: "n", op: "eq", value }],
      },
    });

  it("keys a bigint without serializing it, apart from its number twin", () => {
    expect(withValue(1n)).toBe(withValue(1n));
    expect(withValue(1n)).not.toBe(withValue(1));
    expect(withValue(Number.NaN)).not.toBe(withValue(null));
    expect(withValue(-0)).not.toBe(withValue(0));
  });

  it("is the same for a date, an object or a list built again", () => {
    const operands = [
      () => new Date("2026-01-01T00:00:00Z"),
      () => new Date(Number.NaN),
      () => ({ from: new Date(0), to: new Date(1), of: [1, "1", null] }),
      () => [{ id: 1n }, [new Date(0)]],
      () => Object.assign(Object.create(null) as object, { id: 1 }),
    ];
    for (const operand of operands)
      expect(withValue(operand())).toBe(withValue(operand()));
    expect(withValue({ a: 1, b: 2 })).toBe(withValue({ b: 2, a: 1 }));
  });

  it("changes with the time of a date and with what an object holds", () => {
    const at = (time: number) => new Date(time);
    expect(withValue(at(0))).not.toBe(withValue(at(1)));
    expect(withValue(at(0))).not.toBe(withValue(0));
    expect(withValue(at(0))).not.toBe(withValue("date:0"));
    expect(withValue({ from: at(0) })).not.toBe(withValue({ from: at(1) }));
    expect(withValue({ a: 1 })).not.toBe(withValue({ a: "1" }));
    expect(withValue({ a: 1 })).not.toBe(withValue({ b: 1 }));
    expect(withValue([[1, 2]])).not.toBe(withValue([[2, 1]]));
    expect(withValue([{}])).not.toBe(withValue([[]]));
  });

  it("sees an operand its host changes in place", () => {
    const operand = { from: 1 };
    const before = withValue(operand);
    operand.from = 2;
    expect(withValue(operand)).not.toBe(before);
  });

  it("counts a class instance by identity, alone or inside an object", () => {
    class Money {
      constructor(readonly amount: number) {}
    }
    const five = new Money(5);
    expect(withValue(five)).toBe(withValue(five));
    expect(withValue({ min: five })).toBe(withValue({ min: five }));
    expect(withValue(five)).not.toBe(withValue(new Money(5)));
    expect(withValue({ min: five })).not.toBe(withValue({ min: new Money(5) }));
  });

  it("reads an object that holds itself without running away", () => {
    const loop: { self?: unknown } = {};
    loop.self = loop;
    const list: unknown[] = [];
    list.push(list);
    expect(withValue(loop)).toBe(withValue(loop));
    expect(withValue(list)).toBe(withValue(list));
    expect(withValue(loop)).not.toBe(withValue(list));
  });

  it("counts an object with a getter by identity and never runs it", () => {
    const operand = {
      get value(): number {
        throw new Error("must not be run");
      },
    };
    expect(withValue(operand)).toBe(withValue(operand));
    expect(withValue({ operand })).toBe(withValue({ operand }));
  });

  it("does not throw for an object that only claims to be a date", () => {
    const claimed: unknown = Object.create(Date.prototype);
    expect(withValue(claimed)).toBe(withValue(claimed));
  });

  it("counts an object that refuses to be read by identity", () => {
    const operand = new Proxy(
      {},
      {
        get() {
          throw new Error("must not be read");
        },
        ownKeys() {
          throw new Error("must not be listed");
        },
      }
    );
    expect(withValue(operand)).toBe(withValue(operand));
    expect(withValue(operand)).not.toBe(withValue({}));
  });
});
