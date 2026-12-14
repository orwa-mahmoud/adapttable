import "../styles.css";
import "../hostControls.css";

import { provideZonelessChangeDetection } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";

import { AdaptHostPagerPage } from "./hostPagerPage";

document.documentElement.dataset.framework = "angular";

const container = document.getElementById("root");
if (!container) throw new Error("the showcase page has no #root to mount into");
container.replaceChildren(document.createElement("adapt-host-pager-page"));
await bootstrapApplication(AdaptHostPagerPage, {
  providers: [provideZonelessChangeDetection()],
});
