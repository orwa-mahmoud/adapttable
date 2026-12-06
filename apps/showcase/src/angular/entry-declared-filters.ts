import "../styles.css";
import "../hostControls.css";

import { provideZonelessChangeDetection } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";

import { AdaptDeclaredFiltersPage } from "./declaredFiltersPage";

document.documentElement.dataset.framework = "angular";

const container = document.getElementById("root");
if (!container) throw new Error("the showcase page has no #root to mount into");
container.replaceChildren(
  document.createElement("adapt-declared-filters-page")
);
await bootstrapApplication(AdaptDeclaredFiltersPage, {
  providers: [provideZonelessChangeDetection()],
});
