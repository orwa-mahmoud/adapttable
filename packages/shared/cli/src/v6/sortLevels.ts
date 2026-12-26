/**
 * A table's sort is one list, `sortLevels`, and one setter, `setSortLevels`.
 * This rewrites what reads or sets the old pair on a source, a table or a
 * query, and names each use whose meaning the text does not settle.
 */
import { applyEdits, type TextEdit } from "../edits";
import { afterBracket, expressionEnd, literally } from "../sourceText";
import type { MigrationStep, OpenUsage, StepResult } from "../steps";
import {
  afterSpace,
  type Markup,
  memberEnd,
  membersOf,
  type Prop,
  type Range,
} from "../tableProps";
import { type HostFile, SCOPE, valueOf } from "../tables";
import { levelList, type WritingStyle } from "./sortLevelList";

const NAME = String.raw`[A-Za-z_$][\w$]*`;

/** The objects that carry a table's sort, by the name they are kept under. */
const CARRIER =
  /^(?:source|table|query|view|engine)$|(?:Source|Table|Query|View|Engine)$/;
/** The same for the parameters a query hook is handed, whose sort is optional. */
const PARAMETERS = /^params$|Params$/;
/** An HTTP request's own query is text of another shape. */
const REQUEST = /\b(?:req|request|ctx|event)\b/;

/** `source.sortBy`, `table.sortDir()`, `query?.setSort`. */
const MEMBER = new RegExp(
  String.raw`(?<![\w$.])((?:${NAME}(?:\(\))?!?\??\.)*${NAME}(?:\(\))?!?)(\??\.)(sortBy|sortDir|setSort)\b`,
  "g"
);

/** The prop and the option that hold a table's first view. */
const DEFAULTS = /(?<![\w$.])defaults\b/g;
/** What stands between that name and its value. */
const TO_VALUE = /^\]?\s*[:=]\s*["']?\s*/;
/** The type a constant declares before its value. */
const TYPED = /^\s*:[^=;,{}()]*=\s*/;
/** A name in JSX braces, or alone. */
const NAMED = /^(?:\{\s*)?(?:this\.)?([A-Za-z_$][\w$]*)/;
/** The calls that take a table's sort as an option. */
const TAKES_SORT =
  /(?:\.configure|(?<![\w$.])(?:use|inject)TableContextMenu)\(\s*(?=\{)/g;
/** An old name read from a carrier, which is held with how it is read. */
const READ = /^([\w$.?!()]+?)\.sort(?:By|Dir)(\(\)|\.value)?$/;

/** A pattern that takes the sort out of a query or a source. */
const PATTERN =
  /\{[^{}]*\bsort(?:By|Dir)\b[^{}]*\}|\{[^{}]*\bsetSort\b[^{}]*\}/g;
/** A query whose sort may be absent. */
const OPTIONAL_QUERY = /^:(?:Partial<|TableQueryParams\b)/;
/** What stands before the first parameter of a callback given a query. */
const QUERY_CALLBACK = /\b(?:onQueryChange|onViewChange)[:=]\{?(?:async)?\($/;
const QUERY_TYPE =
  /^:(?:Partial<)?(?:TableQuery|TableQueryParams|TableSource|TableViewState)\b/;

/** The capability's key, and the tool name some clients give it. */
const CAPABILITY = /(?<![A-Za-z\d])view[._]setSort\b/g;

const HOW_TO_SET =
  "setSort(key, dir) is setSortLevels([{ key, dir }]), and setSortLevels([]) clears the sort";
const HOW_TO_READ =
  "sortBy and sortDir are sortLevels[0]?.key and sortLevels[0]?.dir";

/** Where the bracket that `at` stands inside opens; -1 outside any. */
function openerOf(code: string, at: number): number {
  let depth = 0;
  for (let index = at - 1; index >= 0; index -= 1) {
    const char = code.charAt(index);
    if (")]}".includes(char)) depth += 1;
    if ("([{".includes(char)) {
      if (depth === 0) return index;
      depth -= 1;
    }
  }
  return -1;
}

/** The end of the block that `at` stands in. */
function blockEnd(code: string, at: number): number {
  const opener = openerOf(code, at);
  return opener < 0 ? code.length : afterBracket(code, opener);
}

/** A line that goes on with the expression above it, or leaves it open. */
const GOES_ON = /^[.?:&|+*/%<>=-]/;
const LEFT_OPEN = /(?:[?:&|+*/%<=-]|=>)$/;

/** The end of an arrow function's body that starts at `start`. */
function bodyEnd(code: string, start: number): number {
  if (code.charAt(start) === "{") return afterBracket(code, start);
  let end = expressionEnd(code, start);
  while (/[\r\n]/.test(code.charAt(end))) {
    const next = afterSpace(code, end);
    const isWhole =
      !GOES_ON.test(code.charAt(next)) &&
      !LEFT_OPEN.test(code.slice(start, end).trimEnd());
    if (isWhole) return end;
    end = expressionEnd(code, next);
  }
  return end;
}

/** The body of the function whose first parameter ends at `at`. */
function callbackBody(code: string, at: number): Range {
  const parameters = blockEnd(code, at);
  const arrow = code.indexOf("=>", parameters);
  const brace = code.indexOf("{", parameters);
  if (brace >= 0 && (arrow < 0 || brace < arrow))
    return { start: brace, end: afterBracket(code, brace) };
  const start = afterSpace(code, arrow + 2);
  return { start, end: bodyEnd(code, start) };
}

/** What stands before a brace in JSX: an attribute, or text after a tag. */
const ATTRIBUTE_VALUE = /[\w-]=$/;
const TEXT_AFTER = /([>}])[^<>{}()[\];=]*$/;

/** Whether the `>` that ends `text` closes a tag, as no comparison is written. */
function closesTag(text: string): boolean {
  const before = text.slice(0, -1);
  const space = before.slice(before.trimEnd().length);
  return /[\w"'`}/<]$/.test(before) || /[\r\n]/.test(space);
}

/** Whether the brace at `at` holds an expression: in JSX, or `${…}`. */
function holdsExpression(code: string, at: number): boolean {
  if (code.charAt(at - 1) === "$") return true;
  const before = code.slice(0, at);
  if (ATTRIBUTE_VALUE.test(before)) return true;
  const text = TEXT_AFTER.exec(before);
  if (!text) return false;
  if (text[1] === ">") return closesTag(before.slice(0, text.index + 1));
  return holdsExpression(code, openerOf(code, text.index));
}

/** The text around a place without its spaces, for a pattern to read. */
function closed(text: string): string {
  return text.replaceAll(/\s+/g, "");
}

/** How far a pattern looks around a place. */
const NEARBY = 200;

/** What a pattern of old names is taken from: `= source`, `= useData(`. */
function takenFrom(after: string): string | undefined {
  const [, from] = /^(?::[^=;]*)?=([\w$.!?()]+)/.exec(after) ?? [];
  return from;
}

function propOf(props: readonly Prop[], name: string): Prop | undefined {
  return props.find((prop) => prop.name === name);
}

/** The range from a member's name to the end of its value. */
function memberRange({ named, at, value }: Prop): Range {
  return { start: named, end: at + value.length };
}

class SortStep {
  private readonly edits: { markup: Markup; edit: TextEdit }[] = [];
  private readonly open: OpenUsage[] = [];
  /** The names the file takes a source's setter under, and where each reads. */
  private readonly setters = new Map<string, Range>();
  /** The objects whose pair is rewritten, by their place. */
  private readonly paired = new Set<string>();
  /** Whether the file is an Angular one, whose state is read by a call. */
  private readonly signals: boolean;

  constructor(private readonly host: HostFile) {
    this.signals = host.imports.some(({ from }) => from === "@angular/core");
  }

  run(): StepResult {
    for (const markup of this.host.markups) {
      this.members(markup);
      this.defaults(markup);
    }
    const [own] = this.host.markups;
    if (own) {
      this.patterns(own);
      this.bareCalls(own);
      this.operations(own);
      this.agent(own);
      this.implementations(own);
    }
    return { edits: this.edits, open: this.open };
  }

  private replace(markup: Markup, { start, end }: Range, text: string): void {
    this.edits.push({ markup, edit: { start, end, text } });
  }

  private name({ template }: Markup, at: number, message: string): void {
    const where = template ? `In ${template.url}: ` : "";
    this.open.push({ at: template?.at ?? at, message: where + message });
  }

  /** How a list reads at `at`: a template's strings are in single quotes. */
  private styleAt({ template }: Markup, at: number): WritingStyle {
    const inTemplate =
      template !== undefined || this.host.file.code.charAt(at) === " ";
    return { quote: inTemplate ? "'" : '"', signals: this.signals };
  }

  /** Whether a name was given its value by one of AdaptTable's functions. */
  private isMade(name: string): boolean {
    const { code } = this.host.file;
    const value = valueOf(code, name);
    const [, callee] =
      new RegExp(`^\\s*(${NAME})`).exec(
        code.slice(value?.start ?? code.length)
      ) ?? [];
    return (
      callee !== undefined &&
      this.host.imports.some(
        ({ from, names }) =>
          from.startsWith(SCOPE) && names.some(({ local }) => local === callee)
      )
    );
  }

  /** What an object carries: a table's sort, an optional one, or not known. */
  private carries(receiver: string): "sort" | "maybe" | undefined {
    if (REQUEST.test(receiver)) return undefined;
    const parts = receiver
      .replaceAll(/[()!?]/g, "")
      .split(".")
      .filter((part) => part !== "value" && part !== "current");
    const last = parts.at(-1) ?? "";
    if (CARRIER.test(last) || (parts.length === 1 && this.isMade(last)))
      return "sort";
    const typed = /\b(?:TableQueryParams|usePaginatedQuery)\b/;
    return PARAMETERS.test(last) && typed.test(this.host.file.code)
      ? "maybe"
      : undefined;
  }

  /** `source.sortBy`, `source.sortDir` and `source.setSort(…)`. */
  private members(markup: Markup): void {
    const setters: Range[] = [];
    const unknown = new Map<string, number>();
    for (const match of markup.text.matchAll(MEMBER)) {
      const [whole, receiver = "", dot = ".", member = ""] = match;
      const start = match.index + receiver.length + dot.length;
      const range = { start, end: match.index + whole.length };
      const carried = this.carries(receiver);
      if (member !== "setSort") {
        if (carried) this.read(markup, range, carried);
        else if (member === "sortBy" && this.mayBeSort(markup, receiver, range))
          unknown.set(receiver, unknown.get(receiver) ?? start);
      } else if (carried) setters.push(range);
      else
        this.name(
          markup,
          start,
          `${receiver}.setSort is left as it is. If it sets a table's sort: ${HOW_TO_SET}.`
        );
    }
    for (const [receiver, at] of unknown)
      this.name(
        markup,
        at,
        `${receiver}.sortBy is left as it is. If it is a table's sort: ${HOW_TO_READ}.`
      );
    // A setter's own arguments may read the sort, so the reads come first.
    for (const range of setters) this.setter(markup, range);
  }

  /** Whether `x.sortBy` of an unknown object may be a table's sort. */
  private mayBeSort(
    { text }: Markup,
    receiver: string,
    { end }: Range
  ): boolean {
    const isCall = text.charAt(end) === "(" && text.charAt(end + 1) !== ")";
    const isCaption = /\b(?:labels|copy|t)(?:\(\))?$/.test(receiver);
    return !isCall && !isCaption && !REQUEST.test(receiver);
  }

  /** One read of `sortBy` or `sortDir`. */
  private read(
    markup: Markup,
    { start, end }: Range,
    carried: "sort" | "maybe"
  ): void {
    const { text } = markup;
    const member = text.slice(start, end);
    // A signal is called and a ref is unwrapped before its list is read.
    const [unwrap = ""] = /^(?:\(\)|\.value\b)/.exec(text.slice(end)) ?? [];
    const after = end + unwrap.length;
    if (/^\s*=(?![=>])/.test(text.slice(after))) {
      this.name(markup, start, `${member} is written here. ${HOW_TO_READ}.`);
      return;
    }
    const field = member === "sortBy" ? "key" : "dir";
    const optional = carried === "maybe" ? "?." : "";
    this.replace(
      markup,
      { start, end: after },
      `sortLevels${unwrap}${optional}[0]?.${field}`
    );
  }

  /** The text of a stretch with the reads in it rewritten. */
  private rewritten(markup: Markup, start: number, end: number): string {
    const inside = this.edits.flatMap(({ markup: own, edit }) =>
      own === markup && edit.start >= start && edit.end <= end
        ? [{ ...edit, start: edit.start - start, end: edit.end - start }]
        : []
    );
    return applyEdits(markup.source.slice(start, end), inside).code;
  }

  /** `setSort(key, dir)`, its name in `named`; the host's own name stays. */
  private setter(markup: Markup, named: Range): void {
    const { text } = markup;
    const { start, end } = named;
    const name = text.slice(start, end);
    if (text.charAt(end) !== "(") {
      this.name(markup, start, `${name} is handed on here. ${HOW_TO_SET}.`);
      return;
    }
    const until = afterBracket(text, end) - 1;
    const comma = memberEnd(text, end + 1);
    const key = this.rewritten(markup, end + 1, comma);
    const direction =
      comma < until
        ? this.rewritten(markup, comma + 1, memberEnd(text, comma + 1))
        : "";
    const list = levelList(key, direction, this.styleAt(markup, start));
    if (list === undefined) {
      this.name(
        markup,
        start,
        `The key of this ${name} call may be empty in a way the command cannot read. ${HOW_TO_SET}.`
      );
      return;
    }
    if (name === "setSort") this.replace(markup, named, "setSortLevels");
    this.replace(markup, { start: end + 1, end: until }, list);
  }

  /** `sortBy` and `sortDir` in an object of options become one list. */
  private pair(markup: Markup, at: number): void {
    const { props } = membersOf(markup, at, "script");
    const by = propOf(props, "sortBy");
    const dir = propOf(props, "sortDir");
    if (!by) return;
    const isListed = propOf(props, "sortLevels") !== undefined;
    const handedOn = this.handedOn(by.value, dir?.value);
    if (handedOn && !isListed) {
      if (dir) this.replace(markup, dir.whole, "");
      this.replace(markup, memberRange(by), `sortLevels: ${handedOn}`);
      return;
    }
    const list = levelList(
      by.value,
      dir?.value ?? "",
      this.styleAt(markup, by.named)
    );
    if (!isListed && list === undefined) {
      this.name(
        markup,
        by.named,
        "This sort's key may be empty in a way the command cannot read. sortBy and sortDir are sortLevels: [{ key, dir }]."
      );
      return;
    }
    if (dir) this.replace(markup, dir.whole, "");
    // A list beside the pair already won over it.
    if (isListed) this.replace(markup, by.whole, "");
    else this.replace(markup, memberRange(by), `sortLevels: ${list ?? "[]"}`);
  }

  /** The list itself, where both old names are read from the same carrier. */
  private handedOn(by: string, dir: string | undefined): string | undefined {
    const [, from, unwrap = ""] = READ.exec(by.trim()) ?? [];
    if (from === undefined || !this.carries(from)) return undefined;
    const isPair = dir?.trim() === `${from}.sortDir${unwrap}`;
    return isPair ? `${from}.sortLevels${unwrap}` : undefined;
  }

  /** Where the object that `defaults` at `at` is given opens. */
  private defaultsObject(
    markup: Markup,
    at: number
  ): { readonly markup: Markup; readonly at: number } | undefined {
    const { text } = markup;
    const { code, source } = this.host.file;
    const rest = text.slice(at);
    const [lead] = TYPED.exec(rest) ?? TO_VALUE.exec(rest) ?? [];
    if (lead === undefined) return undefined;
    const start = at + lead.length;
    const name = NAMED.exec(text.slice(start))?.[1];
    const isName =
      name !== undefined &&
      !/^\s*[:,]/.test(text.slice(start).replace(NAMED, ""));
    if (text.charAt(start) === "{" && !isName) {
      const inner = afterSpace(text, start + 1);
      return { markup, at: text.charAt(inner) === "{" ? inner : start };
    }
    const declared = name === undefined ? undefined : valueOf(code, name);
    if (!declared) return undefined;
    const opens = afterSpace(code, declared.start);
    return code.charAt(opens) === "{"
      ? { markup: { text: code, source }, at: opens }
      : undefined;
  }

  /** The first view of a table or a source. */
  private defaults(markup: Markup): void {
    const { text } = markup;
    for (const { index, 0: found } of text.matchAll(DEFAULTS)) {
      const object = this.defaultsObject(markup, index + found.length);
      if (object) this.pairOnce(object.markup, object.at);
    }
    for (const { index, 0: found } of text.matchAll(TAKES_SORT))
      this.pairOnce(markup, index + found.length);
  }

  /** The same object may be the first view of several tables. */
  private pairOnce(markup: Markup, at: number): void {
    const key = `${markup.template?.url ?? ""} ${String(at)}`;
    if (this.paired.has(key)) return;
    this.paired.add(key);
    this.pair(markup, at);
  }

  /** `({ page, sortBy, sortDir }) => …` and `const { setSort } = source`. */
  private patterns(markup: Markup): void {
    const { code } = this.host.file;
    for (const { index, 0: pattern } of code.matchAll(PATTERN)) {
      const end = index + pattern.length;
      const before = closed(code.slice(Math.max(0, index - NEARBY), index));
      const after = closed(code.slice(end, end + NEARBY));
      const from = takenFrom(after);
      const isTaken =
        /(?:const|let|var)$/.test(before) &&
        from !== undefined &&
        (this.carries(from) !== undefined || this.isCalled(from));
      if (!isTaken && !QUERY_CALLBACK.test(before) && !QUERY_TYPE.test(after))
        continue;
      const isOptional = OPTIONAL_QUERY.test(after);
      this.pattern(markup, index, {
        list: isOptional ? "sortLevels?.[0]" : "sortLevels[0]",
        scope: isTaken
          ? { start: end, end: blockEnd(code, end) }
          : callbackBody(code, end),
      });
    }
  }

  /** One pattern that takes the sort out of a query or a source. */
  private pattern(
    markup: Markup,
    at: number,
    { list, scope }: { readonly list: string; readonly scope: Range }
  ): void {
    const { props } = membersOf(markup, at, "script");
    const setter = propOf(props, "setSort");
    if (setter) {
      const isOwn = setter.value === "setSort";
      const renamed = isOwn
        ? "setSortLevels"
        : `setSortLevels: ${setter.value}`;
      this.replace(markup, memberRange(setter), renamed);
      const everywhere = { start: 0, end: this.host.file.code.length };
      this.setters.set(setter.value.trim(), isOwn ? everywhere : scope);
    }
    const by = propOf(props, "sortBy");
    const dir = propOf(props, "sortDir");
    const [first, second] = [by, dir].filter((prop) => prop !== undefined);
    if (!first) return;
    if (second) this.replace(markup, second.whole, "");
    if (propOf(props, "sortLevels")) this.replace(markup, first.whole, "");
    else this.replace(markup, memberRange(first), "sortLevels");
    if (by) this.rename(markup, scope, by.value, `${list}?.key`);
    if (dir) this.rename(markup, scope, dir.value, `${list}?.dir`);
  }

  /** Write `value` wherever `scope` reads the name `local`. */
  private rename(
    markup: Markup,
    scope: Range,
    local: string,
    value: string
  ): void {
    const { code } = this.host.file;
    const name = new RegExp(
      String.raw`(?<![\w$.])${literally(local)}(?![\w$])`,
      "g"
    );
    for (const { index } of code.slice(scope.start, scope.end).matchAll(name)) {
      const start = scope.start + index;
      const range = { start, end: start + local.length };
      const opens = openerOf(code, start);
      const isMember =
        code.charAt(opens) === "{" && !holdsExpression(code, opens);
      const next = code.charAt(afterSpace(code, range.end));
      const starts = /[{,]$/.test(code.slice(0, start).trimEnd());
      // `{ sortBy: … }` names a member; `{ sortBy }` reads the value too.
      if (isMember && starts && next === ":") continue;
      const isShort = isMember && starts && /[,}]/.test(next);
      this.replace(markup, range, isShort ? `${local}: ${value}` : value);
    }
  }

  /** Whether `useFrontendData` and the like, as the file calls it. */
  private isCalled(callee: string): boolean {
    const [name] = /^[\w$]+/.exec(callee) ?? [];
    return this.host.imports.some(
      ({ from, names }) =>
        from.startsWith(SCOPE) && names.some(({ local }) => local === name)
    );
  }

  /** `setSort(…)` where the file took it out of a source, by its own name. */
  private bareCalls(markup: Markup): void {
    const { text } = markup;
    for (const [local, { start: from, end: until }] of this.setters) {
      const name = new RegExp(
        String.raw`(?<![\w$.])${literally(local)}(?![\w$])(?!\s*:)`,
        "g"
      );
      for (const { index } of text.matchAll(name)) {
        const isRead = index >= from && index < until;
        if (isRead && !this.isPattern(text, index))
          this.setter(markup, { start: index, end: index + local.length });
      }
    }
  }

  /** Whether the name at `at` is taken out of an object there. */
  private isPattern(code: string, at: number): boolean {
    const opens = openerOf(code, at);
    if (code.charAt(opens) !== "{" || holdsExpression(code, opens))
      return false;
    const after = closed(code.slice(afterBracket(code, opens)));
    return /^(?::[\w$.<>|]+)?=(?![=>])/.test(after) || QUERY_TYPE.test(after);
  }

  /** `{ type: "setSort", key, dir }`, an engine's operation. */
  private operations(markup: Markup): void {
    const { code } = this.host.file;
    const { source } = markup;
    for (const { index, 0: found } of source.matchAll(
      /\btype\s*:\s*(["'])setSort\1/g
    )) {
      if (code.charAt(index) === " ") continue;
      const opens = code.lastIndexOf("{", index);
      const [, target = ""] =
        /([\w$.]{1,100})\??\.dispatch\($/.exec(
          closed(code.slice(Math.max(0, opens - NEARBY), opens))
        ) ?? [];
      // A reducer of the host's own may have an action of the same name.
      if (!this.carries(target)) continue;
      const { props } = membersOf(markup, opens, "script");
      const key = propOf(props, "key");
      const dir = propOf(props, "dir");
      const list = levelList(
        key?.value ?? "",
        dir?.value ?? "",
        this.styleAt(markup, index)
      );
      if (list === undefined) {
        this.name(
          markup,
          index,
          `The setSort operation is { type: "setSortLevels", levels: [{ key, dir }] }.`
        );
        continue;
      }
      const end = index + found.length;
      const quote = found.slice(-1);
      const type = `type: ${quote}setSortLevels${quote}`;
      const levels = `levels: ${list}`;
      this.replace(
        markup,
        { start: index, end },
        key ? type : `${type}, ${levels}`
      );
      if (key) this.replace(markup, memberRange(key), levels);
      if (dir) this.replace(markup, dir.whole, "");
    }
  }

  /** The assistant's capability, by its key. */
  private agent(markup: Markup): void {
    const { source } = this.host.file;
    if (!this.host.imports.some(({ from }) => from.startsWith(`${SCOPE}ai`)))
      return;
    const { code } = this.host.file;
    for (const { index, 0: found } of source.matchAll(CAPABILITY)) {
      if (code.charAt(index) !== " ") continue;
      const end = index + found.length;
      this.replace(markup, { start: end, end }, "Levels");
    }
  }

  /** An object of the host's that offers `setSort` itself. */
  private implementations(markup: Markup): void {
    const { code } = this.host.file;
    for (const { index } of code.matchAll(/(?<![\w$.])setSort\b(?=\s*[:(])/g)) {
      if (!/[{,]$/.test(code.slice(0, index).trimEnd())) continue;
      const opens = code.lastIndexOf("{", index);
      const after = closed(
        code.slice(afterBracket(code, opens)).slice(0, NEARBY)
      );
      // `const { setSort: change } = source` takes one instead.
      if (takenFrom(after) !== undefined) continue;
      this.name(
        markup,
        index,
        `This object offers setSort(key, dir). A table source and an assistant's table offer setSortLevels(levels).`
      );
    }
  }
}

/** Any of the old names; a file without one has nothing to read. */
const OLD_NAME = /sortBy|sortDir|setSort/;

export const sortLevels: MigrationStep = (host) =>
  host.markups.some(({ source }) => OLD_NAME.test(source))
    ? new SortStep(host).run()
    : { edits: [], open: [] };
