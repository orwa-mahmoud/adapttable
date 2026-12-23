/**
 * Fullscreen — `@adapttable/<kit>/fullscreen`.
 *
 * The hook names the portal container overlays must use while the table is
 * promoted. A table that never imports it never listens for fullscreen.
 */

import { coreFullscreen, liveStageKey } from "@adapttable/core/binding";
import { type ReactNode, useEffect, useState } from "react";

import { useFullscreen } from "../layout/useFullscreen";
import { FeatureStateScope } from "./featureState";
import type { LiveStageProps } from "./liveStage";
import { slotRender } from "./providers";
import { type FullscreenLiveSlotProps } from "./slotKeys";
import { FULLSCREEN_STATE } from "./stateKeys";
import type { StaticTableFeature } from "./tableFeature";

/** Fullscreen's live stage: reads nothing, writes the fullscreen state. */
const FULLSCREEN_STAGE = liveStageKey<LiveStageProps<unknown>>("fullscreen", {
  reads: [],
  writes: "fullscreen",
});

/**
 * The slot's render: scope the fullscreen state, then render the rest of the
 * stage with it.
 */
function renderWithFullscreen<TRow>(
  live: LiveStageProps<TRow>["live"],
  children: LiveStageProps<TRow>["children"]
): FullscreenLiveSlotProps["children"] {
  return function renderFullscreenStage(fullscreen) {
    return (
      <FeatureStateScope stateKey={FULLSCREEN_STATE} value={fullscreen}>
        {children({ ...live, fullscreen })}
      </FeatureStateScope>
    );
  };
}

/** Hand the committed table root to the fullscreen slot. */
function FullscreenStage<TRow>({
  shell,
  live,
  children,
}: LiveStageProps<TRow>): ReactNode {
  // The root exists only once the table has committed. Read from the ref
  // during render it is still null, and the button would do nothing until
  // something else happened to re-render the table. A passive effect runs
  // after every ref in the commit is attached, wherever the root sits; it
  // follows each shell render, since one can swap the root (loading to table).
  const rootRef = shell.chrome.rootRef;
  const [element, setElement] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setElement(rootRef.current);
  }, [rootRef, shell]);
  const fullscreenProps = {
    element,
    children: renderWithFullscreen(live, children),
  } satisfies FullscreenLiveSlotProps;
  return <LiveFullscreen {...fullscreenProps} />;
}

function LiveFullscreen({
  element,
  children,
}: FullscreenLiveSlotProps): ReactNode {
  const fullscreen = useFullscreen(element);
  return children(fullscreen);
}

const DRAWS = [
  /* @__PURE__ */ slotRender(FULLSCREEN_STAGE, (props) => (
    <FullscreenStage {...props} />
  )),
];

/**
 * Add a control that takes the table fullscreen.
 *
 * @public
 */
export function fullscreen(): StaticTableFeature {
  return {
    ...coreFullscreen(),
    renders: DRAWS,
  };
}
