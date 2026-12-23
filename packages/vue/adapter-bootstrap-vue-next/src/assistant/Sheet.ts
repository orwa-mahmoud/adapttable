import {
  type TableAssistantSheetProps,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { BOffcanvas } from "bootstrap-vue-next";
import { defineComponent, h, type PropType, shallowRef } from "vue";

import { firstTabbable, trapTab } from "../controls/focusTrap";
import { drawerPlacement } from "../overlays/drawerPlacement";
import { useKitRelease } from "../overlays/kitRelease";

interface HideRequest {
  readonly trigger?: string | null;
  preventDefault(): void;
}

/**
 * Chrome chooses initial and return focus; the BootstrapVue Next offcanvas
 * owns the portal and the backdrop, and the sheet holds Tab inside itself. Escape and
 * backdrop dismissal become one close request to the host, and the sheet
 * stays open until the host closes it.
 */
export const BvnAssistantSheet = defineComponent(
  (props: TableAssistantSheetProps) => {
    const active = useScopeActivity();
    const release = useKitRelease();
    const requestClose = () => {
      if (active.value && props.open) props.onClose();
    };
    const body = shallowRef<HTMLElement | null>(null);
    // An Escape from an overlay inside the sheet (a menu, a list, a dialog)
    // belongs to that overlay; the sheet closes only on its own.
    const fromInnerOverlay = (event: KeyboardEvent, sheet: Element | null) => {
      const target = event.target;
      if (!(target instanceof Element) || !sheet) return false;
      const inner = target.closest(
        '[role="menu"], [role="listbox"], [role="dialog"]'
      );
      return inner !== null && inner !== sheet && sheet.contains(inner);
    };
    const keydown = (event: KeyboardEvent) => {
      const dialog = body.value?.closest<HTMLElement>('[role="dialog"]');
      if (dialog && trapTab(event, dialog)) return;
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing)
        return;
      if (fromInnerOverlay(event, dialog ?? null)) return;
      event.preventDefault();
      event.stopPropagation();
      requestClose();
    };
    // The sheet shows its panel after its enter motion, so focus the chrome
    // placed while it was hidden never lands. Once it is shown, focus moves
    // to the conversation's input, or else its first control.
    const focusContent = () => {
      const current = body.value;
      if (!current || !props.open) return;
      if (current.contains(current.ownerDocument.activeElement)) return;
      (
        current.querySelector<HTMLElement>(
          '[data-adapttable-part="assistant-input"]'
        ) ??
        firstTabbable(current) ??
        current.closest<HTMLElement>('[role="dialog"]') ??
        current
      ).focus({ preventScroll: true });
    };
    return () => {
      if (!active.value) return null;
      return h(
        BOffcanvas,
        {
          modelValue: props.open && !release.releasing.value,
          placement: drawerPlacement(
            props.dir,
            typeof window === "undefined" ? undefined : window
          ),
          // Relative to the viewport's layout box, which excludes a classic
          // scrollbar or a reserved gutter; 100vw does not.
          width: "min(28rem, 100%)",
          noHeader: true,
          lazy: true,
          unmountLazy: true,
          // Chrome chooses the initial focus, so the sheet must not.
          focus: false,
          // The sheet holds Tab inside itself (see `trapTab`).
          noTrap: true,
          noCloseOnEsc: true,
          bodyClass: "p-3",
          "aria-label": props.label,
          "aria-labelledby": undefined,
          "data-adapttable-part": props.part,
          dir: props.dir,
          class: [
            "adapttable-bootstrap-vue-next-assistant-sheet",
            props.className,
          ],
          onKeydown: keydown,
          onShown: focusContent,
          onShow: release.show,
          onHidden: release.hidden,
          // A press on the backdrop asks the host to close; the sheet follows
          // the `open` it is given.
          onHide: (event: HideRequest) => {
            if (event.trigger !== "backdrop") {
              release.hide();
              return;
            }
            event.preventDefault();
            requestClose();
          },
        },
        {
          default: () =>
            h(
              "div",
              {
                ref: (element: unknown) => {
                  body.value = element instanceof HTMLElement ? element : null;
                },
                // A definite height, so the surface inside fills the sheet.
                style: { blockSize: "100%" },
              },
              [props.children]
            ),
        }
      );
    };
  },
  {
    name: "BvnAssistantSheet",
    props: {
      label: { type: String as PropType<TableAssistantSheetProps["label"]> },
      part: { type: String as PropType<TableAssistantSheetProps["part"]> },
      className: {
        type: String as PropType<TableAssistantSheetProps["className"]>,
      },
      dir: { type: String as PropType<TableAssistantSheetProps["dir"]> },
      open: {
        type: Boolean as PropType<TableAssistantSheetProps["open"]>,
        default: undefined,
      },
      onClose: {
        type: Function as PropType<TableAssistantSheetProps["onClose"]>,
      },
      children: {
        type: [String, Number, Boolean, Array, Object] as PropType<
          TableAssistantSheetProps["children"]
        >,
        default: undefined,
      },
    },
  }
);
