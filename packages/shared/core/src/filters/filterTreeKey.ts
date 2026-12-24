/**
 * A filter tree as text, for a table with filters: what its operands hold,
 * also where JSON has no way to write them.
 *
 * The filter engine hands this to `selectionResetKey`. A tree that JSON can
 * write reads the same with it and without it.
 */
import type { QueryFilterGroup } from "../contracts/query";
import { isFilterGroup } from "../source/queryContract";
import { stableKey } from "../utils/stableKey";

/** A stable number per object or function operand, read by identity only. */
const objectIds = /* @__PURE__ */ new WeakMap<object, number>();
/** Symbols that cannot key a weak map in every runtime keep a plain map. */
const symbolIds = /* @__PURE__ */ new Map<symbol, number>();
let nextOpaqueId = 0;

/** Stands for a value that JSON cannot write, apart from any text. */
interface Opaque {
  readonly "#": string;
}

function identityOf<T>(
  ids: {
    get(value: T): number | undefined;
    set(value: T, id: number): unknown;
  },
  value: T
): Opaque {
  const id = ids.get(value) ?? nextOpaqueId++;
  ids.set(value, id);
  return { "#": String(id) };
}

function numberData(value: number): number | Opaque {
  if (Object.is(value, -0)) return { "#": "-0" };
  return Number.isFinite(value) ? value : { "#": `number:${String(value)}` };
}

/**
 * A date by its time, and an array or a plain object by its own properties, so
 * one a host builds again on each render is the same operand. No getter is
 * run: an object that has one is refused, as is any other that cannot be read.
 */
function contentData(value: object, holders: readonly object[]): unknown {
  const prototype: unknown = Object.getPrototypeOf(value);
  if (prototype === Date.prototype)
    return { "#": `date:${String(Date.prototype.getTime.call(value))}` };
  const plain: unknown[] = [Object.prototype, Array.prototype, null];
  if (holders.includes(value) || !plain.includes(prototype))
    throw new TypeError("not plain data");
  const entries = Reflect.ownKeys(value).map((key): [string, unknown] => {
    const property = Object.getOwnPropertyDescriptor(value, key);
    if (typeof key === "symbol" || !property || !("value" in property))
      throw new TypeError("not plain data");
    return [key, operandData(property.value, [...holders, value])];
  });
  if (!Array.isArray(value)) return Object.fromEntries(entries);
  // `length` is a property of its own beside one for each item.
  return entries.length === value.length + 1
    ? entries.filter(([key]) => key !== "length").map(([, item]) => item)
    : { "#": "array", ...Object.fromEntries(entries) };
}

/**
 * An operand as data JSON can write: a plain value as it is, a date, an array
 * or a plain object by its content, any other by identity.
 *
 * @param holders - The objects this value is read inside of.
 */
function operandData(value: unknown, holders: readonly object[]): unknown {
  switch (typeof value) {
    case "number":
      return numberData(value);
    case "bigint":
      return { "#": `bigint:${String(value)}` };
    case "undefined":
      return holders.length > 0 ? { "#": "undefined" } : undefined;
    case "symbol":
      return identityOf(symbolIds, value);
    case "function":
      return identityOf(objectIds, value);
    case "object":
      if (value === null) return null;
      try {
        return contentData(value, holders);
      } catch {
        // A class instance, a cycle, a getter, or a proxy that rejects
        // inspection. Its identity is still a valid operand.
        return identityOf(objectIds, value);
      }
    default:
      return value;
  }
}

function treeData(tree: QueryFilterGroup): unknown {
  return {
    combinator: tree.combinator,
    conditions: tree.conditions.map((node) =>
      isFilterGroup(node)
        ? treeData(node)
        : { key: node.key, op: node.op, value: operandData(node.value, []) }
    ),
  };
}

/**
 * A filter tree as text that changes exactly when what it filters by does. A
 * date counts by its time, and an array or a plain object by what it holds, so
 * a host may build them on each render. Any other operand (a class instance, a
 * function, an object with a getter) counts by identity.
 */
export function filterTreeKey(tree: QueryFilterGroup): string {
  return stableKey(treeData(tree));
}
