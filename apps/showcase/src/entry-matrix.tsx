import "./kitStyles";
import "./styles.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { SITE_SURFACE } from "../../../scripts/site-events.mjs";
import { resolveMatrixRoute, showcaseRootPath } from "./matrix/content";
import { preloadMatrixDemo } from "./matrix/featureBodies";
import { MatrixPage } from "./matrix/MatrixPage";
import { PageShell } from "./PageShell";

/**
 * The one entry every adapter × feature page boots.
 *
 * Which page this is comes from `#root`'s `data-matrix-page` — written into
 * the served HTML by `scripts/build-showcase-html.mjs`. Reading it from the
 * markup rather than from `location.pathname` is what lets the dev server
 * (`/mantine/saved-views/`) and the published site (`/react/demo/mantine/…`) boot the
 * same file without either one having to know the other's mount point.
 */
const container = document.getElementById("root");
if (!container) throw new Error("the showcase page has no #root to mount into");

/** The framework this entry serves: the kits whose matrix pages boot it. */
const FRAMEWORK = "react";

const id = container.dataset.matrixPage ?? "";
const route = resolveMatrixRoute(id, FRAMEWORK);
if (!route) {
  // The page's static copy stays on screen rather than being replaced by a
  // blank root, and the fault is reported instead of being swallowed.
  throw new Error(
    `the matrix does not build a ${FRAMEWORK} page called "${id}"`
  );
}

/** The showcase root, reached by `..` from an adapter landing and `../..` from a feature page. */
const root = showcaseRootPath(
  "..".concat("/..".repeat(id.split("/").length - 1))
);

// The demo's code is fetched before the first render, so the page draws its
// table at once rather than a placeholder first. The static copy the HTML
// ships stays on screen meanwhile. A fetch that fails is reported here, and
// the page still renders: its demo then fails where a reader can see it.
try {
  await preloadMatrixDemo(route.feature?.slug ?? null, route.adapter.key);
} catch (error) {
  console.error(`Preloading the demo of the "${id}" page failed`, error);
}

createRoot(container).render(
  <StrictMode>
    <PageShell active={id} root={root} surface={SITE_SURFACE.demoKit}>
      {(dark) => <MatrixPage route={route} dark={dark} root={root} />}
    </PageShell>
  </StrictMode>
);
