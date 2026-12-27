# Vue table custom layouts

Draw your own list, grid or cards in place of a Vue table's body, with keyboard navigation, an active row, selection and windowing for large data.

These examples use `@adapttable/vue-unstyled`. Import matching feature paths
from your selected adapter so its own kit renders the controls. See
[Vue installation and providers](./getting-started.md).

`views()` from `@adapttable/vue/features` gives a table view modes. Every
`views` table has two built-in modes, `table` and `cards`; your own modes
draw a render function in place of the body. The toolbar, search, filters,
chips, the pager and selection keep working, and your layout receives rows
that are already searched, filtered, sorted and paged. A table that does not
compose `views` never loads it.

The examples on this page import from `@adapttable/vue`. A kit installs the
binding with it, and an application that imports the binding by name lists it
as well: `pnpm add @adapttable/vue`.

```vue
<script setup lang="ts">
import {
  type CustomLayoutView,
  useTableLink,
  useViews,
  views,
} from "@adapttable/vue/features";
import { DataTable } from "@adapttable/vue-unstyled";
import { h, type VNodeChild } from "vue";

interface Invoice {
  id: string;
  number: string;
  customer: string;
  amount: number;
}

const invoices: Invoice[] = [
  { id: "1", number: "INV-0001", customer: "Acme", amount: 1200 },
  { id: "2", number: "INV-0002", customer: "Globex", amount: 480 },
];
const columns = [
  { key: "number", header: "Invoice" },
  { key: "customer" },
  { key: "amount" },
];

/** Three invoices to a line, each item keyboard- and screen-reader-ready. */
function invoiceTiles(view: CustomLayoutView<Invoice>): VNodeChild {
  if (view.loading) return h("p", "Loading invoices…");
  if (view.noResults)
    return h("p", [
      `${view.labels.noResults} `,
      h(
        "button",
        { type: "button", onClick: view.clearSearchAndFilters },
        view.labels.clearAll
      ),
    ]);
  if (view.empty) return h("p", view.labels.noData);
  return h(
    "div",
    { ...view.containerProps, class: "tiles" },
    view.rows.map((row, index) =>
      h("article", { key: view.rowId(row), ...view.itemProps(row, index) }, [
        h("h3", row.number),
        h("p", row.customer),
        // The amount exactly as the table's amount column renders it.
        h("p", [view.cell(row, "amount")]),
      ])
    )
  );
}

const link = useTableLink<Invoice>();
const modes = useViews(link);
const features = [
  views<Invoice>({
    modes: [
      { key: "tiles", label: "Tiles", itemsPerLine: 3, render: invoiceTiles },
    ],
  }),
  link.feature,
];
const rowKey = (row: Invoice) => row.id;
</script>

<template>
  <div role="group" aria-label="View">
    <button
      v-for="mode in modes.modes"
      :key="mode.key"
      type="button"
      :aria-pressed="modes.mode === mode.key"
      @click="modes.mode = mode.key"
    >
      {{ mode.label }}
    </button>
  </div>
  <DataTable
    :data="invoices"
    :columns="columns"
    :row-key="rowKey"
    :features="features"
  />
</template>
```

```css
.tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
}
```

A mode's `render` is a render function. To draw it with a component, return
one: `render: (view) => h(InvoiceTiles, { view })`.

## Modes

`views<TRow>({ modes?, defaultMode? })` takes your modes, offered after
`table` and `cards` in declared order, and the mode shown when the URL names
none (`"table"` by default). Each mode is a `ViewModeDef`:

| Field              | Type                                           | Description                                                                   |
| ------------------ | ---------------------------------------------- | ----------------------------------------------------------------------------- |
| `key`              | `string`                                       | Written to the URL as `view=<key>`. `table` and `cards` are taken.            |
| `label`            | `string`                                       | The mode's name in your switcher.                                             |
| `render`           | `(view: CustomLayoutView<TRow>) => VNodeChild` | Draws the layout in place of the body.                                        |
| `itemsPerLine`     | `number`                                       | Items on one line; measured from your layout's first line when omitted.       |
| `estimateLineSize` | `number`                                       | A line's height in px before it is measured, for the window. Defaults to 120. |

A built-in or repeated key, or a `defaultMode` that names no mode, throws.
`table` draws the table, with the kit's mobile cards on a phone; `cards`
draws those cards at every width ([mobile cards](./mobile-cards.md)). The
built-in names come from `labels.viewModeTable` and `labels.viewModeCards`,
localized in every locale.

`useViews(link)` returns a reactive object: `ready`, `modes`, `mode`
(writable, so `v-model` binds it), `setMode(key)`, `activeRowId` and
`setActiveRow(id)`. An undeclared mode warns in development.

## `CustomLayoutView`

| Field                     | Meaning                                                                                                                          |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `rows`                    | The rows to draw: after search, filters, sort and paging.                                                                        |
| `rowId(row)`              | The row's id, from the table's `rowKey`. Use it as the vnode `key`.                                                              |
| `containerProps`          | Bind on the element that holds the items: `role="list"`, the table's accessible name and the measuring `ref`.                    |
| `itemProps(row, index)`   | Bind on each item: `role="listitem"`, roving `tabindex`, `aria-current`, `data-selected`, and `onKeydown`, `onClick`, `onFocus`. |
| `selection`               | `{ isSelected(row), toggle(row) }` when the table composes selection; otherwise `undefined`.                                     |
| `activeRowId`             | The active row.                                                                                                                  |
| `setActiveRow(id)`        | Sets or clears it.                                                                                                               |
| `loading`                 | The first page is still loading.                                                                                                 |
| `empty`                   | Nothing is loading and there are no rows.                                                                                        |
| `noResults`               | The rows are empty because search or filters hid them.                                                                           |
| `clearSearchAndFilters()` | Clears both, as the table's own empty state does.                                                                                |
| `labels`                  | The table's strings in its locale.                                                                                               |
| `phone`                   | The viewport is a phone's.                                                                                                       |
| `cell(row, key)`          | The column's cell content for `row`, exactly as the table renders it. Warns in development when `key` names no column.           |
| `virtual`                 | The window, when the table composes `virtualize()` and is not paged; otherwise `undefined`.                                      |

## Keyboard

Items use a roving tab stop: **Tab** enters the layout on one item. **→** and
**←** step through items in reading order, **↓** and **↑** move a line,
**Home** and **End** go to the first and last row of the data, **Page Down**
and **Page Up** move a screen of items. **Enter** makes the item's row active
and **Space** toggles its selection when the table composes selection. In a
right-to-left table **←** and **→** swap. A click on an item makes its row
active unless it lands on a control inside the item, and keys typed into
such a control stay with it.

## Windowing a large layout

Compose `virtualize()` from your kit on a table that is not paged — for
example `pagination-mode="infinite"` — and `view.virtual` holds the window.
Draw its `lines`, each bound with `lineProps(line)`, between spacers of
`before` and `after` pixels:

```ts
import type { CustomLayoutView } from "@adapttable/vue/features";
import { virtualize } from "@adapttable/vue-unstyled/virtualize";
import { views } from "@adapttable/vue/features";
import { h, type VNodeChild } from "vue";

interface Invoice {
  id: string;
  number: string;
  amount: number;
}

function invoiceItem(
  view: CustomLayoutView<Invoice>,
  row: Invoice,
  index: number
): VNodeChild {
  return h("article", { key: view.rowId(row), ...view.itemProps(row, index) }, [
    h("h3", row.number),
    h("p", [view.cell(row, "amount")]),
  ]);
}

export function invoiceGrid(view: CustomLayoutView<Invoice>): VNodeChild {
  const virtual = view.virtual;
  // A paged table, or one without virtualize(): every row of the page.
  if (!virtual)
    return h(
      "div",
      { ...view.containerProps, class: "tiles" },
      view.rows.map((row, index) => invoiceItem(view, row, index))
    );
  return h("div", view.containerProps, [
    h("div", { style: { height: `${String(virtual.before)}px` } }),
    ...virtual.lines.map((line) =>
      h(
        "div",
        { key: line.key, class: "tiles", ...virtual.lineProps(line) },
        line.items.map(({ row, index }) => invoiceItem(view, row, index))
      )
    ),
    h("div", { style: { height: `${String(virtual.after)}px` } }),
  ]);
}

// With :max-height and pagination-mode="infinite" on the table.
const gridFeatures = [
  virtualize(),
  views<Invoice>({
    defaultMode: "grid",
    modes: [
      { key: "grid", label: "Grid", itemsPerLine: 3, render: invoiceGrid },
    ],
  }),
];
```

A list is the same with `itemsPerLine: 1`. Pass each item's absolute `index`
from `line.items` to `itemProps`, so the keyboard moves through the whole
data. `lineProps` measures every line, so lines of any height work. With
`max-height` the layout scrolls in its own box, otherwise the page scrolls;
reaching the last line of an infinite table loads the next page. **End** and
**Page Down** scroll the target into the window and focus it once it is
drawn; `virtual.scrollToIndex(index)` does the same for your own code.

## The active row and a master-detail page

**Enter** or a click sets the active row; its item gets
`aria-current="true"` and the URL gets `active=<id>`, so the row survives
mode switches, reloads and shared links. Read it inside the layout with
`view.activeRowId`, or anywhere on the page with `useViews(link)`:

```vue
<script setup lang="ts">
import { useTableLink, useViews, views } from "@adapttable/vue/features";
import { DataTable } from "@adapttable/vue-unstyled";
import { computed, h } from "vue";

interface Invoice {
  id: string;
  number: string;
  customer: string;
  amount: number;
}

const invoices: Invoice[] = [
  { id: "1", number: "INV-0001", customer: "Acme", amount: 1200 },
  { id: "2", number: "INV-0002", customer: "Globex", amount: 480 },
];
const columns = [{ key: "number" }, { key: "customer" }, { key: "amount" }];

const link = useTableLink<Invoice>();
const modes = useViews(link);
const open = computed(() =>
  invoices.find((invoice) => invoice.id === modes.activeRowId)
);
const features = [
  views<Invoice>({
    defaultMode: "list",
    modes: [
      {
        key: "list",
        label: "List",
        itemsPerLine: 1,
        render: (view) =>
          h(
            "ul",
            { ...view.containerProps, class: "invoice-list" },
            view.rows.map((row, index) =>
              h(
                "li",
                { key: view.rowId(row), ...view.itemProps(row, index) },
                `${row.number} ${row.customer}`
              )
            )
          ),
      },
    ],
  }),
  link.feature,
];
const rowKey = (row: Invoice) => row.id;
</script>

<template>
  <div class="inbox">
    <DataTable
      :data="invoices"
      :columns="columns"
      :row-key="rowKey"
      :features="features"
    />
    <aside aria-label="Invoice details">
      <template v-if="open">
        <h2>{{ open.number }}</h2>
        <p>{{ open.customer }}</p>
        <button type="button" @click="modes.setActiveRow(undefined)">
          Close
        </button>
      </template>
      <p v-else>Select an invoice.</p>
    </aside>
  </div>
</template>
```

## Related

[Host-drawn controls](./host-controls.md) ·
[Responsive Vue tables and mobile cards](./mobile-cards.md) ·
[Specialized data views](./specialized.md) · [API reference](./api.md)
