import {
  type ComponentType,
  createElement,
  lazy,
  type ReactNode,
  useState,
} from "react";

/** A component whose module a page can fetch before it renders. */
export type Preloadable<TProps> = ((props: TProps) => ReactNode) & {
  /** Fetch the module; resolves once the component can render at once. */
  readonly preload: () => Promise<void>;
};

/** Whether a component can be fetched before it renders. */
export function isPreloadable(
  component: unknown
): component is { readonly preload: () => Promise<void> } {
  return (
    typeof component === "function" &&
    "preload" in component &&
    typeof component.preload === "function"
  );
}

/**
 * A component that loads with its own `import()`, like `React.lazy`, and can
 * also be fetched ahead of the first render.
 *
 * React shows a boundary's fallback for about 300 ms before it reveals what
 * was loading, and a page with a lazy body inside a lazy provider around a
 * lazy table waits that long three times. A page that awaits `preload()`
 * first renders the component directly: nothing suspends, so no fallback is
 * shown and nothing waits. Without the preload it suspends exactly as
 * `React.lazy` does.
 *
 * @param load - Imports the module and names its component as `default`.
 * @returns The component, with `preload`.
 */
export function preloadable<TProps extends object>(
  load: () => Promise<{ default: ComponentType<TProps> }>
): Preloadable<TProps> {
  let loaded: ComponentType<TProps> | undefined;
  let request: Promise<{ default: ComponentType<TProps> }> | undefined;
  const fetchOnce = () => {
    request ??= load().then((module) => {
      loaded = module.default;
      return module;
    });
    return request;
  };
  const Suspended = lazy(fetchOnce);
  function Loaded(props: TProps) {
    // Chosen once per mount: a module that arrives later must not swap the
    // element's type under a mounted table.
    const [Direct] = useState(() => loaded);
    return Direct
      ? createElement(Direct, props)
      : createElement(Suspended, props);
  }
  return Object.assign(Loaded, {
    preload: async () => {
      await fetchOnce();
    },
  });
}
