/**
 * The props of a table as they are written: the attributes of a tag, in JSX,
 * Vue or Angular, and the members of an object.
 */
import { afterBracket, afterNext, afterPart } from "./sourceText";

/** A stretch of a text. */
export interface Range {
  readonly start: number;
  readonly end: number;
}

/** The text that draws tables: the file, or a template it names. */
export interface Markup {
  /** The text with what only looks like code blanked in place. */
  readonly text: string;
  /** The text as it is written. */
  readonly source: string;
  /** The template file, and where the component names it. */
  readonly template?: { readonly url: string; readonly at: number };
}

/** The language a value is written in. */
export type Language = "script" | "vue" | "angular";

/** One prop of a table, where it is written. */
export interface Prop {
  readonly name: string;
  /** What to delete to take the prop away. */
  readonly whole: Range;
  /** Where its name starts. */
  readonly named: number;
  /** Where its value starts. */
  readonly at: number;
  /** The value as written, without its quotes or braces. */
  readonly value: string;
  /** Plain text, an expression, or a name that stands for `true`. */
  readonly kind: "text" | "code" | "flag";
  readonly writtenIn: Language;
  readonly markup: Markup;
}

const MEMBER_NAME = /^[A-Za-z_$][\w$]*/;
const QUOTED_NAME = /^(["'])([A-Za-z_$][\w$]*)\1/;
const SPREAD = "...";

/** An attribute's name, up to its value. */
const ATTRIBUTE = /[^\s=/>"'{}]+/y;
/** How Vue and Angular write a bound prop; the prop's name is held. */
const VUE_BOUND = /^(?::|v-bind:|v-model:)([\w-]+)(?:\.[\w.-]+)?$/;
const ANGULAR_BOUND = /^\[\(?([\w-]+)\)?\]$/;
const PLAIN = /^[A-Za-z][\w-]*$/;

function camelCase(name: string): string {
  return name.replaceAll(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
}

export function kebabCase(name: string): string {
  return name.replaceAll(/(?<=[a-z\d])(?=[A-Z])/g, "-").toLowerCase();
}

/** The index of the first character from `at` on that is not a space. */
export function afterSpace(text: string, at: number): number {
  return at + text.slice(at).search(/\S|$/);
}

/** Past the comment that ends the line at `at`, or `at` where none does. */
export function afterLineComment(source: string, at: number): number {
  const [comment = ""] = /^[ \t]*\/\/[^\r\n]*/.exec(source.slice(at)) ?? [];
  return at + comment.length;
}

/** The index after a tag's `<name`, its type arguments included. */
function afterTagName(text: string, at: number): number {
  let index = at + 1;
  while (/[\w$.-]/.test(text.charAt(index))) index += 1;
  if (text.charAt(index) !== "<") return index;
  let depth = 0;
  do {
    if (text.charAt(index) === "<") depth += 1;
    if (text.charAt(index) === ">") depth -= 1;
    index += 1;
  } while (depth > 0 && index < text.length);
  return index;
}

/** The index after an object member's value that starts at `at`. */
export function memberEnd(text: string, at: number): number {
  let index = at;
  while (index < text.length && !",)]}".includes(text.charAt(index)))
    index = afterPart(text, index);
  return index;
}

/** An expression spread among a table's props. */
export interface Spread {
  readonly value: string;
  readonly at: number;
  readonly writtenIn: Language;
}

/** What is read out of a tag or an object of props. */
export interface Written {
  readonly props: readonly Prop[];
  readonly spreads: readonly Spread[];
}

/** Where the member at or after `at` starts, past comments. */
function nextMember({ text, source }: Markup, at: number): number {
  const index = afterSpace(source, at);
  const isCode = text.charAt(index) !== " ";
  return isCode || `"'`.includes(source.charAt(index))
    ? index
    : afterSpace(text, index);
}

/** A member's key, plain or in quotes: its name, and the length it takes. */
function keyAt(
  { text, source }: Markup,
  { start, end }: Range
): { readonly name: string; readonly length: number } | undefined {
  const [plain] = MEMBER_NAME.exec(text.slice(start, end)) ?? [];
  if (plain !== undefined) return { name: plain, length: plain.length };
  const [quoted, , name] = QUOTED_NAME.exec(source.slice(start, end)) ?? [];
  return quoted !== undefined && name !== undefined
    ? { name, length: quoted.length }
    : undefined;
}

/** The member from `start` to `end`, the one before it ending at `before`. */
function memberAt(
  markup: Markup,
  { start, end }: Range,
  before: number,
  writtenIn: Language
): Prop | undefined {
  const { text, source } = markup;
  const key = keyAt(markup, { start, end });
  if (key === undefined) return undefined;
  const { name } = key;
  const colon = afterSpace(text, start + key.length);
  const isNamed = text.charAt(colon) === ":";
  const at = isNamed ? afterSpace(source, colon + 1) : start;
  const written = start + source.slice(start, end).trimEnd().length;
  // The last member takes the comma before it along, any other its own.
  const whole =
    text.charAt(end) === ","
      ? { start, end: afterSpace(source, end + 1) }
      : { start: before, end: written };
  return {
    name,
    whole,
    named: start,
    at,
    value: isNamed ? source.slice(at, written) : name,
    kind: "code",
    writtenIn,
    markup,
  };
}

/** The members of the object that opens at `at`. */
export function membersOf(
  markup: Markup,
  at: number,
  writtenIn: Language
): Written {
  const { text } = markup;
  const props: Prop[] = [];
  const spreads: Spread[] = [];
  const end = afterBracket(text, at) - 1;
  let before = at + 1;
  let start = nextMember(markup, before);
  while (start < end) {
    const until = memberEnd(text, start);
    if (text.startsWith(SPREAD, start)) {
      const from = start + SPREAD.length;
      const value = text.slice(from, until).trim();
      spreads.push({ value, at: from, writtenIn });
    } else {
      const range = { start, end: until };
      const prop = memberAt(markup, range, before, writtenIn);
      if (prop) props.push(prop);
    }
    before = until;
    start = nextMember(
      markup,
      text.charAt(until) === "," ? until + 1 : Math.max(until, start + 1)
    );
  }
  return { props, spreads };
}

/** An attribute's prop and the language of its value, when it is a prop. */
function propName(
  attribute: string
): { readonly name: string; readonly writtenIn?: Language } | undefined {
  const vue = VUE_BOUND.exec(attribute)?.[1];
  if (vue) return { name: camelCase(vue), writtenIn: "vue" };
  const angular = ANGULAR_BOUND.exec(attribute)?.[1];
  if (angular) return { name: camelCase(angular), writtenIn: "angular" };
  return PLAIN.test(attribute) ? { name: camelCase(attribute) } : undefined;
}

/** The value an attribute is given, and where the attribute ends. */
interface AttributeValue {
  readonly at: number;
  readonly value: string;
  readonly end: number;
  readonly isBraced: boolean;
}

/** The value after the equals sign at `equals`. */
function attributeValue(
  { text, source }: Markup,
  equals: number
): AttributeValue {
  const at = afterSpace(source, equals + 1);
  const opening = source.charAt(at);
  if (opening === "{" || opening === '"' || opening === "'") {
    const isBraced = opening === "{";
    const end = isBraced
      ? afterBracket(text, at)
      : afterNext(source, opening, at + 1);
    return { at: at + 1, value: source.slice(at + 1, end - 1), end, isBraced };
  }
  const end = at + source.slice(at).search(/[\s>]|$/);
  return { at, value: source.slice(at, end), end, isBraced: false };
}

/** One attribute of a tag: a prop, props bound as one object, or neither. */
function attributeAt(
  markup: Markup,
  start: number,
  attribute: string
): { readonly end: number; readonly prop?: Prop; readonly spread?: Spread } {
  const { text, source } = markup;
  const written = start + attribute.length;
  const equals = afterSpace(text, written);
  const given =
    text.charAt(equals) === "=" ? attributeValue(markup, equals) : undefined;
  const end = given?.end ?? written;
  if (attribute === "v-bind" && given) {
    const { value, at } = given;
    return { end, spread: { value, at, writtenIn: "vue" } };
  }
  const named = propName(attribute);
  if (!named) return { end };
  const { name } = named;
  const writtenIn = given?.isBraced ? "script" : named.writtenIn;
  let kind: Prop["kind"] = writtenIn ? "code" : "text";
  // `:features` binds the name it spells; a bare name is `true`.
  if (!given && writtenIn !== "vue") kind = "flag";
  const space = source.slice(0, start).trimEnd().length;
  const prop: Prop = {
    name,
    whole: { start: space, end },
    named: start,
    at: given?.at ?? start + 1,
    value: given?.value ?? (kind === "code" ? name : ""),
    kind,
    writtenIn: writtenIn ?? "script",
    markup,
  };
  return { end, prop };
}

/** The attributes of the tag that opens at `at`, and where the tag ends. */
export function attributesOf(
  markup: Markup,
  at: number
): Written & Range & { readonly last: number } {
  const { text } = markup;
  const props: Prop[] = [];
  const spreads: Spread[] = [];
  let index = afterTagName(text, at);
  let last = index;
  while (index < text.length && text.charAt(index) !== ">") {
    if (text.charAt(index) === "{") {
      // `{...props}`, or a comment.
      const inner = membersOf(markup, index, "script").spreads;
      spreads.push(...inner);
      index = afterBracket(text, index);
      if (inner.length > 0) last = index;
      continue;
    }
    ATTRIBUTE.lastIndex = index;
    const [attribute] = ATTRIBUTE.exec(text) ?? [];
    if (attribute === undefined) {
      index += 1;
      continue;
    }
    const read = attributeAt(markup, index, attribute);
    if (read.prop) props.push(read.prop);
    if (read.spread) spreads.push(read.spread);
    index = read.end;
    last = index;
  }
  return { props, spreads, start: at, end: index + 1, last };
}
