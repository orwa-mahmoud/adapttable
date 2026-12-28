/**
 * Evaluating a parsed formula against a row.
 *
 * Errors are **values**, not exceptions. A spreadsheet showing `#DIV/0!` in
 * one cell is still a working spreadsheet; a table that threw would lose the
 * other nine hundred rows because one of them had a zero in it.
 *
 * A value is a **tagged union** rather than a bare `number | string | …`.
 * That costs a `.kind` at every use and buys two things. An error stops being
 * a string: with sentinel strings, data that genuinely contains the text
 * `#REF!` is indistinguishable from a cell that failed, and every function
 * has to guess which it holds. And every function here returns exactly one
 * type — a helper returning "a number, or the error explaining why not" makes
 * each caller re-discriminate by hand, which is precisely where a missed
 * check turns an error into a zero and a wrong total starts looking right.
 */

import type { SortableValue } from "../contracts/columns";
import { decimal } from "../utils/decimal";
import type { FormulaNode } from "./parse";

export type { SortableValue };

/**
 * The error values a formula can produce, spelled as a spreadsheet spells them.
 *
 * @public
 */
export const FORMULA_ERRORS = {
  /** A column the formula names does not exist. */
  name: "#NAME?",
  /** A number was needed and the value was not one. */
  value: "#VALUE!",
  /** Division by zero. */
  divideByZero: "#DIV/0!",
  /** The formula depends on itself, directly or through others. */
  cycle: "#CYCLE!",
  /** The formula could not be parsed at all. */
  syntax: "#ERROR!",
} as const satisfies Readonly<Record<string, FormulaErrorCode>>;

/**
 * One of the error codes above.
 *
 * @public
 */
export type FormulaErrorCode =
  "#NAME?" | "#VALUE!" | "#DIV/0!" | "#CYCLE!" | "#ERROR!";

/**
 * What a formula evaluates to.
 *
 * @public
 */
export type FormulaValue =
  | { readonly kind: "number"; readonly value: number }
  | { readonly kind: "text"; readonly value: string }
  | { readonly kind: "boolean"; readonly value: boolean }
  | { readonly kind: "blank" }
  | { readonly kind: "error"; readonly code: FormulaErrorCode };

/**
 * An empty cell.
 *
 * @public
 */
export const FORMULA_BLANK: FormulaValue = { kind: "blank" };

/**
 * A number value.
 *
 * @public
 */
export function formulaNumber(value: number): FormulaValue {
  return { kind: "number", value };
}

/**
 * A text value.
 *
 * @public
 */
export function formulaText(value: string): FormulaValue {
  return { kind: "text", value };
}

/**
 * A boolean value.
 *
 * @public
 */
export function formulaBoolean(value: boolean): FormulaValue {
  return { kind: "boolean", value };
}

/**
 * An error value.
 *
 * @public
 */
export function formulaError(code: FormulaErrorCode): FormulaValue {
  return { kind: "error", code };
}

/**
 * Whether a value is an error rather than an answer.
 *
 * @param value - Any formula result.
 * @returns Whether it failed.
 *
 * @public
 */
export function isFormulaError(value: FormulaValue): boolean {
  return value.kind === "error";
}

/**
 * Turn a raw field off a row into a formula value.
 *
 * Anything the engine has no kind for — an object, a function — is `#VALUE!`
 * rather than its stringification, and so is a number that is not one:
 * `NaN`, `Infinity` or an invalid date, which zero would quietly stand in for. `[object Object]` in a cell is not a
 * rendering of the data, it is a rendering of the fact that nobody decided
 * what to do, and it would go on to be concatenated into totals and exports.
 *
 * @param raw - The field as it sits on the row.
 * @returns The value a formula sees.
 *
 * @public
 */
export function toFormulaValue(raw: unknown): FormulaValue {
  if (raw === null || raw === undefined || raw === "") return FORMULA_BLANK;
  if (typeof raw === "number") return realResult(raw);
  if (typeof raw === "bigint") return realResult(Number(raw));
  if (typeof raw === "boolean") return formulaBoolean(raw);
  if (typeof raw === "string") return formulaText(raw);
  // A date is a number in a spreadsheet, and its time is the number it is.
  if (raw instanceof Date) return realResult(raw.getTime());
  return formulaError(FORMULA_ERRORS.value);
}

/**
 * How a value reads in a cell.
 *
 * @param value - The evaluated value.
 * @returns Its display text; an error shows as its code.
 *
 * @public
 */
export function formulaDisplay(value: FormulaValue): string {
  switch (value.kind) {
    case "number":
      return String(value.value);
    case "text":
      return value.value;
    case "boolean":
      return value.value ? "TRUE" : "FALSE";
    case "blank":
      return "";
    case "error":
      return value.code;
  }
}

/**
 * How the evaluator reads a column off the row it was given.
 *
 * @public
 */
export type FormulaScope = (key: string) => FormulaValue | undefined;

/**
 * The number a value stands for.
 *
 * Blank is zero the way a spreadsheet treats an empty cell, text that parses
 * is its number, and anything else is `#VALUE!`. Returns a value rather than
 * `number | error` so no caller has to re-check which it got.
 */
function asNumber(value: FormulaValue): FormulaValue {
  switch (value.kind) {
    case "number":
      return value;
    case "boolean":
      return formulaNumber(value.value ? 1 : 0);
    case "blank":
      return formulaNumber(0);
    case "error":
      return value;
    case "text": {
      const parsed = Number(value.value);
      return Number.isFinite(parsed)
        ? formulaNumber(parsed)
        : formulaError(FORMULA_ERRORS.value);
    }
  }
}

/** Text, for `&` and the string functions. */
function textOf(value: FormulaValue): string {
  return formulaDisplay(value);
}

/** The first error among some values — how errors propagate outward. */
function firstError(values: readonly FormulaValue[]): FormulaValue | undefined {
  return values.find((value) => value.kind === "error");
}

/**
 * Every number in a list, with blanks and non-numbers skipped rather than
 * counted as 0 — the mean of 10, 20 and an empty cell is 15. Callers check {@link firstError}
 * FIRST: an error is not a value to skip, it is one to propagate.
 */
function numbersIn(values: readonly FormulaValue[]): number[] {
  const out: number[] = [];
  for (const value of values) {
    if (value.kind === "blank") continue;
    const n = asNumber(value);
    if (n.kind === "number") out.push(n.value);
  }
  return out;
}

/** The smallest or largest of some numbers; nothing at all is zero. */
function extreme(
  numbers: readonly number[],
  pick: (...values: number[]) => number
): FormulaValue {
  return formulaNumber(numbers.length > 0 ? pick(...numbers) : 0);
}

/** The mean, or the error that says there was nothing to average. */
function mean(numbers: readonly number[]): FormulaValue {
  // Zero would be a number someone acts on; an error is one they check.
  if (numbers.length === 0) return formulaError(FORMULA_ERRORS.divideByZero);
  return computed(numbers.reduce((total, n) => total + n, 0) / numbers.length);
}

/**
 * Move a number's decimal point, through its text rather than by multiplying:
 * `1.005 * 100` is 100.49999999999999, while `"1.005e2"` is 100.5.
 */
function shiftDecimal(value: number, places: number): number {
  const [digits, exponent = "0"] = String(value).split("e");
  return Number(`${digits}e${Number(exponent) + places}`);
}

/** Digits a spreadsheet keeps; a double holds any decimal of this length. */
const SIGNIFICANT_DIGITS = 15;

/**
 * Round a magnitude half up on its first 15 digits, which drops the error a
 * product carries: `4.5 * 0.15` is stored as 0.6749999999999999. A number
 * with more whole digits than that has no fraction worth dropping.
 */
function roundHalfUp(magnitude: number): number {
  return Math.round(
    magnitude < 10 ** SIGNIFICANT_DIGITS
      ? Number(magnitude.toPrecision(SIGNIFICANT_DIGITS))
      : magnitude
  );
}

/**
 * Round to a number of places, propagating either operand's error. Halves go
 * away from zero, as a spreadsheet's do; `Math.round` alone sends -2.5 to -2.
 */
function round(value: FormulaValue, places: FormulaValue): FormulaValue {
  const a = asNumber(value);
  if (a.kind !== "number") return a;
  const b = asNumber(places);
  if (b.kind !== "number") return b;
  const whole = Math.trunc(b.value);
  const rounded = roundHalfUp(shiftDecimal(Math.abs(a.value), whole));
  return realResult(Math.sign(a.value) * shiftDecimal(rounded, -whole));
}

/** Apply a unary numeric function, propagating an error operand. */
function numeric(value: FormulaValue, fn: (n: number) => number): FormulaValue {
  const n = asNumber(value);
  return n.kind === "number" ? realResult(fn(n.value)) : n;
}

/** A finite real result, or the spreadsheet error for an impossible number. */
function realResult(value: number): FormulaValue {
  return Number.isFinite(value)
    ? formulaNumber(value)
    : formulaError(FORMULA_ERRORS.value);
}

/** {@link realResult} of arithmetic, without its binary noise. */
function computed(value: number): FormulaValue {
  return realResult(decimal(value));
}

/** Raise one numeric value to another, propagating either operand's error. */
function power(base: FormulaValue, exponent: FormulaValue): FormulaValue {
  const a = asNumber(base);
  if (a.kind !== "number") return a;
  const b = asNumber(exponent);
  if (b.kind !== "number") return b;
  return realResult(a.value ** b.value);
}

/** Take a real square root, never leaking JavaScript's NaN into a cell. */
function squareRoot(value: FormulaValue): FormulaValue {
  const n = asNumber(value);
  if (n.kind !== "number") return n;
  return realResult(Math.sqrt(n.value));
}

/** Spreadsheet truthiness: zero and empty are false, everything else true. */
function truthy(value: FormulaValue): boolean {
  switch (value.kind) {
    case "boolean":
      return value.value;
    case "number":
      return value.value !== 0;
    case "blank":
      return false;
    case "text":
      return value.value !== "" && value.value !== "FALSE";
    case "error":
      return false;
  }
}

/** The argument at a position, or blank when the caller left it out. */
function arg(args: readonly FormulaValue[], index: number): FormulaValue {
  return args[index] ?? FORMULA_BLANK;
}

/** The built-in functions, by upper-case name. */
const FUNCTIONS: Record<
  string,
  (args: readonly FormulaValue[]) => FormulaValue
> = {
  SUM: (args) =>
    firstError(args) ??
    computed(numbersIn(args).reduce((total, n) => total + n, 0)),
  MIN: (args) => firstError(args) ?? extreme(numbersIn(args), Math.min),
  MAX: (args) => firstError(args) ?? extreme(numbersIn(args), Math.max),
  AVG: (args) => firstError(args) ?? mean(numbersIn(args)),
  ABS: (args) => numeric(arg(args, 0), Math.abs),
  POWER: (args) => power(arg(args, 0), arg(args, 1)),
  ROUND: (args) => round(arg(args, 0), arg(args, 1)),
  SQRT: (args) => squareRoot(arg(args, 0)),
  IF: (args) => {
    const test = arg(args, 0);
    if (test.kind === "error") return test;
    return truthy(test)
      ? (args[1] ?? formulaBoolean(true))
      : (args[2] ?? formulaBoolean(false));
  },
  AND: (args) =>
    firstError(args) ?? formulaBoolean(args.every((v) => truthy(v))),
  OR: (args) => firstError(args) ?? formulaBoolean(args.some((v) => truthy(v))),
  NOT: (args) => firstError(args) ?? formulaBoolean(!truthy(arg(args, 0))),
  CONCAT: (args) =>
    firstError(args) ?? formulaText(args.map((v) => textOf(v)).join("")),
  LEN: (args) => firstError(args) ?? formulaNumber(textOf(arg(args, 0)).length),
  UPPER: (args) =>
    firstError(args) ?? formulaText(textOf(arg(args, 0)).toUpperCase()),
  LOWER: (args) =>
    firstError(args) ?? formulaText(textOf(arg(args, 0)).toLowerCase()),
  // The one function that deliberately does NOT propagate: its whole job is
  // to answer "what should I use when this is missing".
  COALESCE: (args) =>
    args.find((value) => value.kind !== "blank" && value.kind !== "error") ??
    FORMULA_BLANK,
};

/** Text with nothing in it: `""`, which no number equals. */
function isEmptyText(value: FormulaValue): boolean {
  return value.kind === "text" && value.value.trim() === "";
}

/** Compare two values the way a spreadsheet does — numbers if both are. */
function compare(left: FormulaValue, right: FormulaValue): number {
  if (isEmptyText(left) || isEmptyText(right)) {
    return textOf(left).localeCompare(textOf(right));
  }
  const a = asNumber(left);
  const b = asNumber(right);
  if (a.kind === "number" && b.kind === "number") return a.value - b.value;
  return textOf(left).localeCompare(textOf(right));
}

/** Whether an operator compares rather than computes. */
function isComparison(op: string): boolean {
  return ["=", "<>", "<", "<=", ">", ">="].includes(op);
}

/** The result of a comparison operator over an ordering. */
function compareResult(op: string, order: number): FormulaValue {
  switch (op) {
    case "=":
      return formulaBoolean(order === 0);
    case "<>":
      return formulaBoolean(order !== 0);
    case "<":
      return formulaBoolean(order < 0);
    case "<=":
      return formulaBoolean(order <= 0);
    case ">":
      return formulaBoolean(order > 0);
    default:
      return formulaBoolean(order >= 0);
  }
}

/** The result of an arithmetic operator over two numbers. */
function arithmetic(op: string, a: number, b: number): FormulaValue {
  switch (op) {
    case "+":
      return computed(a + b);
    case "-":
      return computed(a - b);
    case "*":
      return computed(a * b);
    default:
      // Division. A zero divisor is the error a spreadsheet is famous for,
      // and returning Infinity instead would be a number nobody can act on.
      return b === 0
        ? formulaError(FORMULA_ERRORS.divideByZero)
        : computed(a / b);
  }
}

/** Apply a binary operator to two already-evaluated values. */
function applyBinary(
  op: string,
  left: FormulaValue,
  right: FormulaValue
): FormulaValue {
  const error = firstError([left, right]);
  if (error) return error;
  if (op === "&") return formulaText(textOf(left) + textOf(right));
  if (isComparison(op)) return compareResult(op, compare(left, right));

  const a = asNumber(left);
  if (a.kind !== "number") return a;
  const b = asNumber(right);
  if (b.kind !== "number") return b;
  return arithmetic(op, a.value, b.value);
}

/**
 * Evaluate a parsed formula against one row.
 *
 * Never throws. Every failure is one of {@link FORMULA_ERRORS}, and an error
 * anywhere in an expression comes out of it rather than being counted as
 * zero.
 *
 * @param node - The parsed formula.
 * @param scope - Reads a column's value; `undefined` for a column that is not
 *   there, which becomes `#NAME?`.
 * @returns The value for the cell.
 *
 * @public
 */
export function evaluateFormula(
  node: FormulaNode,
  scope: FormulaScope
): FormulaValue {
  switch (node.kind) {
    case "number":
      return formulaNumber(node.value);
    case "string":
      return formulaText(node.value);
    case "ref":
      return scope(node.key) ?? formulaError(FORMULA_ERRORS.name);
    case "unary":
      return numeric(evaluateFormula(node.operand, scope), (n) => -n);
    case "binary":
      return applyBinary(
        node.op,
        evaluateFormula(node.left, scope),
        evaluateFormula(node.right, scope)
      );
    case "call": {
      const fn = FUNCTIONS[node.name.toUpperCase()];
      if (!fn) return formulaError(FORMULA_ERRORS.name);
      return fn(node.args.map((a) => evaluateFormula(a, scope)));
    }
  }
}

/**
 * The function names the engine knows — for a formula bar's autocomplete.
 *
 * @public
 */
export const FORMULA_FUNCTIONS: readonly string[] =
  /* @__PURE__ */ Object.keys(FUNCTIONS);

/**
 * How a value sorts, for a formula column's `sortValue`.
 *
 * Each kind sorts as what it is: a number numerically, text as text, a boolean
 * with FALSE before TRUE. A key is not the number a value could be coerced to —
 * coercing text to a number gives every row in an `=UPPER(name)` column the
 * same key, and a column where every key is equal is a column whose header
 * does nothing when it is clicked.
 *
 * A blank and an error have no place in an ordering, so both come back as
 * `null`: the table's comparator groups those at the END in either direction,
 * which is where a spreadsheet leaves an error too. Ties among them keep the
 * order the rows already had, so the grouping is deterministic rather than
 * merely consistent-looking.
 *
 * @param value - The evaluated value.
 * @returns The key the table's comparator orders by.
 *
 * @public
 */
export function formulaSortValue(value: FormulaValue): SortableValue {
  switch (value.kind) {
    case "number":
      return value.value;
    case "text":
      return value.value;
    case "boolean":
      return value.value;
    case "blank":
    case "error":
      return null;
  }
}
