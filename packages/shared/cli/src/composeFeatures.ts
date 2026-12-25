/**
 * Give each table of a file the features its props and its other features
 * need. A rule names one feature and says when a table needs it; this finds
 * where the table's features are written, writes the calls and their imports,
 * takes away the props the feature replaces, and names each table it cannot
 * settle.
 */
import type { Framework } from "./detect";
import type { TextEdit } from "./edits";
import {
  aroundList,
  declaration,
  firstEntries,
  isInVueTemplate,
  newProp,
  type Place,
  placeFor,
} from "./featurePlace";
import { issueAt } from "./importMigration";
import {
  type Destination,
  hasOptions,
  type Options,
  optionsText,
  wholeWord,
} from "./movedValue";
import { blank, literally } from "./sourceText";
import type { MigrationStep, OpenUsage, StepResult } from "./steps";
import {
  afterLineComment,
  afterSpace,
  kebabCase,
  type Markup,
  type Prop,
  type Range,
} from "./tableProps";
import {
  callIn,
  featureArray,
  featureCall,
  featuresText,
  type FoundCall,
  hasScriptSetup,
  type KitImport,
  readTables,
  SCOPE,
  type Table,
  type TableFile,
  valueOf,
} from "./tables";

/** A table as a rule reads it. */
export interface TableView {
  readonly framework: Framework;
  /** A prop the table is given, by its name in a script. */
  prop(name: string): Prop | undefined;
  /** Its columns as code, where this file writes them; else empty. */
  readonly columns: string;
  /** Whether its features hold one of these. */
  composes(...features: readonly string[]): boolean;
  /** Whether it already holds a feature that came with this release. */
  readonly upgraded: boolean;
}

/** What a rule decides about one table. */
export interface Need {
  /** The table needs the feature. */
  readonly add?: boolean;
  /** The feature's options, each with the prop whose value it takes. */
  readonly options?: Options;
  /** The table goes without the feature, also where a preset brings it. */
  readonly off?: boolean;
  /** Props the feature replaces. */
  readonly drop?: readonly (Prop | undefined)[];
  /** Why a person has to decide. */
  readonly ask?: string;
}

/** One feature, and when a table needs it. */
export interface FeatureRule {
  readonly feature: string;
  /** The kit entry that serves it. */
  readonly entry: string;
  /** The name it is imported under where the file has another of its name. */
  readonly alias: string;
  /** The features that bring what this one brings. */
  readonly composedBy: readonly string[];
  /** What its call is given when it takes no options object. */
  readonly argument?: string;
  /** Every framework when absent. */
  readonly frameworks?: readonly Framework[];
  /** Every table that does not refuse it needs it. */
  readonly always?: boolean;
  readonly read: (table: TableView) => Need;
}

/** The kits' one-call feature list. */
const PRESET = "standardFeatures";

/** The features a table holds only once it is upgraded. */
const NEW_FEATURES = ["urlState", "cards", "search"];
const NEW_ENTRY = new RegExp(`^${SCOPE}[\\w-]+/(?:url-state|cards|search)$`);

/**
 * What a file says once its tables are upgraded and none gained a feature that
 * shows it. A table that kept its view in memory reads like one that has not
 * been upgraded, so the file holds the fact.
 */
const IN_MEMORY =
  "// AdaptTable v6: a table without urlState() keeps its view in memory.";

const TWO_KITS = "this file imports tables from more than one kit";

/** One rule applied to one table. */
interface Wanted {
  readonly rule: FeatureRule;
  readonly need: Need;
}

/** The host's own `name`: declared, listed or a parameter. */
function isTaken({ file }: TableFile, name: string): boolean {
  const own = literally(name);
  const inScript = [
    String.raw`\b(?:const|let|var|function|class|as)\s+${own}\b`,
    String.raw`[[{,:(]\s*${own}\s*[\]),}=]`,
    String.raw`\([^(){}]*\b${own}\s*\??:`,
  ];
  // A Vue template finds an import before a prop of the same name.
  const inTemplate = [
    String.raw`(?<![\w$.:-])${own}\b(?!\s*[=:])`,
    String.raw`\?\s*${own}\s*:`,
    String.raw`(?<!\w):(?:${own}|${kebabCase(name)})(?=[\s/>])`,
  ];
  // The names of an import statement are read apart.
  const code = file.code.replaceAll(/\bimport\b[^;]*?\bfrom\b/g, blank);
  return (
    inScript.some((pattern) => new RegExp(pattern).test(code)) ||
    (hasScriptSetup(file) &&
      inTemplate.some((pattern) =>
        new RegExp(pattern).test(attributeValues(file.template))
      ))
  );
}

/** A template with its prose blanked: only what its tags hold can be code. */
function attributeValues(template: string): string {
  return template.replaceAll(
    /(>)([^<>{}"']*)(?=<)/g,
    (_, end: string, text: string) => end + blank(text)
  );
}

/** The features a table gains, as calls and the import lines they need. */
interface Calls {
  readonly calls: readonly string[];
  readonly lines: readonly string[];
}

/** The name the file calls a feature by, and the import it still lacks. */
function calledAs(
  host: TableFile,
  { feature, entry, alias }: FeatureRule,
  { adapter, statement: { quote, semicolon } }: KitImport
): { readonly name: string; readonly line?: string } {
  const imported = host.imports
    .filter(({ from }) => from.startsWith(SCOPE))
    .flatMap(({ names }) => names)
    .find((name) => name.imported === feature);
  if (imported) return { name: imported.local };
  const name = isTaken(host, feature) ? alias : feature;
  const binding = name === feature ? feature : `${feature} as ${name}`;
  const from = `${quote}${adapter}/${entry}${quote}`;
  const end = semicolon ? ";" : "";
  return { name, line: `import { ${binding} } from ${from}${end}` };
}

/** The module an import line reads, which its place in the list follows. */
function entryOf(line: string): string {
  return line.slice(line.indexOf(" from "));
}

/** The calls of the features a table gains, or `undefined`. */
function callsOf(
  host: TableFile,
  wanted: readonly Wanted[],
  kit: KitImport,
  to: Destination
): Calls | undefined {
  const calls: string[] = [];
  const lines: string[] = [];
  for (const { rule, need } of wanted) {
    const options = optionsText(host, need.options, to);
    if (options === undefined) return undefined;
    const { name, line } = calledAs(host, rule, kit);
    calls.push(`${name}(${options || (rule.argument ?? "")})`);
    if (line) lines.push(line);
  }
  return { calls, lines };
}

/** The table as an issue names it: a template's by its own line. */
function subjectOf({ markup }: Table, at: number): string {
  const { template, source } = markup;
  if (!template) return "This table";
  const { line, column } = issueAt(source, at, "");
  return `The table at ${template.url}:${String(line)}:${String(column)}`;
}

/** What a person adds to a table's features. */
function adviceOf(wanted: readonly Wanted[], adapter: string): string {
  if (wanted.length === 0) return "";
  const calls = wanted.map(({ rule, need }) => {
    const props = Object.entries(need.options ?? {}).flatMap(
      ([option, prop]) => (prop ? [`${option} from ${prop.name}`] : [])
    );
    const options = props.length > 0 ? ` with its ${props.join(" and ")}` : "";
    return `${rule.feature}() from ${adapter}/${rule.entry}${options}`;
  });
  return ` Add to its features, unless they hold it: ${calls.join(", ")}.`;
}

/** A table's columns as this file writes them, in the tag or under a name. */
function columnsText({ file: { code } }: TableFile, table: Table): string {
  const columns = table.props.get("columns");
  if (!columns) return "";
  const { markup, at, value } = columns;
  const name = /^\s*(?:this\.)?([A-Za-z_$][\w$]*)(?:\(\))?\s*$/.exec(
    value
  )?.[1];
  if (name === undefined) return markup.text.slice(at, at + value.length);
  const declared = valueOf(code, name);
  return declared ? code.slice(declared.start, declared.end) : "";
}

/** A name for a list of features that `spoken` does not hold. */
function freeName(spoken: string): string {
  const isFree = (name: string): boolean => !wholeWord(name).test(spoken);
  if (isFree("features")) return "features";
  let count = 1;
  let name = "tableFeatures";
  while (!isFree(name)) {
    count += 1;
    name = `tableFeatures${String(count)}`;
  }
  return name;
}

/** What the rules decided about one table. */
interface Verdict {
  /** The features it lacks. */
  readonly missing: readonly Wanted[];
  /** The features its preset brings, which take an option of the preset. */
  readonly configured: readonly Wanted[];
  /** The features a person decides on. */
  readonly asked: readonly Wanted[];
  /** Whether it goes without a feature it had by default. */
  readonly isOff: boolean;
  /** The props that go once it is settled. */
  readonly dropped: readonly Prop[];
}

/** Settles the tables of one file. */
class Composer {
  private readonly edits: { markup: Markup; edit: TextEdit }[] = [];
  private readonly open: OpenUsage[] = [];
  /** The calls each array gains, by where it opens. */
  private readonly arrays = new Map<number, string>();
  /** The members and constants written for tables that had no features. */
  private readonly declared = new Map<string, string>();
  /** The import lines each kit's first statement gains. */
  private readonly lines = new Map<KitImport, Set<string>>();
  /** The kit of a table that gave up its address, when one did. */
  private inMemory?: KitImport;
  private readonly upgraded: boolean;
  private readonly own: Markup;

  constructor(
    private readonly host: TableFile,
    private readonly rules: readonly FeatureRule[]
  ) {
    const { code, source } = host.file;
    this.own = { text: code, source };
    this.upgraded =
      source.includes(IN_MEMORY) ||
      host.imports.some(({ from }) => NEW_ENTRY.test(from));
  }

  /** Read every table of the file. */
  run(): StepResult {
    const { tables, unseen } = this.host;
    for (const table of tables) this.settle(table);
    if (unseen && !this.upgraded) this.nameUnseen(unseen);
    if (this.inMemory && !this.showsUpgrade())
      this.importLines(this.inMemory).add(IN_MEMORY);
    for (const [{ statement }, lines] of this.lines) {
      const newline = this.own.source.includes("\r\n") ? "\r\n" : "\n";
      const text = [...lines]
        .sort((left, right) => entryOf(left).localeCompare(entryOf(right)))
        .map((line) => newline + line)
        .join("");
      const at = afterLineComment(this.own.source, statement.end);
      this.edit({ start: at, end: at, text });
    }
    return { edits: this.edits, open: this.open };
  }

  /** The lines a kit's first statement gains. */
  private importLines(kit: KitImport): Set<string> {
    const lines = this.lines.get(kit) ?? new Set<string>();
    this.lines.set(kit, lines);
    return lines;
  }

  /** Whether the written file tells a second run that it is upgraded. */
  private showsUpgrade(): boolean {
    const written = [...this.lines.values()].flatMap((lines) => [...lines]);
    return (
      this.upgraded ||
      written.some((line) =>
        NEW_FEATURES.some((feature) => line.includes(`{ ${feature} `))
      )
    );
  }

  /** Edit the text a place is in; the file itself unless another is named. */
  private edit(edit: TextEdit, markup: Markup = this.own): void {
    this.edits.push({ markup, edit });
  }

  /** Name a table component whose table is written where nothing is read. */
  private nameUnseen({ name, kit }: NonNullable<TableFile["unseen"]>): void {
    const features = this.rules
      .filter(({ always }) => always)
      .map(({ feature, entry }) => `${feature}() from ${kit.adapter}/${entry}`);
    if (features.length === 0) return;
    this.open.push({
      at: kit.statement.end - 1,
      message: `The command finds no table this file draws with ${name}. Where one is drawn, add to its features: ${features.join(", ")}.`,
    });
  }

  /** Name a table a person has to look at, and what it needs. */
  private leave(
    table: Table,
    wanted: readonly Wanted[],
    reason: string,
    prop?: Prop
  ): void {
    const at = prop?.markup === table.markup ? prop.at : table.start;
    const adapter = table.kit?.adapter ?? `${SCOPE}<kit>`;
    this.open.push({
      at: table.markup.template?.at ?? at,
      message: `${subjectOf(table, at)} was left as it is: ${reason}.${adviceOf(wanted, adapter)}`,
    });
  }

  private viewOf(table: Table): TableView {
    const { host } = this;
    const written = featuresText(host, table);
    const features = table.props.get("features");
    // A feature anywhere in the file is its only table's, where the table's
    // own list cannot be read.
    const isGuessed =
      features !== undefined &&
      host.tables.length === 1 &&
      !featureArray(host, features);
    const composes = (...names: readonly string[]): boolean => {
      const call = featureCall(host, names);
      return (
        (written !== undefined && callIn(host, call, written) !== undefined) ||
        (isGuessed && call.test(host.file.code))
      );
    };
    return {
      framework: table.kit?.framework ?? "react",
      prop: (name) => table.props.get(name),
      columns: columnsText(host, table),
      composes,
      upgraded: this.upgraded || composes(...NEW_FEATURES),
    };
  }

  /** Read one table against every rule. */
  private judge(table: Table, hasPreset: boolean): Verdict {
    const view = this.viewOf(table);
    const read = this.rules
      .filter(({ frameworks }) => frameworks?.includes(view.framework) ?? true)
      .map((rule): Wanted => ({ rule, need: rule.read(view) }));
    const decided = read.filter(({ need }) => need.ask === undefined);
    const lacks = ({ rule, need }: Wanted): boolean =>
      need.add === true && !view.composes(...rule.composedBy);
    return {
      isOff: decided.some(({ need }) => need.off === true),
      asked: read.filter(({ need }) => need.ask !== undefined),
      missing: decided.filter(lacks),
      configured: decided.filter(
        (wanted) =>
          hasPreset &&
          !lacks(wanted) &&
          wanted.rule.composedBy.includes(PRESET) &&
          (wanted.need.off === true || hasOptions(wanted.need.options))
      ),
      dropped: decided.flatMap(({ need }) =>
        (need.drop ?? []).filter((prop) => prop !== undefined)
      ),
    };
  }

  private settle(table: Table): void {
    const written = featuresText(this.host, table);
    const preset =
      written && callIn(this.host, featureCall(this.host, [PRESET]), written);
    const { asked, missing, configured, isOff, dropped } = this.judge(
      table,
      preset !== undefined
    );
    const { kit, unread } = table;
    if (missing.length > 0 && unread !== undefined) {
      const reason = `it spreads ${unread}, whose props this file does not spell out`;
      this.leave(table, missing, reason);
      return;
    }
    if (!kit) {
      if (missing.length + asked.length > 0)
        this.leave(table, missing, TWO_KITS);
      return;
    }
    for (const wanted of asked) {
      const { ask = "", drop = [] } = wanted.need;
      this.leave(table, [wanted], ask, drop[0]);
    }
    if (missing.length > 0 && !this.add(table, kit, missing)) return;
    const unset = configured.find(
      (wanted) => !preset || !this.setPreset(preset, wanted)
    );
    if (unset) {
      const reason = `its ${PRESET}() call takes ${unset.rule.feature} as an option, and the command cannot write it there`;
      this.leave(table, [], reason);
      return;
    }
    const gone = dropped.filter(({ whole }) => whole.end > whole.start);
    for (const { whole, markup } of gone)
      this.edit({ ...whole, text: "" }, markup);
    if (isOff && !preset && gone.length > 0) this.inMemory ??= kit;
  }

  /** Set the preset's option for a feature it brings. */
  private setPreset(
    { at, markup }: FoundCall,
    { rule, need }: Wanted
  ): boolean {
    const isInTag = markup !== this.own && markup.text !== this.own.text;
    const setting = need.off
      ? "false"
      : optionsText(this.host, need.options, {
          at,
          sameScope: isInTag,
          quote: '"',
        });
    if (setting === undefined) return false;
    const member = `${rule.feature}: ${setting}`;
    const start = afterSpace(markup.source, at);
    const next = markup.source.charAt(start);
    if (next === ")")
      this.edit({ start, end: start, text: `{ ${member} }` }, markup);
    else if (next === "{")
      this.edit(
        { start: start + 1, end: start + 1, text: ` ${member},` },
        markup
      );
    return next === ")" || next === "{";
  }

  /** Give a table its features; `false` when a person has to. */
  private add(
    table: Table,
    kit: KitImport,
    missing: readonly Wanted[]
  ): boolean {
    const { host } = this;
    const options = missing.map(({ need }) => need.options ?? {});
    const place = placeFor(host, table, options);
    const features = table.props.get("features");
    if (place.kind === "nowhere") {
      this.leave(table, missing, place.reason, features);
      return false;
    }
    const isInTemplate =
      table.markup.template !== undefined || isInVueTemplate(host, table);
    const found = callsOf(
      host,
      missing,
      kit,
      this.destination(table, place, isInTemplate)
    );
    if (!found) {
      const props = options
        .flatMap((option) => Object.values(option))
        .flatMap((prop) => prop?.name ?? []);
      const reason = `the value of ${props.join(" or ")} cannot be read where its features are written`;
      this.leave(table, missing, reason);
      return false;
    }
    if (!this.write(table, place, found.calls, isInTemplate)) {
      const reason = "it shares its features with a table that needs others";
      this.leave(table, missing, reason);
      return false;
    }
    if (found.lines.length > 0) {
      const lines = this.importLines(kit);
      for (const line of found.lines) lines.add(line);
    }
    return true;
  }

  /** How the options of new calls read their values at a place. */
  private destination(
    table: Table,
    place: Exclude<Place, { kind: "nowhere" }>,
    isInTemplate: boolean
  ): Destination {
    if (place.kind === "declared")
      return { at: place.range.end, sameScope: false, quote: '"' };
    const isInline = place.kind !== "array" || place.inline;
    return {
      at: place.kind === "array" ? place.at : table.start,
      sameScope: isInline,
      quote: isInline && isInTemplate ? "'" : '"',
    };
  }

  /** Write the calls; `false` when the place holds others already. */
  private write(
    table: Table,
    place: Exclude<Place, { kind: "nowhere" }>,
    calls: readonly string[],
    isInTemplate: boolean
  ): boolean {
    const list = calls.join(", ");
    if (place.kind === "array") {
      const known = this.arrays.get(place.at);
      if (known !== undefined) return known === list;
      this.arrays.set(place.at, list);
      this.edit(firstEntries(place.markup, place.at, calls), place.markup);
      return true;
    }
    if (place.kind === "around") {
      const { features } = place;
      this.edit(aroundList(features, list), features.markup);
      return true;
    }
    const value =
      place.kind === "prop"
        ? `[${list}]`
        : this.declare(place.range, list, table.kit?.framework === "angular");
    this.edit(newProp(table, value, isInTemplate), table.markup);
    return true;
  }

  /** Declare a list of features once; the name it gets. */
  private declare(range: Range, list: string, isMember: boolean): string {
    const key = `${String(range.start)} ${list}`;
    const known = this.declared.get(key);
    if (known !== undefined) return known;
    const { code, template, source } = this.host.file;
    // An Angular template reads members only, and its class holds them all.
    const spoken = [
      code,
      isMember ? "" : attributeValues(template),
      ...this.declared.values(),
    ].join(" ");
    const name = freeName(spoken);
    this.declared.set(key, name);
    this.edit(declaration(source, range, name, list, isMember));
    return name;
  }
}

/**
 * The step that composes the features the rules name in every table of a file
 * that needs them.
 *
 * @param rules - The features, in the order their calls are written.
 * @returns The step.
 */
export function composeFeatures(rules: readonly FeatureRule[]): MigrationStep {
  return (file) => new Composer(readTables(file), rules).run();
}
