import test from "node:test";

import postcss from "postcss";

import { testBootstrapKitStyles } from "../../../../scripts/angular-bootstrap-kit-styles-suite.mjs";

await test("the packed stylesheet", (context) =>
  testBootstrapKitStyles(context, {
    kit: "ngx-bootstrap",
    packageRoot: new URL("../", import.meta.url),
    postcss,
  }));
