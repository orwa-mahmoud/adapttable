import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { readmeFiles } from "./build-clip-markup.mjs";
import { captionOf } from "./clips/captions.mjs";
import { emptyManifest, readManifest, withResults } from "./clips/manifest.mjs";
import {
  guideClipKits,
  readmeClipRefs,
  withGuideClips,
  withReadmeClips,
} from "./clips/markup.mjs";
import { REPO_ROOT } from "./clips/paths.mjs";
import {
  allClipFeatures,
  clipFeaturesOf,
  clipKits,
  kitById,
} from "./clips/plan.mjs";
import { MEDIA_ORIGIN } from "./site.mjs";

const KIT = "vue/element-plus";
const file = { bytes: 1000, width: 1280, height: 720 };

/** A record of the given clips of one kit, at version 3. */
const recordOf = (features, extra = {}) =>
  withResults(
    emptyManifest(),
    features.map((feature) => ({
      kit: KIT,
      feature,
      version: 3,
      seconds: 7,
      files: { mp4: file, gif: file, jpg: file },
      ...extra,
    }))
  );

const read = (path) => readFileSync(join(REPO_ROOT, path), "utf8");

describe("the clips of a README", () => {
  const readme = `# Kit\n\n<!-- clips: ${KIT} tour pivot -->\nold\n<!-- /clips -->\n\nText.\n`;

  it("writes the recorded version, linked to the page it was recorded on", () => {
    const out = withReadmeClips(readme, recordOf(["tour", "pivot"]));
    assert.ok(out.includes(`(${MEDIA_ORIGIN}/${KIT}/pivot-v3.gif)`));
    assert.match(out, /\/vue\/demo\/element-plus\/pivot\/\)/);
    assert.ok(!out.includes("\nold\n"));
    assert.ok(out.startsWith("# Kit\n\n"));
    assert.ok(out.endsWith("<!-- /clips -->\n\nText.\n"));
  });

  it("gives the same text when it is written twice", () => {
    const manifest = recordOf(["tour", "pivot"]);
    const once = withReadmeClips(readme, manifest);
    assert.equal(withReadmeClips(once, manifest), once);
  });

  it("names the clip that is not recorded", () => {
    assert.throws(
      () => withReadmeClips(readme, recordOf(["tour"])),
      /vue\/element-plus has no recorded gif of pivot/
    );
  });

  it("says when the answers of an AI clip are scripted", () => {
    const ai = `<!-- clips: ${KIT} ai -->\n<!-- /clips -->`;
    const scripted = recordOf(["ai"], { answers: "scripted" });
    const recorded = recordOf(["ai"], { answers: "recorded" });
    assert.match(withReadmeClips(ai, scripted), /\(scripted answers\)/);
    assert.doesNotMatch(withReadmeClips(ai, recorded), /scripted/);
  });
});

describe("the clips of a docs page", () => {
  const guide = `Intro.\n\n<!-- kit-clips: ${KIT} -->\n`;

  it("puts a player for every clip of the kit in place of the line", () => {
    const features = clipFeaturesOf(kitById(KIT));
    const out = withGuideClips(guide, recordOf(features));
    assert.equal(out.match(/<video /g).length, features.length);
    assert.equal(out.match(/preload="none"/g).length, features.length);
    assert.ok(out.includes(`${MEDIA_ORIGIN}/video/${KIT}/pivot-v3.mp4`));
    assert.ok(!out.includes("kit-clips"));
  });
});

describe("the committed pages", () => {
  const manifest = readManifest();

  it("has words for every clip", () => {
    for (const feature of allClipFeatures()) {
      assert.ok(captionOf(feature), feature);
    }
  });

  it("keeps every README as the record of the clips has it", () => {
    for (const path of readmeFiles()) {
      const markdown = read(path);
      assert.equal(
        withReadmeClips(markdown, manifest),
        markdown,
        `${path} is out of date: run node scripts/build-clip-markup.mjs`
      );
    }
  });

  it("shows every recorded kit in a README and in a docs page", () => {
    const inReadmes = new Set(
      readmeFiles().flatMap((path) =>
        readmeClipRefs(read(path)).map(({ kit }) => kit)
      )
    );
    const inGuides = new Set(
      globSync("docs/**/*.md", { cwd: REPO_ROOT }).flatMap((path) =>
        guideClipKits(read(path))
      )
    );
    for (const { id } of clipKits()) {
      if (!manifest.clips[id]) continue;
      assert.ok(inReadmes.has(id), `no README shows the clips of ${id}`);
      assert.ok(inGuides.has(id), `no docs page shows the clips of ${id}`);
    }
  });
});
