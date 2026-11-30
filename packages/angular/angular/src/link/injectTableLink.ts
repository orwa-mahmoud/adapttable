/**
 * A table link and the filter control bound through it.
 */
import type { AdaptTableFeature } from "@adapttable/angular";
import type { FilterValue } from "@adapttable/core";
import {
  createTableLink,
  type FilterControl,
  filterControlOf,
  type FilterRangeControl,
  type TableLink,
} from "@adapttable/core/binding";
import {
  computed,
  DestroyRef,
  effect,
  inject,
  type Signal,
  signal,
} from "@angular/core";

export type { FilterControl, FilterRangeControl, TableLink };

/**
 * One link for one table. Compose `feature` into that table's features.
 *
 * @public
 */
export function injectTableLink<TRow>(): TableLink<TRow> & {
  readonly feature: AdaptTableFeature;
} {
  const link = createTableLink<TRow>();
  const feature: AdaptTableFeature = {
    id: "table-link",
    mount(context) {
      // Each mounted table claims the link for itself; a second one throws.
      const owner = {};
      link.claim(owner);
      const watcher = effect(() => {
        link.publish(
          context.runtime.view() as Parameters<typeof link.publish>[0]
        );
      });
      let released = false;
      const release = (): void => {
        if (released) return;
        released = true;
        watcher.destroy();
        link.publish(undefined);
        link.release(owner);
      };
      context.injector.get(DestroyRef).onDestroy(release);
      return release;
    },
  };
  return {
    current: link.current,
    publish: link.publish,
    subscribe: link.subscribe,
    revision: link.revision,
    feature,
  };
}

/** One field of {@link FilterControl}, read as a signal. */
function field<T>(
  control: Signal<FilterControl>,
  read: (value: FilterControl) => T
): Signal<T> {
  return computed(() => read(control()));
}

/**
 * The live filter `key`. Each field is a signal; the setters are functions.
 *
 * @public
 */
export function injectFilter<TRow>(link: TableLink<TRow>, key: string) {
  const view = signal(link.current());
  const stop = link.subscribe(() => view.set(link.current()));
  inject(DestroyRef).onDestroy(stop);
  const control = computed(() => filterControlOf(view(), key));
  return {
    ready: field(control, (value) => value.ready),
    key: field(control, (value) => value.key),
    label: field(control, (value) => value.label),
    type: field(control, (value) => value.type),
    placeholder: field(control, (value) => value.placeholder),
    options: field(control, (value) => value.options),
    loadingOptions: field(control, (value) => value.loadingOptions),
    value: field(control, (value) => value.value),
    active: field(control, (value) => value.active),
    set: (value: FilterValue) => control().set(value),
    clear: () => control().clear(),
    range: field(control, (value) => value.range),
  };
}
