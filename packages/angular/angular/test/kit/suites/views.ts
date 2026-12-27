import {
  ADAPTTABLE_URL_ADAPTER,
  type ColumnDef,
  injectServerData,
  provideAdaptTableFeatures,
} from "@adapttable/angular";
import {
  AdaptViewCell,
  AdaptViewItem,
  AdaptViewItems,
  AdaptViewLine,
  type CustomLayoutView,
  injectTableLink,
  injectViews,
  views,
  virtualize,
} from "@adapttable/angular/features";
import { createMemoryAdapter } from "@adapttable/core";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import {
  afterEveryRender,
  Component,
  computed,
  input,
  signal,
  type TemplateRef,
  viewChild,
} from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { expect, vi } from "vitest";

import { type AngularKitUnderTest } from "../kit";

/**
 * The shared `views.test.ts` suite: a host view mode replaces only the body,
 * and `cards` draws the kit's own card layout at any width.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function viewsTests(
  kit: AngularKitUnderTest
): readonly ConformanceTest[] {
  const { Table: AdaptDataTable, kitSelector } = kit;
  const { urlState } = kit.features;
  return collectConformanceTests(({ describe, it, afterEach }) => {
    interface Row {
      id: string;
      name: string;
    }
    const ROWS: Row[] = Array.from({ length: 30 }, (_, index) => ({
      id: String(index),
      name: `Name ${String(index)}`,
    }));
    const COLUMNS: ColumnDef<Row>[] = [
      { key: "name", header: "Name", accessor: (row) => row.name },
    ];

    @Component({
      imports: [AdaptDataTable, AdaptViewItems, AdaptViewItem],
      template: `
        <ng-template #list let-view>
          <ul [adaptViewItems]="view">
            @for (row of view.rows; track row.id; let i = $index) {
              <li [adaptViewItem]="{ view: view, row: row, index: i }">
                {{ row.name }}
              </li>
            }
          </ul>
        </ng-template>
        <adapt-data-table
          [data]="data"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="false"
          [features]="features()"
        />
      `,
    })
    class Host {
      readonly list =
        viewChild<TemplateRef<{ $implicit: CustomLayoutView<Row> }>>("list");
      readonly features = computed(() => {
        const list = this.list();
        return list
          ? [
              views<Row>({
                modes: [{ key: "list", label: "List", render: list }],
              }),
            ]
          : [];
      });
      readonly data = ROWS;
      readonly columns = COLUMNS;
      readonly rowKey = (row: Row) => row.id;
    }

    async function mount(search: string): Promise<HTMLElement> {
      TestBed.configureTestingModule({
        providers: [
          {
            provide: ADAPTTABLE_URL_ADAPTER,
            useValue: createMemoryAdapter(search),
          },
          provideAdaptTableFeatures(urlState()),
        ],
      });
      const fixture = TestBed.createComponent(Host);
      fixture.autoDetectChanges();
      await fixture.whenStable();
      await fixture.whenStable();
      return fixture.nativeElement as HTMLElement;
    }

    afterEach(() => {
      TestBed.resetTestingModule();
    });

    const viewPart = (root: HTMLElement, name: string) =>
      root.querySelector(`[data-adapttable-part="${name}"]`);

    describe(`views (${kit.name})`, () => {
      it("draws a host layout in place of the body and keeps the toolbar and the pager", async () => {
        const root = await mount("view=list&limit=10");
        expect(viewPart(root, "view-body")).not.toBeNull();
        expect(
          root.querySelectorAll('[data-adapttable-part="view-item"]')
        ).toHaveLength(10);
        expect(root.querySelector("thead")).toBeNull();
        expect(root.querySelector(kitSelector("cards"))).toBeNull();
        expect(root.querySelector(kitSelector("toolbar"))).not.toBeNull();
        expect(root.querySelector(kitSelector("footer"))).not.toBeNull();
      });

      it("keeps a host layout above the failure of an infinite list's next page", async () => {
        @Component({
          imports: [AdaptDataTable, AdaptViewItems, AdaptViewItem],
          template: `
            <ng-template #list let-view>
              <ul [adaptViewItems]="view">
                @for (row of view.rows; track row.id; let i = $index) {
                  <li [adaptViewItem]="{ view: view, row: row, index: i }">
                    {{ row.name }}
                  </li>
                }
              </ul>
            </ng-template>
            <adapt-data-table
              [source]="source"
              [columns]="columns"
              [rowKey]="rowKey"
              [forceMobile]="false"
              [features]="features()"
            />
          `,
        })
        class FailingHost {
          readonly list =
            viewChild<TemplateRef<{ $implicit: CustomLayoutView<Row> }>>(
              "list"
            );
          readonly features = computed(() => {
            const render = this.list();
            return render
              ? [
                  views<Row>({
                    modes: [{ key: "list", label: "List", render }],
                    defaultMode: "list",
                  }),
                ]
              : [];
          });
          readonly columns = COLUMNS;
          readonly rowKey = (row: Row) => row.id;
          readonly source = injectServerData<Row>({
            rows: signal(ROWS.slice(0, 2)),
            total: 9,
            error: new Error("offline"),
            paginationMode: "infinite",
            forceMobile: false,
            urlSync: false,
            onQueryChange: () => undefined,
          });
        }

        const fixture = TestBed.createComponent(FailingHost);
        fixture.autoDetectChanges();
        await fixture.whenStable();
        await fixture.whenStable();
        const root = fixture.nativeElement as HTMLElement;
        const layout = viewPart(root, "view-body")!;
        expect(
          layout.querySelectorAll('[data-adapttable-part="view-item"]')
        ).toHaveLength(2);
        const failure = root.querySelector(kitSelector("error"))!;
        expect(
          layout.compareDocumentPosition(failure) &
            Node.DOCUMENT_POSITION_FOLLOWING
        ).toBeTruthy();
        expect(root.querySelector("thead")).toBeNull();
      });

      it("draws the kit's cards at desktop width in cards mode", async () => {
        const root = await mount("view=cards&limit=10");
        expect(root.querySelector(kitSelector("cards"))).not.toBeNull();
        expect(root.querySelector("thead")).toBeNull();
      });

      it("draws the table by default", async () => {
        const root = await mount("limit=10");
        expect(root.querySelector("thead")).not.toBeNull();
        expect(viewPart(root, "view-body")).toBeNull();
      });

      it("falls back to the default mode for a mode nobody declared", async () => {
        const root = await mount("view=gallery&limit=10");
        expect(root.querySelector("thead")).not.toBeNull();
      });
    });

    interface Invoice {
      id: string;
      customer: string;
      status: string;
      amount: number;
    }
    const money = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    });
    const INVOICES: Invoice[] = Array.from({ length: 9 }, (_, index) => ({
      id: `r${String(index)}`,
      customer: `Customer ${String(index)}`,
      status: index % 2 === 0 ? "paid" : "unpaid",
      amount: (index + 1) * 10,
    }));
    const INVOICE_COLUMNS: ColumnDef<Invoice>[] = [
      {
        key: "customer",
        header: "Customer",
        sortable: true,
        accessor: (row) => row.customer,
      },
      { key: "status", header: "Status", accessor: (row) => row.status },
      {
        key: "amount",
        header: "Amount",
        sortable: true,
        accessor: (row) => money.format(row.amount),
      },
    ];

    @Component({
      imports: [
        AdaptDataTable,
        AdaptViewItems,
        AdaptViewItem,
        AdaptViewLine,
        AdaptViewCell,
      ],
      template: `
        <ng-template #list let-view>
          {{ note(view) }}
          @if (view.virtual; as virtual) {
            <div [adaptViewItems]="view">
              <div [style.height.px]="virtual.before"></div>
              @for (line of virtual.lines; track line.key) {
                <div [adaptViewLine]="{ view: view, line: line }">
                  @for (entry of line.items; track entry.row.id) {
                    <article
                      [adaptViewItem]="{
                        view: view,
                        row: entry.row,
                        index: entry.index,
                      }"
                    >
                      {{ entry.row.customer }}
                    </article>
                  }
                </div>
              }
              <div [style.height.px]="virtual.after"></div>
            </div>
          } @else {
            @if (view.empty) {
              <p data-empty-note>nothing here</p>
            }
            @if (view.noResults) {
              <p data-no-results>no matches</p>
            }
            <div [adaptViewItems]="view">
              @for (row of view.rows; track row.id; let i = $index) {
                <article [adaptViewItem]="{ view: view, row: row, index: i }">
                  <h3>{{ row.customer }}</h3>
                  <button type="button">open {{ row.id }}</button>
                  <span [attr.data-amount]="row.id">
                    <adapt-view-cell
                      [view]="view"
                      [row]="row"
                      column="amount"
                    />
                  </span>
                </article>
              }
            </div>
          }
        </ng-template>
        <adapt-data-table
          [data]="rows()"
          [columns]="columns"
          [rowKey]="rowKey"
          [forceMobile]="false"
          [paginationMode]="paginationMode()"
          [maxHeight]="maxHeight()"
          [defaults]="defaults()"
          [features]="features()"
        />
      `,
    })
    class Layout {
      /** The view the layout was last drawn with. */
      drawn: CustomLayoutView<Invoice> | undefined;
      /** Keep the view for the test; it draws nothing. */
      note(view: CustomLayoutView<Invoice>): string {
        this.drawn = view;
        return "";
      }
      readonly limit = input<number | undefined>(undefined);
      readonly defaults = computed(() => {
        const limit = this.limit();
        return limit === undefined ? undefined : { limit };
      });
      readonly rows = input<readonly Invoice[]>(INVOICES);
      readonly paginationMode = input<"paged" | "infinite">("paged");
      readonly maxHeight = input<number | undefined>(undefined);
      readonly windowed = input(false);
      readonly itemsPerLine = input<number | undefined>(3);
      readonly link = injectTableLink<Invoice>();
      readonly modes = injectViews(this.link);
      readonly list =
        viewChild<TemplateRef<{ $implicit: CustomLayoutView<Invoice> }>>(
          "list"
        );
      readonly features = computed(() => {
        const list = this.list();
        if (!list) return [];
        return [
          kit.features.selection(),
          ...(this.windowed() ? [virtualize()] : []),
          views<Invoice>({
            modes: [
              {
                key: "list",
                label: "List",
                itemsPerLine: this.itemsPerLine(),
                render: list,
              },
            ],
          }),
          this.link.feature,
        ];
      });
      readonly columns = INVOICE_COLUMNS;
      readonly rowKey = (row: Invoice) => row.id;
    }

    async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
      for (let round = 0; round < 4; round += 1) {
        await fixture.whenStable();
        await new Promise((done) => setTimeout(done, 0));
      }
    }

    /** Waits in real time: URL writes are debounced. */
    async function until(
      fixture: ComponentFixture<unknown>,
      read: () => boolean
    ): Promise<void> {
      for (let attempt = 0; attempt < 200; attempt += 1) {
        if (read()) return;
        await fixture.whenStable();
        await new Promise((done) => setTimeout(done, 10));
      }
      throw new Error("the table did not reach the expected state");
    }

    /** How many items the view's first line holds. */
    const itemsOnFirstLine = (root: ParentNode): number | undefined =>
      root
        .querySelector("[data-adapttable-part='view-line']")
        ?.querySelectorAll("[data-adapttable-part='view-item']").length;

    async function layout(
      search: string,
      inputs: Partial<{
        rows: readonly Invoice[];
        paginationMode: "paged" | "infinite";
        maxHeight: number;
        windowed: boolean;
        itemsPerLine: number | undefined;
        limit: number;
      }> = {}
    ) {
      const adapter = createMemoryAdapter(search);
      TestBed.configureTestingModule({
        providers: [
          { provide: ADAPTTABLE_URL_ADAPTER, useValue: adapter },
          provideAdaptTableFeatures(urlState()),
        ],
      });
      const fixture = TestBed.createComponent(Layout);
      for (const [name, value] of Object.entries(inputs))
        fixture.componentRef.setInput(name, value);
      fixture.autoDetectChanges();
      await settle(fixture);
      const root = fixture.nativeElement as HTMLElement;
      document.body.append(root);
      const item = (index: number): HTMLElement => {
        const found = root.querySelector<HTMLElement>(
          `[data-adapttable-item-index="${String(index)}"]`
        );
        if (!found) throw new Error(`item ${String(index)} is not rendered`);
        return found;
      };
      return { fixture, root, adapter, item, host: fixture.componentInstance };
    }

    const key = (target: HTMLElement, name: string) =>
      target.dispatchEvent(
        new KeyboardEvent("keydown", { key: name, bubbles: true })
      );

    describe(`views: a host layout (${kit.name})`, () => {
      it("switches modes and keeps search, sort, selection and the active row", async () => {
        const { fixture, root, adapter, item, host } = await layout(
          "q=Customer&sortBy=amount&sortDir=desc"
        );
        await until(fixture, () => host.modes.ready());
        expect(host.modes.modes().map((mode) => mode.key)).toEqual([
          "table",
          "cards",
          "list",
        ]);
        expect(root.querySelector("thead")).not.toBeNull();
        host.modes.setMode("cards");
        await until(
          fixture,
          () => root.querySelector(kitSelector("cards")) !== null
        );
        await until(fixture, () => adapter.getSearch().includes("view=cards"));
        host.modes.setMode("list");
        await until(fixture, () => viewPart(root, "view-body") !== null);
        await until(fixture, () => adapter.getSearch().includes("view=list"));
        expect(
          [
            ...root.querySelectorAll("[data-adapttable-part='view-item'] h3"),
          ].map((node) => node.textContent?.trim())
        ).toEqual([
          "Customer 8",
          "Customer 7",
          "Customer 6",
          "Customer 5",
          "Customer 4",
          "Customer 3",
          "Customer 2",
          "Customer 1",
          "Customer 0",
        ]);
        item(1).focus();
        key(item(1), " ");
        await until(
          fixture,
          () => item(1).getAttribute("data-selected") === ""
        );
        item(2).click();
        await until(
          fixture,
          () => item(2).getAttribute("aria-current") === "true"
        );
        await until(fixture, () => adapter.getSearch().includes("active=r6"));
        expect(host.modes.activeRowId()).toBe("r6");
        expect(host.modes.mode()).toBe("list");
        // The page's own control moves the active row as a press on it does.
        host.modes.setActiveRow("r5");
        await until(
          fixture,
          () => item(3).getAttribute("aria-current") === "true"
        );
        expect(item(2).getAttribute("aria-current")).not.toBe("true");
        host.modes.setActiveRow("r6");
        await until(fixture, () => host.modes.activeRowId() === "r6");
        expect(root.querySelector(kitSelector("toolbar"))).not.toBeNull();
        host.modes.setMode("table");
        await until(fixture, () => root.querySelector("thead") !== null);
        await until(fixture, () => !adapter.getSearch().includes("view="));
        expect(adapter.getSearch()).toContain("q=Customer");
        expect(adapter.getSearch()).toContain("sortBy=amount");
        expect(adapter.getSearch()).toContain("active=r6");
        host.modes.setMode("list");
        await until(fixture, () => viewPart(root, "view-body") !== null);
        expect(item(1).getAttribute("data-selected")).toBe("");
      });

      it("moves real focus as item navigation defines and sets the active row with Enter", async () => {
        const { fixture, adapter, item } = await layout("view=list");
        await until(fixture, () => item(0).getAttribute("tabindex") === "0");
        expect(item(1).getAttribute("tabindex")).toBe("-1");
        item(0).focus();
        key(item(0), "ArrowRight");
        expect(document.activeElement).toBe(item(1));
        key(item(1), "ArrowDown");
        expect(document.activeElement).toBe(item(4));
        key(item(4), "End");
        expect(document.activeElement).toBe(item(8));
        key(item(8), "Home");
        expect(document.activeElement).toBe(item(0));
        key(item(0), "Enter");
        await until(
          fixture,
          () => item(0).getAttribute("aria-current") === "true"
        );
        await until(fixture, () => adapter.getSearch().includes("active=r0"));
      });

      it("leaves a click on a control inside an item to that control", async () => {
        const { fixture, root, item } = await layout("view=list");
        root.querySelector<HTMLButtonElement>("article button")?.click();
        await settle(fixture);
        expect(item(0).getAttribute("aria-current")).toBeNull();
      });

      it("leaves keys pressed in a control inside an item to that control", async () => {
        const { fixture, root, item } = await layout("view=list");
        const inner = root.querySelector<HTMLButtonElement>("article button")!;
        for (const name of ["Enter", " ", "ArrowDown"]) {
          const event = new KeyboardEvent("keydown", {
            key: name,
            bubbles: true,
            cancelable: true,
          });
          inner.focus();
          inner.dispatchEvent(event);
          expect(event.defaultPrevented).toBe(false);
        }
        await settle(fixture);
        expect(document.activeElement).toBe(inner);
        expect(item(0).getAttribute("aria-current")).toBeNull();
        expect(item(0).getAttribute("data-selected")).toBeNull();
      });

      it("moves by the reading direction, and leaves other keys to the page", async () => {
        const { root, item } = await layout("view=list");
        const typed = new KeyboardEvent("keydown", {
          key: "a",
          bubbles: true,
          cancelable: true,
        });
        item(0).focus();
        item(0).dispatchEvent(typed);
        expect(typed.defaultPrevented).toBe(false);
        expect(document.activeElement).toBe(item(0));
        root.querySelector(kitSelector("root"))!.setAttribute("dir", "rtl");
        key(item(0), "ArrowLeft");
        expect(document.activeElement).toBe(item(1));
      });

      it("renders a cell exactly as the table cell does", async () => {
        const { fixture, root } = await layout("view=list");
        const amount = () =>
          root.querySelector("[data-amount='r2']")?.textContent?.trim();
        await until(fixture, () => amount() === "$30.00");
        expect(amount()).toBe("$30.00");
      });

      it("lets a layout's own control select a row, and names a column no cell has", async () => {
        const { fixture, host, item } = await layout("view=list");
        const row = INVOICES[1]!;
        expect(host.drawn!.selection!.isSelected(row)).toBe(false);
        host.drawn!.selection!.toggle(row);
        await until(
          fixture,
          () => item(1).getAttribute("data-selected") === ""
        );
        expect(host.drawn!.selection!.isSelected(row)).toBe(true);

        const warned = vi.spyOn(console, "warn").mockReturnValue(undefined);
        expect(host.drawn!.cell(row, "vendor")).toBeUndefined();
        expect(warned.mock.calls.flat().join(" ")).toMatch(
          /cell\(row, "vendor"\) names no column.*customer.*amount/
        );
        warned.mockRestore();
      });

      it("draws every row with no window without virtualize(), or on a paged table with it", async () => {
        const plain = await layout("view=list");
        expect(
          plain.root.querySelectorAll("[data-adapttable-part='view-item']")
        ).toHaveLength(9);
        expect(viewPart(plain.root, "view-line")).toBeNull();
        TestBed.resetTestingModule();
        const paged = await layout("view=list", { windowed: true });
        expect(
          paged.root.querySelectorAll("[data-adapttable-part='view-item']")
        ).toHaveLength(9);
        expect(viewPart(paged.root, "view-line")).toBeNull();
      });

      it("gives the layout the empty state to draw", async () => {
        const { root } = await layout("view=list", { rows: [] });
        expect(root.querySelector("[data-empty-note]")).not.toBeNull();
        expect(root.querySelector(kitSelector("empty"))).toBeNull();
      });

      it("does not claim no results while a search shows rows", async () => {
        const { root, item } = await layout("view=list&q=Customer 1");
        expect(item(0).textContent).toContain("Customer 1");
        expect(root.querySelector("[data-no-results]")).toBeNull();
        TestBed.resetTestingModule();
        const none = await layout("view=list&q=nobody");
        expect(none.root.querySelector("[data-no-results]")).not.toBeNull();
      });
    });

    /** jsdom has no layout: a 400px box, 40px lines, 304px items. */
    function stubLayout(
      lineWidth: () => number,
      itemWidth: () => number = () => 304
    ): (resized?: string) => void {
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
        function (this: Element) {
          const part = this.getAttribute("data-adapttable-part");
          const widths: Readonly<Record<string, number>> = {
            "view-item": itemWidth(),
            "view-line": lineWidth(),
          };
          const width = widths[part ?? ""] ?? 960;
          const height = part === "view-body" ? 400 : 40;
          return {
            width,
            height,
            top: 0,
            left: 0,
            right: width,
            bottom: height,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          };
        }
      );
      vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
        function (this: HTMLElement) {
          return this.getAttribute("data-adapttable-part") === "view-body"
            ? 400
            : 40;
        }
      );
      vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(
        400
      );
      vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(
        1_000_000
      );
      const offsets = new WeakMap<Element, number>();
      vi.spyOn(Element.prototype, "scrollTop", "get").mockImplementation(
        function (this: Element) {
          return offsets.get(this) ?? 0;
        }
      );
      vi.spyOn(Element.prototype, "scrollTop", "set").mockImplementation(
        function (this: Element, top: number) {
          offsets.set(this, top);
        }
      );
      const previousScrollTo = Element.prototype.scrollTo;
      Element.prototype.scrollTo = function (
        this: Element,
        options?: ScrollToOptions | number
      ) {
        offsets.set(
          this,
          typeof options === "number" ? 0 : (options?.top ?? 0)
        );
        this.dispatchEvent(new Event("scroll"));
      };
      restores.push(() => {
        Element.prototype.scrollTo = previousScrollTo;
      });
      const observed: { notify: () => void; targets: Element[] }[] = [];
      vi.stubGlobal(
        "ResizeObserver",
        class {
          private readonly entry: { notify: () => void; targets: Element[] };
          constructor(callback: () => void) {
            this.entry = { notify: callback, targets: [] };
            observed.push(this.entry);
          }
          observe(target: Element) {
            this.entry.targets.push(target);
          }
          unobserve(target: Element) {
            this.entry.targets = this.entry.targets.filter(
              (watched) => watched !== target
            );
          }
          disconnect() {
            this.entry.targets = [];
          }
        }
      );
      // Only the layout's own observer: the virtualizer's reads entries.
      return (resized = "view-items") => {
        const isPart = (target: Element, name: string): boolean =>
          target.isConnected &&
          target.getAttribute("data-adapttable-part") === name;
        for (const { notify, targets } of observed) {
          const reports =
            resized === "gone"
              ? targets.some((target) => isPart(target, "view-items")) &&
                targets.some((target) => !target.isConnected)
              : targets.some((target) => isPart(target, resized));
          if (reports) notify();
        }
      };
    }
    const restores: (() => void)[] = [];
    afterEach(() => {
      restores.splice(0).forEach((restore) => restore());
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });

    const MANY: Invoice[] = Array.from({ length: 2000 }, (_, index) => ({
      id: `r${String(index)}`,
      customer: `Customer ${String(index)}`,
      status: "paid",
      amount: index,
    }));

    describe(`views: a windowed host layout (${kit.name})`, () => {
      it("windows 2,000 rows into lines and focuses the last row's item with End", async () => {
        stubLayout(() => 960);
        const { fixture, root, item, host } = await layout("view=list", {
          rows: MANY,
          paginationMode: "infinite",
          maxHeight: 400,
          windowed: true,
          limit: 2000,
        });
        await until(fixture, () => viewPart(root, "view-line") !== null);
        expect(host.link.current()?.rows).toHaveLength(2000);
        const rendered = root.querySelectorAll(
          "[data-adapttable-part='view-item']"
        );
        expect(rendered.length).toBeGreaterThan(0);
        expect(rendered.length).toBeLessThan(200);
        item(0).focus();
        key(item(0), "End");
        await until(
          fixture,
          () =>
            document.activeElement ===
            root.querySelector("[data-adapttable-item-index='1999']")
        );
        expect(
          root.querySelectorAll("[data-adapttable-part='view-item']").length
        ).toBeLessThan(200);
      });

      it("scrolls to a row a layout asks for", async () => {
        stubLayout(() => 960);
        const { fixture, root, host } = await layout("view=list", {
          rows: MANY,
          paginationMode: "infinite",
          maxHeight: 400,
          windowed: true,
          limit: 2000,
        });
        const asked = () =>
          root.querySelector("[data-adapttable-item-index='1500']");
        await until(fixture, () => viewPart(root, "view-line") !== null);
        expect(asked()).toBeNull();
        host.drawn!.virtual!.scrollToIndex(1500);
        await until(fixture, () => asked() !== null);
        expect(
          root.querySelectorAll("[data-adapttable-part='view-item']").length
        ).toBeLessThan(200);
      });

      it("prints every line, and goes back to its window after", async () => {
        stubLayout(() => 960);
        const { fixture, root } = await layout("view=list", {
          rows: MANY.slice(0, 600),
          paginationMode: "infinite",
          maxHeight: 400,
          windowed: true,
          limit: 600,
        });
        const drawn = () =>
          root.querySelectorAll("[data-adapttable-part='view-item']").length;
        await until(fixture, () => drawn() > 0);
        expect(drawn()).toBeLessThan(200);
        globalThis.dispatchEvent(new Event("beforeprint"));
        // `window.print()` reads the page as soon as its listeners return.
        expect(drawn()).toBe(600);
        globalThis.dispatchEvent(new Event("afterprint"));
        await until(fixture, () => drawn() < 200);
      });

      it("measures its items again when the rows change, not on every render", async () => {
        stubLayout(() => 960);
        const { fixture, root } = await layout("view=list", {
          rows: MANY.slice(0, 50),
          itemsPerLine: undefined,
          windowed: false,
        });
        await until(fixture, () => viewPart(root, "view-item") !== null);
        const read = vi.mocked(Element.prototype.getBoundingClientRect);
        const measured = () =>
          read.mock.contexts.filter(
            (element) =>
              (element as Element).getAttribute("data-adapttable-part") ===
              "view-item"
          ).length;
        read.mockClear();
        const rendered = vi.fn();
        TestBed.runInInjectionContext(() => afterEveryRender(rendered));
        fixture.changeDetectorRef.markForCheck();
        await fixture.whenStable();
        expect(rendered).toHaveBeenCalled();
        expect(measured()).toBe(0);
        fixture.componentRef.setInput("rows", MANY.slice(0, 40));
        await fixture.whenStable();
        expect(measured()).toBeGreaterThan(0);
      });

      it("loads the next page when the window reaches the last line", async () => {
        stubLayout(() => 960);
        const { fixture, root, host } = await layout("view=list", {
          rows: MANY,
          paginationMode: "infinite",
          maxHeight: 400,
          windowed: true,
        });
        await until(fixture, () => viewPart(root, "view-line") !== null);
        // The first page is the default 25 rows; reaching its last line
        // loads the next.
        const count = () => host.link.current()?.rows.length ?? 0;
        await until(fixture, () => count() > 25);
        expect(count()).toBeLessThan(2000);
      });

      it("measures items per line from the line's width and re-keys on a narrower container", async () => {
        let width = 960;
        const resize = stubLayout(() => width);
        const { fixture, root } = await layout("view=list", {
          rows: MANY,
          paginationMode: "infinite",
          maxHeight: 400,
          windowed: true,
          itemsPerLine: undefined,
          limit: 30,
        });
        await until(fixture, () => itemsOnFirstLine(root) === 3);
        width = 640;
        resize();
        await until(fixture, () => itemsOnFirstLine(root) === 2);
        const indexes = [
          ...root.querySelectorAll("[data-adapttable-part='view-item']"),
        ].map((node) => node.getAttribute("data-adapttable-item-index"));
        expect(new Set(indexes).size).toBe(indexes.length);
        expect(indexes.slice(0, 4)).toEqual(["0", "1", "2", "3"]);
      });

      it("measures items per line again when the host resizes its items", async () => {
        let width = 304;
        const resize = stubLayout(
          () => 960,
          () => width
        );
        const { fixture, root } = await layout("view=list", {
          rows: MANY,
          paginationMode: "infinite",
          maxHeight: 400,
          windowed: true,
          itemsPerLine: undefined,
          limit: 30,
        });
        await until(fixture, () => itemsOnFirstLine(root) === 3);
        width = 470;
        resize("view-item");
        await expect.poll(() => itemsOnFirstLine(root)).toBe(2);
      });

      it("lets Tab enter the list when the item it left is scrolled out of the window", async () => {
        stubLayout(() => 960);
        const { fixture, root } = await layout("view=list", {
          rows: MANY,
          paginationMode: "infinite",
          maxHeight: 400,
          windowed: true,
          limit: 2000,
        });
        await until(fixture, () => viewPart(root, "view-item") !== null);
        viewPart(root, "view-body")!.scrollTo({ top: 8000 });
        await until(
          fixture,
          () =>
            root.querySelector("[data-adapttable-item-index='0']") === null &&
            viewPart(root, "view-item") !== null
        );
        expect(
          root.querySelectorAll(
            "[data-adapttable-part='view-item'][tabindex='0']"
          )
        ).toHaveLength(1);
      });

      it("measures the items a scroll has drawn when the host resizes them", async () => {
        let width = 304;
        const resize = stubLayout(
          () => 960,
          () => width
        );
        const { fixture, root } = await layout("view=list", {
          rows: MANY,
          paginationMode: "infinite",
          maxHeight: 400,
          windowed: true,
          itemsPerLine: undefined,
          limit: 2000,
        });
        await until(fixture, () => itemsOnFirstLine(root) === 3);
        viewPart(root, "view-body")!.scrollTo({ top: 8000 });
        await until(
          fixture,
          () => root.querySelector("[data-adapttable-item-index='0']") === null
        );
        // The browser reports the watched item that left the page.
        resize("gone");
        width = 470;
        resize("view-item");
        await expect.poll(() => itemsOnFirstLine(root)).toBe(2);
      });
    });
  });
}
