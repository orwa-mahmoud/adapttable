import "./kitStyles";
import "./styles.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { DeclaredFiltersDemo } from "./DeclaredFiltersDemo";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DeclaredFiltersDemo />
  </StrictMode>
);
