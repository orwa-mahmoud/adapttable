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
import {
  afterBracket,
  afterNext,
  blank,
  expressionEnd,
  importsOf,
  type ImportStatement,
  literally,
  readSource,
  type SourceText,
  templateText,
} from "./sourceText";

/** Reads a file a component names, by its path from that component. */
type ReadBeside = (relativePath: string) => string | undefined;

/** A stretch of the file's text. */
interface Range {
  readonly start: number;
  readonly end: number;
}

const SCOPE = "@adapttable/";

/** The kits whose tables the change reaches, without their scope. */
const KIT_NAMES = KITS.filter(({ framework }) => framework !== undefined)
  .map(({ adapter }) => adapter.replace(SCOPE, ""))
  .join("|");

/** An entry of one of those kits, the kit held. */
const KIT_ENTRY = new RegExp(String.raw`^${SCOPE}(${KIT_NAMES})(?:/[\w-]+)?$`);

/** The feature the command composes. */
const FEATURE = "columnLayout";

/** The name it is imported under where the file has another `columnLayout`. */
const ALIAS = "applyColumnLayout";

/** The features that apply a passed layout. */
const LAYOUT_FEATURES = [
  FEATURE,
  "columnMenu",
  "resizableColumns",
  "fitColumns",
  "collapsibleColumnGroups",
  "contextMenu",
  "savedViews",
  "columnLayoutFamily",
  "standardFeatures",
];

const NAME = String.raw`[A-Za-z_$][\w$]*`;

/** The layout props, as a script and as a template may spell them. */
const LAYOUT_PROP = "(?:columnLayout|defaultColumnLayout)";
const LAYOUT_ATTRIBUTE =
  "(?:columnLayout|defaultColumnLayout|column-layout|default-column-layout)";

/** A layout handed to a tag, in each way a framework writes it. */
const TAG_LAYOUT = new RegExp(
  [
    // Vue templates; `:column-layout` alone passes the name it spells.
    String.raw`(?<!\w)(?::|v-bind:|v-model:)${LAYOUT_ATTRIBUTE}(?=[\s=/>])`,
    // Angular templates.
    String.raw`\[\(?${LAYOUT_PROP}\)?\]\s*=\s*["']`,
    // JSX.
    String.raw`(?<![\w:.-])${LAYOUT_ATTRIBUTE}=\{`,
  ].join("|"),
  "g"
);

/** A layout named in the props of a render call, the name held. */
const PROPS_LAYOUT = new RegExp(
  String.raw`[{,]\s*(${LAYOUT_PROP})(?=\s*[:,}])`
);

/** The features a tag binds in a template, up to their expression. */
const BOUND_FEATURES =
  /(\[features\]|(?<!\w)(?::|v-bind:)features)\s*=\s*(["'])/;
/** Vue's `:features`, which binds the name it spells. */
const NAMED_FEATURES = /(?<!\w):features(?=[\s/>])/;
const JSX_FEATURES = /(?<![\w:.-])features=(?=\{)/;
/** The features in the props of a render call, up to their expression. */
const PROPS_FEATURES = /[{,]\s*features\s*(?::|(?=[,}]))/;

/** What may stand between a table's features and their array. */
const HOLDER = String.raw`(?:(?:computed|signal|shallowRef|ref)(?:<[^()]*>)?\(\s*(?:\(\)\s*=>\s*)?)?`;
const ARRAY_OPENING = new RegExp(String.raw`^\s*${HOLDER}\[`);

/** The type a variable or a class member declares. */
const DECLARED_TYPE = String.raw`(?:(?:\s*!)?\s*:[^=;,{}()<>\r\n]*(?:<[^=;(){}]*>[^=;,{}()<>\r\n]*)?)?`;

/** A name read or called, and a property of it: `list()`, `state.features`. */
const NAME_PATH = new RegExp(
  String.raw`^\s*(?:this\.)?(${NAME})(?:\(\)|\.value)?(?:\.(${NAME}))?(?:\(\)|\.value)?\s*$`
);

/** An array entry that is a name, spread or not. */
const NAMED_ENTRY = new RegExp(
  String.raw`(?:^|[[,]|\.\.\.)\s*(?:this\.)?(${NAME})(?:\(\)|\.value)?(?=\s*(?:[,\]]|$))`,
  "g"
);

/** What stands before props handed over as one object. */
const BEFORE_PROPS = [
  // `...props`, in an object or in JSX.
  String.raw`\.\.\.(?:this\.)?`,
  // Vue's `v-bind="props"`.
  String.raw`\bv-bind\s*=\s*["']\s*`,
  // `h(DataTable, props)`.
  String.raw`^\w+\(\s*[\w$]+(?:<[^()]*>)?\s*,\s*`,
].join("|");

/** Those props, held: their name, or the bracket that opens them. */
const PROPS_OBJECT = new RegExp(
  String.raw`(?:${BEFORE_PROPS})(\{|${NAME})`,
  "g"
);

const TEMPLATE_URL = /\btemplateUrl\s*:\s*(["'`])([^"'`]+)\1/g;

/** The attribute may follow others, whose values may hold a bracket. */
const SCRIPT_SETUP = /<script\b(?:[^>"']|"[^"]*"|'[^']*')*?\ssetup\b/i;

/** The tags the Vue and Angular kits draw a table with. */
const TABLE_TAGS =
  "data-table|adapt-data-table|adapt-ng-bootstrap-table|adapt-ngx-bootstrap-table";

/** A tag's opening `<name`, whatever the name. */
const TAG_START = /(?<![\w$])<[A-Za-z][\w.-]*/g;
/** The same with its type arguments, as JSX may write them. */
const TAG_NAME = /<[\w.-]+(?:<[^>]*>)?/y;

/** The host's own `columnLayout`: declared, listed or a parameter. */
const HOST_NAMES = [
  /\b(?:const|let|var|function|class|as)\s+columnLayout\b/,
  /[[{,:(]\s*columnLayout\s*[\]),}=]/,
  /\([^(){}]*\bcolumnLayout\s*\??:/,
];
/** The same read by a Vue template, which finds an import before a prop. */
const TEMPLATE_NAMES = [
  // Not `{ columnLayout: … }`, where it is a key.
  /(?<![\w$.:-])columnLayout\b(?!\s*[=:])/,
  /\?\s*columnLayout\s*:/,
  /(?<!\w):(?:columnLayout|column-layout)(?=[\s/>])/,
];

/** The text that draws tables: the file, or a template it names. */
interface Markup {
  readonly text: string;
  /** The template's path, and where the component names it. */
  readonly template?: { readonly url: string; readonly at: number };
}

/** One table's tag or render call, and where it is handed its layout. */
interface Table extends Range {
  /** Whether a render call draws it. */
  readonly call: boolean;
  readonly layoutAt?: number;
}

/** What a table's features are set to. */
interface Expression {
  /** Where it starts. */
  readonly at: number;
  readonly text: string;
  readonly writtenIn: "script" | "vue" | "angular";
}

/** The file being migrated. */
interface Host {
  readonly file: SourceText;
  readonly imports: readonly ImportStatement[];
  /** Matches a call of a feature that applies a layout. */
  readonly layoutCall: RegExp;
}

/** Every text that may draw a table of this file. */
function markupsOf(file: SourceText, readBeside: ReadBeside): Markup[] {
  const markups: Markup[] = [{ text: file.markup }];
  for (const { index, 2: url = "" } of file.source.matchAll(TEMPLATE_URL)) {
    if (file.code.charAt(index) === " ") continue;
    const text = readBeside(url);
    if (text === undefined) continue;
    markups.push({ text: templateText(text), template: { url, at: index } });
  }
  return markups;
}

/** The index after the tag that opens at `at`. */
function afterTag(text: string, at: number): number {
  TAG_NAME.lastIndex = at;
  let index = TAG_NAME.test(text) ? TAG_NAME.lastIndex : at + 1;
  while (index < text.length && text.charAt(index) !== ">") {
    const char = text.charAt(index);
    if (char === "{") index = afterBracket(text, index);
    else if (char === '"' || char === "'")
      index = afterNext(text, char, index + 1);
    else index += 1;
  }
  return index + 1;
}

/** The innermost tag around `at`, if one is. */
function tagAround(text: string, at: number): Range | undefined {
  return [...text.matchAll(TAG_START)]
    .filter(({ index }) => index < at)
    .map(({ index }) => ({ start: index, end: afterTag(text, index) }))
    .filter(({ end }) => end > at)
    .at(-1);
}

/** The names the file calls a kit's table by, as one pattern. */
function tableNames(imports: readonly ImportStatement[]): string {
  const renamed = imports
    .filter(({ from }) => from.startsWith(SCOPE))
    .flatMap(({ names }) => names)
    .filter(({ imported }) => imported === "DataTable")
    .map(({ local }) => literally(local));
  return [...new Set(["DataTable", ...renamed])].join("|");
}

/** Every table of the markup: a kit's by its name, any other by its layout. */
function tablesOf(text: string, names: string): Table[] {
  const tables = new Map<number, Table>();
  const tags = String.raw`(?<![\w$])<(?:${names}|${TABLE_TAGS})(?![\w.-])`;
  for (const { index } of text.matchAll(new RegExp(tags, "g"))) {
    const end = afterTag(text, index);
    tables.set(index, { start: index, end, call: false });
  }
  const calls = String.raw`\b(?:h|createVNode)\(\s*(?:${names})\b`;
  for (const { index } of text.matchAll(new RegExp(calls, "g"))) {
    const end = afterBracket(text, text.indexOf("(", index));
    tables.set(index, { start: index, end, call: true });
  }
  for (const { index, 0: written } of text.matchAll(TAG_LAYOUT)) {
    const tag = tagAround(text, index);
    // Outside a tag, `columnLayout={` is code of another kind.
    if (!tag && written.endsWith("{")) continue;
    const { start, end } = tag ?? { start: index, end: index };
    const layoutAt = tables.get(start)?.layoutAt ?? index;
    tables.set(start, { start, end, call: false, layoutAt });
  }
  return [...tables.values()];
}

/** The text of a range, the other tables inside it blanked. */
function ownText(text: string, range: Range, tables: readonly Table[]): string {
  let own = text.slice(range.start, range.end);
  for (const { start, end } of tables) {
    if (start <= range.start || end > range.end) continue;
    const from = start - range.start;
    const to = end - range.start;
    own = own.slice(0, from) + blank(own.slice(from, to)) + own.slice(to);
  }
  return own;
}

/** Every place that gives `name` a value, up to that value. */
function assignments(code: string, name: string): number[] {
  // `name={` with no space is a JSX attribute.
  const assignment = new RegExp(
    String.raw`(?<![\w$.])(?:this\.)?${literally(name)}${DECLARED_TYPE}\s*=(?![=>{])`,
    "g"
  );
  return [...code.matchAll(assignment)].map(
    (found) => found.index + found[0].length
  );
}

/** The one value the file gives `name`, or `undefined` when it is not one. */
function valueOf(code: string, name: string): Range | undefined {
  const [start, ...others] = assignments(code, name);
  if (start === undefined || others.length > 0) return undefined;
  return { start, end: expressionEnd(code, start) };
}

/** Where the array at `at` opens, past its bracket, when one is there. */
function arrayAt(text: string, at: number): number | undefined {
  const opening = ARRAY_OPENING.exec(text.slice(at));
  return opening ? at + opening[0].length : undefined;
}

/** Where the only array set to the property `name` inside `range` opens. */
function propertyArrayAt(
  code: string,
  name: string,
  { start, end }: Range
): number | undefined {
  const property = new RegExp(
    String.raw`(?<![\w$.])${literally(name)}\s*:\s*${HOLDER}\[`,
    "g"
  );
  const [only, ...others] = code.slice(start, end).matchAll(property);
  return only && others.length === 0
    ? start + only.index + only[0].length
    : undefined;
}

/** Whether the file takes `name` from an import or out of an object. */
function isTakenFromElsewhere({ file, imports }: Host, name: string): boolean {
  if (imports.some(({ names }) => names.some(({ local }) => local === name)))
    return true;
  const destructured = new RegExp(
    String.raw`\b(?:const|let|var)\s*[{[][^=;]*(?<![\w$])${literally(name)}(?!\s*:)[^=;\w$][^=;]*=`
  );
  return destructured.test(file.code);
}

/** Where the array a script or a template calls `name` opens. */
function namedArrayAt(
  host: Host,
  name: string,
  writtenIn: Expression["writtenIn"]
): number | undefined {
  if (isTakenFromElsewhere(host, name)) return undefined;
  const { code, source } = host.file;
  const [start, ...others] = assignments(code, name);
  if (others.length > 0) return undefined;
  if (start !== undefined) return arrayAt(code, start);
  // The template of an options component reads what `data` or `setup` returns.
  return writtenIn === "vue" && !SCRIPT_SETUP.test(source)
    ? propertyArrayAt(code, name, { start: 0, end: code.length })
    : undefined;
}

/**
 * Whether what is written there can call a function the file imports. Of the
 * templates, only the one of a `<script setup>` component can.
 */
function callsImports(
  { file }: Host,
  writtenIn: Expression["writtenIn"]
): boolean {
  return (
    writtenIn === "script" ||
    (writtenIn === "vue" && SCRIPT_SETUP.test(file.source))
  );
}

/**
 * Where the array a table's features are written in opens, past its bracket;
 * `undefined` when they are not one array of this file.
 */
function featuresArrayAt(
  host: Host,
  { at, text, writtenIn }: Expression
): number | undefined {
  const inline = arrayAt(text, 0);
  if (inline !== undefined)
    return callsImports(host, writtenIn) ? at + inline : undefined;
  const [, name, property] = NAME_PATH.exec(text) ?? [];
  if (name === undefined) return undefined;
  if (property === undefined) return namedArrayAt(host, name, writtenIn);
  const object = valueOf(host.file.code, name);
  return object && propertyArrayAt(host.file.code, property, object);
}

/** The props of a table that are written as objects of this file. */
function propsOf(
  { file }: Host,
  markup: Markup,
  table: Table,
  tables: readonly Table[]
): Range[] {
  // A template file is not this file's text, and Angular spreads no props.
  if (markup.template) return [];
  const own = ownText(markup.text, table, tables);
  const props: Range[] = table.call ? [table] : [];
  for (const { index, 0: found, 1: value = "" } of own.matchAll(PROPS_OBJECT)) {
    const start = table.start + index + found.length - value.length;
    const object =
      value === "{"
        ? { start, end: afterBracket(markup.text, start) }
        : valueOf(file.code, value);
    if (object) props.push(object);
  }
  return props;
}

/** Where the props of a table name its layout, when they do. */
function layoutInProps(
  text: string,
  props: readonly Range[],
  tables: readonly Table[]
): number | undefined {
  for (const range of props) {
    const passed = PROPS_LAYOUT.exec(ownText(text, range, tables));
    if (!passed) continue;
    const [found, name = ""] = passed;
    return range.start + passed.index + found.length - name.length;
  }
  return undefined;
}

/** The features a table's tag names. */
function tagFeatures(own: string, start: number): Expression | undefined {
  const bound = BOUND_FEATURES.exec(own);
  if (bound) {
    const from = bound.index + bound[0].length;
    const text = own.slice(from, own.indexOf(bound[2] ?? '"', from));
    const writtenIn = bound[1]?.startsWith("[") ? "angular" : "vue";
    return { at: start + from, text, writtenIn };
  }
  const named = NAMED_FEATURES.exec(own);
  if (named)
    return { at: start + named.index, text: "features", writtenIn: "vue" };
  const jsx = JSX_FEATURES.exec(own);
  if (!jsx) return undefined;
  const from = jsx.index + jsx[0].length;
  const text = own.slice(from + 1, afterBracket(own, from) - 1);
  return { at: start + from + 1, text, writtenIn: "script" };
}

/** The features a table is handed, by its tag or by its props. */
function featuresOf(
  text: string,
  table: Table,
  props: readonly Range[],
  tables: readonly Table[]
): Expression | undefined {
  const onTag = table.call
    ? undefined
    : tagFeatures(ownText(text, table, tables), table.start);
  if (onTag) return onTag;
  for (const range of props) {
    const own = ownText(text, range, tables);
    const named = PROPS_FEATURES.exec(own);
    if (!named) continue;
    const from = named.index + named[0].length;
    const value = named[0].endsWith(":")
      ? own.slice(from, expressionEnd(own, from))
      : "features";
    return { at: range.start + from, text: value, writtenIn: "script" };
  }
  return undefined;
}

/** Matches a call of a feature that applies a layout, by the file's names. */
function layoutCallOf(
  { code }: SourceText,
  imports: readonly ImportStatement[]
): RegExp {
  const own = LAYOUT_FEATURES.filter(
    (name) =>
      !new RegExp(String.raw`\b(?:const|let|var|function)\s+${name}\b`).test(
        code
      )
  );
  const renamed = imports
    .flatMap(({ names }) => names)
    .filter(({ imported }) => LAYOUT_FEATURES.includes(imported))
    .map(({ local }) => literally(local));
  const names = [...new Set([...own, ...renamed])].join("|");
  // A method the file defines under one of the names is not a call of it.
  const definition = String.raw`\s*\([^()]*\)\s*(?::\s*[\w$][^;{}()=]*)?\{`;
  return new RegExp(
    String.raw`(?<![\w$.])(?:${names})(?!${definition})\s*(?:<[^()]*>)?\(`
  );
}

/** Whether features, or a list of this file they name, apply a layout. */
function appliesLayout(
  host: Host,
  features: string,
  seen = new Set<string>()
): boolean {
  if (host.layoutCall.test(features)) return true;
  for (const [, name = ""] of features.matchAll(NAMED_ENTRY)) {
    if (seen.has(name)) continue;
    seen.add(name);
    const { code } = host.file;
    const value = valueOf(code, name);
    if (value && appliesLayout(host, code.slice(value.start, value.end), seen))
      return true;
  }
  return false;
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
  { file, imports }: Host,
  kitImport: ImportStatement,
  kit: string
): LayoutFeature {
  const entry = `${SCOPE}${kit}/column-layout`;
  const imported = imports
    .filter(({ from }) => from.startsWith(SCOPE))
    .flatMap(({ names }) => names)
    .find((name) => name.imported === FEATURE);
  if (imported) return { entry, name: imported.local };
  const taken =
    HOST_NAMES.some((pattern) => pattern.test(file.code)) ||
    TEMPLATE_NAMES.some((pattern) => pattern.test(file.template));
  const binding = taken ? `${FEATURE} as ${ALIAS}` : FEATURE;
  const { quote, end, semicolon } = kitImport;
  const lineBreak = file.source.includes("\r\n") ? "\r\n" : "\n";
  return {
    entry,
    name: taken ? ALIAS : FEATURE,
    added: {
      at: end,
      code: `${lineBreak}import { ${binding} } from ${quote}${entry}${quote}${semicolon ? ";" : ""}`,
    },
  };
}

/** The table a person has to look at: where it is, and why it was left. */
function leftTable(
  source: string,
  { text, template }: Markup,
  layoutAt: number,
  entry: string,
  reason: string
): MigrationIssue {
  const where = template && issueAt(text, layoutAt, "");
  const subject = where
    ? `The table at ${template.url}:${String(where.line)}:${String(where.column)}`
    : "This table";
  return issueAt(
    source,
    template?.at ?? layoutAt,
    `${subject} passes a column layout and was left as it is: ${reason}. Add columnLayout() from ${entry} to its features, unless they hold a feature that applies one.`
  );
}

const NOT_ONE_ARRAY =
  "its features are not written as one array the command can find in this file";
const IN_TEMPLATE =
  "its features are written in a template that cannot call this file's imports";
const TWO_KITS = "this file imports tables from more than one kit";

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

/** A table that passes a layout, and the features it is handed. */
interface LaidOutTable {
  readonly markup: Markup;
  readonly layoutAt: number;
  readonly features?: Expression;
}

/** The file's tables: how many it draws, and those that pass a layout. */
function readTables(
  host: Host,
  markups: readonly Markup[]
): { count: number; laidOut: LaidOutTable[] } {
  const names = tableNames(host.imports);
  const laidOut: LaidOutTable[] = [];
  let count = 0;
  for (const markup of markups) {
    const { text } = markup;
    const tables = tablesOf(text, names);
    count += tables.length;
    for (const table of tables) {
      const props = propsOf(host, markup, table, tables);
      const layoutAt = table.layoutAt ?? layoutInProps(text, props, tables);
      if (layoutAt === undefined) continue;
      const features = featuresOf(text, table, props, tables);
      laidOut.push({ markup, layoutAt, features });
    }
  }
  return { count, laidOut };
}

/** What the command does with a table: nothing, an edit, or a report. */
type Verdict =
  | { readonly kind: "composed" }
  | { readonly kind: "add"; readonly at: number }
  | { readonly kind: "left"; readonly reason: string };

/** Whether a table needs the feature, and the array that would gain it. */
function verdictOn(
  host: Host,
  { features }: LaidOutTable,
  alone: boolean
): Verdict {
  const { code, markup } = host.file;
  const at = features && featuresArrayAt(host, features);
  if (at !== undefined) {
    const entries = markup.slice(at, afterBracket(markup, at - 1) - 1);
    return appliesLayout(host, entries)
      ? { kind: "composed" }
      : { kind: "add", at };
  }
  // A layout feature anywhere in the file is its only table's.
  if (alone && host.layoutCall.test(`${code}\n${features?.text ?? ""}`))
    return { kind: "composed" };
  if (!features || arrayAt(features.text, 0) === undefined)
    return { kind: "left", reason: NOT_ONE_ARRAY };
  return appliesLayout(host, features.text)
    ? { kind: "composed" }
    : { kind: "left", reason: IN_TEMPLATE };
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
  if (!source.includes(SCOPE)) return untouched;
  const file = readSource(source);
  const imports = importsOf(file);
  const kitImports = imports.flatMap((statement) => {
    const kit = KIT_ENTRY.exec(statement.from)?.[1];
    return kit === undefined ? [] : [{ statement, kit }];
  });
  const [first] = kitImports;
  if (!first) return untouched;

  const host = { file, imports, layoutCall: layoutCallOf(file, imports) };
  const { count, laidOut } = readTables(host, markupsOf(file, readBeside));
  const feature = layoutFeatureFor(host, first.statement, first.kit);
  const mixesKits = new Set(kitImports.map(({ kit }) => kit)).size > 1;
  const arrays = new Set<number>();
  const issues: MigrationIssue[] = [];
  for (const table of laidOut) {
    const verdict = verdictOn(host, table, count === 1);
    if (verdict.kind === "composed") continue;
    if (verdict.kind === "add" && !mixesKits) {
      arrays.add(verdict.at);
      continue;
    }
    const reason = verdict.kind === "left" ? verdict.reason : TWO_KITS;
    issues.push(
      leftTable(source, table.markup, table.layoutAt, feature.entry, reason)
    );
  }
  if (arrays.size === 0) return { ...untouched, issues };
  return {
    ...untouched,
    code: withFeature(source, feature, arrays),
    changed: true,
    issues,
  };
}
