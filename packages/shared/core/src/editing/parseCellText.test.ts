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
