/**
 * The column-layout codemod: a Vue or Angular kit table applies a passed
 * column layout with a layout feature, so a table that passes one and composes
 * none gets `columnLayout()`.
 */
import { KITS } from "./detect";
import { issueAt, type MigrationResult } from "./importMigration";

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

/** Where the file, or the template it names, hands a table a layout. */
function passedLayoutAt(
  source: string,
  readBeside: ReadBeside
): number | undefined {
  const here = PASSED_LAYOUT.exec(source);
  if (here) return here.index;
  const url = TEMPLATE_URL.exec(source);
  const template = url?.[2] === undefined ? undefined : readBeside(url[2]);
  return template !== undefined && PASSED_LAYOUT.test(template)
    ? url?.index
    : undefined;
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

/**
 * Compose `columnLayout()` in a table that passes a column layout and composes
 * no feature that applies one.
 *
 * It edits a file whose features are written as one array. Any other table
 * that needs the feature is reported, not guessed at.
 *
 * @param source - A Vue component, an Angular component or a script.
 * @param readBeside - Reads the template file an Angular component names.
 * @returns The rewritten file and the table that needs a person, if any.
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
  if (!kitImport || LAYOUT_FEATURE.test(source)) return untouched;
  const passedAt = passedLayoutAt(source, readBeside);
  if (passedAt === undefined) return untouched;

  const [declaration, quote = '"', kit = ""] = kitImport;
  const entry = `@adapttable/${kit}/column-layout`;
  const arrays = [...source.matchAll(FEATURES_ARRAY)];
  const [array] = arrays;
  if (!array || arrays.length > 1) {
    return {
      ...untouched,
      issues: [
        issueAt(
          source,
          passedAt,
          `This table passes a column layout. Add columnLayout() from ${entry} to its features, unless they hold a feature that applies one.`
        ),
      ],
    };
  }

  const taken = TAKEN_NAME.test(source);
  const composed = insertFirst(
    source,
    array.index + array[0].length,
    `${taken ? ALIAS : "columnLayout"}()`
  );
  const importEnd = kitImport.index + declaration.length;
  const name = taken ? `columnLayout as ${ALIAS}` : "columnLayout";
  const end = declaration.endsWith(";") ? ";" : "";
  const added = `\nimport { ${name} } from ${quote}${entry}${quote}${end}`;
  return {
    ...untouched,
    code: composed.slice(0, importEnd) + added + composed.slice(importEnd),
    changed: true,
  };
}
