import { it } from "vitest";

import { refreshBarTests } from "../../angular/test/kit/suites/refreshBar";
import { kit } from "../testing/kit";

for (const test of refreshBarTests(
  kit,
  (bar) => bar?.hasAttribute("tuiProgressBar") === true
)) {
  it(test.name, test.run);
}
