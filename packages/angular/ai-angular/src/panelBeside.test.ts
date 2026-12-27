import type { AgentSession, AssistantTransport } from "@adapttable/ai";
import type { ColumnDef, TableAssistantProps } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import { AdaptTableAssistant } from "@adapttable/angular-unstyled/assistant";
import { editing } from "@adapttable/angular-unstyled/editing";
import { Component, computed, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, expect, it, vi } from "vitest";

import { injectTableAssistant } from "./assistant";
import { tableAgent } from "./tableAgent";

interface Person {
  id: string;
  name: string;
}

/** The assistant renames the first person. */
const transport: AssistantTransport = {
  send: async ({ session }) => {
    const receipt = await session.execute(
      "edit.cells",
      { edits: [{ rowKey: "1", column: "name", value: "Beta" }] },
      session.manifest().viewRevision,
      "rename"
    );
    return {
      text: receipt.ok ? "Renamed." : "Not renamed.",
      results: [],
    };
  },
};

const onEdit = vi.fn<(value: unknown) => void>();

/** The panel stands beside the table and is given the session alone. */
@Component({
  imports: [AdaptDataTable, AdaptTableAssistant],
  template: `
    <adapt-data-table
      [data]="people"
      [columns]="columns"
      [rowKey]="rowKey"
      [features]="features"
    />
    <adapt-table-assistant [props]="panel()" />
  `,
})
class Staff {
  readonly people: Person[] = [{ id: "1", name: "Alpha" }];
  readonly columns: ColumnDef<Person>[] = [
    { key: "name", header: "Name", editable: true },
  ];
  readonly rowKey = (person: Person) => person.id;
  readonly session = signal<AgentSession | undefined>(undefined);
  readonly features = [
    editing<Person>((_row, _key, value) => {
      onEdit(value);
    }),
    tableAgent({
      tableId: "staff",
      approval: "writes",
      commit: "immediate",
      columns: { name: { writable: true } },
      bridge: { attach: (value) => this.session.set(value) },
    }),
  ];
  readonly assistant = injectTableAssistant(
    computed(() => ({ session: this.session(), transport }))
  );
  readonly panel = computed((): TableAssistantProps => ({
    assistant: this.assistant(),
    open: true,
    onOpenChange: this.assistant().setOpen,
  }));
}

afterEach(() => {
  document.body.replaceChildren();
});

it.each([
  ["applies a write the reader approves", /^approve/i, ["Beta"]],
  ["leaves the data alone when the reader rejects it", /^reject/i, []],
] as const)(
  "asks in the panel beside the table, and %s",
  async (_, answer, edits) => {
    const fixture = TestBed.createComponent(Staff);
    document.body.append(fixture.nativeElement as HTMLElement);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const button = () =>
      [...document.querySelectorAll("button")].find((entry) =>
        answer.test(
          (entry.getAttribute("aria-label") ?? entry.textContent).trim()
        )
      );
    const turn = fixture.componentInstance.assistant().send("Rename Alpha");
    await vi.waitFor(() => {
      expect(button()).toBeDefined();
    });
    expect(onEdit).not.toHaveBeenCalled();
    button()!.click();
    await turn;
    await fixture.whenStable();
    expect(button()).toBeUndefined();
    expect(onEdit.mock.calls.map(([value]) => value)).toEqual(edits);
  }
);
