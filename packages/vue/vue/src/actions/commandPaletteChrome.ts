/** Structural combobox and focus wiring; all visible controls are required slots. */

import {
  ACTION_LABELS,
  commandListKeyAction,
  commandListView,
  type CommandPaletteChromeProps as NeutralProps,
  type CommandPaletteSlots as NeutralSlots,
  createCommandList,
  focusedElement,
  isComposingKey,
  resolveFeatureLabels,
  runCommand,
  tabTrapTarget,
} from "@adapttable/core/binding";
import {
  computed,
  defineComponent,
  h,
  onScopeDispose,
  type PropType,
  shallowRef,
  useId,
  type VNodeChild,
  watch,
} from "vue";

import { elementRef } from "../attrs";
import { scheduleTick } from "../scheduleTick";
import { useExternalStore, useScopeActivity } from "../store";

const ACTION_GROUPS = [ACTION_LABELS] as const;
export type CommandPaletteSurfaceSlotProps = Parameters<
  NeutralSlots<VNodeChild, KeyboardEvent>["Surface"]
>[0] & {
  readonly open?: boolean;
  readonly isCurrent?: () => boolean;
  readonly getOpener?: () => HTMLElement | null;
};
export interface ManagedCommandPaletteSurfaceProps extends CommandPaletteSurfaceSlotProps {
  readonly open: boolean;
  readonly isCurrent: () => boolean;
  readonly getOpener: () => HTMLElement | null;
}
export interface CommandPaletteSurfaceSlot {
  (props: CommandPaletteSurfaceSlotProps): VNodeChild;
  readonly interactionOwner?: "kit";
}
export interface CommandPaletteSlots extends Omit<
  NeutralSlots<VNodeChild, KeyboardEvent>,
  "Surface"
> {
  readonly Surface: CommandPaletteSurfaceSlot;
}
export interface CommandPaletteChromeProps extends Omit<
  NeutralProps<VNodeChild, KeyboardEvent>,
  "slots"
> {
  readonly slots: CommandPaletteSlots;
}
/** A complete surface owns focus, Tab trapping, Escape and outside dismissal. */
export function managedCommandPaletteSurface(
  render: (props: ManagedCommandPaletteSurfaceProps) => VNodeChild
): CommandPaletteSurfaceSlot {
  return Object.assign(
    (props: CommandPaletteSurfaceSlotProps) => {
      if (props.open === undefined || !props.isCurrent || !props.getOpener)
        throw new Error(
          "AdaptTable: a managed command surface requires its Chrome lifetime contract."
        );
      return render({
        ...props,
        open: props.open,
        isCurrent: props.isCurrent,
        getOpener: props.getOpener,
      });
    },
    { interactionOwner: "kit" as const }
  );
}
/** The buttons of the panels the palette opens over, while such a panel shows. */
const OPEN_PANEL_BUTTON = /* @__PURE__ */ [
  "filters-button",
  "column-menu-button",
]
  .map((name) => `[data-adapttable-part="${name}"]`)
  .flatMap((button) => [
    `${button}[aria-expanded="true"]`,
    `${button} [aria-expanded="true"]`,
  ])
  .join(",");
/**
 * Passes the first focus a kit's dialog takes on to the search field. A library
 * focuses the dialog itself, or a hidden stop at its edge, and has by then noted
 * where to give the focus back.
 *
 * @param field - The palette's search field.
 * @returns Stops waiting for the focus.
 */
function takeFirstFocus(field: HTMLInputElement): () => void {
  const page = field.ownerDocument;
  const stop = (): void => {
    page.removeEventListener("focusin", entered);
  };
  const entered = (event: Event): void => {
    const [target] = event.composedPath();
    if (!(target instanceof Element)) return;
    const dialog = field.closest("[role='dialog'],dialog");
    if (!target.contains(field) && dialog?.contains(target) !== true) return;
    stop();
    if (target !== field) field.focus();
  };
  page.addEventListener("focusin", entered);
  return stop;
}
export const CommandPaletteChrome = /*#__PURE__*/ defineComponent(
  (props: CommandPaletteChromeProps) => {
    const active = useScopeActivity();
    const managed = computed(
      () =>
        typeof props.slots.Surface === "function" &&
        props.slots.Surface.interactionOwner === "kit"
    );
    let generation = 0;
    watch(
      [() => props.slots.Surface, () => props.commands],
      () => {
        generation++;
      },
      { flush: "sync" }
    );
    watch(
      active,
      (live) => {
        if (!live) generation++;
      },
      { flush: "sync" }
    );
    onScopeDispose(() => {
      generation++;
    });
    const lifetime = () => {
      const at = generation;
      const driver = props.slots.Surface;
      return () =>
        active.value && at === generation && driver === props.slots.Surface;
    };
    const list = createCommandList();
    const snapshot = useExternalStore(list);
    const surface = shallowRef<HTMLElement | null>(null);
    const input = shallowRef<HTMLInputElement | null>(null);
    let opener: HTMLElement | null = null;
    let panelButton: HTMLElement | null = null;
    const id = `adapttable-commands-${useId()}`;
    const restore = () => {
      if (managed.value) return;
      const back = opener;
      opener = null;
      const doc = back?.ownerDocument;
      if (
        back?.isConnected &&
        (!(doc && focusedElement(doc)) ||
          focusedElement(doc) === doc.body ||
          surface.value?.contains(focusedElement(doc)))
      )
        back.focus();
    };
    watch(
      () => props.open,
      (open) => {
        if (open) {
          opener = null;
          generation++;
          list.reset();
        } else restore();
      },
      { flush: "sync" }
    );
    watch(
      [active, surface, () => props.open, managed],
      ([live, root, open, owned], _previous, onCleanup) => {
        if (!live || !root || !open || owned) return;
        const down = (event: PointerEvent) => {
          if (!event.composedPath().includes(root)) props.onClose();
        };
        root.ownerDocument.addEventListener("pointerdown", down);
        onCleanup(() => {
          root.ownerDocument.removeEventListener("pointerdown", down);
        });
      },
      { flush: "sync" }
    );
    onScopeDispose(restore);
    watch(active, (live) => {
      if (!live) restore();
    });
    const surfaceRef = elementRef<HTMLElement>((element) => {
      surface.value = element;
    });
    // A kit gives the focus back itself. One that takes its dialog away with the
    // focus still inside leaves it nowhere.
    const returnLostFocus = (): void => {
      const from = opener;
      const button = panelButton;
      scheduleTick(() => {
        if (props.open) return;
        // A panel can close under the palette; its button is still there.
        const back =
          from?.isConnected && from.checkVisibility?.() !== false
            ? from
            : button;
        const page = back?.ownerDocument;
        const now = page && focusedElement(page);
        if (!now || now === page?.body) back?.focus();
      });
    };
    let stopWaiting = (): void => undefined;
    onScopeDispose(() => {
      stopWaiting();
    });
    const focusInput = (element: HTMLInputElement | null) => {
      const arrived = element !== null && input.value !== element;
      if (input.value !== element) stopWaiting();
      if (element === null && input.value && managed.value) returnLostFocus();
      input.value = element;
      if (!arrived || !props.open || !active.value) return;
      const current = focusedElement(element.ownerDocument);
      if (opener === null && current instanceof HTMLElement) opener = current;
      if (managed.value) {
        panelButton =
          element.ownerDocument.querySelector<HTMLElement>(OPEN_PANEL_BUTTON);
        stopWaiting = takeFirstFocus(element);
        return;
      }
      const currentLifetime = lifetime();
      scheduleTick(() => {
        if (
          currentLifetime() &&
          props.open &&
          !managed.value &&
          input.value === element
        )
          element.focus();
      });
    };
    const run = (
      command: ReturnType<typeof commandListView>["matches"][number] | undefined
    ) => {
      if (!active.value || (managed.value && !props.open)) return;
      const current = lifetime();
      const owned = managed.value;
      runCommand(
        command
          ? {
              ...command,
              onSelect: () => {
                scheduleTick(() => {
                  if (active.value && (!owned || current())) command.onSelect();
                });
              },
            }
          : undefined,
        props.onClose
      );
    };
    const key = (event: KeyboardEvent) => {
      if (
        !active.value ||
        event.defaultPrevented ||
        isComposingKey(event) ||
        (managed.value && !props.open)
      )
        return;
      const root = surface.value;
      if (
        event.target instanceof Element &&
        event.target.closest('[role="dialog"],[role="menu"]') !==
          root?.closest('[role="dialog"],[role="menu"]')
      )
        return;
      const action = commandListKeyAction(
        event.key,
        commandListView(props.commands, snapshot.value)
      );
      if (action?.kind === "close" && managed.value) return;
      if (action) {
        event.preventDefault();
        event.stopPropagation();
        if (action.kind === "close") props.onClose();
        else if (action.kind === "run") run(action.command);
        else {
          list.setActive(action.to);
          scheduleTick(() => {
            surface.value
              ?.querySelector<HTMLElement>(
                '[role="option"][aria-selected="true"]'
              )
              ?.scrollIntoView?.({ block: "nearest" });
          });
        }
        return;
      }
      if (event.key !== "Tab" || !root || managed.value) return;
      const targets = [
        ...root.querySelectorAll<HTMLElement>(
          'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
        ),
      ];
      const target = tabTrapTarget(
        targets,
        focusedElement(root.ownerDocument),
        event.shiftKey
      );
      if (target instanceof HTMLElement) {
        event.preventDefault();
        target.focus();
      }
    };
    return () => {
      for (const name of ["Surface", "Input", "Item", "Empty"] as const)
        if (typeof props.slots[name] !== "function")
          throw new Error(
            `AdaptTable: CommandPaletteChrome requires the ${name} control slot.`
          );
      if (!props.open || !active.value) return null;
      const { matches, active: at } = commandListView(
        props.commands,
        snapshot.value
      );
      const slots = props.slots;
      const labels = resolveFeatureLabels(props.labels, ACTION_GROUPS);
      const isCurrent = lifetime();
      const close = () => {
        if (isCurrent() && props.open) props.onClose();
      };
      return slots.Surface({
        label: labels.commandPalette,
        onClose: managed.value ? close : props.onClose,
        ...(managed.value
          ? { open: props.open, isCurrent, getOpener: () => opener }
          : {}),
        className: props.className,
        children: h("div", { ref: surfaceRef, onKeydown: key }, [
          slots.Input({
            inputProps: {
              value: snapshot.value.query,
              onChange: (next) => {
                if (isCurrent() && props.open) list.setQuery(next);
              },
              onKeyDown: key,
              ref: focusInput,
              role: "combobox",
              "aria-expanded": true,
              "aria-controls": id,
              "aria-activedescendant": matches[at]
                ? `${id}-${matches[at].key}`
                : undefined,
              "aria-label": labels.commandSearch,
              placeholder: labels.commandSearch,
              "data-adapttable-part": "command-input",
            },
          }),
          h(
            "div",
            {
              id,
              role: "listbox",
              "aria-label": labels.commandPalette,
              "data-adapttable-part": "command-list",
            },
            matches.map((command, index) =>
              h("div", { key: command.key, style: { display: "contents" } }, [
                slots.Item({
                  command,
                  active: index === at,
                  itemProps: {
                    id: `${id}-${command.key}`,
                    role: "option",
                    "aria-selected": index === at,
                    "aria-disabled": command.disabled,
                    "data-adapttable-part": "command-item",
                    onClick: () => {
                      if (isCurrent() && props.open) run(command);
                    },
                    onMouseEnter: () => {
                      if (isCurrent() && props.open) list.setActive(index);
                    },
                  },
                }),
              ])
            )
          ),
          // Drawn from the start, so that a reader hears the line arrive.
          h("output", { style: { display: "block" } }, [
            matches.length === 0
              ? slots.Empty({ message: labels.commandEmpty })
              : null,
          ]),
        ]),
      });
    };
  },
  {
    name: "CommandPaletteChrome",
    props: {
      commands: {
        type: Array as PropType<CommandPaletteChromeProps["commands"]>,
      },
      open: {
        type: Boolean as PropType<CommandPaletteChromeProps["open"]>,
        default: undefined,
      },
      onClose: {
        type: Function as PropType<CommandPaletteChromeProps["onClose"]>,
      },
      labels: { type: Object as PropType<CommandPaletteChromeProps["labels"]> },
      className: {
        type: String as PropType<CommandPaletteChromeProps["className"]>,
      },
      slots: { type: Object as PropType<CommandPaletteChromeProps["slots"]> },
    },
  }
);
