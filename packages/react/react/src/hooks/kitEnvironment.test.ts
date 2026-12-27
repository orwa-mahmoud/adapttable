import { loadLabels } from "@adapttable/i18n";
import { getLabels } from "@adapttable/i18n/catalog";
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useLocaleLabels } from "./kitEnvironment";

describe("useLocaleLabels", () => {
  it("loads the labels of the library locale and drops them when it changes", async () => {
    const initialProps: { locale: string | undefined } = { locale: "ar-EG" };
    const { result, rerender } = renderHook(
      ({ locale }: { locale: string | undefined }) => useLocaleLabels(locale),
      { initialProps }
    );
    expect(result.current).toBeUndefined();
    await waitFor(() => {
      expect(result.current).toBe(getLabels("ar"));
    });

    rerender({ locale: "de" });
    expect(result.current).toBeUndefined();
    await waitFor(() => {
      expect(result.current).toBe(getLabels("de"));
    });

    rerender({ locale: undefined });
    expect(result.current).toBeUndefined();
  });

  it("keeps the last language asked for when an earlier one arrives after it", async () => {
    const { result, rerender } = renderHook(
      ({ locale }: { locale: string }) => useLocaleLabels(locale),
      { initialProps: { locale: "fr" } }
    );
    rerender({ locale: "ja" });
    await act(async () => {
      await loadLabels("ja");
      await loadLabels("fr");
    });
    await waitFor(() => {
      expect(result.current).toBe(getLabels("ja"));
    });
  });

  it("stays unset for a language without labels", async () => {
    const { result } = renderHook(() => useLocaleLabels("sv"));
    await act(async () => {
      await loadLabels("sv");
    });
    expect(result.current).toBeUndefined();
  });
});
