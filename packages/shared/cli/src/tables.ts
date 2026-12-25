/**
 * The kit tables a file draws, as a codemod reads them: each table's props
 * with their places, the features it is handed, and the array they are written
 * in. A tag, a render call and a template file read the same way.
 */
import { type Framework, KITS } from "./detect";
import {
  afterBracket,
  blank,
  expressionEnd,
  importsOf,
  type ImportStatement,
  literally,
  readSource,
  type SourceText,
  templateText,
  vueSetupScript,
} from "./sourceText";
import {
  afterSpace,
  attributesOf,
  kebabCase,
  type Markup,
  memberEnd,
  membersOf,
  type Prop,
  type Range,
  type Spread,
  type Written,
} from "./tableProps";

/** Reads a file a component names, by its path from that component. */
export type ReadBeside = (relativePath: string) => string | undefined;

/** A kit, as an import names it. */
export interface KitImport {
  readonly adapter: string;
  readonly framework: Framework;
  /** The first statement that imports from it. */
  readonly statement: ImportStatement;
}

/** One table of a file. */
export interface Table extends Range {
  readonly markup: Markup;
  /** Its kit; absent when the file mixes kits and the tag names none. */
  readonly kit?: KitImport;
  /** Its props by name; the one that wins where two are written. */
  readonly props: ReadonlyMap<string, Prop>;
  /** The props it spreads that this file does not spell out. */
  readonly unread?: string;
  /** Where a new prop goes, and how the table takes one. */
  readonly gains: { readonly at: number; readonly as: "member" | "attribute" };
}

/** A file as every step reads it. */
export interface HostFile {
  readonly file: SourceText;
  readonly imports: readonly ImportStatement[];
  /** The file's own text first, then each template it names. */
  readonly markups: readonly Markup[];
}

/** The file being migrated, and its tables. */
export interface TableFile extends HostFile {
  readonly tables: readonly Table[];
  /** A table component the file imports and draws nowhere it can be read. */
  readonly unseen?: { readonly name: string; readonly kit: KitImport };
}

export const SCOPE = "@adapttable/";

const KIT_BY_ADAPTER = new Map(
  KITS.map(({ adapter, framework }) => [adapter, framework ?? "react"])
);

/**
 * The framework a kit is for.
 *
 * @param adapter - The kit's package.
 * @returns Its framework.
 */
export function frameworkOf(adapter: string): Framework {
  return KIT_BY_ADAPTER.get(adapter) ?? "react";
}

const KIT_ENTRY = new RegExp(
  `^(${[...KIT_BY_ADAPTER.keys()].join("|")})(?:/[\\w-]+)?$`
);

/** The names the kits export their table under. */
const TABLE_EXPORTS = ["DataTable", "AdaptDataTable"];

/** The tags the Angular kits draw a table with. */
const ANGULAR_TAGS = [
  "adapt-data-table",
  "adapt-ng-bootstrap-table",
  "adapt-ngx-bootstrap-table",
];

/** The tags a Vue kit's table has where no file imports it. */
const VUE_TAGS = ["DataTable", "data-table"];

const NAME = String.raw`[A-Za-z_$][\w$]*`;
const IDENTIFIER = new RegExp(`^${NAME}$`);
const TEMPLATE_URL = /\btemplateUrl\s*:\s*(["'`])([^"'`]+)\1/g;
const RENDER_CALL = String.raw`\b(?:h|createVNode|createElement)\(\s*`;

/** What may stand between a table's features and their array. */
const HOLDER = String.raw`(?:(?:computed|signal|shallowRef|ref|useMemo)(?:<[^()]*>)?\(\s*(?:\(\)\s*=>\s*)?)?`;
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

/** Props a nested table is given: no search field, no address of its own. */
const NESTED_DEFAULTS = ["searchable", "urlSync"];

/** Every text that may draw a table of this file. */
function markupsOf(file: SourceText, readBeside: ReadBeside): Markup[] {
  const markups: Markup[] = [{ text: file.markup, source: file.source }];
  for (const { index, 2: url = "" } of file.source.matchAll(TEMPLATE_URL)) {
    if (file.code.charAt(index) === " ") continue;
    const source = readBeside(url);
    if (source === undefined) continue;
    const text = templateText(source);
    markups.push({ text, source, template: { url, at: index } });
  }
  return markups;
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
export function valueOf(code: string, name: string): Range | undefined {
  const [start, ...others] = assignments(code, name);
  if (start === undefined || others.length > 0) return undefined;
  return { start, end: expressionEnd(code, start) };
}

/** Whether `name` is the props a nested table's `table` callback is given. */
function isNestedDefaults(code: string, name: string): boolean {
  return new RegExp(String.raw`\btable\s*:?\s*\(?\s*${literally(name)}\b`).test(
    code
  );
}

/** What the spreads of a table's props hold. */
interface Resolved {
  readonly props: readonly Prop[];
  /** The first one this file does not spell out. */
  readonly unread?: string;
  /** Whether they hold a nested table's defaults. */
  readonly nested: boolean;
}

/** The object a spread names or writes, when this file spells it out. */
function spreadObject(
  file: SourceText,
  markup: Markup,
  { value, at, writtenIn }: Spread
): Written | undefined {
  if (value.startsWith("{"))
    return membersOf(markup, afterSpace(markup.text, at), writtenIn);
  const object = IDENTIFIER.test(value) ? valueOf(file.code, value) : undefined;
  if (!object) return undefined;
  const own: Markup = { text: file.code, source: file.source };
  const start = afterSpace(own.text, object.start);
  return own.text.charAt(start) === "{"
    ? membersOf(own, start, "script")
    : undefined;
}

/** Follow each spread to the object it names; keep what stays unknown. */
function resolveSpreads(
  file: SourceText,
  markup: Markup,
  { props, spreads }: Written,
  seen: ReadonlySet<string> = new Set()
): Resolved {
  const read = spreads.map((spread): Resolved => {
    const { value } = spread;
    const object = seen.has(value)
      ? undefined
      : spreadObject(file, markup, spread);
    if (object)
      return resolveSpreads(file, markup, object, new Set([...seen, value]));
    const nested = isNestedDefaults(file.code, value);
    return { props: [], nested, unread: nested ? undefined : value };
  });
  return {
    props: [...read.flatMap((inner) => inner.props), ...props],
    unread: read.find(({ unread }) => unread !== undefined)?.unread,
    nested: read.some(({ nested }) => nested),
  };
}

/** The table a tag or a render call draws. */
function readTable(
  file: SourceText,
  markup: Markup,
  range: Range,
  written: Written,
  gains: Table["gains"],
  kit: KitImport | undefined
): Table {
  const { props, unread, nested } = resolveSpreads(file, markup, written);
  const byName = new Map(props.map((prop) => [prop.name, prop]));
  if (nested) {
    for (const name of NESTED_DEFAULTS) {
      const nowhere = { start: range.start, end: range.start };
      byName.set(name, {
        name,
        whole: nowhere,
        named: range.start,
        at: range.start,
        value: "false",
        kind: "code",
        writtenIn: "script",
        markup,
      });
    }
  }
  return { ...range, markup, kit, props: byName, unread, gains };
}

/** The tables of one text. `names` maps a tag's name to its kit. */
function tablesOf(
  file: SourceText,
  markup: Markup,
  names: ReadonlyMap<string, KitImport | undefined>
): Table[] {
  const { text } = markup;
  const tables: Table[] = [];
  const spelled = [...names.keys()].map(literally).join("|");
  const tags = new RegExp(String.raw`(?<![\w$])<(${spelled})(?![\w$.-])`, "g");
  for (const { index, 1: name = "" } of text.matchAll(tags)) {
    const tag = attributesOf(markup, index);
    const gains = { at: tag.last, as: "attribute" } as const;
    tables.push(readTable(file, markup, tag, tag, gains, names.get(name)));
  }
  const calls = new RegExp(
    String.raw`${RENDER_CALL}(${spelled})(?![\w$-])`,
    "g"
  );
  for (const { index, 1: name = "" } of text.matchAll(calls)) {
    const start = text.indexOf("(", index);
    const range = { start: index, end: afterBracket(text, start) };
    const comma = memberEnd(text, start + 1);
    if (text.charAt(comma) !== ",") continue;
    const at = afterSpace(text, comma + 1);
    const value = text.slice(at, memberEnd(text, at)).trim();
    const written: Written = {
      props: [],
      spreads: [{ value, at, writtenIn: "script" }],
    };
    const object = value.startsWith("{")
      ? at
      : afterSpace(file.code, valueOf(file.code, value)?.start ?? at);
    const gains = { at: object + 1, as: "member" } as const;
    tables.push(
      readTable(file, markup, range, written, gains, names.get(name))
    );
  }
  return tables;
}

/** The kits a file imports from, each with its first statement. */
export function kitsOf(imports: readonly ImportStatement[]): KitImport[] {
  const kits = new Map<string, KitImport>();
  for (const statement of imports) {
    const adapter = KIT_ENTRY.exec(statement.from)?.[1];
    if (adapter === undefined || kits.has(adapter)) continue;
    const framework = frameworkOf(adapter);
    kits.set(adapter, { adapter, framework, statement });
  }
  return [...kits.values()];
}

/**
 * Read a file and the templates it names.
 *
 * @param source - A script, a Vue component or an Angular component.
 * @param readBeside - Reads the template file an Angular component names.
 * @returns The file, or `undefined` when it imports nothing of AdaptTable.
 */
export function readHostFile(
  source: string,
  readBeside: ReadBeside
): HostFile | undefined {
  if (!source.includes(SCOPE)) return undefined;
  const file = readSource(source);
  const imports = importsOf(file);
  if (!imports.some(({ from }) => from.startsWith(SCOPE))) return undefined;
  return { file, imports, markups: markupsOf(file, readBeside) };
}

/** The table components a file imports, by the names it calls them. */
function componentsOf(
  imports: readonly ImportStatement[],
  kits: readonly KitImport[]
): { readonly name: string; readonly kit: KitImport }[] {
  return imports.flatMap(({ from, names }) => {
    const kit = kits.find(({ adapter }) => adapter === from);
    if (!kit) return [];
    return names
      .filter(({ imported }) => TABLE_EXPORTS.includes(imported))
      .map(({ local }) => ({ name: local, kit }));
  });
}

/**
 * Find the kit tables a file draws.
 *
 * @param host - The file, as {@link readHostFile} reads it.
 * @returns The file with its tables; none when it imports no kit.
 */
export function readTables(host: HostFile): TableFile {
  const { file, imports } = host;
  const kits = kitsOf(imports);
  const [first, ...others] = kits;
  if (!first) return { ...host, tables: [] };
  const only = others.length === 0 ? first : undefined;
  const components = componentsOf(imports, kits);
  const names = new Map<string, KitImport | undefined>();
  const hasKitOf = (wanted: Framework): boolean =>
    kits.some(({ framework }) => framework === wanted);
  if (hasKitOf("angular")) for (const tag of ANGULAR_TAGS) names.set(tag, only);
  // A Vue component registered for the whole app.
  if (hasKitOf("vue")) for (const tag of VUE_TAGS) names.set(tag, only);
  for (const { name, kit } of components) {
    names.set(name, kit);
    if (kit.framework === "vue") names.set(kebabCase(name), kit);
  }
  if (names.size === 0) return { ...host, tables: [] };

  const tables = host.markups.flatMap((markup) =>
    tablesOf(file, markup, names)
  );
  const unseen = tables.length === 0 ? components[0] : undefined;
  return { ...host, tables, unseen };
}

/** The text of `range`, the tables inside it blanked. */
export function ownText(
  markup: Markup,
  range: Range,
  tables: readonly Table[]
): string {
  let own = markup.text.slice(range.start, range.end);
  for (const table of tables) {
    if (table.markup !== markup) continue;
    if (table.start <= range.start || table.end > range.end) continue;
    const from = table.start - range.start;
    const to = table.end - range.start;
    own = own.slice(0, from) + blank(own.slice(from, to)) + own.slice(to);
  }
  return own;
}

/** Whether a Vue file's template can call what its script imports. */
export function hasScriptSetup({ source }: SourceText): boolean {
  return vueSetupScript(source) !== undefined;
}

/** Where the array at `at` opens, past its bracket, when one is there. */
export function arrayAt(text: string, at: number): number | undefined {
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

/** Whether the file takes `name` from an import. */
export function isImported({ imports }: TableFile, name: string): boolean {
  return imports.some(({ names }) => names.some(({ local }) => local === name));
}

/** Where a declaration takes `name` out of an object or a list. */
export function destructuredAt(code: string, name: string): number {
  return code.search(
    new RegExp(
      String.raw`\b(?:const|let|var)\s*[{[][^=;]*(?<![\w$])${literally(name)}(?!\s*:)[^=;\w$][^=;]*=`
    )
  );
}

/** Where the array a script or a template calls `name` opens. */
function namedArrayAt(
  host: TableFile,
  name: string,
  writtenIn: Prop["writtenIn"]
): number | undefined {
  const { code } = host.file;
  if (isImported(host, name) || destructuredAt(code, name) >= 0)
    return undefined;
  const [start, ...others] = assignments(code, name);
  if (others.length > 0) return undefined;
  if (start !== undefined) return arrayAt(code, start);
  // The template of an options component reads what `data` or `setup` returns.
  return writtenIn === "vue" && !hasScriptSetup(host.file)
    ? propertyArrayAt(code, name, { start: 0, end: code.length })
    : undefined;
}

/** Whether what a prop holds can call a function the file imports. */
export function callsImports(
  host: TableFile,
  { writtenIn }: Pick<Prop, "writtenIn">
): boolean {
  return (
    writtenIn === "script" || (writtenIn === "vue" && hasScriptSetup(host.file))
  );
}

/** The array a table's features are written in. */
export interface FeatureArray {
  /** Where it opens, past its bracket. */
  readonly at: number;
  /** Whether it is written in the table's own tag or call. */
  readonly inline: boolean;
  readonly markup: Markup;
}

/** The text a prop's value holds, blanked as its markup is. */
function valueText({ markup, at, value }: Prop): string {
  const text = markup.text.slice(at, at + value.length);
  // `:features` and `{ features }` hold the name they spell.
  return text.trim() === "" || IDENTIFIER.test(value) ? value : text;
}

/**
 * The array a table's features are written in; `undefined` when they are not
 * one array of this file.
 */
export function featureArray(
  host: TableFile,
  features: Prop
): FeatureArray | undefined {
  const { markup, at, writtenIn } = features;
  const own: Markup = { text: host.file.code, source: host.file.source };
  const text = valueText(features);
  const opened = arrayAt(text, 0);
  if (opened !== undefined)
    return callsImports(host, features)
      ? { at: at + opened, inline: true, markup }
      : undefined;
  const [, name, property] = NAME_PATH.exec(text) ?? [];
  if (name === undefined) return undefined;
  let start: number | undefined;
  if (property === undefined) start = namedArrayAt(host, name, writtenIn);
  else {
    const object = valueOf(host.file.code, name);
    start = object && propertyArrayAt(host.file.code, property, object);
  }
  return start === undefined
    ? undefined
    : { at: start, inline: false, markup: own };
}

/** A call found in a table's features. */
export interface FoundCall {
  /** The offset after its opening bracket. */
  readonly at: number;
  readonly markup: Markup;
}

/** Matches a call of one of `features`, by the names the file calls them. */
export function featureCall(
  { file: { code }, imports }: TableFile,
  features: readonly string[]
): RegExp {
  const own = features.filter(
    (name) =>
      !new RegExp(String.raw`\b(?:const|let|var|function)\s+${name}\b`).test(
        code
      )
  );
  const renamed = imports
    .flatMap(({ names }) => names)
    .filter(({ imported }) => features.includes(imported))
    .map(({ local }) => literally(local));
  const names = [...new Set([...own, ...renamed])].join("|");
  // A method the file defines under one of the names is not a call of it.
  const definition = String.raw`\s*\([^()]*\)\s*(?::\s*[\w$][^;{}()=]*)?\{`;
  return new RegExp(
    String.raw`(?<![\w$])(?<!(?<!\.\.)\.)(?:${names || "(?!)"})(?!${definition})\s*(?:<[^()]*>)?\(`
  );
}

/**
 * The call of a feature in a table's features, or in a list of this file they
 * name.
 */
export function callIn(
  host: TableFile,
  call: RegExp,
  written: {
    readonly text: string;
    readonly at: number;
    readonly markup: Markup;
  },
  seen = new Set<string>()
): FoundCall | undefined {
  const { text, at, markup } = written;
  const found = call.exec(text);
  if (found) return { at: at + found.index + found[0].length, markup };
  const { code, source } = host.file;
  for (const [, name = ""] of text.matchAll(NAMED_ENTRY)) {
    if (seen.has(name)) continue;
    seen.add(name);
    const value = valueOf(code, name);
    if (!value) continue;
    const inner = {
      text: code.slice(value.start, value.end),
      at: value.start,
      markup: { text: code, source },
    };
    const deeper = callIn(host, call, inner, seen);
    if (deeper) return deeper;
  }
  return undefined;
}

/** What a table's features say, for {@link callIn}: their array or value. */
export function featuresText(
  host: TableFile,
  table: Table
): { text: string; at: number; markup: Markup } | undefined {
  const features = table.props.get("features");
  if (!features) return undefined;
  const array = featureArray(host, features);
  if (array) {
    const { at, markup } = array;
    const end = afterBracket(markup.text, at - 1) - 1;
    return {
      at,
      markup,
      text: ownText(markup, { start: at, end }, host.tables),
    };
  }
  return {
    at: features.at,
    markup: features.markup,
    text: valueText(features),
  };
}
