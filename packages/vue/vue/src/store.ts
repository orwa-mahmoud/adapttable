import {
  computed,
  type ComputedRef,
  getCurrentInstance,
  getCurrentScope,
  type MaybeRefOrGetter,
  onActivated,
  onDeactivated,
  onMounted,
  onScopeDispose,
  type Ref,
  shallowReactive,
  shallowReadonly,
  type ShallowRef,
  shallowRef,
  toRaw,
  toValue,
  watch,
} from "vue";

/** A reactive optional value; a ref/getter may currently hold undefined. @public */
export type MaybeRefOrGetterOptional<T> =
  T | Readonly<Ref<T | undefined>> | (() => T | undefined);

/** A cached external snapshot and its change subscription. @public */
export interface ExternalStore<T> {
  readonly getSnapshot: () => T;
  readonly subscribe: (listener: () => void) => () => void;
}

/** Options read option by option, and how to bring them up to date. @internal */
export interface OptionFields<T extends object> {
  /**
   * One object whose fields follow the source, each changed only when its own
   * value changes.
   */
  readonly fields: ComputedRef<T>;
  /**
   * Take the source's values now. The fields follow the source by themselves;
   * a watcher of the source that runs ahead of them calls this first.
   */
  readonly sync: () => void;
}

/**
 * Follow an options object option by option: a reader of one option is told
 * only when that option changes, not when the host passes a new options
 * object with the rest the same. @internal
 */
export function followOptionFields<T extends object>(
  source: () => T
): OptionFields<T> {
  const fields = shallowReactive({ ...source() });
  const take = (next: T): void => {
    // The raw record, so a caller's watch does not subscribe to the fields.
    const current = toRaw(fields);
    for (const key of Object.keys(current))
      if (!Object.hasOwn(next, key)) Reflect.deleteProperty(fields, key);
    for (const [key, value] of Object.entries(next))
      if (!Object.is(Reflect.get(current, key), value))
        Reflect.set(fields, key, value);
  };
  watch(source, take, { flush: "sync" });
  return { fields: computed(() => fields), sync: () => take(source()) };
}

/** The fields of {@link followOptionFields}, for a reader of its own. @internal */
export function useOptionFields<T extends object>(
  source: () => T
): ComputedRef<T> {
  return followOptionFields(source).fields;
}

/** Require ownership for every resource created by a composable. @internal */
export function requireScope(name: string): void {
  if (!getCurrentScope()) {
    throw new Error(
      `${name} must run inside setup() or an active effectScope().`
    );
  }
}

/**
 * Whether the component being set up takes over markup a server drew. Vue
 * hands such a component its first node before its setup runs.
 * @internal
 */
export function isHydrating(): boolean {
  return Boolean(getCurrentInstance()?.vnode.el);
}

/**
 * Whether the current component may interact with external resources.
 * Component resources start after mount and suspend during KeepAlive.
 * An explicit effectScope starts immediately; its owner must stop it.
 * Server component setup never becomes active.
 * @public
 */
export function useScopeActivity(): Readonly<ShallowRef<boolean>> {
  requireScope("useScopeActivity");
  const component = getCurrentInstance();
  const active = shallowRef(component === null);
  let disposed = false;
  if (component) {
    const activate = (): void => {
      if (!disposed) active.value = true;
    };
    onMounted(activate);
    onActivated(activate);
    onDeactivated(() => {
      active.value = false;
    });
  }
  onScopeDispose(() => {
    disposed = true;
    active.value = false;
  });
  return shallowReadonly(active);
}

/**
 * Whether a table's controls are drawn: from the first draw, which a server may
 * make, until `KeepAlive` puts the table away. They only answer while `active`.
 *
 * @param active - Whether the table is live on the page.
 */
export function useDrawnControls(
  active: Readonly<ShallowRef<boolean>>
): Readonly<ShallowRef<boolean>> {
  const drawn = shallowRef(true);
  watch(
    active,
    (live) => {
      drawn.value = live;
    },
    { flush: "sync" }
  );
  return drawn;
}

/**
 * Follow a replaceable external store without deep-proxying its snapshot.
 * Rereading after subscribe closes the read/subscribe race. A replaced,
 * suspended or disposed subscription can never publish a late notification.
 * @public
 */
export interface ExternalStoreOptions {
  readonly active?: MaybeRefOrGetter<boolean>;
}
export function useExternalStore<T>(
  input: MaybeRefOrGetter<ExternalStore<T>>,
  options: ExternalStoreOptions = {}
): Readonly<ShallowRef<T>> {
  requireScope("useExternalStore");
  const ownerActive = useScopeActivity();
  const active = computed(
    () => ownerActive.value && (toValue(options.active) ?? true)
  );
  const snapshot = shallowRef<T>(toValue(input).getSnapshot());
  let connecting = false;
  let pending: (() => void) | undefined;
  const schedule = (connect: () => void): void => {
    pending = connect;
    if (connecting) return;
    connecting = true;
    try {
      while (pending) {
        const run = pending;
        pending = undefined;
        run();
      }
    } finally {
      connecting = false;
      pending = undefined;
    }
  };
  watch(
    [() => toValue(input), active],
    ([store, enabled], _previous, onCleanup) => {
      let current = true;
      let unsubscribe: (() => void) | undefined;
      const release = (): void => {
        current = false;
        const stop = unsubscribe;
        unsubscribe = undefined;
        stop?.();
      };
      // Own cleanup before calling host code: subscribe may replace its store
      // or dispose this scope before returning its unsubscribe function.
      onCleanup(release);
      const read = (): void => {
        if (!current) return;
        const value = store.getSnapshot();
        if (current) snapshot.value = value;
      };
      schedule(() => {
        try {
          read();
          if (!enabled || !current) return;
          const stop = store.subscribe(read);
          if (current) unsubscribe = stop;
          else stop();
          read();
        } catch (error) {
          try {
            release();
          } catch (cleanupError) {
            throw new AggregateError(
              [error, cleanupError],
              "External store read and cleanup both failed."
            );
          }
          throw error;
        }
      });
    },
    { immediate: true, flush: "sync" }
  );
  return shallowReadonly(snapshot);
}
