# @adapttable/i18n

AdaptTable in your reader's language: ready labels for **20 languages** and helpers for
right-to-left ones. In Arabic, Hebrew, Persian or Urdu the whole table mirrors, with its
filters, menus and pages.

**[Live demo in Arabic](https://adapttable.orwamahmoud.com/react/demo/mantine/rtl/)** · **[Guide](https://adapttable.orwamahmoud.com/react/i18n-rtl/)** · **[GitHub](https://github.com/orwa-mahmoud/adapttable)**

[![AdaptTable in Arabic: the whole table mirrors right to left](https://adapttable.orwamahmoud.com/media/features/rtl.gif)](https://adapttable.orwamahmoud.com/react/demo/mantine/rtl/)

```bash
pnpm add @adapttable/i18n
```

With npm, write `npm install` in place of `pnpm add`.

## Usage

```tsx
import { getDirection } from "@adapttable/i18n";
import { getLabels } from "@adapttable/i18n/catalog";
import { DataTable } from "@adapttable/mantine";

<DataTable
  data={people}
  columns={columns}
  rowKey={(person) => person.id}
  labels={getLabels(locale)} // "de-AT" gives German; an unknown locale gives English
  dir={getDirection(locale)} // "ar" and "he" give "rtl"
/>;
```

English, Arabic, Czech, German, Spanish, Persian, French, Hebrew, Hindi, Indonesian,
Italian, Japanese, Korean, Polish, Portuguese, Russian, Turkish, Urdu, Simplified Chinese
and Traditional Chinese are included. The labels fit the React, Angular and Vue tables.

## Features

- **Ready label sets** for every string the table renders.
- **RTL** — pair `ar` with `dir="rtl"` and the whole table mirrors: column order, filter
  panel, column menu, pagination and chips, not just the text.
- **Column-level i18n** — map a column to a localized field with `i18n: { ar: "…" }` so
  sorting and filtering follow the translated value.
- **Bring your own stack** — the core is i18n-agnostic; use these sets, or pass a `t`
  function from i18next, FormatJS or anything else.
- Covers every feature's strings: filtering, selection, row expansion, cell editing,
  row grouping, column management, saved views, CSV export and pagination.

## API

From `@adapttable/i18n`, which loads no label data:

- `getDirection(locale)` → `"ltr" | "rtl"`.
- `isRtlLocale(locale)` / `primarySubtag(locale)` / `RTL_LANGUAGES`.
- `hasLocale(locale)` — membership check.
- `loadLabels(locale)` — one preset on demand; `undefined` for a language
  without one.

From `@adapttable/i18n/catalog`, which loads every bundled language:

- `getLabels(locale)` — the label preset for a locale (matches the primary
  subtag, e.g. `"de-AT"` → German); falls back to English.
- `locales` — the keyed map.

From `@adapttable/i18n/locales/<tag>`, one language alone: `en`, `ar`, `cs`,
`de`, … and `zhTW` from `/locales/zh-TW`.

Bring your own languages by spreading a preset and overriding strings:

```ts
import { en } from "@adapttable/i18n/locales/en";
const fr = { ...en, search: "Rechercher", noData: "Aucune donnée" };
```

## See it work

Every clip is the same table under an Arabic locale — the whole UI mirrors, not just the labels.

**Selection + bulk actions** — select-all and act on the selection, in Arabic

![selection](https://adapttable.orwamahmoud.com/media/features/parts/selection.gif)

**Inline cell editing** — editors open and commit under RTL

![cell-editing](https://adapttable.orwamahmoud.com/media/features/parts/cell-editing.gif)

**Row grouping** — group headers carry Arabic labels and subtotals

![row-grouping](https://adapttable.orwamahmoud.com/media/features/parts/row-grouping.gif)

**Filtering** — the filter panel mirrors; chips read right-to-left

![filtering](https://adapttable.orwamahmoud.com/media/features/parts/filtering.gif)

**Column management** — the column menu mirrors with the table

![column-management](https://adapttable.orwamahmoud.com/media/features/parts/column-management.gif)

## Documentation

[Languages and RTL](https://adapttable.orwamahmoud.com/react/i18n-rtl/) for React · [Angular](https://adapttable.orwamahmoud.com/angular/i18n-rtl/) · [Vue](https://adapttable.orwamahmoud.com/vue/i18n-rtl/) · [FAQ](https://adapttable.orwamahmoud.com/faq/)

Requires Node.js **22.12.0 or newer**; packed releases are tested on Node 22.12 and Node 24.

## License

[MIT](https://github.com/orwa-mahmoud/adapttable/blob/main/LICENSE) © [Orwa Mahmoud](https://orwamahmoud.com)
