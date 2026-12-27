import type { Type } from "@angular/core";

/** The pages that show the assistant, whose code no other page needs. */
const ASSISTANT_PAGES: ReadonlySet<string> = new Set(["ai", "agent-approval"]);

/** The demo of a matrix page: a feature's own, or the kit's landing table. */
export async function loadBody(
  slug: string | undefined
): Promise<Type<unknown>> {
  if (slug !== undefined && ASSISTANT_PAGES.has(slug)) {
    return (await import("./aiBody")).AiBody;
  }
  const { AdaptShowcaseLandingTable, FEATURE_BODIES } =
    await import("./featureBodies");
  if (slug === undefined) return AdaptShowcaseLandingTable;
  const body = FEATURE_BODIES[slug];
  if (!body) throw new Error(`No Angular demo body for feature "${slug}"`);
  return body;
}
