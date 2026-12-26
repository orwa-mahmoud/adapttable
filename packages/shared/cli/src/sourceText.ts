/**
 * A source file as a migration reads it: its code and its templates, with the
 * comments and strings that only look like either blanked in place, so a match
 * in any of these texts is at the same offset of the file.
 */
import {
  codeIndexes,
  endOfString,
  IMPORT_SPECIFIER,
  vueScripts,
} from "./importMigration";

/** One file, and the parts of it that mean something, each in place. */
export interface SourceText {
  /** The file as it is written. */
  readonly source: string;
  /** Its code, without comments, strings and templates. */
  readonly code: string;
  /** The template of a Vue component file; blank in any other file. */
  readonly template: string;
  /** Its code and every template written in it. */
  readonly markup: string;
}

/** A name a file imports, and what it calls it. */
export interface ImportedName {
  readonly imported: string;
  readonly local: string;
}

/** One import statement of a file. */
export interface ImportStatement {
  /** The module it reads. */
  readonly from: string;
  readonly names: readonly ImportedName[];
  /** The quote around the module. */
  readonly quote: string;
  /** The offset after the statement, its semicolon included. */
  readonly end: number;
  readonly semicolon: boolean;
}

/** A Vue component file opens with a tag; no script does. */
const COMPONENT_FILE = /^\s*</;

const HTML_COMMENT = /<!--[\s\S]*?-->/g;

/** An apostrophe inside a word, as JSX text holds one, opens no string. */
const PROSE_APOSTROPHE = /(?<=[a-z])'(?=[a-z])/gi;

/** A component's template: written in place, or the name of a string. */
const TEMPLATE_OPTION = /\btemplate\s*:\s*(["'`]|[A-Za-z_$][\w$]*)/g;

const IMPORT = /\bimport(?=[\s{*])([^"'();]*?)\bfrom\b/g;
const IMPORTED_MODULE = /^\s*(["'])([^"'\s]+)\1(;?)/;
const DEFAULT_IMPORT = /^\s*([A-Za-z_$][\w$]*)/;
const LISTED_IMPORTS = /\{([^{}]*)\}\s*$/;

const QUOTES = "\"'`";
const OPENERS = "([{";
const CLOSERS = ")]}";
const EXPRESSION_ENDS = ",;)]}\r\n";

/** The text as spaces, its line breaks kept. */
export function blank(text: string): string {
  return text.replaceAll(/[^\r\n]/g, " ");
}

/** A name as a pattern that matches it literally. */
export function literally(name: string): string {
  return name.replaceAll("$", String.raw`\$`);
}

/** A template without its comments. */
export function templateText(template: string): string {
  return template.replaceAll(HTML_COMMENT, blank);
}

/** A script without its comments, strings and template text. */
function codeText(script: string): string {
  const visible = codeIndexes(script.replaceAll(PROSE_APOSTROPHE, " "));
  return Array.from({ length: script.length }, (_, index) => {
    const char = script.charAt(index);
    return visible[index] ? char : blank(char);
  }).join("");
}

/** Where the string declared as `name` opens in a script, if one is. */
function declaredString(
  script: string,
  code: string,
  name: string
): number | undefined {
  const declaration = new RegExp(
    String.raw`\b(?:const|let|var)\s+${literally(name)}(?:\s*:[^=;]*)?\s*=\s*(?=["'\x60])`,
    "g"
  );
  const found = [...script.matchAll(declaration)].find(
    ({ index }) => code.charAt(index) !== " "
  );
  return found && found.index + found[0].length;
}

/** A script's code, with the templates of its components in their place. */
function withTemplates(script: string, code: string): string {
  let markup = code;
  for (const { index, 0: option, 1: value = "" } of script.matchAll(
    TEMPLATE_OPTION
  )) {
    if (code.charAt(index) === " ") continue;
    const start = QUOTES.includes(value)
      ? index + option.length - 1
      : declaredString(script, code, value);
    if (start === undefined) continue;
    const end = endOfString(script, start, script.charAt(start));
    markup =
      markup.slice(0, start) +
      templateText(script.slice(start, end)) +
      markup.slice(end);
  }
  return markup;
}

/**
 * Read a script or a Vue component file.
 *
 * @param source - The file's text.
 * @returns Its code, its template and both together, each in place.
 */
export function readSource(source: string): SourceText {
  if (!COMPONENT_FILE.test(source)) {
    const code = codeText(source);
    const markup = withTemplates(source, code);
    return { source, code, template: blank(source), markup };
  }
  const text = templateText(source);
  let code = "";
  let template = "";
  let markup = "";
  let cursor = 0;
  for (const { start, body } of vueScripts(text)) {
    const between = text.slice(cursor, start);
    const end = start + body.length;
    const script = source.slice(start, end);
    const scriptCode = codeText(script);
    code += blank(between) + scriptCode;
    template += between + blank(script);
    markup += between + withTemplates(script, scriptCode);
    cursor = end;
  }
  const rest = text.slice(cursor);
  return {
    source,
    code: code + blank(rest),
    template: template + rest,
    markup: markup + rest,
  };
}

/** The names of an import's clause, its default name included. */
function importedNames(clause: string): ImportedName[] {
  const [, own] = DEFAULT_IMPORT.exec(clause) ?? [];
  const listed = LISTED_IMPORTS.exec(clause)?.[1] ?? "";
  const names = listed.split(",").flatMap((entry) => {
    const [, imported, local] = IMPORT_SPECIFIER.exec(entry.trim()) ?? [];
    return imported ? [{ imported, local: local ?? imported }] : [];
  });
  return own ? [{ imported: "default", local: own }, ...names] : names;
}

/**
 * The import statements of a file that bring in names.
 *
 * @param file - The file, as {@link readSource} reads it.
 * @returns Each statement, in the order they are written.
 */
export function importsOf({ source, code }: SourceText): ImportStatement[] {
  return [...code.matchAll(IMPORT)].flatMap((statement) => {
    const at = statement.index + statement[0].length;
    const module = IMPORTED_MODULE.exec(source.slice(at));
    if (!module) return [];
    const [text, quote = '"', from = "", semicolon] = module;
    return [
      {
        from,
        names: importedNames(statement[1] ?? ""),
        quote,
        end: at + text.length,
        semicolon: semicolon === ";",
      },
    ];
  });
}

/** The index after the next `mark` from `at` on, or the end of the text. */
export function afterNext(text: string, mark: string, at: number): number {
  const found = text.indexOf(mark, at);
  return found < 0 ? text.length : found + mark.length;
}

/** The index after the bracket that closes the one at `at`. */
export function afterBracket(text: string, at: number): number {
  let depth = 0;
  let index = at;
  while (index < text.length) {
    const char = text.charAt(index);
    if (QUOTES.includes(char)) {
      index = endOfString(text, index, char);
      continue;
    }
    if (OPENERS.includes(char)) depth += 1;
    if (CLOSERS.includes(char)) depth -= 1;
    index += 1;
    if (depth === 0) return index;
  }
  return text.length;
}

/** The index after the character, bracket, string or type list at `at`. */
export function afterPart(text: string, at: number): number {
  const char = text.charAt(at);
  if (OPENERS.includes(char)) return afterBracket(text, at);
  if (QUOTES.includes(char)) return endOfString(text, at, char);
  // `computed<Row, Extra>(…)`: a comma between type arguments ends nothing.
  if (char === "<" && /\w/.test(text.charAt(at - 1)))
    return afterNext(text, ">", at);
  return at + 1;
}

/**
 * Where the expression that starts at or after `at` ends: at the comma, the
 * semicolon, the closing bracket or the line break that follows it.
 */
export function expressionEnd(text: string, at: number): number {
  let index = at + text.slice(at).search(/\S|$/);
  while (index < text.length && !EXPRESSION_ENDS.includes(text.charAt(index))) {
    index = afterPart(text, index);
  }
  return index;
}

/** The opening tag of a Vue component's `<script setup>`. */
const SETUP_TAG = /<script\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
/** The attribute, once the quoted values that may hold the word are gone. */
const SETUP = /\ssetup\b/i;
const QUOTED_VALUE = /"[^"]*"|'[^']*'/g;

/**
 * The body of a Vue component's `<script setup>`, whose imports its template
 * can call.
 *
 * @param source - The component's text.
 * @returns Where the body starts and ends, or `undefined` without one.
 */
export function vueSetupScript(
  source: string
): { readonly start: number; readonly end: number } | undefined {
  for (const { index, 0: tag } of source.matchAll(SETUP_TAG)) {
    if (!SETUP.test(tag.replaceAll(QUOTED_VALUE, ""))) continue;
    const start = index + tag.length;
    const script = vueScripts(source).find((found) => found.start === start);
    if (script) return { start, end: start + script.body.length };
  }
  return undefined;
}
