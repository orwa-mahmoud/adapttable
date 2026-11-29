/**
 * Column properties that restate what the table already does with a `key`.
 *
 * Through a framework binding, a leaf column without a `header` shows its key
 * humanized, and without an `accessor` it reads the row at the key's data
 * path. A teaching example that writes either one out unchanged teaches
 * readers that both are required.
 *
 * Columns handed straight to `@adapttable/core` or `@adapttable/server` get
 * no such defaults: core's exporters read the raw key as the caption and
 * leave a cell empty without an accessor. Code using them is not scanned.
 */
import { humanizeKey } from "../packages/shared/core/src/utils/humanizeKey.ts";

const KEY = /\bkey:\s*(["'])([\w.$-]+)\1/;
const HEADER = /\bheader:\s*(["'])([^"'\n]*)\1/;
const HEADLESS_PACKAGES = new Set(["core", "server"]);

/**
 * Code that passes columns to core directly, where nothing is defaulted: it
 * types them as `ColumnMetadata`, or imports AdaptTable only from core or
 * the server package.
 */
function isHeadless(code) {
  if (/\bColumnMetadata</.test(code)) return true;
  const packages = [...code.matchAll(/from\s+["']@adapttable\/([\w-]+)/g)].map(
    (match) => match[1]
  );
  return (
    packages.length > 0 && packages.every((name) => HEADLESS_PACKAGES.has(name))
  );
}
/** A column that draws its own cell may need the accessor's typed value. */
const RENDERER = /\b(cell|Cell|cellTemplate|component|render\w*)\s*:/;
const FENCE = /^(```|~~~)/;

/** The `{ … }` literal that encloses `index`, found by brace matching. */
function enclosingObject(text, index) {
  let depth = 0;
  let start = -1;
  for (let i = index; i >= 0; i--) {
    if (text[i] === "}") depth++;
    else if (text[i] === "{") {
      if (depth === 0) {
        start = i;
        break;
      }
      depth--;
    }
  }
  if (start < 0) return undefined;
  depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}" && --depth === 0)
      return { start, body: text.slice(start, i + 1) };
  }
  return undefined;
}

/** The object's own text, with every nested `{ … }` and `[ … ]` removed. */
function ownText(body) {
  let out = "";
  let depth = 0;
  for (const char of body.slice(1, -1)) {
    if (char === "{" || char === "[") depth++;
    if (depth === 0) out += char;
    if (char === "}" || char === "]") depth--;
  }
  return out;
}

/**
 * `(row) => row.key`, `r => r?.a.b`, `(row: Person) => row["key"]` or
 * `(row: { name: string }) => row.name`, read from the object's raw text.
 */
function readsOnlyKey(body, key) {
  const path = key
    .split(".")
    .map((part) => String.raw`(?:\??\.${part}|\[["']${part}["']\])`)
    .join("");
  const accessor = new RegExp(
    String.raw`\baccessor:\s*\(?\s*(\w+)\s*(?::[^()=]*)?\)?\s*=>\s*\1${path}\s*(?:,|$|\s*\})`,
    "m"
  );
  let written = accessor.exec(body)?.[0].trim();
  if (written?.endsWith("}")) written = written.slice(0, -1).trimEnd();
  if (written?.endsWith(",")) written = written.slice(0, -1);
  return written;
}

/** Restated defaults in one piece of code that starts at `firstLine`. */
function scanCode(code, firstLine) {
  if (isHeadless(code)) return [];
  const found = [];
  const seen = new Set();
  for (const match of code.matchAll(new RegExp(KEY, "g"))) {
    const object = enclosingObject(code, match.index);
    if (!object || seen.has(object.start)) continue;
    seen.add(object.start);
    const own = ownText(object.body);
    const key = KEY.exec(own)?.[2];
    // A column group's header is its caption and id; it has no default.
    if (key === undefined || /\bchildren:/.test(own)) continue;
    const line = firstLine + code.slice(0, object.start).split("\n").length - 1;
    const header = HEADER.exec(own);
    if (header && header[2] === humanizeKey(key))
      found.push({ line, key, property: "header", written: header[0] });
    const accessor = RENDERER.test(own)
      ? undefined
      : readsOnlyKey(object.body, key);
    if (accessor)
      found.push({ line, key, property: "accessor", written: accessor });
  }
  return found;
}

/** Each fenced code block of a Markdown file, with its first line number. */
function* codeBlocks(markdown) {
  const lines = markdown.split("\n");
  let open;
  for (const [index, line] of lines.entries()) {
    if (!FENCE.test(line.trimStart())) continue;
    if (open === undefined) open = index + 1;
    else {
      yield { code: lines.slice(open, index).join("\n"), firstLine: open + 1 };
      open = undefined;
    }
  }
}

/**
 * Every leaf column whose `header` or `accessor` restates its default. In
 * Markdown only fenced code is read.
 *
 * @param {string} text - Source or Markdown to scan.
 * @param {{ markdown?: boolean }} [options] - Whether `text` is Markdown.
 * @returns {{ line: number, key: string, property: "header" | "accessor", written: string }[]}
 */
export function restatedColumnDefaults(text, { markdown = false } = {}) {
  if (!markdown) return scanCode(text, 1);
  return [...codeBlocks(text)].flatMap(({ code, firstLine }) =>
    scanCode(code, firstLine)
  );
}
