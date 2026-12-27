import { isRecord } from "@adapttable/core/binding";

/**
 * Whether two values show the same data. Functions are not data: a control's
 * setters are made again with every view of its table.
 */
export function sameData(previous: unknown, next: unknown): boolean {
  if (Object.is(previous, next)) return true;
  if (typeof previous === "function" && typeof next === "function") return true;
  if (Array.isArray(previous))
    return (
      Array.isArray(next) &&
      previous.length === next.length &&
      previous.every((item, index) => sameData(item, next[index]))
    );
  if (!isRecord(previous) || !isRecord(next)) return false;
  const keys = Object.keys(previous);
  return (
    keys.length === Object.keys(next).length &&
    keys.every(
      (key) => Object.hasOwn(next, key) && sameData(previous[key], next[key])
    )
  );
}
