import {
  commandPaletteCommands,
  coreCommandPalette,
  createCommandPaletteController,
  DEFAULT_SHORTCUTS,
  isComposingKey,
  isFromOtherPopup,
  listenForShortcuts,
  OPEN_PALETTE_COMMAND,
  settledFilterTree,
} from "@adapttable/core/binding";
import type { FeatureMountContext, StaticTableFeature } from "@adapttable/vue";
import { computed, toValue, watch } from "vue";

import {
  COMMAND_PALETTE_CONTROL,
  COMMAND_PALETTE_MODEL,
  type CommandPaletteModel,
  type CommandPaletteOptions,
  EXPORT_MODEL,
} from "./actions/contracts";
import { featureActivity } from "./actions/lifecycle";
import { toolbarEntry } from "./features/toolbarEntries";
import { useExternalStore } from "./store";
/** The page, telling its listeners only of the events that pass. */
function filteredEvents(
  page: Document,
  passes: (event: Event) => boolean
): EventTarget {
  const heard = new Map<unknown, (event: Event) => void>();
  return {
    addEventListener(type, listener) {
      const hear = (event: Event): void => {
        if (!passes(event)) return;
        if (typeof listener === "function") listener.call(page, event);
        else listener?.handleEvent(event);
      };
      heard.set(listener, hear);
      page.addEventListener(type, hear);
    },
    removeEventListener(type, listener) {
      const hear = heard.get(listener);
      if (hear) page.removeEventListener(type, hear);
    },
    dispatchEvent: (event) => page.dispatchEvent(event),
  };
}
function usePaletteMount<TRow>(context: FeatureMountContext<TRow>): void {
  const active = featureActivity(context);
  const controller = createCommandPaletteController({});
  const snapshot = useExternalStore(controller, { active: context.active });
  const config = () =>
    typeof context.options.value.commandPalette === "object"
      ? (context.options.value.commandPalette as CommandPaletteOptions)
      : undefined;
  const enabled = () =>
    active() && context.options.value.commandPalette !== false;
  const configure = () =>
    controller.configure({
      open: toValue(config()?.open),
      onOpenChange: config()?.onOpenChange,
    });
  const setOpen = (open: boolean) => {
    if (enabled()) {
      configure();
      controller.setOpen(open);
    }
  };
  watch(() => [toValue(config()?.open), config()?.onOpenChange], configure, {
    immediate: true,
    flush: "sync",
  });
  watch(
    context.active,
    (live) => {
      if (!live) {
        controller.configure({});
        controller.setOpen(false);
        configure();
      }
    },
    { flush: "sync" }
  );
  const exporting = context.state.get(EXPORT_MODEL);
  const commands = computed(() =>
    commandPaletteCommands({
      enabled: context.options.value.commandPalette !== false,
      labels: context.table.labels.value,
      onPrint:
        typeof context.options.value.onPrint === "function"
          ? () => {
              if (enabled()) (context.options.value.onPrint as () => void)();
            }
          : undefined,
      onExport:
        exporting.value?.exportDisabled || exporting.value?.exportBusy
          ? undefined
          : exporting.value?.onExportCsv,
      exportLabel: exporting.value?.exportLabel,
      onClearFilters: () => {
        if (enabled()) context.table.clearFilters();
      },
      hasFilters:
        Object.keys(context.source.value.extra).length > 0 ||
        settledFilterTree(context.source.value.filterTree) !== undefined,
      commands: config()?.commands,
      registered: context.featureHost.value.commands,
    })
  );
  const model = computed<CommandPaletteModel>(() => ({
    open: enabled() && (toValue(config()?.open) ?? snapshot.value.open),
    button: config()?.button === true,
    show: () => setOpen(true),
    close: () => setOpen(false),
    commands: commands.value,
  }));
  watch(
    model,
    (value) =>
      context.state.set(
        COMMAND_PALETTE_MODEL,
        context.options.value.commandPalette === false ? undefined : value
      ),
    { immediate: true, flush: "sync" }
  );
  watch(
    [context.root, context.active, () => config()?.shortcuts],
    ([root, live], _old, onCleanup) => {
      if (!root || !live) return;
      const answers = (event: Event) =>
        enabled() &&
        event instanceof KeyboardEvent &&
        !isComposingKey(event) &&
        !event.defaultPrevented &&
        !isFromOtherPopup(root, event.composedPath()[0]);
      onCleanup(
        listenForShortcuts(
          filteredEvents(root.ownerDocument, answers),
          config()?.shortcuts ?? DEFAULT_SHORTCUTS,
          (command) => {
            if (command === OPEN_PALETTE_COMMAND) setOpen(true);
          },
          () => root
        )
      );
    },
    { immediate: true, flush: "sync" }
  );
}
export function commandPalette(
  options: boolean | CommandPaletteOptions = true
): StaticTableFeature {
  return {
    ...coreCommandPalette(options),
    mount: usePaletteMount,
    renders: [
      toolbarEntry((entry) => {
        const model = entry.read(COMMAND_PALETTE_MODEL);
        // Drawn while the palette is on, open or not: a chosen command runs
        // on the next tick, from the mounted surface.
        return model
          ? entry.draw(COMMAND_PALETTE_CONTROL, {
              ...entry.presentation,
              model,
            })
          : null;
      }),
    ],
    requiredSlots: [COMMAND_PALETTE_CONTROL],
  };
}
export type {
  CommandPaletteChromeProps,
  CommandPaletteSlots,
  CommandPaletteSurfaceSlot,
  CommandPaletteSurfaceSlotProps,
  ManagedCommandPaletteSurfaceProps,
} from "./actions/commandPaletteChrome";
export {
  CommandPaletteChrome,
  managedCommandPaletteSurface,
} from "./actions/commandPaletteChrome";
export type {
  CommandPaletteModel,
  CommandPaletteOptions,
} from "./actions/contracts";
export {
  COMMAND_PALETTE_CONTROL,
  COMMAND_PALETTE_MODEL,
} from "./actions/contracts";
export type { Command, Shortcut } from "@adapttable/core";
