import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef, createMemoryAdapter } from "@adapttable/react";
import {
  type CustomLayoutView,
  urlState,
  views,
} from "@adapttable/react/features";
import { waitFor } from "@testing-library/react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `views.test.tsx` suite: a host view mode replaces only the body,
 * and `cards` draws the kit's own card layout at any width.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function viewsTests(kit: ReactKitUnderTest): readonly ConformanceTest[] {
  const { Table, render } = kit;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
    }
    const ROWS: Row[] = Array.from({ length: 30 }, (_, index) => ({
      id: String(index),
      name: `Name ${String(index)}`,
    }));
    const columns: ColumnDef<Row>[] = [
      { key: "name", header: "Name", accessor: (row) => row.name },
    ];
    const list = (view: CustomLayoutView<Row>) => (
      <ul {...view.containerProps}>
        {view.rows.map((row, index) => (
          <li key={row.id} {...view.itemProps(row, index)}>
            {row.name}
          </li>
        ))}
      </ul>
    );
    const part = (name: string) =>
      document.querySelector(`[data-adapttable-part="${name}"]`);

    function mount(search: string) {
      render(
        <Table
          data={ROWS}
          columns={columns}
          rowKey={(row) => row.id}

          forceMobile={false}
          features={[
            urlState({ adapter: createMemoryAdapter(search) }),
            kit.features.cards(),
            views<Row>({
              modes: [{ key: "list", label: "List", render: list }],
            }),
          ]}
        />
      );
    }

    describe(`views (${kit.name})`, () => {
      it("draws a host layout in place of the body and keeps the toolbar and the pager", async () => {
        mount("view=list&limit=10");
        await waitFor(() => expect(part("view-body")).not.toBeNull());
        expect(
          document.querySelectorAll('[data-adapttable-part="view-item"]')
        ).toHaveLength(10);
        expect(document.querySelector("thead")).toBeNull();
        expect(part("cards")).toBeNull();
        expect(part("toolbar")).not.toBeNull();
        expect(part("footer")).not.toBeNull();
      });

      it("draws the kit's cards at desktop width in cards mode", async () => {
        mount("view=cards&limit=10");
        await waitFor(() => expect(part("cards")).not.toBeNull());
        // The desktop table has a header row; a kit's cards may use tables.
        expect(document.querySelector("thead")).toBeNull();
      });

      it("draws the table by default", async () => {
        mount("limit=10");
        await waitFor(() =>
          expect(document.querySelector("thead")).not.toBeNull()
        );
        expect(part("view-body")).toBeNull();
      });
    });
  });
}
