<script setup lang="ts" generic="TRow">
import {
  BatchEditBarChrome,
  type BatchEditBarProps,
} from "@adapttable/vue/adapter";

import { useArkClasses } from "../context";
import { arkEditingButton } from "./button";

const { contested = undefined, ...props } =
  defineProps<BatchEditBarProps<TRow>>();
const names = useArkClasses();
const Render = () =>
  BatchEditBarChrome({
    ...props,
    contested,
    className: [props.className, names.value.batchEditBar]
      .filter(Boolean)
      .join(" "),
    controls: {
      Button: (control) =>
        arkEditingButton(control, names.value.batchEditButton),
    },
  });
Render.props = [] as string[];
</script>

<template>
  <Render />
</template>
