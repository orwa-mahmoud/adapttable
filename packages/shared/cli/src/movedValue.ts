/** Moves a prop's value into the options of the feature that replaces it. */
import { literally } from "./sourceText";
import { type Prop } from "./tableProps";
import { destructuredAt, isImported, type TableFile, valueOf } from "./tables";

/** Where a value is moved to. */
export interface Destination {
  readonly at: number;
  /** Whether it reads the names the table's own tag reads. */
  readonly sameScope: boolean;
  /** The quote its strings take. */
  readonly quote: string;
  /** Whether it takes a ref where it takes a value. */
  readonly takesRefs?: boolean;
}

/** An option of a feature, and the prop whose value it takes. */
export type Options = Readonly<Record<string, Prop | undefined>>;

/** A value that reads the same wherever it is written. */
const LITERAL = /^(?:(["'`])([^"'`\\$]*)\1|-?\d+(?:\.\d+)?|true|false)$/;
const PLAIN_NAME = /^[A-Za-z_$][\w$]*$/;
/** A class member or its signal, as an Angular template reads it. */
const MEMBER = /^([A-Za-z_$][\w$]*)(?:\(\))?$/;
/** A value a Vue template unwraps and a script does not. */
const REACTIVE =
  /^\s*(?:ref|computed|shallowRef|toRef|customRef|defineModel|useTemplateRef)\b/;

/** Whether a name declared at `declared` can be read at `at`. */
function reaches(code: string, declared: number, at: number): boolean {
  if (declared < 0 || declared > at) return false;
  let depth = 0;
  for (let index = declared; index < at; index += 1) {
    const char = code.charAt(index);
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth < 0) return false;
  }
  return true;
}

/** A text as a string in `quote`. */
function quoted(text: string, quote: string): string {
  const escaped = text
    .replaceAll("\\", String.raw`\\`)
    .replaceAll(quote, String.raw`\${quote}`);
  return quote + escaped + quote;
}

/** What an Angular template reads, as a class field reads it. */
function movedMember(
  { file: { code } }: TableFile,
  value: string,
  at: number
): string | undefined {
  const name = MEMBER.exec(value)?.[1];
  const member = name && valueOf(code, name);
  return member && member.start < at ? `this.${name}` : undefined;
}

/** A name of the script, when the destination can read it. */
function movedName(
  host: TableFile,
  { writtenIn }: Prop,
  name: string,
  { at, takesRefs = false }: Destination
): string | undefined {
  if (!PLAIN_NAME.test(name)) return undefined;
  if (isImported(host, name)) return name;
  const { code } = host.file;
  const declared = valueOf(code, name);
  if (declared) {
    const isReactive = REACTIVE.test(code.slice(declared.start, declared.end));
    return (takesRefs || !isReactive) && reaches(code, declared.start, at)
      ? name
      : undefined;
  }
  // What a composable returns may be a ref, which only the template unwraps.
  if (writtenIn === "vue" && !takesRefs) return undefined;
  return reaches(code, destructuredAt(code, name), at) ? name : undefined;
}

/** A prop's value as a feature's option reads it, when it can be moved. */
function movedValue(
  host: TableFile,
  prop: Prop,
  to: Destination
): string | undefined {
  if (prop.kind === "text") return quoted(prop.value, to.quote);
  const value = prop.value.trim();
  const literal = LITERAL.exec(value);
  if (literal) return literal[1] ? quoted(literal[2] ?? "", to.quote) : value;
  if (to.sameScope) return value;
  return prop.writtenIn === "angular"
    ? movedMember(host, value, to.at)
    : movedName(host, prop, value, to);
}

/**
 * The options object of a feature's call.
 *
 * @param host - The file.
 * @param options - Each option and the prop it takes its value from.
 * @param to - Where the call is written.
 * @returns `{ key: "left", adapter }`, an empty text when no prop is given, or
 *   `undefined` when a value cannot be read there.
 */
export function optionsText(
  host: TableFile,
  options: Options | undefined,
  to: Destination
): string | undefined {
  const members: string[] = [];
  for (const [option, prop] of Object.entries(options ?? {})) {
    if (!prop) continue;
    const value = movedValue(host, prop, to);
    if (value === undefined) return undefined;
    members.push(value === option ? option : `${option}: ${value}`);
  }
  return members.length === 0 ? "" : `{ ${members.join(", ")} }`;
}

/** Whether any option has a prop to take its value from. */
export function hasOptions(options: Options | undefined): boolean {
  return Object.values(options ?? {}).some((prop) => prop !== undefined);
}

/** `name` as a whole word of a pattern. */
export function wholeWord(name: string): RegExp {
  return new RegExp(String.raw`(?<![\w$])${literally(name)}(?![\w$])`);
}
