import type { FilterTypeSpec } from "./filterRegistry";

/**
 * Every built-in filter shape, exported so consumers never hand-type them.
 *
 * @public
 */
export const FILTER_TYPES = [
  "text",
  "select",
  "multiSelect",
  "checklist",
  "boolean",
  "dateRange",
  "numberRange",
] as const;

/**
 * A built-in filter shape.
 *
 * @public
 */
export type FilterType = (typeof FILTER_TYPES)[number];

type UrlMetadata = Pick<FilterTypeSpec, "urlArray" | "urlNumberKeys">;
type FilterMetadata = Pick<FilterTypeSpec, "type" | "widget"> & UrlMetadata;

const URL_METADATA: Partial<Record<FilterType, UrlMetadata>> = {
  multiSelect: { urlArray: true },
  checklist: { urlArray: true },
  dateRange: { urlArray: false, urlNumberKeys: false },
  numberRange: { urlArray: true, urlNumberKeys: true },
};

/** The shared widget and URL metadata for a built-in filter. */
export function builtInFilterMetadata(type: FilterType): FilterMetadata {
  return { type, widget: type, ...URL_METADATA[type] };
}

export interface FilterMetadataRegistry {
  get(type: string): FilterMetadata | undefined;
}

/** Host declarations replace built-in metadata by type, in registration order. */
export function filterMetadataRegistry(
  specs: readonly FilterTypeSpec[] | undefined
): FilterMetadataRegistry {
  const overrides = specs?.length
    ? new Map(specs.map((spec) => [spec.type, spec]))
    : undefined;
  return {
    get(type) {
      return (
        overrides?.get(type) ??
        (isBuiltInFilterType(type) ? builtInFilterMetadata(type) : undefined)
      );
    },
  };
}

function isBuiltInFilterType(type: string): type is FilterType {
  return (FILTER_TYPES as readonly string[]).includes(type);
}
