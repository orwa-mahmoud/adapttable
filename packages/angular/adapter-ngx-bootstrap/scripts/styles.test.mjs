import postcss from "postcss";

import { testBootstrapKitStyles } from "../../../../scripts/angular-bootstrap-kit-styles-suite.mjs";

await testBootstrapKitStyles({
  kit: "ngx-bootstrap",
  packageRoot: new URL("../", import.meta.url),
  postcss,
});
