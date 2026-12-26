/**
 * A date as text, in named time zones. These specs switch `process.env.TZ`,
 * which only takes effect in a forked worker, so they run in core's
 * `timezones` project.
 *
 * The rule under test is the one `dateRange` filtering, cell editing and the
 * XLSX writer already follow: a `Date` at local midnight is that local day, a
 * `Date` at UTC midnight (and not local midnight) is that UTC day, and
 * anything with a clock reads in local wall-clock time. East of UTC a local
 * midnight is still the previous day in UTC; west of UTC an evening is
 * already the next day — so both directions are checked.
 */
import { afterEach, describe, expect, it } from "vitest";

import { columnText } from "../columns/columnText";
import type { ColumnMetadata } from "../contracts/columns";
import { readEditableCellValue } from "../editing/cellEditing";
import { findMatches } from "../find/findMatches";
import { matrixToCsv } from "./csv";
import { exportCellText } from "./printText";
import { buildTableXlsx } from "./tableXlsx";

const ORIGINAL_TZ = process.env.TZ;

afterEach(() => {
  process.env.TZ = ORIGINAL_TZ;
});

interface Row {
  when: Date;
}

const WHEN: ColumnMetadata<Row> = {
  key: "when",
  header: "When",
  exportValue: (row) => row.when,
};

/** The Excel serial written for the one date cell. */
function xlsxSerial(when: Date): number {
  const sheet = new TextDecoder().decode(
    buildTableXlsx({ rows: [{ when }], columns: [WHEN] })
  );
  const value = /<c r="A2"[^>]*><v>([^<]+)<\/v>/.exec(sheet)?.[1];
  return Number(value);
}

const ZONES = ["Asia/Dubai", "America/Los_Angeles"] as const;

/**
 * Each value is built inside the zone, so "local" means that zone. The
 * expected text and serial are worked out by hand: 2026-03-15 is Excel day
 * 46096 (2026-01-15 is 46037), and a clock adds its fraction of a day.
 */
const CASES = [
  {
    name: "a local midnight is that local day",
    make: () => new Date(2026, 2, 15),
    day: "2026-03-15",
    print: "2026-03-15",
    serial: 46096,
  },
  {
    name: "a UTC midnight stays that UTC day",
    make: () => new Date(Date.UTC(2026, 2, 15)),
    day: "2026-03-15",
    print: "2026-03-15",
    serial: 46096,
  },
  {
    name: "an early-morning time keeps its local day",
    make: () => new Date(2026, 2, 15, 2, 30),
    day: "2026-03-15",
    print: "2026-03-15 02:30",
    serial: 46096 + 2.5 / 24,
  },
  {
    name: "an evening time keeps its local day",
    make: () => new Date(2026, 2, 15, 20, 0),
    day: "2026-03-15",
    print: "2026-03-15 20:00",
    serial: 46096 + 20 / 24,
  },
] as const;

describe.each(ZONES)("a date as text in %s", (zone) => {
  it.each(CASES)("$name", ({ make, day, print, serial }) => {
    process.env.TZ = zone;
    const when = make();

    expect(matrixToCsv({ headers: ["When"], rows: [[when]] })).toBe(
      `When\r\n${print}`
    );
    expect(columnText(WHEN, { when })).toBe(day);
    expect(
      readEditableCellValue(
        { when },
        { key: "when", editable: true, editor: "date" }
      )
    ).toBe(day);
    expect(
      findMatches({ query: day, rows: [{ when }], columns: [WHEN] })
    ).toHaveLength(1);
    expect(exportCellText(when)).toBe(print);
    expect(xlsxSerial(when)).toBeCloseTo(serial, 6);
  });
});

it.each(ZONES)("a clock editor opens on the local time in %s", (zone) => {
  process.env.TZ = zone;
  // The start of a UTC day is a moment like any other to a column with a clock.
  const when = new Date(Date.UTC(2026, 2, 15));
  const pad = (n: number) => String(n).padStart(2, "0");
  const time = `${pad(when.getHours())}:${pad(when.getMinutes())}`;
  const day = `2026-03-${pad(when.getDate())}`;
  const seed = (editor: "datetime" | "time") =>
    readEditableCellValue({ when }, { key: "when", editable: true, editor });

  expect(seed("datetime")).toBe(`${day}T${time}`);
  expect(seed("time")).toBe(time);
});
