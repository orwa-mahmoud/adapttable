import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { ConfirmRequest } from "@adapttable/vue";
import type { rowActions } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared confirmation suite drives it. */
export interface VueConfirmKit extends VueKitTable {
  /** The kit's row-actions factory. */
  readonly rowActions: typeof rowActions;
}

interface Row {
  id: string;
  name: string;
}
const TABLE = {
  data: [{ id: "ada", name: "Ada" }],
  columns: [{ key: "name" }],
};

/**
 * A reader answers a confirmation after the app drew its page again, with the
 * row actions written in the template and so declared anew.
 *
 * @param kit - The kit's table and row actions.
 * @returns The tests, in order.
 */
export function confirmAcrossDrawsTests(
  kit: VueConfirmKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function ask(declare: (locked: boolean) => readonly unknown[]) {
      const asked: ConfirmRequest[] = [];
      const confirm = (request: ConfirmRequest) => {
        asked.push(request);
      };
      const { root, change, unmount } = await mountTable(kit, {
        ...TABLE,
        confirm,
        features: declare(false),
      });
      cleanup.push(unmount);
      const button = find(root, part("action-button"));
      (button.querySelector("button") ?? button).click();
      await settle();
      expect(asked).toHaveLength(1);
      return { change, answer: () => asked[0]?.onConfirm() };
    }

    it("runs a confirmed action after the page was drawn again", async () => {
      const archive = vi.fn();
      const declare = () => [
        kit.rowActions<Row>([
          {
            key: "archive",
            label: "Archive",
            confirm: {
              title: "Archive?",
              message: (row) => row.name,
              confirmLabel: "Archive",
            },
            onClick: (row) => archive(row.id),
          },
        ]),
      ];
      const { change, answer } = await ask(declare);
      await change({ features: declare() });
      answer();
      expect(archive).toHaveBeenCalledExactlyOnceWith("ada");
    });

    it("deletes a confirmed row after the page was drawn again", async () => {
      const remove = vi.fn();
      const declare = () => [
        kit.rowActions<Row>([], { onDeleteRow: (row) => remove(row.id) }),
      ];
      const { change, answer } = await ask(declare);
      await change({ features: declare() });
      answer();
      expect(remove).toHaveBeenCalledExactlyOnceWith("ada");
    });

    it("runs nothing once the app has disabled the action", async () => {
      const archive = vi.fn();
      const declare = (locked: boolean) => [
        kit.rowActions<Row>([
          {
            key: "archive",
            label: "Archive",
            isDisabled: () => locked,
            confirm: {
              title: "Archive?",
              message: (row) => row.name,
              confirmLabel: "Archive",
            },
            onClick: archive,
          },
        ]),
      ];
      const { change, answer } = await ask(declare);
      await change({ features: declare(true) });
      answer();
      expect(archive).not.toHaveBeenCalled();
    });
  });
}
