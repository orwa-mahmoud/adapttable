/** Saved-view disclosure and keyboard wiring, shared by every Vue kit. */
import {
  focusedElement,
  isComposingKey,
  savedViewsErrorText,
} from "@adapttable/core/binding";
import {
  defineComponent,
  h,
  onScopeDispose,
  type PropType,
  shallowRef,
  useId,
  type VNodeChild,
  watch,
} from "vue";

import { type Attrs, elementRef } from "../attrs";
import { keepFocusNear } from "../keepFocusNear";
import { isManagedOverlayPanel, type OverlayPanelSlot } from "../overlayPanel";
import { scheduleTick } from "../scheduleTick";
import { useScopeActivity } from "../store";
import type { SavedViewsControlProps } from "../viewControls/contracts";
import type { ViewControlButtonProps } from "../viewControls/viewControlsChrome";
import { useViewControlTarget } from "./viewControlTarget";

export interface SavedViewsMenuSlots {
  readonly Trigger: (props: ViewControlButtonProps) => VNodeChild;
  readonly Button: (props: ViewControlButtonProps) => VNodeChild;
  readonly Input: (props: {
    readonly attrs: Attrs;
    readonly value: string;
    readonly onChange: (value: string) => void;
  }) => VNodeChild;
  readonly Panel: OverlayPanelSlot;
  /**
   * The line saying a change was not kept, in the kit's own error text.
   * Absent, the line is a plain element.
   */
  readonly Error?: (props: {
    readonly attrs: Attrs;
    readonly text: string;
  }) => VNodeChild;
}
export interface SavedViewsMenuChromeProps extends SavedViewsControlProps {
  readonly slots: SavedViewsMenuSlots;
}
/** Never the key of a row, which is the name the reader gave the view. */
const ERROR_KEY = Symbol("views-error");
const DIVIDER_KEY = Symbol("views-divider");
export const SavedViewsMenuChrome = /*#__PURE__*/ defineComponent(
  (props: SavedViewsMenuChromeProps) => {
    const active = useScopeActivity();
    const target = useViewControlTarget();
    const open = shallowRef(false);
    const name = shallowRef("");
    const root = shallowRef<HTMLElement | null>(null);
    const trigger = shallowRef<HTMLElement | null>(null);
    const panel = shallowRef<HTMLElement | null>(null);
    const panelId = `adapttable-views-${useId()}`;
    let focusPanel = false;
    let surfaceLifetime = 0;
    watch(
      [() => props.slots.Panel, () => props.savedViews],
      () => {
        surfaceLifetime += 1;
        focusPanel = false;
      },
      { flush: "sync" }
    );
    onScopeDispose(() => {
      surfaceLifetime += 1;
      focusPanel = false;
      open.value = false;
    });
    const close = (restore = false): void => {
      open.value = false;
      focusPanel = false;
      if (!restore || !active.value) return;
      const anchor = trigger.value;
      if (!anchor) return;
      const doc = anchor.ownerDocument;
      const focused = focusedElement(doc);
      // Apply may navigate and focus a new host surface before closing.
      if (
        focused === doc.body ||
        focused === anchor ||
        panel.value?.contains(focused)
      )
        anchor.focus();
    };
    const focusFirst = (): void => {
      if (
        focusPanel &&
        active.value &&
        !isManagedOverlayPanel(props.slots.Panel)
      ) {
        panel.value
          ?.querySelector<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), [tabindex="0"]'
          )
          ?.focus();
        if (panel.value) focusPanel = false;
      }
    };
    const show = (): void => {
      if (!active.value) return;
      if (!open.value) surfaceLifetime += 1;
      focusPanel = !isManagedOverlayPanel(props.slots.Panel);
      open.value = true;
      scheduleTick(focusFirst);
    };
    const keyboard = (event: KeyboardEvent): void => {
      if (event.key === "Escape" && open.value) {
        event.preventDefault();
        event.stopPropagation();
        close(true);
      }
    };
    watch(
      [open, active, root, () => props.slots.Panel],
      ([expanded, live, element], _previous, onCleanup) => {
        if (!live) {
          surfaceLifetime += 1;
          close();
          return;
        }
        if (!expanded || !element || isManagedOverlayPanel(props.slots.Panel))
          return;
        const doc = element.ownerDocument;
        const outside = (event: PointerEvent): void => {
          const path = event.composedPath();
          if (
            !path.includes(element) &&
            (!panel.value || !path.includes(panel.value))
          )
            close();
        };
        doc.addEventListener("pointerdown", outside);
        doc.addEventListener("keydown", keyboard);
        onCleanup(() => {
          doc.removeEventListener("pointerdown", outside);
          doc.removeEventListener("keydown", keyboard);
        });
      },
      { flush: "sync" }
    );
    const rootRef = elementRef<HTMLElement>((element) => {
      root.value = element;
    });
    const triggerRef = elementRef<HTMLElement>((element) => {
      trigger.value = element;
    });
    const panelRef = elementRef<HTMLElement>((element) => {
      panel.value = element;
      focusFirst();
    });
    const canSave = (): boolean =>
      name.value.trim() !== "" &&
      !props.savedViews.views.value.some(
        (view) => view.name === name.value.trim() && view.readOnly
      );
    return () => {
      for (const key of ["Trigger", "Button", "Input", "Panel"] as const)
        if (!props.slots[key])
          throw new Error(
            `AdaptTable: required adapter control slot "SavedViewsMenu.${key}" is missing.`
          );
      const lifetime = surfaceLifetime;
      const driver = props.slots.Panel;
      const model = props.savedViews;
      const isCurrent = () =>
        active.value &&
        lifetime === surfaceLifetime &&
        driver === props.slots.Panel &&
        model === props.savedViews;
      const canAct = () => isCurrent() && open.value;
      // The trigger survives popup sessions; only its owner must remain live.
      const canToggle = () =>
        active.value &&
        driver === props.slots.Panel &&
        model === props.savedViews;
      const save = (): void => {
        if (!canAct() || !canSave()) return;
        model.save(name.value.trim());
        name.value = "";
      };
      const names = props.classNames ?? {};
      const control = props.slots;
      const parts = (part: string, className: string | undefined): Attrs => ({
        "data-adapttable-part": part,
        class: className,
      });
      const rows = props.savedViews.views.value.map((view) =>
        h(
          "div",
          {
            key: view.name,
            ...parts("views-row", names.viewsRow),
            style: { display: "flex", alignItems: "center", gap: "6px" },
          },
          [
            control.Button({
              attrs: {
                ...parts("views-item", names.viewsItem),
                type: "button",
                style: {
                  flex: "1 1 auto",
                  minWidth: 0,
                  justifyContent: "flex-start",
                  textAlign: "start",
                },
                onClick: () => {
                  if (!canAct() || !model.views.value.includes(view)) return;
                  model.apply(view.name);
                  close(true);
                },
              },
              label: view.name,
            }),
            control.Button({
              attrs: {
                ...parts("views-delete", names.viewsDelete),
                type: "button",
                style: target.value,
                disabled: view.readOnly === true,
                "aria-label": `${props.labels.deleteView}: ${view.name}`,
                onClick: () => {
                  if (
                    canAct() &&
                    model.views.value.includes(view) &&
                    !view.readOnly
                  ) {
                    keepFocusNear("views-row", "views-panel");
                    model.remove(view.name);
                  }
                },
              },
              label: "×",
            }),
          ]
        )
      );
      const errorText = savedViewsErrorText(model.error.value, props.labels);
      // Named, as a library may drop the empty place of a line that is not
      // drawn: the field a reader types in must stay the same one.
      const errorAttrs: Attrs = {
        key: ERROR_KEY,
        ...parts("views-error", names.viewsError),
        role: "alert",
      };
      const errorLine = (text: string): VNodeChild =>
        control.Error
          ? control.Error({ attrs: errorAttrs, text })
          : h("div", errorAttrs, text);
      const content = [
        ...rows,
        // It parts the views from the field below them; without a view there
        // is nothing to part.
        rows.length > 0
          ? h("hr", {
              key: DIVIDER_KEY,
              ...parts("views-divider", names.viewsDivider),
            })
          : null,
        errorText === undefined ? null : errorLine(errorText),
        h(
          "div",
          {
            key: "save",
            ...parts("views-save-row", names.viewsSaveRow),
            style: {
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "6px",
            },
          },
          [
            control.Input({
              attrs: {
                ...parts("views-input", names.viewsInput),
                "aria-label": props.labels.viewName,
                placeholder: props.labels.viewName,
                onKeydown: (event: KeyboardEvent) => {
                  const composing = isComposingKey(event);
                  if (event.key === "Escape" && (composing || name.value)) {
                    // The menu closes on the Escape after this one.
                    event.stopPropagation();
                    if (composing) return;
                    event.preventDefault();
                    if (canAct()) name.value = "";
                  }
                  if (event.key === "Enter" && !composing) {
                    event.preventDefault();
                    save();
                  }
                },
              },
              value: name.value,
              onChange: (next) => {
                if (canAct()) name.value = next;
              },
            }),
            control.Button({
              attrs: {
                ...parts("views-save", names.viewsSave),
                type: "button",
                disabled: !canSave(),
                onClick: save,
              },
              label: props.labels.saveView,
            }),
          ]
        ),
      ];
      return h(
        "div",
        {
          ...parts("views-menu", names.viewsMenu),
          dir: props.dir,
          ref: rootRef,
          style: { position: "relative" },
        },
        [
          control.Trigger({
            attrs: {
              ...parts("views-button", names.viewsButton),
              type: "button",
              "aria-expanded": open.value,
              "aria-haspopup": "dialog",
              "aria-controls": open.value ? panelId : undefined,
              ref: triggerRef,
              onClick: () => {
                if (canToggle()) {
                  if (open.value) close();
                  else show();
                }
              },
              onKeydown: (event: KeyboardEvent) => {
                if (canToggle() && event.key === "ArrowDown") {
                  event.preventDefault();
                  show();
                }
              },
            },
            label: props.labels.savedViews,
          }),
          open.value
            ? control.Panel({
                attrs: {
                  ...parts("views-panel", names.viewsPanel),
                  id: panelId,
                  role: "dialog",
                  "aria-label": props.labels.savedViews,
                  dir: props.dir,
                  ref: panelRef,
                  style: isManagedOverlayPanel(driver)
                    ? undefined
                    : {
                        position: "absolute",
                        insetInlineStart: 0,
                        top: "100%",
                        zIndex: 100,
                        maxWidth: "min(24rem, 90vw)",
                      },
                },
                content,
                container: props.container,
                anchor: trigger.value,
                open: open.value,
                isCurrent,
                onClose: () => {
                  if (!isManagedOverlayPanel(driver)) {
                    close(true);
                    return;
                  }
                  if (isCurrent() && open.value) close();
                },
              })
            : null,
        ]
      );
    };
  },
  {
    name: "SavedViewsMenuChrome",
    props: {
      savedViews: {
        type: Object as PropType<SavedViewsMenuChromeProps["savedViews"]>,
      },
      labels: { type: Object as PropType<SavedViewsMenuChromeProps["labels"]> },
      dir: { type: String as PropType<SavedViewsMenuChromeProps["dir"]> },
      classNames: {
        type: Object as PropType<SavedViewsMenuChromeProps["classNames"]>,
      },
      container: {
        type: Object as PropType<SavedViewsMenuChromeProps["container"]>,
      },
      slots: { type: Object as PropType<SavedViewsMenuChromeProps["slots"]> },
    },
  }
);
