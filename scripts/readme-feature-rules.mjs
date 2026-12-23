/** Vue documents its server rendering; React Server Components are React-only. */
const VUE_SSR = /\bSSR\b|\bserver(?:[- ]side)?[- ]render(?:ing|ed)\b/i;

/** Keep all default feature requirements unless the framework needs its own term. */
export function readmeFeatureMentioned(feature, pattern, section, framework) {
  if (feature === "ssr-rsc" && framework === "vue")
    return VUE_SSR.test(section);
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
