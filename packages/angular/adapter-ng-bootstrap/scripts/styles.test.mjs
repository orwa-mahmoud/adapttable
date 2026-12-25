import postcss from "postcss";

import { testBootstrapKitStyles } from "../../../../scripts/angular-bootstrap-kit-styles-suite.mjs";

await testBootstrapKitStyles({
  kit: "ng-bootstrap",
  packageRoot: new URL("../", import.meta.url),
  postcss,
});
