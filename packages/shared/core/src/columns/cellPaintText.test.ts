import { describe, expect, it } from "vitest";

import { cellPaintText, numberCellText } from "./resolveColumns";

const MARK = "‎";

describe("painted cell text", () => {
  it("opens a negative number with a left-to-right mark, and leaves the rest", () => {
    expect(numberCellText(-1)).toBe(`${MARK}-1`);
    expect(numberCellText(-1250.5)).toBe(`${MARK}-1250.5`);
    expect(numberCellText(-3n)).toBe(`${MARK}-3`);
    expect(numberCellText(0)).toBe("0");
    expect(numberCellText(-0)).toBe("0");
    expect(numberCellText(42)).toBe("42");
  });

  it("paints numbers through the mark and everything else as a column path", () => {
    expect(cellPaintText(-2)).toBe(`${MARK}-2`);
    expect(cellPaintText(7n)).toBe("7");
    expect(cellPaintText("-x")).toBe("-x");
    expect(cellPaintText(true)).toBe("true");
    expect(cellPaintText({ a: 1 })).toBeNull();
  });
});
