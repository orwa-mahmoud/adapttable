import type { ColumnDef } from "@adapttable/angular";
import { editing } from "@adapttable/taiga-ui/editing";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { expect, it, vi } from "vitest";

import { editValidationTests } from "../../angular/test/kit/suites/editValidation";
import { kit } from "../testing/kit";
import { AdaptDataTable } from "./dataTable";

for (const test of editValidationTests(kit)) it(test.name, test.run);

interface Task {
  id: string;
  title: string;
  tags: readonly string[];
}

const TASK: Task = { id: "1", title: "Ship", tags: ["new"] };

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="data"
      [columns]="columns"
      [rowKey]="rowKey"
      [urlSync]="false"
      [forceMobile]="false"
      [features]="features"
    />
    <button type="button" id="elsewhere">Elsewhere</button>
  `,
})
class MultiSelectHost {
  readonly data = [TASK];
  readonly columns: ColumnDef<Task>[] = [
    {
      key: "tags",
      header: "Tags",
      accessor: (row) => row.tags,
      editable: true,
      editor: {
        type: "multi-select",
        options: ["new", "hot", "late"].map((value) => ({
          value,
          label: value,
        })),
      },
    },
  ];
  readonly rowKey = (row: Task) => row.id;
  readonly saved = vi.fn();
  readonly features = [editing<Task>(this.saved)];
}

it("saves a cell's choices when the reader leaves them", async () => {
  const fixture = TestBed.createComponent(MultiSelectHost);
  document.body.append(fixture.nativeElement as HTMLElement);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  document
    .querySelector('[data-adapttable-part="edit-cell-activate"]')!
    .dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  await fixture.whenStable();
  const checks = [
    ...document.querySelectorAll<HTMLInputElement>("fieldset input"),
  ];
  expect(checks).toHaveLength(3);
  checks[1]!.focus();
  checks[1]!.click();
  await fixture.whenStable();
  checks[2]!.focus();
  await fixture.whenStable();
  expect(fixture.componentInstance.saved).not.toHaveBeenCalled();
  document.querySelector<HTMLElement>("#elsewhere")!.focus();
  await fixture.whenStable();
  expect(fixture.componentInstance.saved).toHaveBeenCalledExactlyOnceWith(
    TASK,
    "tags",
    ["new", "hot"]
  );
  fixture.destroy();
});
