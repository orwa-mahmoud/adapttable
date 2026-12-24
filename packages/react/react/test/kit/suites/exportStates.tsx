import {
  type ExportPayload,
  type ExportTable,
  type ExportWriter,
} from "@adapttable/core/binding";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { csvWriter, deferredExportWriter } from "@adapttable/core/export";
import { pdfWriter } from "@adapttable/core/pdf";
import { type ColumnDef } from "@adapttable/react";
import { buildFormulaColumns } from "@adapttable/react/formula";
import { act, screen } from "@testing-library/react";
import { expect, vi } from "vitest";

import {
  drawnText,
  latinTestFont,
} from "../../../../../shared/core/src/export/testPdf";
import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `exportStates.test.tsx` suite: behaviour every React kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function exportStatesTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  return collectConformanceTests(({ describe, it }) => {
    /**
     * A host-handled export takes time, and a download says nothing when it lands.
     *
     * So the button shows THIS kit's own loading affordance rather than going
     * grey — a disabled control looks broken, a loading one looks busy — and the
     * outcome is announced, since the file arriving is otherwise invisible to a
     * screen reader.
     */
    interface Row {
      id: string;
      name: string;
    }
    const rows: Row[] = [{ id: "a", name: "Alice" }];
    const columns: ColumnDef<Row>[] = [
      { key: "name", header: "Name", accessor: (r) => r.name },
    ];

    /**
     * Runs a test whose export fails on purpose. The table warns with the real
     * error; the warning is caught and checked inside this test, so no log line
     * is still in flight when the test file ends.
     */
    async function expectExportWarning(
      reasons: readonly string[],
      run: () => Promise<void>
    ) {
      const warn = vi
        .spyOn(console, "warn")
        .mockImplementation(() => undefined);
      try {
        await run();
        await vi.waitFor(() => {
          const said = warn.mock.calls.map((call) =>
            call.map(String).join(" ")
          );
          for (const reason of reasons)
            expect(said).toContainEqual(expect.stringContaining(reason));
        });
      } finally {
        warn.mockRestore();
      }
    }

    function renderExport(request: () => Promise<void>) {
      return render(
        <DataTable
          data={rows}
          columns={columns}
          rowKey={(r) => r.id}
          urlSync={false}
          exportCsv={{ request }}
        />
      );
    }

    function renderLongExport(
      onExportAll: NonNullable<
        Extract<
          Parameters<typeof DataTable<Row>>[0]["exportCsv"],
          { onExportAll?: unknown }
        >["onExportAll"]
      >
    ) {
      return render(
        <DataTable
          data={rows}
          columns={columns}
          rowKey={(r) => r.id}
          urlSync={false}
          exportCsv={{ scope: "all", onExportAll }}
        />
      );
    }

    async function startExport() {
      await act(async () => {
        screen.getByRole("button", { name: "Export CSV" }).click();
        await Promise.resolve();
      });
    }

    function part(name: string): HTMLElement | null {
      return document.querySelector<HTMLElement>(
        `[data-adapttable-part="${name}"]`
      );
    }

    describe(`long export states (${kit.name})`, () => {
      it("shows a working bar before the host knows how far it is", async () => {
        renderLongExport(() => new Promise<void>(() => undefined));
        await startExport();
        expect(
          screen.getByRole("region", { name: "Preparing export" })
        ).toBeInTheDocument();
        expect(part("export-progress-bar")).not.toBeNull();
      });

      it("says why a long export failed and runs it again on retry", async () => {
        const run = vi.fn(() => Promise.reject(new Error("backend said no")));
        await expectExportWarning(["backend said no"], async () => {
          renderLongExport(run);
          await startExport();
          await vi.waitFor(() => {
            expect(part("export-progress-message")).toHaveTextContent(
              "backend said no"
            );
          });
          const retry = part("export-progress-retry");
          expect(retry).not.toBeNull();
          await act(async () => {
            retry!.click();
            await Promise.resolve();
          });
          expect(run).toHaveBeenCalledTimes(2);
        });
      });

      it("offers the finished file the host hands back", async () => {
        renderLongExport(() =>
          Promise.resolve({ url: "https://files.example.test/people.csv" })
        );
        await startExport();
        await vi.waitFor(() => {
          expect(part("export-progress-download")).not.toBeNull();
        });
        expect(part("export-progress-download")).toHaveAttribute(
          "href",
          "https://files.example.test/people.csv"
        );
        expect(part("export-progress-download")).toHaveTextContent(
          "Download export"
        );
      });
    });

    describe(`writers that load on demand (${kit.name})`, () => {
      function renderWith(
        writer: ExportWriter | ReturnType<typeof deferredExportWriter>
      ) {
        return render(
          <DataTable
            data={rows}
            columns={columns}
            rowKey={(r) => r.id}
            urlSync={false}
            exportCsv={{ writer }}
          />
        );
      }

      function downloads() {
        return vi
          .spyOn(HTMLAnchorElement.prototype, "click")
          .mockImplementation(() => undefined);
      }

      it("gives the file the value of a key column and shows it unchanged", async () => {
        const click = downloads();
        const tables: ExportTable[] = [];
        const { container } = render(
          <DataTable
            data={[
              { id: "1", age: 36, active: true },
              { id: "2", age: 45, active: false },
            ]}
            columns={[
              { key: "age" },
              { key: "active" },
              {
                key: "id",
                Cell: ({ row }: { row: { id: string } }) => <b>{row.id}</b>,
              },
            ]}
            rowKey={(r) => r.id}
            urlSync={false}
            exportCsv={{
              writer: {
                extension: "csv",
                build: (context) => {
                  tables.push(context.table);
                  return csvWriter.build(context);
                },
              },
            }}
          />
        );
        expect(
          [...container.querySelectorAll("tbody td")].map(
            (cell) => cell.textContent
          )
        ).toEqual(["36", "true", "1", "45", "false", "2"]);
        await act(async () => {
          part("export-csv-button")?.click();
          await Promise.resolve();
        });
        await vi.waitFor(() => {
          expect(tables).toHaveLength(1);
        });
        expect(tables[0]?.rows).toEqual([
          [36, true, "1"],
          [45, false, "2"],
        ]);
        click.mockRestore();
      });

      it("names a formula column in words and writes numbers forwards in a right-to-left PDF", async () => {
        const click = downloads();
        const files: ExportPayload[] = [];
        const people = [{ id: "1", name: "Person 3", price: 505.25 }];
        render(
          <DataTable
            data={people}
            columns={[
              { key: "name" },
              ...buildFormulaColumns<(typeof people)[number]>([
                { key: "unitTotal", formula: "=price * 2" },
              ]).columns,
            ]}
            rowKey={(r) => r.id}
            urlSync={false}
            exportCsv={{
              writer: pdfWriter({ font: latinTestFont(), direction: "rtl" }),
              onAfterExport: ({ file }) => {
                files.push(file);
              },
            }}
          />
        );
        expect(
          screen.getByRole("columnheader", { name: "Unit Total" })
        ).toBeInTheDocument();
        await act(async () => {
          part("export-csv-button")?.click();
          await Promise.resolve();
        });
        await vi.waitFor(() => {
          expect(files).toHaveLength(1);
        });
        for (const text of ["Unit Total", "Person 3", "1010.5"])
          expect(drawnText(files[0]?.parts[0], text)).toBe(text);
        click.mockRestore();
      });

      it("starts loading the writer once the table is mounted", async () => {
        const load = vi.fn(() => Promise.resolve(csvWriter));
        renderWith(deferredExportWriter("csv", load));
        await vi.waitFor(() => {
          expect(load).toHaveBeenCalledTimes(1);
        });
      });

      it("waits for a writer still loading, then downloads", async () => {
        const click = downloads();
        let finish: ((writer: ExportWriter) => void) | undefined;
        const load = vi.fn(
          () =>
            new Promise<ExportWriter>((resolve) => {
              finish = resolve;
            })
        );
        renderWith(deferredExportWriter("csv", load));
        await startExport();
        expect(click).not.toHaveBeenCalled();
        await act(async () => {
          finish?.(csvWriter);
          await Promise.resolve();
        });
        await vi.waitFor(() => {
          expect(click).toHaveBeenCalledTimes(1);
        });
        expect(screen.getByRole("status")).toHaveTextContent("Export complete");
        click.mockRestore();
      });

      it("reports a writer that cannot load and loads it again on the next export", async () => {
        const click = downloads();
        const load = vi
          .fn<() => Promise<ExportWriter>>()
          .mockRejectedValueOnce(new Error("offline"))
          .mockRejectedValueOnce(new Error("offline"))
          .mockResolvedValue(csvWriter);
        await expectExportWarning(
          ["Preloading the csv export writer failed", "offline"],
          async () => {
            renderWith(deferredExportWriter("csv", load));
            await vi.waitFor(() => {
              expect(load).toHaveBeenCalledTimes(1);
            });
            await startExport();
            await vi.waitFor(() => {
              expect(screen.getByRole("status")).toHaveTextContent(
                "Export failed"
              );
            });
            expect(click).not.toHaveBeenCalled();
            // By part: a kit's loading icon can linger in the button's name
            // while its exit animation runs.
            const button = part("export-csv-button");
            expect(button).not.toBeDisabled();
            await act(async () => {
              button?.click();
              await Promise.resolve();
            });
            await vi.waitFor(() => {
              expect(click).toHaveBeenCalledTimes(1);
            });
            expect(load).toHaveBeenCalledTimes(3);
          }
        );
        click.mockRestore();
      });

      it("downloads at once with a writer that builds at once", async () => {
        const click = downloads();
        const idle = vi.fn();
        vi.stubGlobal("requestIdleCallback", idle);
        renderWith(csvWriter);
        await startExport();
        expect(click).toHaveBeenCalledTimes(1);
        expect(idle).not.toHaveBeenCalled();
        vi.unstubAllGlobals();
        click.mockRestore();
      });
    });

    describe(`export states (${kit.name})`, () => {
      it("announces the outcome once the export finishes", async () => {
        renderExport(() => Promise.resolve());
        // Present and empty before there is anything to say: a region that appears
        // with its message is frequently never read.
        expect(screen.getByRole("status")).toHaveTextContent("");

        await act(async () => {
          screen.getByRole("button", { name: "Export CSV" }).click();
          await Promise.resolve();
        });
        expect(screen.getByRole("status")).toHaveTextContent("Export complete");
      });

      it("announces a failure rather than failing silently", async () => {
        await expectExportWarning(["backend said no"], async () => {
          renderExport(() => Promise.reject(new Error("backend said no")));

          await act(async () => {
            screen.getByRole("button", { name: "Export CSV" }).click();
            await Promise.resolve();
          });
          expect(screen.getByRole("status")).toHaveTextContent("Export failed");
        });
      });
    });
  });
}
