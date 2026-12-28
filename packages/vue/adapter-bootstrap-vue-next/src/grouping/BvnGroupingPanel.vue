<script setup lang="ts" generic="TRow">
import { type GroupingPanelProps } from "@adapttable/vue";
import { GroupingPanelChrome } from "@adapttable/vue/adapter/grouping-panel";

import { useClassNames } from "../classNamesContext";
import { bvnGroupingControls } from "./bvnGroupingControls";

defineOptions({ name: "BvnGroupingPanel" });
const props = defineProps<GroupingPanelProps<TRow>>();
const names = useClassNames();
const controls = bvnGroupingControls(names);
const Render = () =>
  GroupingPanelChrome({
    ...props,
    classNames: names.value,
    slots: controls,
  });

// Declare no props so Vue forwards all root attributes, including id and data-*.
const renderProps: string[] = [];
Render.props = renderProps;
</script>

<template>
  <Render />
</template>

<style>
.adapttable-bootstrap-vue-next-grouping > .card-body {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
}
.adapttable-bootstrap-vue-next-grouping-label,
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-aggregations"]::before {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--bs-secondary-color);
  margin-inline-end: 0.5rem;
}
.adapttable-bootstrap-vue-next-grouping [data-adapttable-part="grouping-add"] {
  inline-size: 15rem;
  max-inline-size: 100%;
}
.adapttable-bootstrap-vue-next-grouping .btn-link {
  text-decoration: none;
}
.adapttable-bootstrap-vue-next-grouping [data-adapttable-part="grouping-chip"] {
  display: inline-flex;
  align-items: center;
  block-size: auto;
  padding: 0.125rem 0.25rem;
}
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-aggregations"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  flex-basis: 100%;
  min-inline-size: 0;
  margin: 0.25rem 0 0;
  padding: 0.75rem 0 0;
  border: 0;
  border-block-start: 1px solid var(--bs-border-color);
}
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-aggregations"]::before {
  content: attr(aria-label);
}
.adapttable-bootstrap-vue-next-grouping [data-adapttable-aggregation],
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-aggregation-item"] {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  min-inline-size: 0;
  max-inline-size: 100%;
}
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-aggregation-operation"] {
  inline-size: 8rem;
  max-inline-size: 100%;
}
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-aggregation-add"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
  min-inline-size: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-aggregation-add"]
  legend {
  float: inline-start;
  padding: 0;
  font-size: 0.8125rem;
  color: var(--bs-secondary-color);
}
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-aggregation-add"]
  .form-check {
  margin: 0;
}
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-chip-remove"],
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-aggregation-remove"] {
  margin: 0;
  min-inline-size: 1.75rem;
  padding-inline: 0.375rem;
}
@media (max-width: 767px), (pointer: coarse) {
  .adapttable-bootstrap-vue-next-grouping
    [data-adapttable-part="grouping-chip-remove"],
  .adapttable-bootstrap-vue-next-grouping
    [data-adapttable-part="grouping-aggregation-remove"] {
    min-inline-size: 44px;
    min-block-size: 44px;
  }
}

/* A chip is as tall as its buttons and never wider than the panel: a long
 * column name breaks inside it. */
.adapttable-bootstrap-vue-next-grouping [data-adapttable-part="grouping-chip"] {
  block-size: auto;
  max-inline-size: 100%;
}
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-chip-handle"] {
  block-size: auto;
  min-inline-size: 0;
  flex-shrink: 1;
}
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-chip-handle"],
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-chip-handle"]
  * {
  white-space: normal;
  overflow-wrap: anywhere;
}

/* Keep insertion boundaries stable so the target never moves under the pointer. */
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-drop-zone"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  flex: 0 0 auto;
  min-inline-size: 10px;
  min-block-size: 32px;
  block-size: auto;
  margin-inline: 2px;
  padding: 0;
  border: 1px dashed color-mix(in srgb, currentColor 30%, transparent);
  border-radius: 4px;
}
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-drop-zone"][data-empty] {
  max-inline-size: 100%;
  min-inline-size: 9rem;
  min-block-size: 44px;
  padding: 0.5rem;
}
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-drop-zone"][data-dragging] {
  opacity: 1;
  border-color: var(--bs-primary);
  background: color-mix(in srgb, var(--bs-primary) 8%, transparent);
}
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-drop-zone"][data-active] {
  border-style: solid;
  border-color: var(--bs-primary);
  background: color-mix(in srgb, var(--bs-primary) 22%, transparent);
  outline: 2px solid var(--bs-primary);
  outline-offset: 1px;
}
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-chip-handle"] {
  cursor: grab;
}
.adapttable-bootstrap-vue-next-grouping [data-grouping-dragging] {
  opacity: 0.5;
  cursor: grabbing;
}
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-remove-zone"] {
  display: flex;
  flex: 1 1 100%;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  min-block-size: 44px;
  padding: 0.5rem 0.75rem;
  border: 1px dashed var(--bs-danger);
  border-radius: 6px;
  color: var(--bs-danger);
  font-size: 0.8125rem;
}
.adapttable-bootstrap-vue-next-grouping
  [data-adapttable-part="grouping-remove-zone"][data-active] {
  background: color-mix(in srgb, var(--bs-danger) 12%, transparent);
  border-style: solid;
  outline: 2px solid var(--bs-danger);
}
</style>
