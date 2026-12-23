/** The React starter init writes type-checks inside each kit's own package. */
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { KITS } from "./detect";
import { starterComponent } from "./scaffold";
import { STARTER_PATH } from "./templates/react";
import { diagnose, workspaceFolders } from "./typeCheckInPackage";

describe("init's React starter", () => {
  const folders = workspaceFolders();

  it.each(KITS.filter((info) => (info.framework ?? "react") === "react"))(
    "type-checks against the built $kit adapter",
    (info) => {
      const folder = folders.get(info.adapter);
      expect(folder, info.adapter).toBeDefined();
      const file = join(folder ?? "", STARTER_PATH);
      expect(diagnose(new Map([[file, starterComponent(info)]]))).toEqual([]);
    },
    120_000
  );

  it("reports a starter that does not type-check", () => {
    const folder = folders.get("@adapttable/unstyled") ?? "";
    const broken = starterComponent(
      KITS.find((k) => k.kit === "unstyled")!
    ).replace("rowKey={(r) => r.id}", "rowKey={(r) => r.missing}");
    expect(
      diagnose(new Map([[join(folder, STARTER_PATH), broken]]))
    ).not.toEqual([]);
  });
});
