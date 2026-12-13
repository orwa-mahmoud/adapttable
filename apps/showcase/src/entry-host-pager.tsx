import "./kitStyles";
import "./styles.css";
import "./hostControls.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { SITE_SURFACE } from "../../../scripts/site-events.mjs";
import { HostPagerDemo } from "./HostPagerDemo";
import { PageShell } from "./PageShell";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PageShell active="host-pager" root=".." surface={SITE_SURFACE.demoLab}>
      {() => <HostPagerDemo />}
    </PageShell>
  </StrictMode>
);
