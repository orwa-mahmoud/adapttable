# Angular saved views

`savedViews({ storageKey })` adds a toolbar menu that captures and restores
the table's view under a name. A view contains recognized URL state: page, page size,
search, sort, grouping and filters. The column layout is part of a view when it
lives in the URL, as [column management](./column-management.md) shows. A view
does not copy rows or persist an edit.

```ts
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import { urlState } from "@adapttable/angular-unstyled/url-state";
import { filters } from "@adapttable/angular-unstyled/filters";
import { savedViews } from "@adapttable/angular-unstyled/saved-views";

interface Person {
  id: string;
  name: string;
}

@Component({
  selector: "app-saved-people",
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [data]="rows"
      [columns]="columns"
      [rowKey]="rowKey"
      [features]="features"
    />
  `,
})
export class SavedPeople {
  readonly rows: Person[] = [{ id: "ada", name: "Ada" }];
  readonly columns: ColumnDef<Person>[] = [{ key: "name", filter: "text" }];
  readonly rowKey = (row: Person) => row.id;
  readonly features = [
    urlState({ key: "people" }),
    filters<Person>(),
    savedViews({ storageKey: "people-views" }),
  ];
}
```

Use the corresponding `@adapttable/ng-zorro` imports for NG-ZORRO.
See [getting started](./getting-started.md) for installation.

The shell supplies its actual URL backend and namespace to the menu. This
also works without `urlState()`: the view captures the table's private
memory backend. An explicit `urlAdapter` or `urlKey` in the feature options
overrides those supplied values, so keep overrides aligned with the table.

## Storage and failures

The default list lives in `localStorage` under `storageKey`. `storage: null`
keeps it in memory. Blocked or absent storage also falls back to memory;
unreadable or corrupt stored data yields an empty list.

For shared views, provide a `SavedViewsStore` from `@adapttable/angular` with
async `list()`, `save(view)` and `remove(name)`. Optional
`reorder(names)` persists list order. Without it, moving a view changes only
the current session's order. `store` replaces the local-storage backend.
`visibility: "team"` records scope metadata; your service must enforce access
and supply `readOnly` for views the reader cannot change.

Updates appear immediately and write through in the background. A rejected
write does not roll back the displayed list; the change is gone at the next
load. The toolbar menu shows and announces one line, `labels.savedViewsError`,
until a change is kept, and never the store's own reason. A failed list load
yields an empty list. In both cases, and when the browser's storage refuses a
write, the `error` signal of `injectSavedViews()` holds the reason until a
change is kept or a load succeeds. In a menu of your own, show it beside a
button that calls `reload()`. Late loads are ignored after a newer load or
injector destruction.

## A management panel

The kit's `/saved-views` entry also exports `AdaptSavedViewsPanel`. Connect
it to an `injectSavedViews()` controller in a component injection context. The
controller saves and applies through the URL backend given by
`ADAPTTABLE_URL_ADAPTER`, as the tables do, unless its options name a
`urlAdapter`:

```ts
import { Component } from "@angular/core";
import { injectSavedViews } from "@adapttable/angular";
import { AdaptSavedViewsPanel } from "@adapttable/angular-unstyled/saved-views";

@Component({
  selector: "app-view-manager",
  imports: [AdaptSavedViewsPanel],
  template: `
    <adapt-saved-views-panel
      [views]="views.views()"
      [onApply]="views.apply"
      [onRename]="views.rename"
      [onMove]="move"
      [onSetDefault]="views.setDefault"
      [onRemove]="views.remove"
      [error]="views.error()"
    />
  `,
})
export class ViewManager {
  readonly views = injectSavedViews({
    storageKey: "people-views",
    urlKey: "people",
  });
  readonly move = (name: string, delta: number) =>
    this.views.move(name, delta < 0 ? -1 : 1);
}
```

This standalone controller must use the same backend and namespace as the
table whose state it manages. Two controller instances do not become a
shared live list merely by using the same storage key; call `reload()` after
an external change or make one controller the owner of a custom interface.

While `error` is set, the panel shows and announces the menu's line,
`labels.savedViewsError`, under the views. A rename to a name another view
has keeps the field open and says so (`labels.viewNameTaken`).

The panel focuses its rename input. Enter commits and Escape cancels. It
shows read-only/default labels and disables unavailable management actions.
The default flag is exposed as `defaultView()`; if the application wants to
apply it automatically, the host must choose when to call `apply`. Stored
schema upgrades use `migrate(view, from)`; returning `null` drops that view.

See [URL state](./url-state.md) for namespace isolation and
[customization](./customization.md) for Angular renderers and labels.
