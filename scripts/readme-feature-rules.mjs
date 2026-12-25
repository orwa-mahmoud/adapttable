/**
 * Vue and Angular document their server rendering; React Server Components
 * are React-only.
 */
const SERVER_RENDERING = /\bSSR\b|\bserver(?:[- ]side)?[- ]render(?:ing|ed)\b/i;

/** The frameworks whose server story is server rendering alone. */
const SERVER_RENDERING_FRAMEWORKS = new Set(["vue", "angular"]);

/** Keep all default feature requirements unless the framework needs its own term. */
export function readmeFeatureMentioned(feature, pattern, section, framework) {
  if (feature === "ssr-rsc" && SERVER_RENDERING_FRAMEWORKS.has(framework))
    return SERVER_RENDERING.test(section);
  return pattern.test(section);
}

/**
 * The relative links of a README that climb out of its package, as
 * `{ line, target }`. A package page on npm serves only the package's own
 * files, so such a link leads nowhere there.
 */
export function linksLeavingPackage(readme) {
  const found = [];
  readme.split("\n").forEach((text, index) => {
    for (const match of text.matchAll(
      /\]\(\s*<?(\.\.\/[^)\s>]*)|(?:href|src)="(\.\.\/[^"]*)"/g
    )) {
      found.push({ line: index + 1, target: match[1] ?? match[2] });
    }
  });
  return found;
}
