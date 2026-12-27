import { it } from "vitest";

import { refreshBarTests } from "../../angular/test/kit/suites/refreshBar";
import { kit } from "../testing/kit";

for (const test of refreshBarTests(
  kit,
  (bar) => bar?.tagName === "MAT-PROGRESS-BAR"
)) {
  it(test.name, test.run);
}
