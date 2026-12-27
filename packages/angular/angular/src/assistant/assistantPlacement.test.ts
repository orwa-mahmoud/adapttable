/**
 * Whether the floating assistant fits, in a page a server drew.
 */
import {
  ApplicationRef,
  Component,
  createComponent,
  EnvironmentInjector,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { injectAssistantFloatingFits } from "./assistantPlacement";

@Component({ selector: "adapt-fits-probe", template: "" })
class FitsProbe {
  readonly fits = injectAssistantFloatingFits();
}

function mount(serverDrawn: boolean) {
  const hostElement = document.createElement("adapt-fits-probe");
  // The mark Angular's server render leaves on a component's element.
  if (serverDrawn) hostElement.setAttribute("ngh", "0");
  document.body.append(hostElement);
  const probe = createComponent(FitsProbe, {
    environmentInjector: TestBed.inject(EnvironmentInjector),
    hostElement,
  });
  return { application: TestBed.inject(ApplicationRef), hostElement, probe };
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe("injectAssistantFloatingFits on a phone", () => {
  it("keeps the server's window for the first draw, then takes the page's width", () => {
    vi.stubGlobal("innerWidth", 390);
    const { application, hostElement, probe } = mount(true);
    // Hydration removes the mark once the component exists.
    hostElement.removeAttribute("ngh");
    expect(probe.instance.fits()).toBe(true);
    application.attachView(probe.hostView);
    application.tick();
    expect(probe.instance.fits()).toBe(false);
    probe.destroy();
  });

  it("reads the width at once in a page the browser drew", () => {
    vi.stubGlobal("innerWidth", 390);
    const { probe } = mount(false);
    expect(probe.instance.fits()).toBe(false);
    probe.destroy();
  });
});
