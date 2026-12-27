/** What a pasted or filled cell stores, for each kind of editor. */
import { describe, expect, it } from "vitest";

import { type CellEditor, parseCellText } from "./cellEditing";

const TEAMS = [
  { value: "core", label: "Core" },
  { value: "web", label: "Web" },
  { value: "rd", label: "Research, Design" },
];
const select: CellEditor = { type: "select", options: TEAMS };
const multi: CellEditor = { type: "multi-select", options: TEAMS };

/** The stored value, or "refused" when the cell keeps what it holds. */
function stored(editor: CellEditor, text: string): unknown {
  const parsed = parseCellText({ key: "k", editable: true, editor }, text, {});
  return parsed === undefined ? "refused" : parsed.value;
}

describe("parseCellText", () => {
  it.each([
    ["a choice by its label", select, "Web", "web"],
    ["a choice by its value", select, "web", "web"],
    ["a choice nobody offers", select, "Sales", "refused"],
    ["several choices by label", multi, "Core, Web", ["core", "web"]],
    ["one unknown among several", multi, "Core, Sales", "refused"],
    ["one choice with a comma in it", multi, "Research, Design", ["rd"]],
    ["a spreadsheet's TRUE", "boolean", "TRUE", true],
    ["a word that is no boolean", "boolean", "yes", "refused"],
    ["a number", "number", " 12.5 ", 12.5],
    ["a number with a unit", "number", "12 kg", "refused"],
    ["thousands and a decimal point", "number", "1,234.5", 1234.5],
    ["thousands and a decimal comma", "number", "-1.234,5", -1234.5],
    ["several groups", "number", "1,234,567", 1234567],
    ["groups set apart by a space", "number", "1\u202f234", 1234],
    ["groups set apart by an apostrophe", "number", "12\u2019345.6", 12345.6],
    ["a decimal comma", "number", "12,5", 12.5],
    ["a fraction below one", "number", "0,125", 0.125],
    [
      "Arabic digits",
      "number",
      "\u0661\u066c\u0662\u0663\u0664\u066b\u0665",
      1234.5,
    ],
    ["a typographic minus", "number", "\u22127", -7],
    ["a comma that may group or divide", "number", "1,234", "refused"],
    ["two numbers in one cell", "number", "12 5", "refused"],
    ["one separator in two roles", "number", "1,234,5", "refused"],
    ["a percentage", "number", "45%", "refused"],
    ["a day", "date", "2026-03-15", "2026-03-15"],
    [
      "a day with a time, into a date",
      "date",
      "2026-03-15 09:30",
      "2026-03-15",
    ],
    ["a day no calendar has", "date", "2026-02-31", "refused"],
    [
      "a day, into a date and time",
      "datetime",
      "2026-03-15",
      "2026-03-15T00:00",
    ],
    ["a time with seconds", "time", "09:30:15", "09:30"],
    ["an hour no clock has", "time", "25:00", "refused"],
  ] as const)("reads %s", (_name, editor, text, value) => {
    expect(stored(editor, text)).toEqual(value);
  });

  it.each([
    ["text", "", ""],
    ["number", "", null],
    ["select", "", ""],
    ["multi-select", "", []],
  ] as const)("empties a %s cell with empty text", (kind, text, value) => {
    const editors = {
      text: "text",
      number: "number",
      select,
      "multi-select": multi,
    } as const;
    expect(stored(editors[kind], text)).toEqual(value);
  });
});
