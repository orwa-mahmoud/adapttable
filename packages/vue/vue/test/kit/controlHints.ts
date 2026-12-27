import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { resolveLabels } from "@adapttable/core/locale";
import type { ColumnGroupToggleProps } from "@adapttable/vue";
import { expect } from "vitest";
import { type App, createApp, h, nextTick, type VNodeChild } from "vue";

/** A Vue kit as the shared control-hint suite drives it. */
export interface VueControlHintKit {
  /** The kit's button for collapsing a column group. */
  readonly columnGroupToggle: (props: ColumnGroupToggleProps) => VNodeChild;
  /** Draws one of the kit's buttons with the kit's hint. */
  readonly hinted: (hint: {
    readonly text: string;
    readonly name: string;
    readonly disabled?: boolean;
  }) => VNodeChild;
  /**
   * Whether the kit's tooltip is loaded on demand, so that a control nobody
   * has pointed at says its hint by the native `title`.
   */
  readonly nativeFirst?: boolean;
  /** Installs what the kit's components need on an app (a plugin). */
  readonly install?: (app: App) => void;
}

/**
 * The shared control-hint suite: a kit's tooltip shows a control's hint, and
 * the control keeps its own name and state.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function controlHintTests(
  kit: VueControlHintKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    const draw = async (
      render: () => VNodeChild,
      check: (button: HTMLElement) => void
    ): Promise<void> => {
      const host = document.createElement("div");
      document.body.append(host);
      const app = createApp({ render: () => h("div", [render()]) });
      kit.install?.(app);
      app.mount(host);
      try {
        await nextTick();
        await nextTick();
        const button = host.querySelector<HTMLElement>("button");
        if (!button) throw new Error("The kit drew no button");
        check(button);
      } finally {
        app.unmount();
        host.remove();
      }
    };

    for (const collapsed of [false, true]) {
      it(`a group toggle keeps its name and state when collapsed is ${collapsed}`, () =>
        draw(
          () =>
            kit.columnGroupToggle({
              cell: {
                key: "contact",
                id: "contact",
                label: "Contact",
                span: 2,
                collapsed,
                collapsible: true,
                hideLabel: false,
              },
              labels: resolveLabels(undefined),
              onToggle: () => undefined,
            }),
          (button) => {
            expect(button.getAttribute("aria-label")).toContain("Contact");
            expect(button.getAttribute("aria-expanded")).toBe(
              String(!collapsed)
            );
            expect(button.hasAttribute("title")).toBe(kit.nativeFirst === true);
          }
        ));
    }

    // A browser presses a focused button on Enter and Space only when nothing
    // cancelled the key.
    for (const [key, code] of [
      ["Enter", "Enter"],
      ["Enter", "NumpadEnter"],
      [" ", "Space"],
    ] as const) {
      it(`a hinted control is pressed with ${code}`, () =>
        draw(
          () => kit.hinted({ text: "Apply this view", name: "Mine" }),
          (button) => {
            button.focus();
            const pressed = button.dispatchEvent(
              new KeyboardEvent("keydown", {
                key,
                code,
                bubbles: true,
                cancelable: true,
              })
            );
            expect(pressed).toBe(true);
          }
        ));
    }

    it("a hint that says more than the name describes the control", () =>
      draw(
        () => kit.hinted({ text: "Apply this view", name: "Mine" }),
        (button) => {
          const [says, silent] = kit.nativeFirst
            ? ["title", "aria-description"]
            : ["aria-description", "title"];
          expect(button.getAttribute(says)).toBe("Apply this view");
          expect(button.hasAttribute(silent)).toBe(false);
        }
      ));

    it("a disabled control keeps its hint as a title", () =>
      draw(
        () => kit.hinted({ text: "Move up", name: "Move up", disabled: true }),
        (button) => expect(button.getAttribute("title")).toBe("Move up")
      ));
  });
}
