<script setup lang="ts">
/** Filters: popover, drawer or header funnels, chips, and URL state. */
import type { TableFeature } from "@adapttable/vue";
import { computed, shallowRef } from "vue";

import { pageDefaultsFor, pageLayoutFor, rosterFor } from "../../../casts";
import type { Person } from "../../../people";
import {
  FILTER_FORMS,
  type FilterForm,
  formShowsFields,
  formShowsHeaderFunnels,
  formShowsTree,
} from "../../../shared/filterForm";
import {
  FILTER_DEFS,
  peopleColumns,
  rowKey,
  TABLE_PRESENTATION,
} from "../data";
import { KitTable } from "../KitTable";
import { pageChromeFeatures } from "../pageChrome";
import { useShowcaseKit } from "../showcaseKit";

type FilterLayout = "popover" | "drawer" | "header";

const kit = useShowcaseKit();
const ROWS = rosterFor("filtering");
const PAGE_DEFAULTS = pageDefaultsFor("filtering");
const PAGE_LAYOUT = pageLayoutFor("filtering");
const columns = peopleColumns(kit);
const layouts: readonly { value: FilterLayout; label: string }[] = [
  { value: "popover", label: "Popover" },
  { value: "drawer", label: "Drawer" },
  { value: "header", label: "Header" },
];
const layout = shallowRef<FilterLayout>("popover");
const form = shallowRef<FilterForm>("both");
const pageAddress =
  typeof globalThis.location === "undefined" ? null : globalThis.location;
const narrowRequested =
  pageAddress !== null &&
  new URLSearchParams(pageAddress.search).get("narrow") === "text" &&
  pageAddress.pathname.includes("/vue/unstyled/");
const ready = shallowRef(!narrowRequested);
const narrowFeature = shallowRef<TableFeature<Person> | null>(null);
if (narrowRequested) {
  void import("@adapttable/vue-unstyled/filters").then((mod) => {
    const textDefs = FILTER_DEFS.filter((def) => def.type === "text");
    narrowFeature.value = mod.filtersWith([mod.textFilterWidget])(textDefs);
    ready.value = true;
  });
}
const pageFeatures = computed(() => {
  if (narrowFeature.value) return [narrowFeature.value];
  const panel = kit.filters(FILTER_DEFS, {
    mode: layout.value === "drawer" ? "drawer" : "popover",
    tree: formShowsTree(form.value),
    fields: formShowsFields(form.value),
  });
  return formShowsHeaderFunnels(layout.value === "header", form.value)
    ? [panel, kit.headerFilters()]
    : [panel];
});
const chrome = pageChromeFeatures(kit, { urlKey: "flt" });
const features = computed(() => [...pageFeatures.value, ...chrome]);
function changeLayout(event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return;
  const value = event.target.value;
  const option = layouts.find((candidate) => candidate.value === value);
  if (option) layout.value = option.value;
}
function changeForm(event: Event): void {
  if (!(event.target instanceof HTMLSelectElement)) return;
  const value = event.target.value;
  const option = FILTER_FORMS.find((candidate) => candidate.value === value);
  if (option) form.value = option.value;
}
</script>

<template>
  <div class="mx-demo">
    <div class="hint-row">
      <span class="hint">Filters opens the popover or the drawer</span>
      <span class="hint">Advanced sits at the top of that panel</span>
      <span class="hint">Header funnels filter one column</span>
      <label class="angular-select">
        Filter layout
        <select :value="layout" @change="changeLayout">
          <option
            v-for="option in layouts"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </option>
        </select>
      </label>
      <label class="angular-select">
        Filter form
        <select :value="form" @change="changeForm">
          <option
            v-for="option in FILTER_FORMS"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </option>
        </select>
      </label>
    </div>
    <div v-if="ready" class="mx-demo__body">
      <!-- A new layout or form remounts the table, as React's `key` does. -->
      <KitTable
        :key="`${layout}-${form}`"
        v-bind="TABLE_PRESENTATION"
        table-label="People"
        url-key="flt"
        :data="ROWS"
        :columns="columns"
        :row-key="rowKey"
        :defaults="PAGE_DEFAULTS"
        :default-column-layout="PAGE_LAYOUT"
        :features="features"
      />
    </div>
  </div>
</template>
