import { closeWithTable } from "@adapttable/angular/adapter";
import { inject, type Provider, type ProviderToken } from "@angular/core";
import { BrnDialogService } from "@spartan-ng/brain/dialog";
import { BrnOverlayService } from "@spartan-ng/brain/overlay";
import type { Observable } from "rxjs";

/** What Spartan hands back for a panel it has opened. */
interface OpenPanel {
  readonly close: () => void;
  readonly closed$: Observable<unknown>;
}

/** The page's service, whose panels close with the table that opens them. */
function ofTable<TArgs extends unknown[]>(
  service: ProviderToken<{ open: (...args: TArgs) => OpenPanel }>
): Provider {
  return {
    provide: service,
    useFactory: () => {
      const page = inject(service, { skipSelf: true });
      const panels = closeWithTable({
        add: () => undefined,
        remove: () => undefined,
      });
      return {
        open: (...args: TArgs) => {
          const panel = page.open(...args);
          const entry = {
            detach: () => {
              panel.close();
            },
          };
          panels.add(entry);
          panel.closed$.subscribe({
            complete: () => {
              panels.remove(entry);
            },
          });
          return panel;
        },
      };
    },
  };
}

/** Panels that close as the table leaves the page with its view kept. */
export function provideTableOverlays(): Provider[] {
  return [ofTable(BrnOverlayService), ofTable(BrnDialogService)];
}
