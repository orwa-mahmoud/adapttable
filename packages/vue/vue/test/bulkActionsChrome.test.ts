import { resolveLabels } from "@adapttable/core/locale";
import { expect, it } from "vitest";
import { createApp, h, nextTick, shallowRef } from "vue";

import {
  BulkActionsChrome,
  type BulkActionsChromeProps,
} from "../src/actions/simpleChrome";

it("says when the selection grows to every matching row", async () => {
  const labels = resolveLabels({});
  const all = shallowRef(false);
  const host = document.createElement("div");
  const app = createApp({
    render: () =>
      BulkActionsChrome({
        dir: "ltr",
        labels,
        model: {
          count: all.value ? 40 : 2,
          actions: [],
          pending: null,
          banner: {
            expandable: !all.value,
            scope: { allMatching: all.value },
            banner: all.value
              ? { text: "All 40 selected", action: "Clear", command: "clear" }
              : {
                  text: "2 on this page",
                  action: "Select all",
                  command: "all",
                },
          },
        } as unknown as BulkActionsChromeProps["model"],
        slots: { Button: ({ attrs, label }) => h("button", attrs, label) },
      }),
  });
  app.mount(host);
  // A status speaks when its text changes, so it stands there beforehand.
  const status = [...host.querySelectorAll("output,[role=status]")].find(
    (element) => element.textContent === "2 on this page"
  );
  expect(status).toBeDefined();
  all.value = true;
  await nextTick();
  expect(host.contains(status ?? null)).toBe(true);
  expect(status?.textContent).toBe("All 40 selected");
  app.unmount();
});
