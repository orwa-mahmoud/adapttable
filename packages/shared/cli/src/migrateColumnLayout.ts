/**
 * The column-layout codemod: a Vue or Angular kit table applies a passed
 * column layout with a layout feature, so a table that passes one and composes
 * none gets `columnLayout()`.
 */
import { KITS } from "./detect";
import {
  issueAt,
  type MigrationIssue,
  type MigrationResult,
} from "./importMigration";

/** Reads a file a component names, by its path from that component. */
type ReadBeside = (relativePath: string) => string | undefined;

/** The kits whose tables the change reaches, without their scope. */
const KIT_NAMES = KITS.filter(({ framework }) => framework !== undefined)
  .map(({ adapter }) => adapter.replace("@adapttable/", ""))
  .join("|");

/** An import from one of those kits: its quote, then the kit. */
const KIT_IMPORT = new RegExp(
  String.raw`^[ \t]*import\s[^;]*?from\s+(["'])@adapttable/(${KIT_NAMES})(?:/[\w-]+)?\1;?`,
  "m"
);

const LAYOUT_PROP = "(?:c|defaultC)olumnLayout";

/** Where a table is handed a layout, in each way a framework writes it. */
const PASSED_LAYOUT = new RegExp(
  [
    // Vue templates, in either spelling of the prop.
    String.raw`(?<!\w)(?::|v-bind:|v-model:)(?:${LAYOUT_PROP}|(?:default-)?column-layout)\s*=`,
    // Angular templates.
    String.raw`\[\(?${LAYOUT_PROP}\)?\]\s*=`,
    // Vue render functions.
    String.raw`\bh\(\s*DataTable\b[^;]*?\b${LAYOUT_PROP}\b`,
  ].join("|")
);

/** The name the feature is imported under where `columnLayout` is taken. */
const ALIAS = "applyColumnLayout";

/** A binding of the file's own called `columnLayout`. */
const TAKEN_NAME =
  /\b(?:const|let|var|function|as)\s+columnLayout\b|[{,(]\s*columnLayout\s*[,})]/;

/** A call that composes a feature which applies a passed layout. */
const LAYOUT_FEATURE = new RegExp(
  String.raw`\b(?:columnLayout|${ALIAS}|columnMenu|resizableColumns|fitColumns|collapsibleColumnGroups|contextMenu|savedViews|columnLayoutFamily|standardFeatures)\s*(?:<[^()]*>)?\(`
);

/** What may stand between a table's features and their array. */
const HOLDER = String.raw`(?:(?:computed|signal|shallowRef|ref)(?:<[^()]*>)?\(\s*(?:\(\)\s*=>\s*)?)?`;

/** The array a table's features are written in, up to its opening bracket. */
const FEATURES_ARRAY = new RegExp(
  [
    // A variable, a class member or an attribute, with or without a type.
    String.raw`\bfeatures\b(?:\s*:[^=;,{}()]*)?\s*=\s*"?\s*${HOLDER}\[`,
    // A property of the props object.
    String.raw`\bfeatures\s*:\s*${HOLDER}\[`,
  ].join("|"),
  "g"
);

const TEMPLATE_URL = /\btemplateUrl\s*:\s*(["'`])([^"'`]+)\1/;

/** Where a kit's table starts: its tag, or the call that renders it. */
const TABLE_START =
  /<(?:DataTable|data-table|adapt-data-table)\b|\bh\(\s*DataTable\b/g;

/** A tag's opening `<name`, whatever the name. */
const TAG_START = /<[A-Za-z][\w.-]*/g;

/** The features a table's tag binds, up to their expression; the quote is held. */
const FEATURES_ATTRIBUTE =
  /(?:\[features\]|(?<!\w)(?::|v-bind:)features)\s*=\s*(["'])/;

/** The features a render call's props name, up to their expression. */
const FEATURES_PROPERTY = /\bfeatures\s*(?::\s*|(?=[,}]))/;

/** An expression that is one name, read or called: `features`, `list()`. */
const ONE_NAME = /^\s*(?:this\.)?([A-Za-z_$][\w$]*)(?:\(\)|\.value)?\s*$/;

/** The text that draws the file's tables: the file, or the template it names. */
interface Markup {
  readonly text: string;
  /** The template's path, and where the component names it. */
  readonly template?: { readonly url: string; readonly at: number };
}

/** The markup that hands a table a layout, when any does. */
function markupWithLayout(
  source: string,
  readBeside: ReadBeside
): Markup | undefined {
  if (PASSED_LAYOUT.test(source)) return { text: source };
  const named = TEMPLATE_URL.exec(source);
  const url = named?.[2];
  const text = url === undefined ? undefined : readBeside(url);
  return named && url !== undefined && text && PASSED_LAYOUT.test(text)
    ? { text, template: { url, at: named.index } }
    : undefined;
}

const QUOTES = "\"'`";
const OPENERS = "([{";
const CLOSERS = ")]}";

/** The index after the next `mark` from `at` on, or the end of the text. */
function afterNext(text: string, mark: string, at: number): number {
  const found = text.indexOf(mark, at);
  return found < 0 ? text.length : found + mark.length;
}

/** The index after the quoted text that opens at `at`. */
function afterQuoted(text: string, at: number): number {
  return afterNext(text, text.charAt(at), at + 1);
}

/** The index after the string or comment that opens at `at`, if one does. */
function afterOpaque(text: string, at: number): number | undefined {
  if (QUOTES.includes(text.charAt(at))) return afterQuoted(text, at);
  if (text.startsWith("//", at)) return afterNext(text, "\n", at);
  if (text.startsWith("/*", at)) return afterNext(text, "*/", at);
  return undefined;
}

/** The index after the bracket that closes the one at `at`. */
function afterBracket(text: string, at: number): number {
  let depth = 0;
  let index = at;
  while (index < text.length) {
    const opaqueEnd = afterOpaque(text, index);
    if (opaqueEnd !== undefined) {
      index = opaqueEnd;
      continue;
    }
    const char = text.charAt(index);
    if (OPENERS.includes(char)) depth += 1;
    if (CLOSERS.includes(char)) depth -= 1;
    index += 1;
    if (depth === 0) return index;
  }
  return text.length;
}

/** The index after the tag that opens at `at`. */
function afterTag(text: string, at: number): number {
  let index = at;
  while (index < text.length && text.charAt(index) !== ">") {
    index = "\"'".includes(text.charAt(index))
      ? afterQuoted(text, index)
      : index + 1;
  }
  return index + 1;
}

/** One table's tag or render call, and where it is handed its layout. */
interface Table {
  readonly start: number;
  readonly end: number;
  readonly layoutAt?: number;
}

/** The table that starts at `start`, with the layout it is handed, if any. */
function tableAt(text: string, start: number): Table {
  const end =
    text.charAt(start) === "<"
      ? afterTag(text, start)
      : afterBracket(text, text.indexOf("(", start));
  const passed = PASSED_LAYOUT.exec(text.slice(start, end));
  return { start, end, layoutAt: passed ? start + passed.index : undefined };
}

/** The table whose tag holds the layout handed over at `at`. */
function tableAround(text: string, at: number): Table {
  const start = [...text.matchAll(TAG_START)]
    .map((tag) => tag.index)
    .filter((index) => index < at && afterTag(text, index) > at)
    .at(-1);
  return start === undefined
    ? { start: at, end: at, layoutAt: at }
    : tableAt(text, start);
}

/** Every table of the markup: a kit's by its name, any other by its layout. */
function tablesOf(text: string): Table[] {
  const tables = new Map(
    [...text.matchAll(TABLE_START)].map(({ index }) => [
      index,
      tableAt(text, index),
    ])
  );
  for (const { index } of text.matchAll(new RegExp(PASSED_LAYOUT, "g"))) {
    if (tables.has(index)) continue;
    const table = tableAround(text, index);
    tables.set(table.start, table);
  }
  return [...tables.values()];
}

/** A name as a pattern that matches it literally. */
function literally(name: string): string {
  return name.replaceAll("$", String.raw`\$`);
}

/** Where the one array declared as `name` opens, past its bracket. */
function declaredArrayAt(source: string, name: string): number | undefined {
  const declaration = new RegExp(
    String.raw`(?<![\w$.])${literally(name)}(?:\s*:[^=;,{}()]*)?\s*=\s*${HOLDER}\[`,
    "g"
  );
  const found = [...source.matchAll(declaration)];
  const [only] = found;
  return only && found.length === 1 ? only.index + only[0].length : undefined;
}

/** Whichever names a table's features first: its tag, or its props. */
function ownFeatures(own: string): RegExpExecArray | undefined {
  const attribute = FEATURES_ATTRIBUTE.exec(own);
  const property = FEATURES_PROPERTY.exec(own);
  if (!attribute || !property) return attribute ?? property ?? undefined;
  return attribute.index <= property.index ? attribute : property;
}

/**
 * Where the array of one table's features opens in the file, past its bracket;
 * `undefined` when the table names no single array of this file.
 */
function featuresArrayAt(
  source: string,
  markup: Markup,
  table: Table
): number | undefined {
  const own = markup.text.slice(table.start, table.end);
  const named = ownFeatures(own);
  if (!named) return undefined;
  const from = named.index + named[0].length;
  const rest = own.slice(from);
  const inline = new RegExp(String.raw`^\s*${HOLDER}\[`).exec(rest);
  if (inline)
    return markup.template ? undefined : table.start + from + inline[0].length;
  const quote = named[1];
  // A render function's props end the value at a comma, or are a shorthand.
  const value = quote ? rest.split(quote, 1)[0] : /^[^,}]*/.exec(rest)?.[0];
  const name = ONE_NAME.exec(value?.trim() ? value : "features")?.[1];
  return name === undefined ? undefined : declaredArrayAt(source, name);
}

/** `call` as the first entry of the array that opens before `at`. */
function insertFirst(source: string, at: number, call: string): string {
  const rest = source.slice(at);
  const space = /^\s*/.exec(rest)?.[0] ?? "";
  if (rest.startsWith("]", space.length))
    return `${source.slice(0, at)}${call}${rest.slice(space.length)}`;
  const separator = space === "" ? " " : space;
  return `${source.slice(0, at)}${space}${call},${separator}${rest.slice(space.length)}`;
}

/** What the file gains, or a person has to add, to compose the feature. */
interface LayoutFeature {
  /** The kit entry that serves it. */
  readonly entry: string;
  /** The name the file calls it by. */
  readonly name: string;
  /** The import the file gains, and where; absent when it has one. */
  readonly added?: { readonly at: number; readonly code: string };
}

/** The feature as this file imports it, beside its first kit import. */
function layoutFeatureFor(
  source: string,
  kitImport: RegExpExecArray
): LayoutFeature {
  const [declaration, quote = '"', kit = ""] = kitImport;
  const entry = `@adapttable/${kit}/column-layout`;
  const imported = new RegExp(
    String.raw`import\s*\{[^}]*\bcolumnLayout(?:\s+as\s+(\w+))?\s*[,}][^;]*?from\s+["']${entry}["']`
  ).exec(source);
  if (imported) return { entry, name: imported[1] ?? "columnLayout" };
  const taken = TAKEN_NAME.test(source);
  const binding = taken ? `columnLayout as ${ALIAS}` : "columnLayout";
  const end = declaration.endsWith(";") ? ";" : "";
  return {
    entry,
    name: taken ? ALIAS : "columnLayout",
    added: {
      at: kitImport.index + declaration.length,
      code: `\nimport { ${binding} } from ${quote}${entry}${quote}${end}`,
    },
  };
}

/** The table a person has to look at: where it is, and why it was left. */
function leftTable(
  source: string,
  markup: Markup,
  table: Table,
  entry: string,
  reason: string
): MigrationIssue {
  const at = table.layoutAt ?? table.start;
  const { template } = markup;
  const where = template && issueAt(markup.text, at, "");
  const subject = where
    ? `The table at ${template.url}:${String(where.line)}:${String(where.column)}`
    : "This table";
  return issueAt(
    source,
    template?.at ?? at,
    `${subject} passes a column layout and was left as it is: ${reason}. Add columnLayout() from ${entry} to its features, unless they hold a feature that applies one.`
  );
}

const NOT_ONE_ARRAY =
  "its features are not written as one array the command can find in this file";
const TWO_KITS = "this file imports tables from more than one kit";

/** Where the only table's features open: the one array of the file. */
function onlyArrayAt(source: string): number | undefined {
  const arrays = [...source.matchAll(FEATURES_ARRAY)];
  const [array] = arrays;
  return array && arrays.length === 1
    ? array.index + array[0].length
    : undefined;
}

/** The kits the file imports from. */
function importedKits(source: string): Set<string | undefined> {
  return new Set(
    [...source.matchAll(new RegExp(KIT_IMPORT, "gm"))].map((found) => found[2])
  );
}

/** Whether the array that opens before `at` composes a layout feature. */
function appliesLayout(source: string, at: number): boolean {
  return LAYOUT_FEATURE.test(source.slice(at, afterBracket(source, at - 1)));
}

/**
 * The file with the feature first in each array that opens before one of
 * `arrays`, and imported. The edits run from the end of the file, so each
 * leaves the places before it as they were read.
 */
function withFeature(
  source: string,
  { name, added }: LayoutFeature,
  arrays: ReadonlySet<number>
): string {
  const edits = [...arrays].map((at) => ({
    at,
    edit: (code: string) => insertFirst(code, at, `${name}()`),
  }));
  if (added) {
    const { at, code: line } = added;
    edits.push({
      at,
      edit: (code) => code.slice(0, at) + line + code.slice(at),
    });
  }
  edits.sort((left, right) => right.at - left.at);
  return edits.reduce((code, { edit }) => edit(code), source);
}

/** The arrays that gain the feature, and the tables that need a person. */
interface LayoutPlan {
  readonly arrays: ReadonlySet<number>;
  readonly issues: readonly MigrationIssue[];
}

/** Decide, for each table that passes a layout, what the command does. */
function planTables(
  source: string,
  markup: Markup,
  tables: readonly Table[],
  entry: string
): LayoutPlan {
  const alone = tables.length === 1;
  const mixesKits = importedKits(source).size > 1;
  const arrays = new Set<number>();
  const issues: MigrationIssue[] = [];
  for (const table of tables) {
    if (table.layoutAt === undefined) continue;
    const at = alone
      ? onlyArrayAt(source)
      : featuresArrayAt(source, markup, table);
    if (at !== undefined && appliesLayout(source, at)) continue;
    if (at !== undefined && !mixesKits) {
      arrays.add(at);
      continue;
    }
    const reason = at === undefined ? NOT_ONE_ARRAY : TWO_KITS;
    issues.push(leftTable(source, markup, table, entry, reason));
  }
  return { arrays, issues };
}

/**
 * Compose `columnLayout()` in each table that passes a column layout and
 * composes no feature that applies one.
 *
 * It edits a table whose features are written as one array of the file. Any
 * other table that needs the feature is reported with the reason, not guessed
 * at.
 *
 * @param source - A Vue component, an Angular component or a script.
 * @param readBeside - Reads the template file an Angular component names.
 * @returns The rewritten file and the tables that need a person, if any.
 */
export function migrateColumnLayoutFile(
  source: string,
  readBeside: ReadBeside
): MigrationResult {
  const untouched = {
    code: source,
    changed: false,
    movedImports: 0,
    issues: [],
  };
  const kitImport = KIT_IMPORT.exec(source);
  const markup = kitImport && markupWithLayout(source, readBeside);
  if (!kitImport || !markup) return untouched;

  const tables = tablesOf(markup.text);
  // A layout feature anywhere in the file is its only table's.
  if (tables.length === 1 && LAYOUT_FEATURE.test(source)) return untouched;

  const feature = layoutFeatureFor(source, kitImport);
  const { arrays, issues } = planTables(source, markup, tables, feature.entry);
  if (arrays.size === 0) return { ...untouched, issues };
  return {
    ...untouched,
    code: withFeature(source, feature, arrays),
    changed: true,
    issues,
  };
}
