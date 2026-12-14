import type { Injector } from "@angular/core";

/**
 * Where an `inject*` function runs when it is called outside an injection
 * context: pass the component's injector. Omitted, the function uses the
 * current injection context.
 *
 * @public
 */
export interface InjectorOptions {
  /** The injector to run in. */
  readonly injector?: Injector;
}
