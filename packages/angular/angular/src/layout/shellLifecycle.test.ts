/**
 * The shell's own lifecycle work. The kit's library locale loads its labels
 * in a pending task, so server rendering waits for them, and that task
 * settles whether the language loads or fails. Entrance motion looks for
 * nothing while it is off.
 */
import type { TableSource } from "@adapttable/core";
import { getLabels } from "@adapttable/i18n/catalog";
import type * as Load from "@adapttable/i18n/table-labels";
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ADAPTTABLE_CONTEXT_MENU } from "../actions/tableContextMenu";
import type { AdaptTableFeature } from "../featureHost";
import { createAdapterAgentApprovalFeature } from "../features/agentApproval";
import { sidePanel } from "../features/factories";
import { createAdapterTableAssistantFeature } from "../features/tableAssistant";
import { injectFrontendData } from "../source/frontendData";
import { AdaptDataTableShell } from "./dataTableShell";
import type { KitEnvironment } from "./kitEnvironment";

const load = vi.hoisted(() => ({ fail: new Set<string>() }));

vi.mock("@adapttable/i18n/table-labels", async (importOriginal) => {
  const actual = await importOriginal<typeof Load>();
  return {
    ...actual,
    loadTableLabels: async (
      locale: string,
      features?: Parameters<typeof actual.loadTableLabels>[1]
    ) => {
      if (load.fail.has(locale)) throw new Error(`chunk for ${locale} failed`);
      return actual.loadTableLabels(locale, features);
    },
  };
});

interface Row {
  id: string;
  name: string;
}

@Component({
  template: "",
  providers: [
    { provide: ADAPTTABLE_CONTEXT_MENU, useFactory: () => signal(null) },
  ],
})
class ArabicShell extends AdaptDataTableShell<Row> {
  readonly current = this.view;
  readonly openPanel = this.sidePanelProps;
  protected override kitEnvironment(): KitEnvironment {
    return { locale: "ar" };
  }
}

@Component({ template: "" })
class AssistantPanel {}

async function mount(features?: readonly AdaptTableFeature[]) {
  const base = TestBed.runInInjectionContext(() =>
    injectFrontendData({
      data: [{ id: "one", name: "Ada" }],
      columns: [{ key: "name" }],
      urlSync: false,
    })
  );
  const fixture = TestBed.createComponent(ArabicShell);
  fixture.componentRef.setInput("source", signal<TableSource<Row>>(base()));
  fixture.componentRef.setInput("columns", [{ key: "name" }]);
  fixture.componentRef.setInput("rowKey", (row: Row) => row.id);
  if (features) fixture.componentRef.setInput("features", features);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return fixture;
}

afterEach(() => {
  load.fail.clear();
  vi.restoreAllMocks();
});

describe("library locale labels", () => {
  it("settles once the language has loaded", async () => {
    const fixture = await mount();
    expect(fixture.componentInstance.current()?.table.labels().search).toBe(
      getLabels("ar").search
    );
  });

  it("leaves the assistant's strings out of a table without the assistant", async () => {
    const fixture = await mount();
    const labels = fixture.componentInstance.current()?.table.labels();
    expect(labels?.search).toBe(getLabels("ar").search);
    // The table holds no translation of a string none of its features draws.
    expect(labels?.assistantTitle).toBeUndefined();
  });

  it.each([
    ["the assistant panel", createAdapterTableAssistantFeature(AssistantPanel)],
    ["the approval strip", createAdapterAgentApprovalFeature(AssistantPanel)],
  ])("loads the assistant's strings with %s", async (_name, feature) => {
    const fixture = await mount([feature]);
    const labels = fixture.componentInstance.current()?.table.labels();
    expect(labels?.search).toBe(getLabels("ar").search);
    expect(labels?.assistantTitle).toBe(getLabels("ar").assistantTitle);
  });

  it("loads the assistant's strings when the feature is composed later", async () => {
    const fixture = await mount();
    fixture.componentRef.setInput("features", [
      createAdapterTableAssistantFeature(AssistantPanel),
    ]);
    await fixture.whenStable();
    const labels = fixture.componentInstance.current()?.table.labels();
    expect(labels?.assistantTitle).toBe(getLabels("ar").assistantTitle);
  });

  it("names the side panel's controls in the library's language", async () => {
    const fixture = await mount([
      sidePanel({
        panels: [{ key: "notes", label: "Notes", content: "Notes" }],
        open: "notes",
        onOpenChange: () => undefined,
      }),
    ]);
    expect(fixture.componentInstance.openPanel()?.labels?.closePanel).toBe(
      getLabels("ar").closePanel
    );
  });

  it("settles when the language fails, keeping the current copy", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    load.fail.add("ar");
    const fixture = await mount();
    expect(log).toHaveBeenCalledWith(
      '[adapttable] labels for "ar" did not load',
      expect.objectContaining({ message: "chunk for ar failed" })
    );
    expect(fixture.componentInstance.current()?.table.labels().search).toBe(
      getLabels("en").search
    );
  });
});

@Component({
  template: '<div #root><span data-stagger=""></span></div>',
  providers: [
    { provide: ADAPTTABLE_CONTEXT_MENU, useFactory: () => signal(null) },
  ],
})
class MarkedShell extends AdaptDataTableShell<Row> {}

describe("entrance motion", () => {
  async function mountMarked(animate: boolean) {
    const base = TestBed.runInInjectionContext(() =>
      injectFrontendData({
        data: [{ id: "one", name: "Ada" }],
        columns: [{ key: "name" }],
        urlSync: false,
      })
    );
    const fixture = TestBed.createComponent(MarkedShell);
    fixture.componentRef.setInput("source", signal<TableSource<Row>>(base()));
    fixture.componentRef.setInput("columns", [{ key: "name" }]);
    fixture.componentRef.setInput("rowKey", (row: Row) => row.id);
    fixture.componentRef.setInput("animate", animate);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    return fixture;
  }
  const scans = (scan: { mock: { calls: unknown[][] } }) =>
    scan.mock.calls.filter(([selector]) => selector === "[data-stagger]");

  it("looks for no animation marks while animate is off", async () => {
    const scan = vi.spyOn(Element.prototype, "querySelectorAll");
    const fixture = await mountMarked(false);
    fixture.componentRef.setInput("columns", [{ key: "name" }, { key: "id" }]);
    await fixture.whenStable();
    expect(scans(scan)).toEqual([]);
  });

  it("still finds the marks when animate is on", async () => {
    const scan = vi.spyOn(Element.prototype, "querySelectorAll");
    await mountMarked(true);
    expect(scans(scan).length).toBeGreaterThan(0);
  });
});
