/**
 * Media queries as signals: they follow the viewport, read false where there
 * is no `matchMedia`, and work inside an injection context.
 */
import {
  ApplicationRef,
  Component,
  createComponent,
  EnvironmentInjector,
  inject,
  Injector,
  type Signal,
  signal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { injectMediaQuery } from "./mediaQuery";
import {
  ADAPTTABLE_KIT_MOTION_OFF,
  injectPrefersReducedMotion,
} from "./prefersReducedMotion";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("injectMediaQuery", () => {
  it("follows the query as the viewport changes", () => {
    let listener: ((event: { matches: boolean }) => void) | undefined;
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener: (_type: string, next: typeof listener) => {
        listener = next;
      },
      removeEventListener: () => undefined,
    }));
    const wide = TestBed.runInInjectionContext(() =>
      injectMediaQuery("(min-width: 900px)")
    );
    expect(wide()).toBe(false);
    listener!({ matches: true });
    expect(wide()).toBe(true);
  });

  it("reads false where there is no matchMedia, as on the server", () => {
    vi.stubGlobal("matchMedia", undefined);
    const reduced = TestBed.runInInjectionContext(() =>
      injectPrefersReducedMotion()
    );
    expect(reduced()).toBe(false);
  });

  it("stays still when the reader asks for less motion, whatever a UI library says", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ADAPTTABLE_KIT_MOTION_OFF,
          useValue: signal(false).asReadonly(),
        },
      ],
    });
    const reduced = TestBed.runInInjectionContext(() =>
      injectPrefersReducedMotion()
    );
    expect(reduced()).toBe(true);
    TestBed.resetTestingModule();
  });

  it("stays still when a UI library turns motion off", () => {
    vi.stubGlobal("matchMedia", undefined);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ADAPTTABLE_KIT_MOTION_OFF,
          useValue: signal(true).asReadonly(),
        },
      ],
    });
    const reduced = TestBed.runInInjectionContext(() =>
      injectPrefersReducedMotion()
    );
    expect(reduced()).toBe(true);
    TestBed.resetTestingModule();
  });
});

/** A component that asks for the viewport as it is made, and once more later. */
@Component({ selector: "adapt-viewport-probe", template: "" })
class ViewportProbe {
  private readonly injector = inject(Injector);
  readonly early = injectMediaQuery("(max-width: 768px)");
  /** A second query, asked for after the constructor, as the table's is. */
  late(): Signal<boolean> {
    return injectMediaQuery("(max-width: 768px)", {
      injector: this.injector,
    });
  }
}

describe("injectMediaQuery in a component Angular hydrates", () => {
  function mount(serverDrawn: boolean) {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    const hostElement = document.createElement("adapt-viewport-probe");
    // The mark Angular's server render leaves on a component's element.
    if (serverDrawn) hostElement.setAttribute("ngh", "0");
    document.body.append(hostElement);
    const application = TestBed.inject(ApplicationRef);
    const probe = createComponent(ViewportProbe, {
      environmentInjector: TestBed.inject(EnvironmentInjector),
      hostElement,
    });
    return { application, hostElement, probe };
  }

  it("starts from the server's answer and takes the viewport's after the first draw", () => {
    const { application, hostElement, probe } = mount(true);
    // Hydration removes the mark once the component exists.
    hostElement.removeAttribute("ngh");
    const late = probe.instance.late();
    expect(probe.instance.early()).toBe(false);
    expect(late()).toBe(false);
    application.attachView(probe.hostView);
    application.tick();
    expect(probe.instance.early()).toBe(true);
    expect(late()).toBe(true);
    // A query asked for after that draw reads the viewport at once.
    expect(probe.instance.late()()).toBe(true);
    probe.destroy();
    hostElement.remove();
  });

  it("reads the viewport at once in a component drawn in the browser", () => {
    const { probe, hostElement } = mount(false);
    expect(probe.instance.early()).toBe(true);
    expect(probe.instance.late()()).toBe(true);
    probe.destroy();
    hostElement.remove();
  });
});
