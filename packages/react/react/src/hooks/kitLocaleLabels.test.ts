/**
 * A kit table loads its library's language without the assistant's strings,
 * and with them, in the same step, when it composes a feature that brings
 * them.
 */
import { ASSISTANT_LABELS } from "@adapttable/core/binding";
import { loadAssistantLabels } from "@adapttable/i18n/assistant-labels";
import { getLabels } from "@adapttable/i18n/catalog";
import { loadTableLabels } from "@adapttable/i18n/table-labels";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createAdapterAgentApprovalFeature } from "../adapterFeatures/agentApproval";
import { withAssistantLocaleLabels } from "../adapterFeatures/assistantLocaleLabels";
import { createAdapterTableAssistantFeature } from "../adapterFeatures/tableAssistant";
import type { StaticTableFeature } from "../features/tableFeature";
import { useKitLocaleLabels } from "./kitEnvironment";

const ASSISTANT_KEYS = Object.keys(ASSISTANT_LABELS);
const assistant = withAssistantLocaleLabels(
  createAdapterTableAssistantFeature(() => null)
);
const approval = withAssistantLocaleLabels(
  createAdapterAgentApprovalFeature(() => null)
);
const plain: StaticTableFeature = { id: "plain" };

interface Props {
  locale: string | undefined;
  features: readonly StaticTableFeature[] | undefined;
}

function mount(initialProps: Props) {
  const seen: (object | undefined)[] = [];
  const hook = renderHook(
    ({ locale, features }: Props) => {
      const labels = useKitLocaleLabels(locale, features);
      seen.push(labels);
      return labels;
    },
    { initialProps }
  );
  return { ...hook, seen };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useKitLocaleLabels", () => {
  it("loads a table's strings without the assistant's", async () => {
    const { result } = mount({ locale: "ar-EG", features: [plain] });
    expect(result.current).toBeUndefined();
    const table = await loadTableLabels("ar");
    await waitFor(() => {
      expect(result.current).toBe(table);
    });
    for (const key of ASSISTANT_KEYS)
      expect(result.current).not.toHaveProperty(key);
    expect(result.current?.search).toBe(getLabels("ar").search);
  });

  it.each([
    ["the assistant panel", assistant],
    ["the approval strip", approval],
  ])(
    "loads the assistant's strings with %s, in one update",
    async (_name, feature) => {
      const { result, seen } = mount({
        locale: "de",
        features: [plain, feature],
      });
      await waitFor(() => {
        expect(result.current).toEqual(getLabels("de"));
      });
      // Never the table's strings first and the assistant's after.
      expect(seen.filter((labels) => labels !== undefined)).toEqual([
        getLabels("de"),
      ]);
    }
  );

  it("loads no assistant strings for a feature that brings no loader", async () => {
    const bare = createAdapterTableAssistantFeature(() => null);
    const { result } = mount({ locale: "de", features: [bare] });
    const table = await loadTableLabels("de");
    await waitFor(() => {
      expect(result.current).toBe(table);
    });
  });

  it("keeps one load for features rebuilt on every render", async () => {
    const { result, rerender, seen } = mount({
      locale: "fr",
      features: [assistant],
    });
    await waitFor(() => {
      expect(result.current).toEqual(getLabels("fr"));
    });
    const first = result.current;
    rerender({ locale: "fr", features: [assistant] });
    rerender({ locale: "fr", features: [[assistant]] as never });
    await Promise.resolve();
    expect(result.current).toBe(first);
    expect(new Set(seen.filter((labels) => labels !== undefined)).size).toBe(1);
  });

  it("loads the assistant's strings when the feature is composed later", async () => {
    const { result, rerender, seen } = mount({ locale: "ja", features: [] });
    const table = await loadTableLabels("ja");
    await waitFor(() => {
      expect(result.current).toBe(table);
    });
    const before = seen.length;
    rerender({ locale: "ja", features: [assistant] });
    await waitFor(() => {
      expect(result.current).toEqual(getLabels("ja"));
    });
    // The table keeps its language while the second half arrives.
    expect(seen.slice(before)).not.toContain(undefined);
  });

  it("stays unset without a locale and for a language without labels", async () => {
    const { result, rerender } = mount({
      locale: undefined,
      features: [assistant],
    });
    expect(result.current).toBeUndefined();
    rerender({ locale: "sv", features: [assistant] });
    await loadAssistantLabels("sv");
    await Promise.resolve();
    expect(result.current).toBeUndefined();
  });

  it("keeps the current strings and reports when a feature's half fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const broken: StaticTableFeature = {
      id: "broken",
      localeLabels: () => Promise.reject(new Error("assistant chunk failed")),
    };
    const { result, rerender } = mount({ locale: "it", features: [] });
    const table = await loadTableLabels("it");
    await waitFor(() => {
      expect(result.current).toBe(table);
    });
    rerender({ locale: "it", features: [broken] });
    await waitFor(() => {
      expect(log).toHaveBeenCalledWith(
        '[adapttable] labels for "it" did not load',
        expect.objectContaining({ message: "assistant chunk failed" })
      );
    });
    expect(result.current).toBe(table);
  });
});
