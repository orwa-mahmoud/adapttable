import { resetDevWarnings } from "@adapttable/core/binding";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type {
  FeatureSlotKey,
  RowActionControl,
  TableFeature,
} from "@adapttable/vue";
import {
  type DataTableClassNames,
  featureSlotFillsOf,
  renderFeatureSlot,
} from "@adapttable/vue/adapter";
import {
  type cards,
  rowActions as bindingRowActions,
  rowPinning as bindingRowPinning,
} from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { type App, type Component, createApp, h, isVNode, nextTick } from "vue";

/** The props a kit's native row-action control receives. */
interface RowActionsControlProps {
  readonly controls: readonly RowActionControl<unknown>[];
  readonly label: string;
  readonly dir?: "ltr" | "rtl";
  readonly classNames: DataTableClassNames;
}

/** A Vue kit as the shared row-action presentation suite drives it. */
export interface VueRowActionsKit {
  /** The kit's `cards`. */
  readonly cards: typeof cards;
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** The kit's `rowActions` factory. */
  readonly rowActions: typeof bindingRowActions;
  /** The kit's `rowPinning` factory. */
  readonly rowPinning: typeof bindingRowPinning;
  /** The slot the kit's native row-action control fills. */
  readonly controlKey: FeatureSlotKey<RowActionsControlProps>;
  /** The kit's native row-action component. */
  readonly RowActions: Component;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

interface Row {
  id: string;
}

/**
 * The shared row-action presentation suite: a kit's native actions and
 * pinning share one control, and the binding-only factories name the kit's.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function lazyRowActionsTests(
  kit: VueRowActionsKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ describe, it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => cleanup.splice(0).forEach((dispose) => dispose()));

    async function drawn(
      features: readonly TableFeature<Row>[],
      forceMobile: boolean
    ) {
      resetDevWarnings();
      const warn = vi
        .spyOn(console, "warn")
        .mockImplementation(() => undefined);
      cleanup.push(() => warn.mockRestore());
      const host = document.createElement("div");
      document.body.append(host);
      const app = createApp({
        render: () =>
          h(kit.DataTable, {
            data: [{ id: "one" }],
            columns: [{ key: "id" }],
            rowKey: (row: Row) => row.id,
            features: [kit.cards(), features],
            forceMobile,
            urlSync: false,
          }),
      });
      kit.install?.(app);
      cleanup.push(() => {
        app.unmount();
        host.remove();
      });
      app.mount(host);
      await nextTick();
      await nextTick();
      return {
        row: host.querySelector('[data-row-id="one"]'),
        buttons: host.querySelectorAll(
          '[data-adapttable-part="action-button"]'
        ),
        said: warn.mock.calls.map((call) => call.join(" ")).join("\n"),
      };
    }

    describe("optional native row-action presentation", () => {
      it("shares one native slot across actions, pinning and either composition order", () => {
        const action = kit.rowActions<Row>([
          { key: "open", label: "Open", onClick: vi.fn() },
        ]);
        const pin = kit.rowPinning();
        expect(kit.controlKey.single).toBe(true);
        const props = {
          controls: [],
          label: "Row actions",
          classNames: {},
          dir: "rtl" as const,
        };
        for (const features of [
          [action],
          [pin],
          [action, pin],
          [pin, action],
        ]) {
          const fills = featureSlotFillsOf<Row>(features);
          const rendered = renderFeatureSlot(kit.controlKey, fills, props);
          expect(rendered).toHaveLength(1);
          const node = rendered[0];
          expect(isVNode(node)).toBe(true);
          if (!isVNode(node))
            throw new Error("Expected the native row-action component.");
          expect(node.type).toBe(kit.RowActions);
          expect(node.props?.controls).toBe(props.controls);
          expect(node.props?.label).toBe(props.label);
          expect(node.props?.classNames).toBe(props.classNames);
        }
      });

      for (const forceMobile of [false, true]) {
        it.each(["actions", "pinning"])(
          `names the kit's feature for binding-only %s and keeps the row, mobile=${String(forceMobile)}`,
          async (feature) => {
            const contribution =
              feature === "actions"
                ? bindingRowActions<Row>([
                    { key: "open", label: "Open", onClick: vi.fn() },
                  ])
                : bindingRowPinning();
            const { row, buttons, said } = await drawn(
              [contribution],
              forceMobile
            );
            expect(row).not.toBeNull();
            expect(buttons).toHaveLength(0);
            const [name, entry] =
              feature === "actions"
                ? ["rowActions", "row-actions"]
                : ["rowPinning", "row-pinning"];
            expect(said).toContain(`\`${name}()\``);
            expect(said).toContain(`\`/${entry}\``);
          }
        );
      }
    });
  });
}
