import { describe, expect, it } from "vitest";

import type { QueryFilterGroup } from "../contracts/query";
import { stableKey } from "../utils/stableKey";
import { filterTreeKey } from "./filterTreeKey";

describe("filterTreeKey", () => {
  const withValue = (value: unknown) =>
    filterTreeKey({
      combinator: "and",
      conditions: [{ key: "n", op: "eq", value }],
    });

  it("reads a tree that JSON can write as JSON does", () => {
    const tree: QueryFilterGroup = {
      combinator: "or",
      conditions: [
        { key: "team", op: "in", value: ["core", "web"] },
        { key: "note", op: "isEmpty" },
        {
          combinator: "and",
          conditions: [{ key: "n", op: "between", value: { b: 2, a: [1] } }],
        },
      ],
    };
    expect(filterTreeKey(tree)).toBe(stableKey(tree));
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

  it("counts a function and a symbol by identity", () => {
    const makeTest = () => () => true;
    const isOpen = makeTest();
    const open = Symbol("open");
    expect(withValue(isOpen)).toBe(withValue(isOpen));
    expect(withValue(isOpen)).not.toBe(withValue(makeTest()));
    expect(withValue(open)).toBe(withValue(open));
    expect(withValue(open)).not.toBe(withValue(Symbol("open")));
  });

  it("tells a list with a hole or a name of its own from a plain one", () => {
    const holed: unknown[] = [1];
    holed[2] = 3;
    expect(withValue(holed)).not.toBe(withValue([1, undefined, 3]));
    expect(withValue(Object.assign([1], { unit: "kg" }))).not.toBe(
      withValue([1])
    );
    expect(withValue(Object.assign([1], { unit: "kg" }))).toBe(
      withValue(Object.assign([1], { unit: "kg" }))
    );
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
