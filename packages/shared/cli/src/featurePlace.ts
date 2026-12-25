/** Where the features a table gains are written. */
import type { TextEdit } from "./edits";
import { type Options, optionsText } from "./movedValue";
import { afterBracket, vueSetupScript } from "./sourceText";
import {
  afterLineComment,
  afterSpace,
  type Markup,
  type Prop,
  type Range,
} from "./tableProps";
import {
  callsImports,
  destructuredAt,
  type FeatureArray,
  featureArray,
  isImported,
  type Table,
  type TableFile,
  valueOf,
} from "./tables";

/** Where a table's new features go, or why a person has to say. */
export type Place =
  /** Into the array the table already has. */
  | ({ readonly kind: "array" } & FeatureArray)
  /** Before the list its `features` prop is given, spread after them. */
  | { readonly kind: "around"; readonly features: Prop }
  /** Into a new prop, written in the table's own tag or call. */
  | { readonly kind: "prop" }
  /** Into a new constant or class member inside `range`. */
  | { readonly kind: "declared"; readonly range: Range }
  | { readonly kind: "nowhere"; readonly reason: string };

const NOT_ONE_ARRAY =
  "its features are not written as one array the command can find in this file";
const IN_TEMPLATE =
  "its features are written in a template that cannot call this file's imports";
const NOWHERE =
  "it has no features, and this component's script does not say where they go";

/** Whether a table is drawn by the template of a Vue component file. */
export function isInVueTemplate({ file }: TableFile, table: Table): boolean {
  return file.template.slice(table.start, table.end).trim() !== "";
}

/** A choice between lists, or a call that returns one. */
const RETURNS_LIST = /(?:^[\w$.]+(?:<[^()]*>)?\()|\?/;
const PLAIN_NAME = /^[\w$]+$/;

/** Whether an expression surely is a list, which may then be spread. */
function isList(host: TableFile, value: string): boolean {
  const written = value.trim();
  if (/\bundefined\b/.test(written)) return false;
  if (!PLAIN_NAME.test(written))
    return written.startsWith("[") || RETURNS_LIST.test(written);
  if (isImported(host, written)) return true;
  const { code } = host.file;
  // What an object holds under the name may be absent.
  if (destructuredAt(code, written) >= 0) return false;
  const declared = valueOf(code, written);
  return (
    declared !== undefined &&
    isList(host, code.slice(declared.start, declared.end))
  );
}

/** The place of features a table has, when they are not an array to add to. */
function placeAround(host: TableFile, features: Prop): Place {
  const isArray = /^\s*\[/.test(features.value);
  if (callsImports(host, features))
    return isList(host, features.value)
      ? { kind: "around", features }
      : { kind: "nowhere", reason: NOT_ONE_ARRAY };
  return { kind: "nowhere", reason: isArray ? IN_TEMPLATE : NOT_ONE_ARRAY };
}

/** The class an Angular template belongs to: the range of its body. */
function classAfter(code: string, at: number): Range | undefined {
  const heading = /\bclass\s+[\w$]+/g;
  heading.lastIndex = at;
  if (!heading.test(code)) return undefined;
  const start = code.indexOf("{", heading.lastIndex) + 1;
  return start === 0
    ? undefined
    : { start, end: afterBracket(code, start - 1) - 1 };
}

/** The place of a Vue template's table that has no features yet. */
function vuePlace(host: TableFile, options: readonly Options[]): Place {
  const range = vueSetupScript(host.file.source);
  if (!range) return { kind: "nowhere", reason: NOWHERE };
  const to = { at: range.end, sameScope: false, quote: '"' };
  // A value only the template can read keeps the list there.
  return options.every((option) => optionsText(host, option, to) !== undefined)
    ? { kind: "declared", range }
    : { kind: "prop" };
}

/**
 * Where a table's new features go.
 *
 * @param host - The file.
 * @param table - The table.
 * @param options - The options of the features it gains.
 * @returns The place, or the reason there is none.
 */
export function placeFor(
  host: TableFile,
  table: Table,
  options: readonly Options[]
): Place {
  const features = table.props.get("features");
  if (features) {
    const array = featureArray(host, features);
    if (array) return { kind: "array", ...array };
    return placeAround(host, features);
  }
  if (table.kit?.framework === "angular") {
    const at = table.markup.template?.at ?? table.start;
    const range = classAfter(host.file.code, at);
    return range
      ? { kind: "declared", range }
      : { kind: "nowhere", reason: NOWHERE };
  }
  return isInVueTemplate(host, table)
    ? vuePlace(host, options)
    : { kind: "prop" };
}

/** The calls as the first entries of the array that opens before `at`. */
export function firstEntries(
  { source }: Markup,
  at: number,
  calls: readonly string[]
): TextEdit {
  const end = afterSpace(source, at);
  if (source.charAt(end) === "]")
    return { start: at, end, text: calls.join(", ") };
  const space = source.slice(at, end);
  const text =
    space === ""
      ? `${calls.join(", ")}, `
      : calls.map((call) => `${space}${call},`).join("");
  return { start: at, end: at, text };
}

/** The calls before the list a table's `features` prop is given. */
export function aroundList(
  { named, at, value, writtenIn }: Prop,
  calls: string
): TextEdit {
  const list = value.trim();
  const isSimple = /^[\w$.]+(?:\([^()]*\))?$/.test(list);
  const spread = isSimple ? list : `(${list})`;
  const text = `[${calls}, ...${spread}]`;
  const end = at + value.length;
  // `:features` and `{ features }` spell the prop and its value at once.
  if (at === named) return { start: at, end, text: `features: ${text}` };
  if (writtenIn === "vue" && at === named + 1)
    return { start: named, end, text: `:features="${text}"` };
  return { start: at, end, text };
}

/** A new `features` prop of a table. */
export function newProp(
  { markup, gains, kit, props }: Table,
  value: string,
  isInTemplate: boolean
): TextEdit {
  const { at } = gains;
  const { source } = markup;
  if (gains.as === "member") {
    const next = afterSpace(source, at);
    const space = source.slice(at, next) || " ";
    const comma = source.charAt(next) === "}" ? "" : ",";
    return { start: at, end: at, text: `${space}features: ${value}${comma}` };
  }
  let written = `features={${value}}`;
  if (kit?.framework === "angular") written = `[features]="${value}"`;
  else if (isInTemplate) written = `:features="${value}"`;
  // As the attribute before it: on its line, or on one of its own.
  const before = [...props.values()].find(
    ({ whole, markup: own }) => own === markup && whole.end === at
  );
  const lead = before ? source.slice(before.whole.start, before.named) : "";
  if (!lead.includes("\n")) return { start: at, end: at, text: ` ${written}` };
  // A comment that ends the line stays with its attribute.
  const end = isInTemplate ? at : afterLineComment(source, at);
  return { start: end, end, text: lead + written };
}

/** A new constant of a Vue script, or a new member of an Angular class. */
export function declaration(
  source: string,
  { start, end }: Range,
  name: string,
  list: string,
  isMember: boolean
): TextEdit {
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  const body = source.slice(start, end);
  const last = start + body.trimEnd().length;
  if (!isMember) {
    const text = `${newline}const ${name} = [${list}];`;
    return { start: last, end: last, text };
  }
  // A member that reads another stands after it.
  const at = list.includes("this.") ? last : start;
  const closing = body.includes("\n") ? "" : newline;
  const text = `${newline}  readonly ${name} = [${list}];${closing}`;
  return { start: at, end: at, text };
}
