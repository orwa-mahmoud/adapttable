import {
  type FilterPanelSurfaceProps,
  FULLSCREEN_MODEL,
  inOwnPopup,
  isComposingKey,
  rtlScrollbarGutter,
  scheduleTick,
  useAnchorKeydown,
  useFeatureState,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import {
  type CardInstance,
  ClickOutside,
  ElCard,
  ElDrawer,
  ElPopover,
} from "element-plus";
import { defineComponent, h, onMounted, shallowRef, withDirectives } from "vue";

/** Kit overlays retain their own positioning, focus trap and modal backdrop. */
export const ElementFilterSurface = defineComponent(
  (
    props: FilterPanelSurfaceProps & {
      readonly modal: boolean;
      readonly part?: string;
      /** Class for ElDrawer's modal mask, through its `modalClass` hook. */
      readonly backdropClassName?: string;
    }
  ) => {
    const mounted = shallowRef(false);
    const active = useScopeActivity();
    const fullscreen = useFeatureState(FULLSCREEN_MODEL);
    const panel = shallowRef<CardInstance>();
    onMounted(() => {
      mounted.value = true;
    });
    const close: FilterPanelSurfaceProps["onClose"] = (reason) => {
      if (!active.value || !props.open) return;
      props.onClose(reason);
      if (reason === "escape") {
        const anchor = props.anchor;
        scheduleTick(() => {
          if (
            active.value &&
            !props.open &&
            props.anchor === anchor &&
            anchor?.isConnected
          )
            anchor.focus();
        });
      }
    };
    // A press that starts or ends in a list or a calendar a field of the panel
    // opened belongs to that field.
    const outside = (release: MouseEvent, press?: MouseEvent) => {
      const target = release.target;
      if (target instanceof Node && props.anchor?.contains(target)) return;
      const element: unknown = panel.value?.$el;
      const own = [release, press].some(
        (event) =>
          event !== undefined &&
          element instanceof Element &&
          inOwnPopup(element, event.target, ".el-popper")
      );
      if (!own) close("outside");
    };
    const keydown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Element's focus trap releases on any Escape that reaches the document,
      // including one an inner control handled or an IME composition owns, so
      // the panel keeps those Escapes inside itself.
      if (event.defaultPrevented || isComposingKey(event)) {
        event.stopPropagation();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      close("escape");
    };
    // Escape also dismisses while focus is still on the external trigger,
    // before the native enter transition has moved it into the card.
    useAnchorKeydown(
      () => active.value && props.open,
      () => props.anchor,
      keydown
    );
    // A closed native combobox must not swallow the containing overlay's Escape.
    // Open comboboxes keep the event so their own menu closes first.
    const captureKeydown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof Element &&
        target.getAttribute("role") === "combobox" &&
        target.getAttribute("aria-expanded") === "false"
      )
        keydown(event);
    };
    const focusPanel = () => {
      const element: unknown = panel.value?.$el;
      if (!active.value || !props.open || !(element instanceof HTMLElement))
        return;
      const focused = element.ownerDocument.activeElement;
      if (focused === props.anchor || focused === element.ownerDocument.body)
        element.focus();
    };
    return () => {
      if (!mounted.value || !active.value) return null;
      if (props.modal)
        return h(
          ElDrawer,
          {
            modelValue: props.open,
            title: props.label,
            direction: props.dir === "rtl" ? "ltr" : "rtl",
            appendTo: props.container ?? fullscreen.value?.container ?? "body",
            appendToBody: true,
            modal: true,
            modalClass: props.backdropClassName,
            withHeader: false,
            showClose: false,
            destroyOnClose: true,
            // Relative to the drawer's overlay, which excludes a classic
            // scrollbar or a reserved gutter; 100vw does not.
            size: "min(30rem, 100%)",
            dir: props.dir,
            class: props.className,
            "data-adapttable-part": "filters-panel",
            beforeClose: () => close("outside"),
            onKeydown: keydown,
            onKeydownCapture: captureKeydown,
          },
          { default: () => props.children }
        );
      if (!props.anchor) return null;
      return h(
        ElPopover,
        {
          visible: props.open,
          virtualTriggering: true,
          virtualRef: props.anchor,
          trigger: "click",
          role: "dialog",
          "aria-label": props.label,
          placement: props.dir === "rtl" ? "bottom-end" : "bottom-start",
          appendTo: props.container ?? fullscreen.value?.container ?? "body",
          teleported: true,
          persistent: false,
          showArrow: false,
          width: "min(28rem, calc(100vw - 1rem))",
          popperClass: "adapttable-element-plus-filter-popover",
          popperStyle: {
            padding: 0,
            translate: `${rtlScrollbarGutter(props.dir, props.anchor?.ownerDocument.defaultView)} 0`,
          },
          onAfterEnter: focusPanel,
        },
        {
          default: () =>
            withDirectives(
              h(
                ElCard,
                {
                  ref: panel,
                  shadow: "never",
                  dir: props.dir,
                  tabindex: -1,
                  "aria-label": props.label,
                  "data-adapttable-part": props.part ?? "filters-popover",
                  class: props.className,
                  onKeydown: keydown,
                  onKeydownCapture: captureKeydown,
                },
                { default: () => props.children }
              ),
              [[ClickOutside, outside]]
            ),
        }
      );
    };
  },
  {
    name: "ElementFilterSurface",
    props: [
      "className",
      "open",
      "label",
      "dir",
      "anchor",
      "container",
      "children",
      "onClose",
      "modal",
      "part",
      "backdropClassName",
    ],
  }
);
