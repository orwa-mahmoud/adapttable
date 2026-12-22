/**
 * A kit table loads its library's language without the assistant's strings,
 * and with them, in the same step, when it composes a feature that brings
 * them.
 */
import { ASSISTANT_LABELS } from "@adapttable/core/binding";
import { getLabels } from "@adapttable/i18n/catalog";
import { loadTableLabels } from "@adapttable/i18n/table-labels";
import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, shallowRef, watch } from "vue";

import {
  createAdapterAgentApprovalFeature,
  createAdapterTableAssistantFeature,
} from "../src/assistant";
import { withAssistantLocaleLabels } from "../src/assistant/assistantLocaleLabels";
import type { StaticTableFeature } from "../src/features/tableFeature";
import { type KitEnvironment, useKitLocaleLabels } from "../src/kitEnvironment";

const ASSISTANT_KEYS = Object.keys(ASSISTANT_LABELS);
const assistant = withAssistantLocaleLabels(
  createAdapterTableAssistantFeature(() => null)
);
const approval = withAssistantLocaleLabels(
  createAdapterAgentApprovalFeature(() => null)
);

function mount(locale: string, initial: readonly StaticTableFeature[]) {
  const environment = shallowRef<KitEnvironment>({ locale });
  const features = shallowRef(initial);
  const seen: (object | undefined)[] = [];
  const scope = effectScope();
  const merged = scope.run(() => {
    const kit = useKitLocaleLabels(environment, () => features);
    watch(
      () => kit.value.labels,
      (labels) => seen.push(labels),
      {
        flush: "sync",
      }
    );
    return kit;
  });
  if (merged === undefined) throw new Error("the scope did not run");
  return { environment, features, merged, seen, scope };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useKitLocaleLabels", () => {
  it("loads a table's strings without the assistant's", async () => {
    const { merged, scope } = mount("ar-EG", []);
    const table = await loadTableLabels("ar");
    await vi.waitFor(() => {
      expect(merged.value.labels).toBe(table);
    });
    for (const key of ASSISTANT_KEYS)
      expect(merged.value.labels).not.toHaveProperty(key);
    scope.stop();
  });

  it.each([
    ["the assistant panel", assistant],
    ["the approval strip", approval],
  ])(
    "loads the assistant's strings with %s, in one update",
    async (_name, feature) => {
      const { merged, seen, scope } = mount("de", [feature]);
      await vi.waitFor(() => {
        expect(merged.value.labels).toEqual(getLabels("de"));
      });
      // Never the table's strings first and the assistant's after.
      expect(seen).toEqual([getLabels("de")]);
      scope.stop();
    }
  );

  it("loads no assistant strings for a feature that brings no loader", async () => {
    const bare = createAdapterTableAssistantFeature(() => null);
    const { merged, scope } = mount("de", [bare]);
    const table = await loadTableLabels("de");
    await vi.waitFor(() => {
      expect(merged.value.labels).toBe(table);
    });
    scope.stop();
  });

  it("loads the assistant's strings when the feature is composed later", async () => {
    const { features, merged, seen, scope } = mount("ja", []);
    const table = await loadTableLabels("ja");
    await vi.waitFor(() => {
      expect(merged.value.labels).toBe(table);
    });
    features.value = [assistant];
    await nextTick();
    await vi.waitFor(() => {
      expect(merged.value.labels).toEqual(getLabels("ja"));
    });
    // The table keeps its language while the second half arrives.
    expect(seen).not.toContain(undefined);
    scope.stop();
  });

  it("keeps one load for an equal list of features", async () => {
    const { features, merged, seen, scope } = mount("fr", [assistant]);
    await vi.waitFor(() => {
      expect(merged.value.labels).toEqual(getLabels("fr"));
    });
    features.value = [assistant];
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(seen).toHaveLength(1);
    scope.stop();
  });

  it("keeps the current strings and reports when a feature's half fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const broken: StaticTableFeature = {
      id: "broken",
      localeLabels: () => Promise.reject(new Error("assistant chunk failed")),
    };
    const { features, merged, scope } = mount("it", []);
    const table = await loadTableLabels("it");
    await vi.waitFor(() => {
      expect(merged.value.labels).toBe(table);
    });
    features.value = [broken];
    await nextTick();
    await vi.waitFor(() => {
      expect(log).toHaveBeenCalledWith(
        '[adapttable] labels for "it" did not load',
        expect.objectContaining({ message: "assistant chunk failed" })
      );
    });
    expect(merged.value.labels).toBe(table);
    scope.stop();
  });
});
