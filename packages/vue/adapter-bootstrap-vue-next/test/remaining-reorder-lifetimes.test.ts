import { useRowReorder } from "@adapttable/vue";
import type { RowMoveMenuSlotProps } from "@adapttable/vue/adapter";
import { BDropdownItemButton, BModal } from "bootstrap-vue-next";
import { expect, it, vi } from "vitest";
import {
  defineComponent,
  h,
  isVNode,
  KeepAlive,
  nextTick,
  shallowRef,
  type VNode,
} from "vue";

import { BvnRowMoveMenu } from "../src/reorder/BvnRowMoveMenu";
import { KIT_MOTION_MS, mount } from "./mount";

async function tick() {
  await nextTick();
  await nextTick();
}
async function settle() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, KIT_MOTION_MS));
  await nextTick();
}
interface Owners {
  select?: (value: unknown) => void;
  close?: () => void;
}
/** Every vnode the rendered tree under `vnode` holds, components included. */
function* walk(vnode: VNode): Generator<VNode> {
  yield vnode;
  if (vnode.component) yield* walk(vnode.component.subTree);
  if (Array.isArray(vnode.children))
    for (const child of vnode.children) if (isVNode(child)) yield* walk(child);
}
/**
 * Keeps the item's click and the modal's dismissal exactly as this render
 * handed them to BootstrapVue Next, so a test can call one after its render
 * has been replaced.
 */
function capture(owners: Owners, vnode: VNode) {
  for (const child of walk(vnode)) {
    if (child.type === BDropdownItemButton) {
      const click = child.props?.onClick as (event: MouseEvent) => void;
      owners.select = () => click(new MouseEvent("click"));
    }
    if (child.type === BModal) {
      const hide = child.props?.onHide as (request: {
        trigger: string;
        preventDefault(): void;
      }) => void;
      owners.close = () =>
        hide({ trigger: "esc", preventDefault: () => undefined });
    }
  }
}
async function openMenu(
  root: ParentNode,
  owners: Owners,
  menu: { current?: VNode }
) {
  const trigger = root.querySelector<HTMLElement>(
    '[data-adapttable-part="row-move-menu-trigger"]'
  );
  if (!trigger) throw new Error("Missing the row-move menu trigger");
  trigger.click();
  await settle();
  if (!menu.current) throw new Error("The row-move menu has not rendered");
  capture(owners, menu.current);
}

it("retires the native row-move selection when items are replaced or removed", async () => {
  const first = vi.fn();
  const second = vi.fn();
  const row = { id: "a" };
  const options: Parameters<typeof useRowReorder<typeof row>>[0] = {
    enabled: true,
    session: "first",
    labels: {
      rowLifted: String,
      rowMoved: (from, to) => `${from} to ${to}`,
      rowReorderCancelled: "Cancelled",
    },
    rowAt: () => row,
    getRowId: (value) => value.id,
    onRowReorder: () => undefined,
    onRowMove: first,
    movePolicy: "auto",
    getMoveMenu: () => ({
      kind: "group",
      label: "Move",
      targets: [
        {
          id: "one",
          label: "One",
          request: {
            kind: "group",
            row,
            rowLabel: "A",
            fromGroup: { id: "old", label: "Old", levels: [] },
            toGroup: { id: "one", label: "One", levels: [] },
            position: 0,
          },
        },
      ],
    }),
  };
  const configuration = shallowRef(options);
  const owners: Owners = {};
  const menu: { current?: VNode } = {};
  const Control = defineComponent(() => {
    const model = useRowReorder(() => configuration.value);
    return () => {
      const actions = model.value.controller;
      const target = actions.moveMenu(row)?.targets[0];
      const items: RowMoveMenuSlotProps["items"] = target
        ? [
            {
              id: target.id,
              label: target.label,
              disabled: false,
              onSelect: () => actions.selectMoveTarget(target),
            },
          ]
        : [];
      return h(BvnRowMoveMenu, {
        label: "Move",
        items,
        onVnodeMounted: (vnode) => {
          menu.current = vnode;
          capture(owners, vnode);
        },
        onVnodeUpdated: (vnode) => {
          menu.current = vnode;
          capture(owners, vnode);
        },
      });
    };
  });
  const view = mount(() => h(Control));
  await tick();
  expect(view.root.querySelector(".dropdown")).not.toBeNull();
  await openMenu(view.root, owners, menu);
  const old = owners.select!;
  configuration.value = { ...options, session: "second", onRowMove: second };
  await settle();
  old("one");
  expect(first).not.toHaveBeenCalled();
  expect(second).not.toHaveBeenCalled();
  owners.select!("one");
  expect(second).toHaveBeenCalledTimes(1);
  const removed = owners.select!;
  configuration.value = { ...options, session: "removed", enabled: false };
  await settle();
  removed("one");
  expect(second).toHaveBeenCalledTimes(1);
  view.unmount();
  old("one");
  expect(first).not.toHaveBeenCalled();
});

it("retires native row-move Select and Dialog callbacks across cache reactivation", async () => {
  const select = vi.fn();
  const cancel = vi.fn();
  const confirm = vi.fn();
  const shown = shallowRef(true);
  const items = [
    { id: "one", label: "One", disabled: false, onSelect: select },
  ];
  const confirmation = {
    title: "Confirm move",
    description: "Move this row",
    confirmLabel: "Move",
    cancelLabel: "Cancel",
    onConfirm: confirm,
    onCancel: cancel,
  };
  const owners: Owners = {};
  const menu: { current?: VNode } = {};
  const Child = defineComponent(
    () => () =>
      h(BvnRowMoveMenu, {
        label: "Move",
        items,
        confirmation,
        onVnodeMounted: (vnode) => {
          menu.current = vnode;
          capture(owners, vnode);
        },
        onVnodeUpdated: (vnode) => {
          menu.current = vnode;
          capture(owners, vnode);
        },
      })
  );
  const view = mount(() =>
    h(KeepAlive, null, { default: () => (shown.value ? h(Child) : h("span")) })
  );
  await tick();
  await openMenu(view.root, owners, menu);
  const staleSelect = owners.select!;
  const staleClose = owners.close!;
  shown.value = false;
  await tick();
  shown.value = true;
  await tick();
  await openMenu(view.root, owners, menu);
  staleSelect("one");
  staleClose();
  expect(select).not.toHaveBeenCalled();
  expect(cancel).not.toHaveBeenCalled();
  owners.select!("one");
  owners.close!();
  expect(select).toHaveBeenCalledTimes(1);
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(confirm).not.toHaveBeenCalled();
  view.unmount();
  owners.close!();
  expect(cancel).toHaveBeenCalledTimes(1);
});
