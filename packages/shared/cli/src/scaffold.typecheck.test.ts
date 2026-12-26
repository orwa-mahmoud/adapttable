/**
 * The starter init writes type-checks inside each kit's own package, against
 * the built adapter. Vue's starter is a single-file component, which its own
 * build test compiles.
 */
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { kitInfo, KITS } from "./detect";
import { scaffoldFiles, starterComponent } from "./scaffold";
import { STARTER_PATH } from "./templates/react";
import { diagnose, workspaceFolders } from "./typeCheckInPackage";

describe("init's starter component", () => {
  const folders = workspaceFolders();

  it.each(KITS.filter((info) => info.framework !== "vue"))(
    "type-checks against the built $kit adapter",
    (info) => {
      const folder = folders.get(info.adapter);
      expect(folder, info.adapter).toBeDefined();
      const [starter] = scaffoldFiles(info);
      expect(starter).toBeDefined();
      const file = join(folder ?? "", starter?.path ?? "");
      expect(diagnose(new Map([[file, starter?.contents ?? ""]]))).toEqual([]);
    },
    120_000
  );

  it("reports a starter that does not type-check", () => {
    const folder = folders.get("@adapttable/unstyled") ?? "";
    const broken = starterComponent(kitInfo("unstyled")).replace(
      "rowKey={(r) => r.id}",
      "rowKey={(r) => r.missing}"
    );
    expect(
      diagnose(new Map([[join(folder, STARTER_PATH), broken]]))
    ).not.toEqual([]);
  });
});
