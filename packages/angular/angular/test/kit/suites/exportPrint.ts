import {
  type AdaptTableFeature,
  type ColumnDef,
  type ExportCsvOptions,
} from "@adapttable/angular";
import { type ExportTable } from "@adapttable/angular/adapter";
import { buildFormulaColumns } from "@adapttable/angular/formula";
import { type ExportPayload } from "@adapttable/core";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { pdfWriter } from "@adapttable/core/pdf";
import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import {
  drawnText,
  latinTestFont,
} from "../../../../../shared/core/src/export/testPdf";
import { type AngularKitUnderTest, isChecked } from "../kit";

/**
 * The shared `exportPrint.test.ts` suite: behaviour every Angular kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function exportPrintTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const {
    bulkActions,
    cellNavigation,
    columnMenu,
    exportCsv,
    exportPdf,
    exportXlsx,
    grouping,
    tree,
  } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    /**
     * The export progress surface and the print button, through the toolbar slot.
     */

    interface ExportCity {
      id: string;
      name: string;
      country: string;
      parentId?: string;
    }
    const EXPORT_CITIES: ExportCity[] = [
      { id: "1", name: "Dubai", country: "UAE" },
      { id: "2", name: "Amman", country: "Jordan" },
      { id: "3", name: "Cairo", country: "Egypt" },
      { id: "4", name: "Doha", country: "Qatar" },
    ];
    const EXPORT_COLUMNS: ColumnDef<ExportCity>[] = [
      { key: "name", header: "Name", accessor: (row) => row.name },
      { key: "country", header: "Country", accessor: (row) => row.country },
    ];

    @Component({
      imports: [AdaptDataTable],
      template: `<adapt-data-table
        [data]="rows()"
        [columns]="columnsOf()"
        [rowKey]="rowKey"
        [features]="features()"
        [defaults]="{ limit: 2, page: page() }"
        [defaultColumnLayout]="{ hidden: hidden() }"
        [summaryRow]="summary()"
        [urlSync]="false"
        [forceMobile]="mobile()"
      />`,
    })
    class ExportTableHost {
      readonly mobile = input(false);
      readonly rows = input<readonly ExportCity[]>(EXPORT_CITIES);
      readonly features = input<readonly AdaptTableFeature[]>([]);
      readonly hidden = input<readonly string[]>([]);
      readonly page = input(1);
      readonly summary = input<
        | ((
            rows: readonly ExportCity[]
          ) => Partial<Record<string, string | number>>)
        | undefined
      >();
      readonly columnsOf = input(EXPORT_COLUMNS);
      readonly rowKey = (row: ExportCity) => row.id;
    }
    // The phone-only column comes first, so a rectangle read against the wrong
    // list is off by one.
    const DEVICE_COLUMNS: ColumnDef<ExportCity>[] = [
      {
        key: "id",
        header: "Code",
        accessor: (row) => row.id,
        hideOnDesktop: true,
      },
      EXPORT_COLUMNS[0]!,
      { ...EXPORT_COLUMNS[1]!, hideOnMobile: true },
    ];

    async function mountExport(
      options: ExportCsvOptions<ExportCity>,
      extra: readonly AdaptTableFeature[] = [],
      inputs: {
        rows?: readonly ExportCity[];
        hidden?: readonly string[];
        columnsOf?: ColumnDef<ExportCity>[];
        mobile?: boolean;
        page?: number;
        summary?: (
          rows: readonly ExportCity[]
        ) => Partial<Record<string, string | number>>;
      } = {}
    ) {
      const tables: ExportTable[] = [];
      const fixture = TestBed.createComponent(ExportTableHost);
      fixture.componentRef.setInput("features", [
        ...extra,
        exportCsv<ExportCity>({
          ...options,
          writer: {
            extension: "csv",
            build: ({ table }) => {
              tables.push(table);
              return {
                text: "export",
                parts: ["export"],
                mimeType: "text/plain",
              };
            },
          },
        }),
      ]);
      for (const [key, value] of Object.entries(inputs))
        fixture.componentRef.setInput(key, value);
      vi.stubGlobal("URL", {
        ...URL,
        createObjectURL: () => "blob:export",
        revokeObjectURL: () => undefined,
      });
      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
        () => undefined
      );
      document.body.append(fixture.nativeElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const element = fixture.nativeElement as HTMLElement;
      const one = <T extends HTMLElement>(name: string): T => {
        const found = element.querySelector<T>(kitSelector(name));
        expect(found, name).not.toBeNull();
        return found!;
      };
      return {
        fixture,
        element,
        tables,
        one,
        settle: () => fixture.whenStable(),
        download: async () => {
          one<HTMLButtonElement>("export-csv-button").click();
          await fixture.whenStable();
          await vi.waitFor(() => expect(tables).toHaveLength(1));
          return tables[0]!;
        },
      };
    }

    describe("a long export through the table", () => {
      it("says why it failed, runs it again and offers the file", async () => {
        const warn = vi
          .spyOn(console, "warn")
          .mockImplementation(() => undefined);
        const onExportAll = vi
          .fn<() => Promise<{ url: string }>>()
          .mockRejectedValueOnce(new Error("The report server is busy"))
          .mockResolvedValueOnce({ url: "https://example.test/cities.csv" });
        const { element, one, settle } = await mountExport({
          scope: "all",
          onExportAll,
        });
        const text = (name: string) =>
          element.querySelector(kitSelector(name))?.textContent ?? "";
        one<HTMLButtonElement>("export-csv-button").click();
        await vi.waitFor(async () => {
          await settle();
          expect(text("export-progress-message")).toContain(
            "The report server is busy"
          );
        });
        expect(warn).toHaveBeenCalled();
        one<HTMLButtonElement>("export-progress-retry").click();
        await vi.waitFor(async () => {
          await settle();
          expect(
            one<HTMLAnchorElement>("export-progress-download").getAttribute(
              "href"
            )
          ).toBe("https://example.test/cities.csv");
        });
        expect(text("export-progress-message")).not.toContain("busy");
        expect(onExportAll).toHaveBeenCalledTimes(2);
      });
    });

    describe("the table export context", () => {
      it("includes hidden columns in an explicitly all-column file", async () => {
        const mounted = await mountExport({ columns: "all" }, [columnMenu()], {
          hidden: ["country"],
        });
        expect(
          [...mounted.element.querySelectorAll(kitSelector("header-cell"))].map(
            (node) => node.getAttribute("data-column-key")
          )
        ).toEqual(["name"]);
        const table = await mounted.download();
        expect(table.headers).toEqual(["Name", "Country"]);
        expect(table.rows).toEqual([
          ["Dubai", "UAE"],
          ["Amman", "Jordan"],
        ]);
      });

      it.each([true, false])(
        "writes the columns one layout hides, on a phone: %s",
        async (mobile) => {
          const mounted = await mountExport({}, [], {
            columnsOf: DEVICE_COLUMNS,
            mobile,
          });
          const table = await mounted.download();
          expect(table.headers).toEqual(["Code", "Name", "Country"]);
          expect(table.rows[0]).toEqual(["1", "Dubai", "UAE"]);
        }
      );

      it("reads a range against the columns on screen", async () => {
        const mounted = await mountExport(
          { scope: "range" },
          [cellNavigation()],
          { columnsOf: DEVICE_COLUMNS }
        );
        const first = mounted.one<HTMLElement>("cell");
        first.focus();
        await mounted.settle();
        first.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "ArrowDown",
            shiftKey: true,
            bubbles: true,
          })
        );
        await mounted.settle();
        const table = await mounted.download();
        expect(table.headers).toEqual(["Name"]);
        expect(table.rows).toEqual([["Dubai"], ["Amman"]]);
      });

      it("exports a keyboard range from a nonzero page", async () => {
        const mounted = await mountExport(
          { scope: "range" },
          [cellNavigation()],
          {
            page: 2,
          }
        );
        const first = mounted.one<HTMLElement>("cell");
        first.focus();
        await mounted.settle();
        first.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "ArrowDown",
            shiftKey: true,
            bubbles: true,
          })
        );
        await mounted.settle();
        const table = await mounted.download();
        expect(table.headers).toEqual(["Name"]);
        expect(table.rows).toEqual([["Cairo"], ["Doha"]]);
      });

      it("carries group rows and the scoped summary into the writer", async () => {
        const mounted = await mountExport({}, [grouping("country")], {
          rows: EXPORT_CITIES.slice(0, 2).map((row) => ({
            ...row,
            country: "UAE",
          })),
          summary: (rows) => ({ name: "Total", country: rows.length }),
        });
        const table = await mounted.download();
        expect(table.rows).toEqual([
          ["", "UAE"],
          ["Dubai", "UAE"],
          ["Amman", "UAE"],
          ["Total", 2],
        ]);
        expect(table.rowMeta?.map((row) => row.role)).toEqual([
          "group",
          "data",
          "data",
          "aggregate",
        ]);
      });

      it("exports collapsed descendants and hierarchy levels for the full tree", async () => {
        const mounted = await mountExport(
          { scope: "all" },
          [
            tree<ExportCity>({
              getParentId: (row) => row.parentId,
              expandedIds: [],
            }),
          ],
          {
            rows: [EXPORT_CITIES[0]!, { ...EXPORT_CITIES[1]!, parentId: "1" }],
          }
        );
        expect(
          mounted.element.querySelectorAll(kitSelector("row"))
        ).toHaveLength(1);
        const table = await mounted.download();
        expect(table.rows).toEqual([
          ["Dubai", "UAE"],
          ["Amman", "Jordan"],
        ]);
        expect(table.rowMeta?.map((row) => row.level)).toEqual([0, 1]);
      });
    });

    /** Read the actual download; jsdom's Blob does not provide arrayBuffer(). */
    function readDownload(blob: Blob): Promise<ArrayBuffer> {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = () =>
          reject(
            reader.error ?? new Error("Could not read the export download")
          );
        reader.readAsArrayBuffer(blob);
      });
    }

    async function downloadBinary(
      format: "xlsx" | "pdf",
      columns: "visible" | "all"
    ): Promise<Uint8Array> {
      const blobs: Blob[] = [];
      const downloads: { filename: string; href: string }[] = [];
      vi.stubGlobal("URL", {
        ...URL,
        createObjectURL: (blob: Blob) => {
          blobs.push(blob);
          return "blob:export";
        },
        revokeObjectURL: () => undefined,
      });
      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
        function (this: HTMLAnchorElement) {
          downloads.push({ filename: this.download, href: this.href });
        }
      );
      const exportFeature =
        format === "xlsx" ? exportXlsx<ExportCity> : exportPdf<ExportCity>;
      const filename = `selected-cities.${format}`;
      const fixture = TestBed.createComponent(ExportTableHost);
      fixture.componentRef.setInput("hidden", ["country"]);
      fixture.componentRef.setInput("features", [
        columnMenu(),
        bulkActions([
          { key: "inspect", label: "Inspect", onClick: () => undefined },
        ]),
        exportFeature({ scope: "selected", columns, filename }),
      ]);
      document.body.append(fixture.nativeElement);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      const element = fixture.nativeElement as HTMLElement;
      expect(
        [...element.querySelectorAll(kitSelector("header-cell"))].map((node) =>
          node.getAttribute("data-column-key")
        )
      ).toEqual(["name"]);
      const box = element.querySelector<HTMLElement>(
        `[data-row-id="2"] ${kitSelector("checkbox")}`
      );
      expect(box).not.toBeNull();
      expect(isChecked(box!)).toBe(false);
      box!.click();
      await fixture.whenStable();
      expect(isChecked(box!)).toBe(true);
      const button = element.querySelector<HTMLButtonElement>(
        kitSelector("export-csv-button")
      );
      expect(button).not.toBeNull();
      expect(button!.textContent?.trim()).toBe(
        `Export ${format.toUpperCase()}`
      );
      expect(downloads).toEqual([]);
      button!.click();
      await fixture.whenStable();
      await vi.waitFor(() =>
        expect(downloads).toEqual([{ filename, href: "blob:export" }])
      );
      expect(blobs).toHaveLength(1);
      const blob = blobs[0]!;
      expect(blob.type).toBe(
        format === "xlsx"
          ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          : "application/pdf"
      );
      await vi.waitFor(() =>
        expect(
          element.querySelector(kitSelector("export-announcer"))?.textContent
        ).toBe("Export complete\u2063")
      );
      return new Uint8Array(await readDownload(blob));
    }

    /** The entries of a ZIP, by name, inflated when they were deflated. */
    async function unzip(bytes: Uint8Array): Promise<Map<string, string>> {
      const int = (at: number, size: number) => {
        let value = 0;
        for (let i = size - 1; i >= 0; i--)
          value = value * 256 + bytes[at + i]!;
        return value;
      };
      const decoder = new TextDecoder();
      const files = new Map<string, string>();
      let at = 0;
      while (int(at, 4) === 0x04034b50) {
        const method = int(at + 8, 2);
        const size = int(at + 18, 4);
        const nameLength = int(at + 26, 2);
        const start = at + 30 + nameLength + int(at + 28, 2);
        const body = bytes.slice(start, start + size);
        const data =
          method === 8
            ? await new Response(
                new Response(body).body!.pipeThrough(
                  new DecompressionStream("deflate-raw")
                )
              ).arrayBuffer()
            : body;
        files.set(
          decoder.decode(bytes.slice(at + 30, at + 30 + nameLength)),
          decoder.decode(data)
        );
        at = start + size;
      }
      return files;
    }

    async function workbookRows(
      bytes: Uint8Array
    ): Promise<(string | null)[][]> {
      expect([...bytes.slice(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04]);
      const files = await unzip(bytes);
      expect([...files.keys()]).toEqual(
        expect.arrayContaining([
          "[Content_Types].xml",
          "xl/workbook.xml",
          "xl/worksheets/sheet1.xml",
        ])
      );
      const document = new DOMParser().parseFromString(
        files.get("xl/worksheets/sheet1.xml")!,
        "text/xml"
      );
      expect(document.querySelector("parsererror")).toBeNull();
      return [...document.querySelectorAll("sheetData > row")].map((row) =>
        [...row.querySelectorAll("c")].map((cell) => cell.textContent)
      );
    }

    function pdfCells(bytes: Uint8Array): string[] {
      const text = new TextDecoder("latin1").decode(bytes);
      expect(text.startsWith("%PDF-1.4")).toBe(true);
      expect(text).toContain("/Type /Catalog");
      expect(text).toContain("/Title (selected-cities)");
      const trailer = /startxref\n(\d+)\n%%EOF\n$/.exec(text);
      expect(trailer).not.toBeNull();
      const xref = Number(trailer![1]);
      expect(text.slice(xref, xref + 4)).toBe("xref");
      // ActualText marks table cells, excluding the document title and page footer.
      return [
        ...text.matchAll(/\/ActualText <[^>]+> >> BDC\n\(([^)]*)\) Tj/g),
      ].map((match) => match[1]!);
    }

    describe.each(["xlsx", "pdf"] as const)("%s downloads", (format) => {
      it.each(["visible", "all"] as const)(
        "downloads checked rows with %s columns",
        async (columns) => {
          const bytes = await downloadBinary(format, columns);
          const expected =
            columns === "all"
              ? [
                  ["Name", "Country"],
                  ["Amman", "Jordan"],
                ]
              : [["Name"], ["Amman"]];
          if (format === "xlsx")
            expect(await workbookRows(bytes)).toEqual(expected);
          else expect(pdfCells(bytes)).toEqual(expected.flat());
        }
      );
    });

    afterEach(() => {
      document.body.replaceChildren();
      vi.unstubAllGlobals();
    });

    interface Member {
      id: string;
      age: number;
      active: boolean;
    }

    @Component({
      selector: "state-word",
      template: `{{ value() ? "on" : "off" }}`,
    })
    class StateWord {
      readonly value = input<unknown>();
    }

    @Component({
      imports: [AdaptDataTable],
      template: `<adapt-data-table
        [data]="rows"
        [columns]="columns"
        [rowKey]="rowKey"
        [features]="features"
        [urlSync]="false"
        [forceMobile]="false"
      />`,
    })
    class TypedHost {
      readonly tables: ExportTable[] = [];
      readonly rows: Member[] = [
        { id: "1", age: 36, active: true },
        { id: "2", age: 45, active: false },
      ];
      readonly columns: ColumnDef<Member>[] = [
        { key: "age" },
        { key: "active", cell: StateWord },
      ];
      readonly rowKey = (row: Member) => row.id;
      readonly features = [
        exportCsv<Member>({
          writer: {
            extension: "csv",
            build: ({ table }) => {
              this.tables.push(table);
              return {
                text: "export",
                parts: ["export"],
                mimeType: "text/plain",
              };
            },
          },
        }),
      ];
    }

    it("gives the file and a cell component the value of a key column", async () => {
      vi.stubGlobal("URL", {
        ...URL,
        createObjectURL: () => "blob:export",
        revokeObjectURL: () => undefined,
      });
      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
        () => undefined
      );
      const fixture = TestBed.createComponent(TypedHost);
      const element = fixture.nativeElement as HTMLElement;
      document.body.append(element);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      expect(
        [...element.querySelectorAll(kitSelector("cell"))].map((cell) =>
          cell.textContent?.trim()
        )
      ).toEqual(["36", "on", "45", "off"]);
      element
        .querySelector<HTMLButtonElement>(kitSelector("export-csv-button"))!
        .click();
      const { tables } = fixture.componentInstance;
      await vi.waitFor(() => expect(tables).toHaveLength(1));
      expect(tables[0]!.rows).toEqual([
        [36, true],
        [45, false],
      ]);
    });

    interface Priced {
      id: string;
      name: string;
      price: number;
    }

    @Component({
      imports: [AdaptDataTable],
      template: `<adapt-data-table
        [data]="rows"
        [columns]="columns"
        [rowKey]="rowKey"
        [features]="features"
        [urlSync]="false"
        [forceMobile]="false"
      />`,
    })
    class RtlPdfHost {
      readonly files: ExportPayload[] = [];
      readonly rows: Priced[] = [{ id: "1", name: "Person 3", price: 505.25 }];
      readonly columns: ColumnDef<Priced>[] = [
        { key: "name" },
        ...buildFormulaColumns<Priced>([
          { key: "unitTotal", formula: "=price * 2" },
        ]).columns,
      ];
      readonly rowKey = (row: Priced) => row.id;
      readonly features = [
        exportCsv<Priced>({
          writer: pdfWriter({ font: latinTestFont(), direction: "rtl" }),
          onAfterExport: ({ file }) => {
            this.files.push(file);
          },
        }),
      ];
    }

    it("names a formula column in words and writes numbers forwards in a right-to-left PDF", async () => {
      vi.stubGlobal("URL", {
        ...URL,
        createObjectURL: () => "blob:rtl",
        revokeObjectURL: () => undefined,
      });
      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
        () => undefined
      );
      const fixture = TestBed.createComponent(RtlPdfHost);
      const element = fixture.nativeElement as HTMLElement;
      document.body.append(element);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      expect(element.querySelector("thead")?.textContent).toContain(
        "Unit Total"
      );
      element
        .querySelector<HTMLButtonElement>(kitSelector("export-csv-button"))!
        .click();
      const { files } = fixture.componentInstance;
      await vi.waitFor(() => expect(files).toHaveLength(1));
      for (const text of ["Unit Total", "Person 3", "1010.5"])
        expect(drawnText(files[0]!.parts[0], text)).toBe(text);
    });
  });
}
