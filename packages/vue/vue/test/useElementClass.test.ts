import { effectScope, nextTick, shallowRef } from "vue";

import { useElementClass } from "../src/useElementClass";

it("keeps the host's class on the element and takes back only what it added", async () => {
  const first = document.createElement("input");
  first.className = "kit shared";
  const second = document.createElement("input");
  const target = shallowRef<Element | null>(first);
  const className = shallowRef<string | undefined>("shared compact");
  const scope = effectScope();
  scope.run(() =>
    useElementClass(
      () => target.value,
      () => className.value
    )
  );
  await nextTick();
  expect(first.className).toBe("kit shared compact");

  target.value = second;
  await nextTick();
  expect(first.className).toBe("kit shared");
  expect(second.className).toBe("shared compact");

  className.value = "wide";
  await nextTick();
  expect(second.className).toBe("wide");

  className.value = undefined;
  await nextTick();
  expect(second.className).toBe("");

  className.value = "wide";
  await nextTick();
  scope.stop();
  expect(second.className).toBe("");
});
