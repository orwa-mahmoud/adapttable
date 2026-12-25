import { createAdapterSearchFeature } from "@adapttable/react/adapter";

import { SearchField } from "./components/SearchField";

/**
 * The toolbar's search field, drawn with Chakra UI's input. Without it the table
 * has no search field.
 *
 * @public
 */
export const search = /* @__PURE__ */ createAdapterSearchFeature(SearchField);
