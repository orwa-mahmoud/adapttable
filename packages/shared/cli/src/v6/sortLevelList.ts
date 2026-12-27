/** Writes the list of sort levels an old key and direction stand for. */

/** How strings are quoted at a place, and whether its state is read by a call. */
export interface WritingStyle {
  readonly quote: string;
  readonly signals: boolean;
}

/** A type written after a value: `"desc" as const`. */
const TYPED = String.raw`(?:\s+(?:as|satisfies)\s+[\w$.]+)?`;
const DIRECTION = new RegExp(
  String.raw`["'\u0060](?:asc|desc)["'\u0060]${TYPED}$`
);
const STRING = new RegExp(String.raw`^(["'\u0060])[^"'\u0060$]*\1${TYPED}$`);
const NOTHING = new Set(["", "undefined", "null", '""', "''", "void 0"]);
/** A key that can be read twice: names and members. */
const PATH = /^[\w$]+(?:[?!]?\.[\w$]+|!)*$/;
/** The same with signals, which are called to be read. */
const SIGNAL_PATH = /^[\w$]+(?:[?!]?\.[\w$]+|\(\)|!)*$/;
const OR_NOTHING = /(?:\|\||\?\?)\s*(?:undefined|null|""|'')$/;

/** `name: value`, or the name alone where it says both. */
function member(name: string, value: string): string {
  return name === value ? name : `${name}: ${value}`;
}

/** The direction, ascending where none is given. */
function directionOf(given: string, quote: string): string {
  const ascending = `${quote}asc${quote}`;
  if (NOTHING.has(given)) return ascending;
  return DIRECTION.test(given) ? given : `${given} ?? ${ascending}`;
}

/**
 * The list of levels a key and a direction stand for.
 *
 * @param key - The old key, as written; empty for none.
 * @param direction - The old direction, as written; empty for none.
 * @param style - How the place it goes to is written.
 * @returns The list, or `undefined` when the key may be empty in a way its
 *   text does not show.
 */
export function levelList(
  key: string,
  direction: string,
  { quote, signals }: WritingStyle
): string | undefined {
  const by = key.trim();
  if (NOTHING.has(by)) return "[]";
  const dir = member("dir", directionOf(direction.trim(), quote));
  const level = (name: string): string =>
    `[{ ${member("key", name)}, ${dir} }]`;
  if (STRING.test(by) || by.endsWith(".key")) return level(by);
  const path = by.replace(OR_NOTHING, "").trimEnd();
  const readsTwice = (signals ? SIGNAL_PATH : PATH).test(path);
  return readsTwice ? `${path} ? ${level(path)} : []` : undefined;
}
