import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { grouping } from "@adapttable/vue/features";
import { expect } from "vitest";
import {
  type App,
  type Component,
  createApp,
  h,
  nextTick,
  shallowRef,
} from "vue";

import { selection } from "../../src/features/headlessFactories";

/** A Vue kit as the shared refused-selection suite drives it. */
export interface VueRefusedSelectionKit {
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** The kit's grouping factory. */
  readonly grouping: typeof grouping;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

interface Row {
  id: string;
  name: string;
  team: string;
}

const ROWS: Row[] = [
  { id: "1", name: "Ada", team: "Core" },
  { id: "2", name: "Grace", team: "Core" },
  { id: "3", name: "Linus", team: "Kits" },
];

const BOX =
  'input[type="checkbox"]:not([aria-hidden="true"]), [role="checkbox"]';

/** The checkbox assistive technology meets inside `scope`, or `scope` itself. */
function boxIn(scope: Element | null): HTMLElement {
  if (!scope) throw new Error("the checkbox's place is not drawn");
  const box = scope.matches(BOX)
    ? scope
    : (scope.querySelector(BOX) ?? scope.closest(BOX));
  if (!(box instanceof HTMLElement))
    throw new Error("no checkbox is drawn in its place");
  return box;
}

/** The name a screen reader announces for `box`. */
function accessibleName(box: HTMLElement): string {
  const own = box.getAttribute("aria-label");
  if (own) return own;
  const labelledBy = box.getAttribute("aria-labelledby");
  if (labelledBy)
    return labelledBy
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ")
      .trim();
  const labels = box instanceof HTMLInputElement ? [...(box.labels ?? [])] : [];
  return labels
    .map((label) => label.textContent)
    .join(" ")
    .trim();
}

function isChecked(box: HTMLElement): boolean {
  return box instanceof HTMLInputElement
    ? box.checked
    : box.getAttribute("aria-checked") === "true";
}

async function settle(): Promise<void> {
  for (let turn = 0; turn < 4; turn += 1) {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

interface Place {
  readonly place: string;
  readonly label: string;
  readonly mobile: boolean;
  readonly grouped: boolean;
  readonly asked: readonly string[];
  readonly find: (root: Element) => Element | null;
}

const PLACES: readonly Place[] = [
  {
    place: "row",
    label: "Select row",
    mobile: false,
    grouped: false,
    asked: ["1"],
    find: (root) => root.querySelector('tbody [data-row-id="1"]'),
  },
  {
    place: "header",
    label: "Select all",
    mobile: false,
    grouped: false,
    asked: ["1", "2", "3"],
    find: (root) => root.querySelector("thead"),
  },
  {
    place: "card",
    label: "Select row",
    mobile: true,
    grouped: false,
    asked: ["1"],
    find: (root) => root.querySelector('[data-row-id="1"]'),
  },
  {
    place: "group",
    label: "Select row: Core",
    mobile: false,
    grouped: true,
    asked: ["1", "2"],
    find: (root) => root.querySelector('[data-adapttable-part="group-select"]'),
  },
  {
    place: "group card",
    label: "Select row: Core",
    mobile: true,
    grouped: true,
    asked: ["1", "2"],
    find: (root) => root.querySelector('[data-adapttable-part="group-select"]'),
  },
];

/**
 * The shared refused-selection suite: a host that keeps `selectedIds` as it
 * was sees the clicked checkbox go back, every time, and every checkbox
 * carries its name where a screen reader reads it.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function refusedSelectionTests(
  kit: VueRefusedSelectionKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    for (const { place, label, mobile, grouped, asked, find } of PLACES) {
      it(`names a ${place} checkbox and puts it back when the host refuses, every time`, async () => {
        const selected = shallowRef<readonly string[]>([]);
        const changes: string[][] = [];
        const root = document.createElement("div");
        document.body.append(root);
        const features = [
          selection({
            selectedIds: () => selected.value,
            onSelectionChange: (ids) =>
              changes.push([...ids].sort((a, b) => a.localeCompare(b))),
          }),
          ...(grouped ? [kit.grouping("team")] : []),
        ];
        const app = createApp({
          setup() {
            return () =>
              h(kit.DataTable, {
                data: ROWS,
                columns: [
                  { key: "name", header: "Name" },
                  { key: "team", header: "Team" },
                ],
                rowKey: (row: Row) => row.id,
                forceMobile: mobile,
                urlSync: false,
                features,
              });
          },
        });
        kit.install?.(app);
        try {
          app.mount(root);
          await settle();
          const box = () => boxIn(find(root));
          expect(accessibleName(box())).toBe(label);
          for (const times of [1, 2]) {
            box().click();
            await settle();
            expect(changes).toHaveLength(times);
            expect(changes.at(-1)).toEqual(asked);
            expect(isChecked(box())).toBe(false);
          }
          selected.value = asked;
          await settle();
          expect(isChecked(box())).toBe(true);
        } finally {
          app.unmount();
          root.remove();
        }
      });
    }
  });
}
