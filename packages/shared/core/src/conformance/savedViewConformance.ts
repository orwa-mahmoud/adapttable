/**
 * Saved views of a table that shows more than the URL has room for.
 *
 * The driver mounts one table's state through its binding: the view state, the
 * folded groups and the saved views, on one URL. The assertions are what a
 * reader sees: a view gives back the filter and the folded groups it was saved
 * with, whatever their length, and a shorter view replaces them.
 */
import type { LayoutStorage } from "../state/tableStores";
import type { LifecycleHarness } from "./featureLifecycleConformance";

/** The filter the driver's table declares as a list of values. */
const FILTER_KEY = "person";

const many = (name: string): string[] =>
  Array.from({ length: 900 }, (_, index) => `${name}-${String(index)}`);

/**
 * What one table shows of the state a view keeps.
 *
 * @public
 */
export interface SavedViewState {
  /** The search text. */
  readonly search: string;
  /** The values of the list filter, empty when it is off. */
  readonly filter: readonly string[];
  /** The ids of the folded groups. */
  readonly folded: readonly string[];
}

/**
 * One table on a URL of its own, driven through its binding.
 *
 * @public
 */
export interface SavedViewTable {
  /** Change what the table shows, as its reader does. */
  change(next: Partial<SavedViewState>): Promise<void>;
  /** Save what the table shows as a view. */
  save(name: string): Promise<void>;
  /** Apply a saved view. */
  apply(name: string): Promise<void>;
  /** What the table shows now, read from the binding's own state. */
  shown(): SavedViewState;
  /** Release the table. */
  dispose(): Promise<void>;
}

/**
 * What the driver opens a table with.
 *
 * @public
 */
export interface SavedViewScenario {
  /** Where the views are kept. */
  readonly storage: LayoutStorage;
  /** The key they are kept under. */
  readonly storageKey: string;
  /** The filter to declare as a list of values. */
  readonly filterKey: string;
}

/**
 * The binding's saved views, opened on a table with an empty URL.
 *
 * @public
 */
export interface SavedViewDriver {
  /** The binding's name, used in the test title. */
  readonly name: string;
  /** Mount one table. */
  open(scenario: SavedViewScenario): Promise<SavedViewTable>;
}

function scenario(): SavedViewScenario {
  const entries = new Map<string, string>();
  return {
    storage: {
      getItem: (key) => entries.get(key) ?? null,
      setItem: (key, value) => {
        entries.set(key, value);
      },
      removeItem: (key) => {
        entries.delete(key);
      },
    },
    storageKey: "views",
    filterKey: FILTER_KEY,
  };
}

const PLAIN: SavedViewState = { search: "", filter: [], folded: [] };

/**
 * The saved-view cases every binding runs through its own hook.
 *
 * @param driver - The binding's opener.
 * @param harness - The runner's `expect`.
 * @returns The cases, in the order a runner should register them.
 *
 * @public
 */
export function savedViewConformanceTests(
  driver: SavedViewDriver,
  harness: LifecycleHarness
): { readonly name: string; readonly run: () => Promise<void> }[] {
  const { expect } = harness;
  const long: SavedViewState = {
    search: "ada",
    filter: many("person"),
    folded: many("group"),
  };
  return [
    {
      name: `${driver.name} gives back a view the URL has no room for`,
      run: async () => {
        const table = await driver.open(scenario());
        await table.change(long);
        await table.save("Everyone");
        await table.change(PLAIN);
        expect(table.shown()).toEqual(PLAIN);
        await table.apply("Everyone");
        expect(table.shown()).toEqual(long);
        // What the URL cannot hold outlives a change of what it can.
        await table.change({ search: "grace" });
        expect(table.shown()).toEqual({ ...long, search: "grace" });
        await table.dispose();
      },
    },
    {
      name: `${driver.name} replaces a state the URL has no room for`,
      run: async () => {
        const table = await driver.open(scenario());
        const short = { ...PLAIN, filter: ["person-1"] };
        await table.change(short);
        await table.save("One");
        await table.change(long);
        await table.apply("One");
        expect(table.shown()).toEqual(short);
        await table.dispose();
      },
    },
    {
      name: `${driver.name} gives back a long view after the table is opened again`,
      run: async () => {
        const kept = scenario();
        const first = await driver.open(kept);
        await first.change(long);
        await first.save("Everyone");
        await first.dispose();
        const second = await driver.open(kept);
        expect(second.shown()).toEqual(PLAIN);
        await second.apply("Everyone");
        expect(second.shown()).toEqual(long);
        await second.dispose();
      },
    },
  ];
}
