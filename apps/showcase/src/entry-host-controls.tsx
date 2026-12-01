import "./kitStyles";
import "./styles.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { SITE_SURFACE } from "../../../scripts/site-events.mjs";
import { HostControlsDemo } from "./HostControlsDemo";
import { PageShell } from "./PageShell";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PageShell active="host-controls" root=".." surface={SITE_SURFACE.demoLab}>
      {() => <HostControlsDemo />}
    </PageShell>
  </StrictMode>
);
