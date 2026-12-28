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

/**
 * For a component that opens a popover: the panel closes as the table leaves
 * the page with its view kept. A table that opens none loads none of it.
 */
export function provideTablePanels(): Provider {
  return ofTable(BrnOverlayService);
}

/** The same for a component that opens a dialog. */
export function provideTableDialogs(): Provider {
  return ofTable(BrnDialogService);
}
