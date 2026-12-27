import { use } from "react";

/** Something every kit has its own version of, fetched with that kit alone. */
export interface KitResource<T> {
  /**
   * `kit`'s version. The component suspends until it has arrived, so it needs
   * a boundary above it; a kit nobody listed gets Mantine's.
   */
  readonly useKit: (kit: string) => T;
  /** Fetch `kit`'s version ahead of the render that reads it. */
  readonly preload: (kit: string) => Promise<T>;
}

/**
 * One loader for each kit, so a page downloads the kit it shows and not the
 * seven others. Importing the eight versions side by side puts all eight UI
 * libraries in front of the page's first paint.
 */
export function kitResource<T extends object>(
  loaders: Readonly<Record<string, () => Promise<T>>> & {
    readonly mantine: () => Promise<T>;
  }
): KitResource<T> {
  const loaded = new Map<string, T>();
  const requests = new Map<string, Promise<T>>();
  const preload = (kit: string): Promise<T> => {
    const known = requests.get(kit);
    if (known) return known;
    const request = (loaders[kit] ?? loaders.mantine)().then((value) => {
      loaded.set(kit, value);
      return value;
    });
    requests.set(kit, request);
    // A chunk that failed is asked for again by the next render.
    request.catch(() => requests.delete(kit));
    return request;
  };
  return {
    preload,
    useKit: (kit) => loaded.get(kit) ?? use(preload(kit)),
  };
}
