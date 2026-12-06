/** Compile upstream Bootstrap, then bound every rule to this kit's host. */
import path from "node:path";
import { fileURLToPath } from "node:url";

import sass from "sass";

import { buildAngularBootstrapKitStyles } from "../../../../scripts/angular-bootstrap-kit-build-styles.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
await buildAngularBootstrapKitStyles({
  scope: ".adapttable-ngx-bootstrap",
  animationPrefix: "adapttable-ngx-bootstrap",
  packageRoot: root,
  sass,
});
