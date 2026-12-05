import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import {
  KIT_FEATURE_BARREL_REDIRECTS,
  KIT_FEATURE_BARREL_ROUTES,
} from "./kitFeatureBarrelMoves";

/** The routed specifiers, in kit order and export order, before this sharing. */
const ROUTE_HASH =
  "abfaf45ccdb60fd4f9d9dbd5bb0eff3461916c9b42a6254fa4076f02c2b725c6";

describe("kit feature barrel routes", () => {
  it("keeps every specifier the barrels shipped", () => {
    expect(
      createHash("sha256")
        .update(JSON.stringify(KIT_FEATURE_BARREL_ROUTES))
        .digest("hex")
    ).toBe(ROUTE_HASH);
  });

  it("sends the nine Angular kits through one plan", () => {
    const aria =
      KIT_FEATURE_BARREL_ROUTES["@adapttable/angular-aria/features"] ?? {};
    const taiga =
      KIT_FEATURE_BARREL_ROUTES["@adapttable/taiga-ui/features"] ?? {};
    expect(Object.keys(taiga)).toEqual(Object.keys(aria));
    for (const name of Object.keys(aria)) {
      expect(taiga[name]).toBe(
        (aria[name] ?? "").replace(
          "@adapttable/angular-aria/",
          "@adapttable/taiga-ui/"
        )
      );
    }
  });

  it("keeps a route that names another package", () => {
    expect(
      KIT_FEATURE_BARREL_ROUTES["@adapttable/vue-unstyled/features"]
        ?.ColumnResizeHandleOptions
    ).toBe("@adapttable/vue/adapter");
  });

  it("keeps the React barrel redirects", () => {
    expect(KIT_FEATURE_BARREL_REDIRECTS["@adapttable/mui/features"]).toBe(
      "@adapttable/react/features"
    );
  });
});
