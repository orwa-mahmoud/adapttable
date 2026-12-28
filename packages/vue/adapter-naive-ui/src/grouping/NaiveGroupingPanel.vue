<script setup lang="ts" generic="TRow">
import { type GroupingPanelProps } from "@adapttable/vue";
import { useDataTableClassNames } from "@adapttable/vue/adapter";
import { GroupingPanelChrome } from "@adapttable/vue/adapter/grouping-panel";

import { naiveGroupingControls } from "./naiveGroupingControls";

defineOptions({ name: "NaiveGroupingPanel" });
const props = defineProps<GroupingPanelProps<TRow>>();
const names = useDataTableClassNames();
const controls = naiveGroupingControls(names);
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
.adapttable-naive-ui-grouping-layout > .n-card-content {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  min-inline-size: 0;
}
.adapttable-naive-ui-grouping-layout-label,
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-aggregations"]::before {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--n-text-color);
  margin-inline-end: 0.5rem;
}
.adapttable-naive-ui-grouping-layout [data-adapttable-part="grouping-add"] {
  flex: 0 1 15rem;
  inline-size: 15rem;
  min-inline-size: 0;
  max-inline-size: 100%;
}
.adapttable-naive-ui-grouping-layout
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
  border-block-start: 1px solid var(--n-border-color);
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-aggregations"]::before {
  content: attr(aria-label);
}
.adapttable-naive-ui-grouping-layout [data-adapttable-aggregation],
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-aggregation-item"] {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  min-inline-size: 0;
  max-inline-size: 100%;
  margin: 0;
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-aggregation-operation"] {
  flex: 0 1 8rem;
  inline-size: 8rem;
  min-inline-size: 0;
  max-inline-size: 100%;
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-aggregation-add"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
  min-inline-size: 0;
  max-inline-size: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  box-shadow: none;
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-aggregation-add"]
  legend {
  float: inline-start;
  padding: 0;
  font-size: 0.8125rem;
  color: var(--n-text-color);
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-aggregation-add"]
  label {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  margin: 0;
}
/* The tag grows to hold the two buttons at their touch size. */
.adapttable-naive-ui-grouping-layout [data-adapttable-part="grouping-chip"] {
  height: auto;
  min-block-size: var(--n-height);
  max-inline-size: 100%;
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-chip"]
  > .n-tag__content {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-chip-remove"],
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-aggregation-remove"] {
  min-inline-size: 2rem;
  min-block-size: 2rem;
}
@media (max-width: 767px) {
  .adapttable-naive-ui-grouping-layout
    [data-adapttable-part="grouping-chip-remove"],
  .adapttable-naive-ui-grouping-layout
    [data-adapttable-part="grouping-aggregation-remove"] {
    min-inline-size: 44px;
    min-block-size: 44px;
  }
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-drop-zone"]:not([data-empty]):not(
    [data-dragging]
  ):not([data-active]) {
  opacity: 0;
}

/* A chip is as tall as its buttons and never wider than the panel: a long
 * column name breaks inside it. */
.adapttable-naive-ui-grouping-layout [data-adapttable-part="grouping-chip"] {
  block-size: auto;
  max-inline-size: 100%;
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-chip-handle"] {
  block-size: auto;
  min-inline-size: 0;
  flex-shrink: 1;
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-chip-handle"],
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-chip-handle"]
  * {
  white-space: normal;
  overflow-wrap: anywhere;
}

/* Keep insertion boundaries stable so the target never moves under the pointer. */
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-drop-zone"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  flex: 0 0 auto;
  min-inline-size: 10px;
  min-block-size: 32px;
  block-size: auto;
  transition:
    border-color 120ms ease,
    background-color 120ms ease;
  margin-inline: 2px;
  padding: 0;
  border: 1px dashed color-mix(in srgb, currentColor 30%, transparent);
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-drop-zone"][data-empty] {
  max-inline-size: 100%;
  min-inline-size: 9rem;
  min-block-size: 44px;
  padding: 0.5rem;
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-drop-zone"][data-dragging] {
  opacity: 1;
  border-color: var(--adapttable-naive-primary);
  background: color-mix(
    in srgb,
    var(--adapttable-naive-primary) 8%,
    transparent
  );
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-drop-zone"][data-active] {
  border-style: solid;
  border-color: var(--adapttable-naive-primary);
  background: color-mix(
    in srgb,
    var(--adapttable-naive-primary) 22%,
    transparent
  );
  outline: 2px solid var(--adapttable-naive-primary);
  outline-offset: 1px;
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-chip-handle"] {
  cursor: grab;
}
.adapttable-naive-ui-grouping-layout [data-grouping-dragging] {
  opacity: 0.5;
  cursor: grabbing;
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-remove-zone"] {
  display: flex;
  flex: 1 1 100%;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  min-block-size: 44px;
  padding: 0.5rem 0.75rem;
  border: 1px dashed var(--adapttable-naive-error);
  color: var(--adapttable-naive-error);
  font-size: 0.8125rem;
}
.adapttable-naive-ui-grouping-layout
  [data-adapttable-part="grouping-remove-zone"][data-active] {
  background: color-mix(
    in srgb,
    var(--adapttable-naive-error) 12%,
    transparent
  );
  border-style: solid;
  outline: 2px solid var(--adapttable-naive-error);
}
</style>
