# Angular server rendering and hydration

Angular tables can render their initial rows on the server and hydrate those
same elements in the browser. This page keeps the cross-framework `ssr-rsc`
URL, but its APIs are Angular SSR and hydration; React Server Components are not
an Angular integration requirement.

## Render deterministic initial data

```ts
import { Component, type ApplicationConfig } from "@angular/core";
import { provideClientHydration } from "@angular/platform-browser";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import { urlState } from "@adapttable/angular-unstyled/url-state";

interface City {
  id: string;
  name: string;
}

@Component({
  selector: "app-root",
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      tableLabel="Cities"
      [data]="rows"
      [columns]="columns"
      [rowKey]="rowKey"
      [defaults]="{ limit: 2 }"
      [features]="features"
    />
  `,
})
export class CityApp {
  readonly features = [urlState({ key: "cities" })];
  readonly rows: readonly City[] = [
    { id: "c1", name: "Amman" },
    { id: "c2", name: "Dubai" },
    { id: "c3", name: "Irbid" },
  ];
  readonly columns: readonly ColumnDef<City>[] = [
    { key: "name", header: "City", sortable: true },
  ];
  readonly rowKey = (row: City) => row.id;
}

export const appConfig: ApplicationConfig = {
  providers: [provideClientHydration()],
};
```

Merge the hydration provider into your existing application configuration and
use the server bootstrap generated for your Angular SSR application. The table
does not replace that bootstrap. The equivalent NG-ZORRO root component is
`@adapttable/ng-zorro`; load its global stylesheet in the host.
See [getting started](./getting-started.md) for installation.

## Match the request and client state

The initial rows, stable row IDs, columns, labels, direction and query state
must agree between server and browser. Transfer or reuse the initial server
result instead of issuing a second unrelated query before hydration. Avoid
random IDs, render-time timestamps and browser-only value formatting that
changes the first markup.

URL state reads the request's URL on the server. A request for page two can
therefore render page two, rather than sending page one and correcting it only
after JavaScript starts. Use the same namespaced `urlKey` and defaults on both
sides. With Angular Router, use the binding's `/router` integration consistently
for your source state; see [URL state](./url-state.md).

## Give a server source its first rows

A table over `injectServerData` asks your handler for its first page while
the server renders. Make the server wait for that request, send the answer
with the HTML, and start the browser from it. `PendingTasks` keeps the server
render open until the request ends, and `TransferState` carries the page.

```ts
import { isPlatformServer } from "@angular/common";
import {
  Component,
  inject,
  makeStateKey,
  PendingTasks,
  PLATFORM_ID,
  signal,
  TransferState,
} from "@angular/core";
import {
  type ColumnDef,
  injectServerData,
  type TableQuery,
  type TableQueryHandler,
} from "@adapttable/angular";
import { AdaptDataTable } from "@adapttable/angular-unstyled";

interface Person {
  id: string;
  name: string;
}
interface PeoplePage {
  rows: Person[];
  total: number;
}
/** The page the server sent, and the key of the query it answers. */
interface FirstPage extends PeoplePage {
  key: string;
}
const FIRST_PAGE = makeStateKey<FirstPage>("people");

/** Your own data access. On the server it needs an absolute URL. */
async function loadPeople(
  query: TableQuery,
  signal: AbortSignal
): Promise<PeoplePage> {
  const response = await fetch("https://example.com/api/people", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(query),
    signal,
  });
  if (!response.ok) throw new Error(`People failed: ${response.status}`);
  return (await response.json()) as PeoplePage;
}

@Component({
  selector: "people-table",
  imports: [AdaptDataTable],
  template: `
    <adapt-data-table
      [source]="source"
      [columns]="columns"
      [rowKey]="rowKey"
      tableLabel="People"
    />
  `,
})
export class PeopleTable {
  private readonly transfer = inject(TransferState);
  private readonly pending = inject(PendingTasks);
  private readonly onServer = isPlatformServer(inject(PLATFORM_ID));
  private readonly first = this.transfer.get(FIRST_PAGE, null);
  /** The query the server already answered. Used once. */
  private answered = this.first?.key;

  readonly rows = signal<Person[]>(this.first?.rows ?? []);
  readonly total = signal(this.first?.total ?? 0);
  readonly responseKey = signal<string | undefined>(this.first?.key);
  readonly loading = signal(false);
  readonly error = signal<Error | null>(null);
  readonly columns: ColumnDef<Person>[] = [{ key: "name", sortable: true }];
  readonly rowKey = (row: Person) => row.id;

  readonly load: TableQueryHandler = (query, info) => {
    const answered = this.answered;
    this.answered = undefined;
    if (answered === info.key) return;
    this.loading.set(true);
    this.error.set(null);
    this.pending.run(async () => {
      try {
        const page = await loadPeople(query, info.signal);
        if (info.signal.aborted) return;
        this.rows.set(page.rows);
        this.total.set(page.total);
        this.responseKey.set(info.key);
        if (this.onServer) {
          this.transfer.set(FIRST_PAGE, { key: info.key, ...page });
        }
      } catch (error) {
        if (!info.signal.aborted) {
          this.error.set(
            error instanceof Error ? error : new Error(String(error))
          );
        }
      } finally {
        if (!info.signal.aborted) this.loading.set(false);
      }
    });
  };

  readonly source = injectServerData<Person>({
    rows: this.rows,
    total: this.total,
    loading: this.loading,
    error: this.error,
    responseKey: this.responseKey,
    paginationMode: "paged",
    onQueryChange: this.load,
  });
}
```

The browser's first query has the key the server answered, so the handler
skips that one request and the table keeps the server's rows. `answered` is
used once: a later refetch of the same query reaches the server. Take `key`,
`rows` and `total` from one response, and use one state key per table.
Transferred rows are readable in the page source, so send only what this
reader may see. Without the transfer the table still hydrates: the server
sends its loading state and the browser asks for the page.

Table SSR checks use Angular's platform identity rather than the presence of a
window-like global. Server rendering does not attach media-query or browser
event listeners. Keep that boundary in your own callbacks: defer direct DOM,
clipboard, fullscreen and microphone access until a client interaction or
`afterNextRender`.

## Client activation and cleanup

Hydration should adopt server rows and then activate sorting, pagination and
the other composed controls. The kit's hydration tests assert node reuse,
matching query state and a working page action; they also exercise replay of
an action made before hydration using Angular's event-dispatch setup. Let the
Angular application own that event infrastructure rather than adding a second
table-specific replay system.

The ngx-bootstrap 22.0.0 kit has a narrow
[upstream pagination replay limitation](./ngx-bootstrap.md#known-upstream-event-replay-limitation):
an early pagination-link click is rejected during replay. Rendering, ordinary
hydration and a manual click after hydration work; the early click is not
retried automatically. Its explicit known-failure test does not relax the
other kits' replay checks or its own normal hydration and recovery checks.

Viewport-dependent card layout and virtualization measurement belong to the
client. A server has no viewport, so it draws the desktop table. On a phone
the table hydrates that markup first and turns into cards once the first
draw is done; `injectMediaQuery`, `injectIsMobile` and
`injectPrefersReducedMotion` answer `false` during a component's hydrating
draw, as they do on the server. Do not guess a phone width on the server and
render a different tree from the browser's initial tree. If your app
deliberately fixes a layout with `forceMobile`, keep that input consistent
across the initial render.

Injection functions such as `injectTableData`, `injectPivotUrlState` and
`injectRowPatchStream` need an Angular injection context, or their documented
explicit injector option. Do not create a long-lived global injector to retain
a per-request table. Signal subscriptions, event listeners, measurements and
transport connections must end with their owner. `injectRowPatchStream` opens
its connection in the browser only; on the server its status stays `"idle"`.

Loading and error states should be deterministic too. Render the available
initial page or an honest loading/error state; do not claim that a mounted
empty table proves the server request completed. Keep authentication and row
authorization in the server data path, including export and agent endpoints.

See [Data tiers](./data-tiers.md), [Virtualization](./virtualization.md),
[Realtime](./realtime.md) and the hydration tests for
[unstyled](../../packages/angular/adapter-angular-unstyled/src/dataTable.hydration.ssr.test.ts)
and [NG-ZORRO](../../packages/angular/adapter-ng-zorro/src/dataTable.hydration.ssr.test.ts).
