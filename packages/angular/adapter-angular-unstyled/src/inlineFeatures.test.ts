/** A features array the host makes again leaves the rows that did not change alone. */
import type { AdaptTableFeature } from "@adapttable/angular";
import { cellNavigation } from "@adapttable/angular-unstyled/cell-navigation";
import { columnMenu } from "@adapttable/angular-unstyled/column-menu";
import { editing, rowEditing } from "@adapttable/angular-unstyled/editing";
import { rowActions } from "@adapttable/angular-unstyled/row-actions";
import { rowReorder } from "@adapttable/angular-unstyled/row-reorder";
import { selection } from "@adapttable/angular-unstyled/selection";
import { Component, computed, input, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, expect, it } from "vitest";

import { AdaptDataTable } from "./dataTable";

interface Person {
  id: string;
  name: string;
}

const ROWS: readonly Person[] = ["a", "b", "c"].map((id) => ({
  id,
  name: `Name ${id}`,
}));
const save = () => undefined;
const actions = [{ key: "open", label: "Open", onClick: save }];

/** Each feature, made again each time the host's inputs move. */
const INLINE: Record<string, () => AdaptTableFeature> = {
  selection: () => selection(),
  columnMenu: () => columnMenu(),
  editing: () => editing<Person>(save),
  rowEditing: () => rowEditing<Person>(save),
  rowReorder: () => rowReorder<Person>(save),
  rowActions: () => rowActions<Person>(actions),
  cellNavigation: () => cellNavigation(),
};

@Component({
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="rows"
      [columns]="columns"
      [rowKey]="rowKey"
      [urlSync]="false"
      [searchable]="false"
      [forceMobile]="mobile()"
      [tableLabel]="label()"
      [features]="features()"
    />
  `,
})
class Host {
  readonly make = input.required<() => AdaptTableFeature>();
  readonly mobile = input(false);
  readonly label = signal("People");
  readonly rows = ROWS;
  readonly rowKey = (row: Person) => row.id;
  readonly columns = [
    {
      key: "name",
      header: "Name",
      editable: true,
      accessor: (row: Person) => row.name,
    },
  ];
  readonly features = computed(() => {
    this.label();
    return [this.make()()];
  });
}

afterEach(() => {
  document.body.replaceChildren();
});

it.each(
  Object.keys(INLINE).flatMap((name) => [
    { name, mobile: false },
    { name, mobile: true },
  ])
)("draws no row again for a new $name (cards: $mobile)", async (entry) => {
  const fixture = TestBed.createComponent(Host);
  fixture.componentRef.setInput("make", INLINE[entry.name]);
  fixture.componentRef.setInput("mobile", entry.mobile);
  const root = fixture.nativeElement as HTMLElement;
  document.body.append(root);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const body = root.querySelector(
    "tbody, [data-adapttable-part='cards']"
  ) as HTMLElement;
  expect(body.querySelectorAll("[data-row-id]")).toHaveLength(3);
  const before = [...body.querySelectorAll("*")];
  const changes: MutationRecord[] = [];
  const observer = new MutationObserver((records) => changes.push(...records));
  observer.observe(body, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  });

  fixture.componentInstance.label.set("Staff");
  await fixture.whenStable();
  changes.push(...observer.takeRecords());
  observer.disconnect();

  const after = [...body.querySelectorAll("*")];
  expect(after).toHaveLength(before.length);
  expect(after.every((element, index) => element === before[index])).toBe(true);
  // The card list itself is named after the table; its cards are not.
  expect(
    changes
      .filter(({ target }) => target !== body)
      .map(({ type, attributeName }) => attributeName ?? type)
  ).toEqual([]);
});
