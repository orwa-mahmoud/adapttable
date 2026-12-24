import { virtualize } from "@adapttable/vue/features";
import { expect, it } from "vitest";
import {
  type Component,
  createApp,
  defineComponent,
  h,
  nextTick,
  shallowRef,
} from "vue";

import { useDataTableClassNames } from "../src/classNamesContext";
import type { DataTableProps } from "../src/tableAdapterContracts";
import { surfaceTable } from "./fixtures/surfaceTable";

interface Row {
  id: string;
}

const PROPS: DataTableProps<Row> = {
  data: [{ id: "a" }, { id: "b" }],
  columns: [{ key: "id" }],
  rowKey: (row) => row.id,
  urlSync: false,
  forceMobile: false,
};

function mount(component: Component) {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(component);
  const stop = () => {
    app.unmount();
    root.remove();
  };
  app.mount(root);
  return { root, stop };
}

it("names DataTable when a feature's control is drawn outside one", () => {
  const Control = defineComponent({
    setup() {
      const names = useDataTableClassNames();
      return () => h("button", { class: names.value.root });
    },
  });
  expect(() => mount(Control)).toThrow("DataTable");
});

it("names tableAssistant() when a table has an assistant and no feature draws it", () => {
  const assistant = {} as NonNullable<DataTableProps<Row>["assistant"]>;
  expect(() =>
    mount(surfaceTable<Row>(() => ({ ...PROPS, assistant })))
  ).toThrow("tableAssistant()");
});

it("drops a feature's notice from the table with the feature", async () => {
  const windowed = shallowRef(true);
  const feature = virtualize();
  const { root, stop } = mount(
    surfaceTable<Row>(() => ({
      ...PROPS,
      features: windowed.value ? [feature] : [],
    }))
  );
  const notices = () =>
    root
      .querySelector('[data-adapttable-part="root"]')
      ?.getAttribute("data-adapttable-notices");
  await nextTick();
  await nextTick();
  expect(notices()).toBe("virtualize-paged");
  windowed.value = false;
  await nextTick();
  await nextTick();
  expect(notices()).toBeNull();
  stop();
});
