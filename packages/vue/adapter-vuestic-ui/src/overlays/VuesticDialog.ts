import { scheduleTick } from "@adapttable/vue/adapter";
import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  type PropType,
  shallowRef,
  Teleport,
  useId,
  type VNodeChild,
  watch,
} from "vue";
import { VaModal } from "vuestic-ui";

import { firstTabbable, trapTab } from "../controls/focusTrap";

export type DialogDismissReason = "escape" | "outside";

/**
 * A Vuestic UI modal the table opens and closes. The modal keeps its overlay,
 * motion, stacking, scroll lock and outside-click test; the table closes what
 * the modal leaves open:
 *
 * - It renders nothing on a server or before hydration ends, so a modal that
 *   is open at first paint never meets a server teleport.
 * - Focus moves into it when it opens and returns to the element that opened
 *   it when it closes.
 * - A visible title names it through `aria-labelledby`, which the modal takes
 *   from its `title` prop; without one, `label` names it.
 * - Tab stays inside it, and Escape closes it only when no inner control
 *   claimed the key first.
 * - `sheet` draws it against the inline end edge, full height, as a drawer.
 */
export const VuesticDialog = defineComponent(
  (
    props: {
      readonly open: boolean;
      readonly label?: string;
      readonly title?: VNodeChild;
      /** The id of the element that describes the dialog. */
      readonly describedBy?: string;
      readonly dir?: "ltr" | "rtl";
      readonly container?: HTMLElement;
      readonly className?: string;
      readonly part?: string;
      readonly width?: string;
      readonly sheet?: boolean;
      /**
       * The content carries `role="dialog"` and its own name, so the modal's
       * root steps back to a presentational wrapper.
       */
      readonly innerDialog?: boolean;
      /** Part name and class for the overlay behind the dialog. */
      readonly backdropPart?: string;
      readonly backdropClassName?: string;
      readonly dismissOnOutside?: boolean;
      readonly onDismiss: (reason: DialogDismissReason) => void;
      readonly initialFocus?: (dialog: HTMLElement) => HTMLElement | null;
      readonly returnFocus?: boolean;
      readonly footer?: VNodeChild;
      /** Called once the closing motion has ended. */
      readonly afterClose?: () => void;
    },
    { slots }
  ) => {
    const titleId = useId();
    const mounted = shallowRef(false);
    const entry = shallowRef<HTMLElement | null>(null);
    let opener: Element | null = null;
    onMounted(() => {
      mounted.value = true;
    });
    /** The modal's `role="dialog"` root, present while it is open or closing. */
    const modal = () =>
      entry.value?.querySelector<HTMLElement>(".va-modal") ?? null;
    const dialog = () =>
      modal()?.querySelector<HTMLElement>(".va-modal__dialog") ?? null;
    /**
     * The modal mirrors its `title` prop into `aria-labelledby`, so an
     * untitled modal's empty one is dropped and `aria-label` names it. The
     * overlay is the backdrop and takes the part name and class given for it.
     */
    const decorate = () => {
      const element = modal();
      if (!element) return;
      if (element.getAttribute("aria-labelledby") === "")
        element.removeAttribute("aria-labelledby");
      const overlay = element.querySelector(".va-modal__overlay");
      if (!overlay) return;
      if (props.backdropPart && overlay instanceof HTMLElement)
        overlay.dataset.adapttablePart = props.backdropPart;
      if (props.backdropClassName)
        overlay.classList.add(
          ...props.backdropClassName.split(/\s+/).filter(Boolean)
        );
    };
    const focusIn = () => {
      const surface = dialog();
      if (!props.open || !surface) return;
      const focused = surface.ownerDocument.activeElement;
      if (focused && surface.contains(focused)) return;
      (
        props.initialFocus?.(surface) ??
        firstTabbable(surface) ??
        surface
      ).focus({ preventScroll: true });
    };
    const returnFocus = (from: HTMLElement | null) => {
      const target = opener;
      opener = null;
      if (props.returnFocus === false || !(target instanceof HTMLElement))
        return;
      const focused = target.ownerDocument.activeElement;
      if (
        target.isConnected &&
        (!focused ||
          focused === target.ownerDocument.body ||
          (from?.contains(focused) ?? false))
      )
        target.focus({ preventScroll: true });
    };
    watch(
      () => mounted.value && props.open,
      (open, wasOpen) => {
        if (open) {
          opener ??= document.activeElement;
          decorate();
          scheduleTick(focusIn);
        } else if (wasOpen) returnFocus(modal());
      },
      { immediate: true, flush: "post" }
    );
    // A dialog its owner removes while open hands focus back the same way.
    onBeforeUnmount(() => {
      if (opener) returnFocus(modal());
    });
    const keydown = (event: KeyboardEvent) => {
      const surface = dialog();
      if (surface && trapTab(event, surface)) return;
      if (event.key !== "Escape") return;
      // A nested overlay or an IME composition owns its own Escape, so the
      // dialog keeps those inside itself.
      if (event.defaultPrevented || event.isComposing) {
        event.stopPropagation();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      props.onDismiss("escape");
    };
    return () => {
      if (!mounted.value) return null;
      const titled = props.title != null && props.title !== "";
      return h(
        Teleport,
        { to: props.container ?? "body" },
        h(
          VaModal,
          {
            modelValue: props.open,
            stateful: false,
            disableAttachment: true,
            hideDefaultActions: true,
            noEscDismiss: true,
            noOutsideDismiss: props.dismissOnOutside !== true,
            mobileFullscreen: false,
            noPadding: props.sheet === true,
            maxWidth: props.width ?? "",
            // The modal mirrors this into `aria-labelledby`.
            title: titled ? titleId : "",
            ref: (instance: unknown) => {
              const element: unknown =
                instance && typeof instance === "object" && "$el" in instance
                  ? instance.$el
                  : null;
              entry.value = element instanceof HTMLElement ? element : null;
            },
            onClickOutside: () => props.onDismiss("outside"),
            onOpen: focusIn,
            onClose: () => props.afterClose?.(),
            class: [
              "adapttable-vuestic-ui-dialog",
              props.sheet ? "adapttable-vuestic-ui-sheet" : undefined,
              props.className,
            ],
            "data-adapttable-part": props.part,
            ...(props.innerDialog
              ? { role: "presentation", "aria-modal": undefined }
              : {}),
            "aria-label": titled || props.innerDialog ? undefined : props.label,
            "aria-describedby": props.describedBy,
            dir: props.dir,
            onKeydown: keydown,
          },
          {
            ...(titled
              ? {
                  header: () =>
                    h("div", { id: titleId, class: "va-modal__title" }, [
                      props.title,
                    ]),
                }
              : {}),
            ...(props.sheet
              ? { content: () => slots.default?.() }
              : { default: () => slots.default?.() }),
            ...(props.footer == null ? {} : { footer: () => props.footer }),
          }
        )
      );
    };
  },
  {
    name: "VuesticDialog",
    inheritAttrs: false,
    props: {
      open: { type: Boolean, default: false },
      label: { type: String },
      title: {
        type: [String, Number, Boolean, Array, Object] as PropType<VNodeChild>,
        default: undefined,
      },
      describedBy: { type: String },
      dir: { type: String as PropType<"ltr" | "rtl"> },
      container: { type: Object as PropType<HTMLElement> },
      className: { type: String },
      part: { type: String },
      width: { type: String },
      sheet: { type: Boolean, default: false },
      innerDialog: { type: Boolean, default: false },
      backdropPart: { type: String },
      backdropClassName: { type: String },
      dismissOnOutside: { type: Boolean, default: false },
      onDismiss: {
        type: Function as PropType<(reason: DialogDismissReason) => void>,
        required: true,
      },
      initialFocus: {
        type: Function as PropType<(dialog: HTMLElement) => HTMLElement | null>,
      },
      returnFocus: { type: Boolean, default: true },
      footer: {
        type: [String, Number, Boolean, Array, Object] as PropType<VNodeChild>,
        default: undefined,
      },
      afterClose: { type: Function as PropType<() => void> },
    },
  }
);
