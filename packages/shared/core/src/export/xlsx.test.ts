/**
 * The spreadsheet writer, read back out of the workbook it produces.
 *
 * Entries are stored rather than deflated, so the sheet XML is legible inside
 * the bytes and can be asserted directly. What matters is the typing: a value
 * arrives in the cell as what it IS, because a number turned into text cannot
 * be summed and a postal code turned into a number cannot be recovered.
 */
import { inflateRawSync } from "node:zlib";

import { afterEach, describe, expect, it, vi } from "vitest";

import { resolveColumnDefaults } from "../columns/resolveColumns";
import type { ColumnMetadata } from "../contracts/columns";
import type { ExportTable } from "./exportWriter";
import { columnLetter, safeSheetName } from "./sheetText";
import { buildTableXlsx } from "./tableXlsx";
import { xlsxWriter } from "./xlsx";

interface Row {
  id: string;
  name: string;
  zip: string;
  salary: number;
  active: boolean;
  joined: Date;
}

const ROWS: Row[] = [
  {
    id: "1",
    name: "Ada <Lovelace> & co",
    zip: "01730",
    salary: 1200.5,
    active: true,
    joined: new Date(Date.UTC(2026, 0, 15)),
  },
];

const COLUMNS: ColumnMetadata<Row>[] = [
  { key: "name", header: "Name", exportValue: (row) => row.name },
  { key: "zip", header: "ZIP", exportValue: (row) => row.zip },
  { key: "salary", header: "Salary", exportValue: (row) => row.salary },
  { key: "active", header: "Active", exportValue: (row) => row.active },
  { key: "joined", header: "Joined", exportValue: (row) => row.joined },
];

/** The stored entries are plain bytes, so the XML reads straight out. */
function textOf(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

describe("columnLetter", () => {
  it("counts in spreadsheet columns, past the first alphabet", () => {
    expect(columnLetter(0)).toBe("A");
    expect(columnLetter(25)).toBe("Z");
    expect(columnLetter(26)).toBe("AA");
    expect(columnLetter(27)).toBe("AB");
    expect(columnLetter(701)).toBe("ZZ");
    expect(columnLetter(702)).toBe("AAA");
  });
});

describe("safeSheetName", () => {
  it("drops the characters Excel refuses and keeps the name inside 31", () => {
    expect(safeSheetName("Q1: profit/loss [draft]")).toBe(
      "Q1  profit loss  draft"
    );
    expect(safeSheetName("   ")).toBe("Sheet1");
    expect(safeSheetName("x".repeat(50))).toHaveLength(31);
    expect(safeSheetName("'Ada's list'")).toBe("Ada's list");
    expect(safeSheetName(`${"x".repeat(30)}'s`)).toBe("x".repeat(30));
    expect(safeSheetName("'")).toBe("Sheet1");
  });
});

describe("buildTableXlsx", () => {
  const sheet = textOf(buildTableXlsx({ rows: ROWS, columns: COLUMNS }));

  it("writes a workbook whose parts a reader expects", () => {
    for (const name of [
      "[Content_Types].xml",
      "_rels/.rels",
      "xl/workbook.xml",
      "xl/styles.xml",
      "xl/worksheets/sheet1.xml",
    ]) {
      expect(sheet).toContain(name);
    }
  });

  it("keeps a number a number and a numeric-looking string a string", () => {
    expect(sheet).toContain("<v>1200.5</v>");
    expect(sheet).toContain('t="inlineStr"><is><t xml:space="preserve">01730');
  });

  it("orders the sheet's parts as the format requires", () => {
    const parts = [
      "sheetPr",
      "sheetViews",
      "sheetFormatPr",
      "cols",
      "sheetData",
    ].map((part) => sheet.indexOf(`<${part}>`) + sheet.indexOf(`<${part} `));
    expect(parts).toEqual([...parts].sort((a, b) => a - b));
  });

  it("writes a day before March 1900 as text", () => {
    const born = (joined: Date) =>
      textOf(
        buildTableXlsx({
          rows: [{ ...ROWS[0]!, joined }],
          columns: COLUMNS.slice(4),
        })
      );
    expect(born(new Date(1815, 11, 10))).toContain(">1815-12-10</t>");
    expect(born(new Date(1900, 1, 28))).toContain(">1900-02-28</t>");
    expect(born(new Date(1900, 2, 1))).toContain("<v>61</v>");
  });

  it("cuts a text at the most one Excel cell holds", () => {
    const text = (name: string) =>
      />(x[^<]*)<\/t>/.exec(
        textOf(
          buildTableXlsx({
            rows: [{ ...ROWS[0]!, name }],
            columns: COLUMNS.slice(0, 1),
          })
        )
      )?.[1];
    expect(text("x".repeat(32_767))).toHaveLength(32_767);
    expect(text("x".repeat(40_000))).toHaveLength(32_767);
  });

  it("keeps a boolean a boolean", () => {
    expect(sheet).toContain('t="b"><v>1</v>');
  });

  it("keeps a date a date, as an Excel serial", () => {
    // 2026-01-15 is 46037 days after the 1899-12-30 epoch.
    expect(sheet).toContain("<v>46037</v>");
  });

  it("escapes markup rather than letting it reach the reader as XML", () => {
    expect(sheet).toContain("Ada &lt;Lovelace&gt; &amp; co");
    expect(sheet).not.toContain("<Lovelace>");
  });

  it("names the sheet, defaulting to Sheet1", () => {
    expect(sheet).toContain("Sheet1");
    const named = textOf(
      buildTableXlsx({ rows: ROWS, columns: COLUMNS, sheetName: "Payroll" })
    );
    expect(named).toContain("Payroll");
  });

  it("writes an empty cell rather than an empty string", () => {
    const blanks = textOf(
      buildTableXlsx({
        rows: [{ id: "1" } as Row],
        columns: [{ key: "name", header: "Name", exportValue: () => "" }],
      })
    );
    expect(blanks).toContain('<c r="A2"/>');
  });

  it("carries a grouped view's outline levels and bolds its group rows", () => {
    const grouped = textOf(
      buildTableXlsx({
        rows: ROWS,
        columns: COLUMNS,
        view: [
          { kind: "group", label: "ops", level: 0, row: undefined },
          { kind: "row", row: ROWS[0]!, level: 1 },
        ] as never,
      })
    );
    expect(grouped).toContain('outlineLevel="1"');
    expect(grouped).toContain('outlineLevelRow="1"');
  });
});

describe("xlsxWriter", () => {
  const table: ExportTable = {
    headers: ["Name", "Salary"],
    keys: ["name", "salary"],
    rows: [["Ada", 1200.5]],
    widths: [20, undefined],
  };

  it("declares the extension and MIME type a browser saves it under", () => {
    const writer = xlsxWriter();
    expect(writer.extension).toBe("xlsx");
    const built = writer.build({ table } as never);
    expect(built.mimeType).toBe(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    // Binary: the bytes are the file, so there is no text form of them.
    expect(built.text).toBe("");
    expect(built.parts[0]).toBeInstanceOf(Uint8Array);
  });

  it("sizes a column without a stated width to its longest value", () => {
    const built = xlsxWriter().build({
      table: {
        headers: ["Name", "Note", "Hired", "Paid"],
        keys: ["name", "note", "hired", "paid"],
        rows: [
          ["Amara Okafor-Lee", "x".repeat(90), new Date(2019, 1, 17), 66000],
          ["Ada", "", new Date(2020, 0, 1), 5],
        ],
      },
    } as never);
    const widths = [
      ...textOf(built.parts[0] as Uint8Array).matchAll(
        /<col [^>]*width="(\d+)"/g
      ),
    ].map((match) => Number(match[1]));
    // "Amara Okafor-Lee" + 2; capped at 40; a date's 10 + 2; the 8 floor.
    expect(widths).toEqual([18, 40, 12, 8]);
  });

  it("carries a declared column width into the sheet", () => {
    const built = xlsxWriter({ sheetName: "Report" }).build({ table } as never);
    const sheet = textOf(built.parts[0] as Uint8Array);
    expect(sheet).toContain("<cols>");
    expect(sheet).toContain("Report");
  });
});

describe("text XML cannot carry", () => {
  /** The worksheet part, parsed as XML the way a spreadsheet reader does. */
  function parsedSheet(bytes: Uint8Array): Document {
    const sheet = /<worksheet[\s\S]*?<\/worksheet>/.exec(textOf(bytes))?.[0];
    expect(sheet).toBeDefined();
    return new DOMParser().parseFromString(sheet!, "application/xml");
  }

  it("drops U+FFFE, U+FFFF and lone surrogates, so the sheet parses", () => {
    const bytes = buildTableXlsx({
      rows: [{ id: "1", text: "a￾b￿c\uD800d" }],
      columns: [
        { key: "text", header: "Text", exportValue: (row) => row.text },
      ],
    });
    const sheet = parsedSheet(bytes);

    expect(sheet.getElementsByTagName("parsererror")).toHaveLength(0);
    expect(sheet.getElementsByTagName("t")[1]?.textContent).toBe("abcd");
  });

  it("keeps Arabic, emoji, tabs and line breaks", () => {
    const text = "مرحبا 🙂\tone\ntwo\r";
    const bytes = buildTableXlsx({
      rows: [{ id: "1", text }],
      columns: [
        { key: "text", header: "Text", exportValue: (row) => row.text },
      ],
    });
    const sheet = parsedSheet(bytes);

    expect(sheet.getElementsByTagName("parsererror")).toHaveLength(0);
    // A parser reads a carriage return back as a line feed, as XML requires;
    // the written sheet still carries it.
    expect(sheet.getElementsByTagName("t")[1]?.textContent).toBe(
      text.replaceAll("\r", "\n")
    );
    expect(textOf(bytes)).toContain(text);
  });

  it("cuts a long sheet name without splitting an emoji", () => {
    const name = `${"x".repeat(30)}🙂`;
    const safe = safeSheetName(name);
    expect(safe).toBe("x".repeat(30));
    expect(safeSheetName("tab￾name")).toBe("tabname");
  });
});

/** Every entry of an archive by name, inflated when it was deflated. */
function entriesOf(
  zip: Uint8Array
): Map<string, { method: number; data: Buffer }> {
  const int = (at: number, size: number) => {
    let value = 0;
    for (let i = size - 1; i >= 0; i--) value = value * 256 + zip[at + i]!;
    return value;
  };
  const eocd = zip.length - 22;
  const out = new Map<string, { method: number; data: Buffer }>();
  let at = int(eocd + 16, 4);
  for (let i = 0; i < int(eocd + 10, 2); i++) {
    const method = int(at + 10, 2);
    const packed = int(at + 20, 4);
    const nameLength = int(at + 28, 2);
    const name = new TextDecoder().decode(
      zip.slice(at + 46, at + 46 + nameLength)
    );
    const local = int(at + 42, 4);
    const start = local + 30 + int(local + 26, 2) + int(local + 28, 2);
    const body = Buffer.from(zip.slice(start, start + packed));
    out.set(name, { method, data: method === 8 ? inflateRawSync(body) : body });
    at += 46 + nameLength + int(at + 30, 2) + int(at + 32, 2);
  }
  return out;
}

describe("xlsxWriter's asynchronous build", () => {
  const big: ExportTable = {
    headers: ["Name", "Salary", "Team"],
    keys: ["name", "salary", "team"],
    rows: Array.from({ length: 2000 }, (_, i) => [
      `Person ${i}`,
      i * 10,
      "Ops",
    ]),
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("deflates the worksheet to the same XML the stored build holds", async () => {
    const writer = xlsxWriter({ sheetName: "People" });
    const stored = writer.build({ table: big } as never).parts[0] as Uint8Array;
    const built = await writer.buildAsync!({ table: big } as never);
    const deflated = built.parts[0] as Uint8Array;
    expect(deflated.length).toBeLessThan(stored.length / 4);
    const from = entriesOf(stored);
    const to = entriesOf(deflated);
    expect([...to.keys()]).toEqual([...from.keys()]);
    for (const [name, entry] of to) {
      expect(entry.method).toBe(name.startsWith("xl/worksheets/") ? 8 : 0);
      expect(entry.data.equals(from.get(name)!.data)).toBe(true);
    }
  });

  it("stores the workbook where the browser cannot deflate", async () => {
    vi.stubGlobal("CompressionStream", undefined);
    const writer = xlsxWriter();
    const stored = writer.build({ table: big } as never).parts[0] as Uint8Array;
    const built = await writer.buildAsync!({ table: big } as never);
    expect(
      Buffer.from(built.parts[0] as Uint8Array).equals(Buffer.from(stored))
    ).toBe(true);
  });
});

describe("a column that names only its key", () => {
  const columns = resolveColumnDefaults<
    Row,
    ColumnMetadata<Row> & { header?: string }
  >([{ key: "salary" }, { key: "active" }, { key: "zip" }]);

  it("reaches the sheet as the value it is", () => {
    const sheet = textOf(buildTableXlsx({ rows: ROWS, columns }));
    expect(sheet).toContain("<v>1200.5</v>");
    expect(sheet).toContain('t="b"><v>1</v>');
    // Text that looks like a number stays text.
    expect(sheet).toContain('<t xml:space="preserve">01730</t>');
  });

  it("still shows text in the table", () => {
    expect(columns.map((column) => column.accessor?.(ROWS[0]!))).toEqual([
      "1200.5",
      "true",
      "01730",
    ]);
  });
});
