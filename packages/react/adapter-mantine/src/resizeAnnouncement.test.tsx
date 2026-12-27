import { it } from "vitest";

import { resizeAnnouncementTests } from "../../react/test/kit/suites/resizeAnnouncement";
import { kit } from "./data-table.test-utils";

for (const test of resizeAnnouncementTests(kit)) it(test.name, test.run);
