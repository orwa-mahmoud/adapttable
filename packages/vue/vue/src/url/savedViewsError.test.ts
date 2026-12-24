import { expect, it } from "vitest";
import { effectScope } from "vue";

import { useSavedViews } from "./useSavedViews";

it("says why a change to the views was not kept, until one is", () => {
  const full = new Error("Storage is full");
  let room = false;
  const kept = new Map<string, string>();
  const scope = effectScope();
  const state = scope.run(() =>
    useSavedViews({
      storageKey: "views",
      storage: {
        getItem: (key) => kept.get(key) ?? null,
        setItem: (key, value) => {
          if (!room) throw full;
          kept.set(key, value);
        },
        removeItem: (key) => {
          kept.delete(key);
        },
      },
      urlSync: false,
    })
  );
  expect(state?.error.value).toBeUndefined();
  state?.save("First");
  expect(state?.views.value.map((view) => view.name)).toEqual(["First"]);
  expect(state?.error.value).toBe(full);
  room = true;
  state?.save("Second");
  expect(state?.error.value).toBeUndefined();
  scope.stop();
});
