import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";
import { useColors } from "vuestic-ui";

import { DataTable } from "../src";

const cleanup: (() => void)[] = [];
afterEach(() => {
  for (const stop of cleanup.splice(0)) stop();
});

/** A table whose load failed, in one of Vuestic UI's colour presets. */
function failedTable(preset: "light" | "dark") {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({
    setup() {
      useColors().applyPreset(preset);
      return () =>
        h(DataTable, {
          data: [],
          columns: [{ key: "name" }],
          rowKey: () => "row",
          error: new Error("offline"),
          refetch: () => undefined,
        });
    },
  });
  app.mount(host);
  cleanup.push(() => {
    app.unmount();
    host.remove();
  });
  const color = (selector: string) =>
    host.querySelector<HTMLElement>(selector)?.style.color;
  return {
    alert: color(".va-alert__content"),
    retry: color('[data-adapttable-part="retry-button"]'),
  };
}

describe("the Retry button on a failed load", () => {
  it.each(["light", "dark"] as const)(
    "is written in the alert's own colour, %s",
    (preset) => {
      const { alert, retry } = failedTable(preset);
      expect(alert).toBeTruthy();
      expect(retry).toBe(alert);
    }
  );
});
