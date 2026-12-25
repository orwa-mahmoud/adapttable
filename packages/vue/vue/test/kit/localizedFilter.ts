import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type filters, urlState } from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { type App, type Component, createApp, h } from "vue";

/** A Vue kit as the shared localized-filter suite drives it. */
export interface VueLocalizedFilterKit {
  /** The kit's name, as test titles show it. */
  readonly name: string;
  /** The kit's `DataTable`. */
  readonly DataTable: Component;
  /** The kit's filters factory. */
  readonly filters: typeof filters;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

interface Place {
  id: string;
  cityEn: string;
  cityAr: string;
}

/** A listed filter reads the field its translated column shows. */
export function localizedFilterTests(
  kit: VueLocalizedFilterKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it(`filters a translated column from a shared link (${kit.name})`, async () => {
      let search = "f_city=Dubai";
      const urlAdapter = {
        getSearch: () => search,
        setSearch(next: string) {
          search = next.replace(/^\?/, "");
        },
        subscribe: () => () => undefined,
      };
      const features = [
        kit.filters<Place>([
          { key: "city", type: "select", label: "City", options: "auto" },
        ]),
      ];
      const root = document.createElement("div");
      document.body.append(root);
      const app = createApp({
        render: () =>
          h(kit.DataTable, {
            data: [
              { id: "1", cityEn: "Dubai", cityAr: "دبي" },
              { id: "2", cityEn: "Amman", cityAr: "عمّان" },
            ],
            columns: [
              {
                key: "city",
                header: "City",
                i18n: { en: "cityEn", ar: "cityAr" },
              },
            ],
            rowKey: (row: Place) => row.id,
            locale: "en",
            forceMobile: false,
            features: [urlState({ adapter: urlAdapter }), ...features],
          }),
      });
      kit.install?.(app);
      app.mount(root);
      try {
        await vi.waitFor(() => {
          expect(
            [
              ...root.querySelectorAll<HTMLElement>(
                '[data-adapttable-part="row"]'
              ),
            ].map((row) => row.dataset.rowId)
          ).toEqual(["1"]);
        });
      } finally {
        app.unmount();
        root.remove();
      }
    });
  });
}
