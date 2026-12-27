/**
 * What the recorded clips weigh, and the page a person approves them on.
 *
 * The size report is read from the record of the clips: the total, the total
 * of each kind of file, and every GIF over the guide. The approval page is a
 * local HTML file in the clips folder, kits as rows and clips as columns,
 * that plays each video while it is on screen. It is never uploaded.
 */
import { GIF_GUIDE_BYTES } from "./encode.mjs";
import { manifestFiles } from "./manifest.mjs";
import { clipPath, OUTPUTS } from "./plan.mjs";

const UNITS = ["B", "KB", "MB", "GB"];

/**
 * A size a person reads at a glance.
 *
 * @param {number} bytes
 * @returns {string} `812 KB`, `1.4 MB`.
 */
export function formatBytes(bytes) {
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = unit < 2 || value >= 100 ? 0 : 1;
  return `${value.toFixed(digits)} ${UNITS[unit]}`;
}

/**
 * The sizes of the recorded clips.
 *
 * @param {import("./manifest.mjs").ClipManifest} manifest
 * @param {number} [guide] The size a GIF should stay under.
 * @returns {{
 *   clips: number,
 *   files: number,
 *   totalBytes: number,
 *   bytesOf: Record<string, number>,
 *   filesOf: Record<string, number>,
 *   gifsOverGuide: { kit: string, feature: string, path: string, bytes: number }[],
 *   guide: number,
 * }}
 */
export function sizeReport(manifest, guide = GIF_GUIDE_BYTES) {
  const files = manifestFiles(manifest);
  const bytesOf = Object.fromEntries(OUTPUTS.map((output) => [output, 0]));
  const filesOf = Object.fromEntries(OUTPUTS.map((output) => [output, 0]));
  for (const file of files) {
    bytesOf[file.output] += file.bytes;
    filesOf[file.output] += 1;
  }
  return {
    clips: Object.values(manifest.clips).reduce(
      (count, entries) => count + Object.keys(entries).length,
      0
    ),
    files: files.length,
    totalBytes: files.reduce((total, file) => total + file.bytes, 0),
    bytesOf,
    filesOf,
    gifsOverGuide: files
      .filter((file) => file.output === "gif" && file.bytes > guide)
      .map(({ kit, feature, path, bytes }) => ({ kit, feature, path, bytes }))
      .sort((a, b) => b.bytes - a.bytes),
    guide,
  };
}

/**
 * The size report as the lines the recorder prints.
 *
 * @param {ReturnType<typeof sizeReport>} report
 * @returns {string}
 */
export function reportText(report) {
  const lines = [
    `${String(report.clips)} clips in ${String(report.files)} files, ${formatBytes(report.totalBytes)} in all`,
    ...OUTPUTS.map(
      (output) =>
        `  ${output}: ${String(report.filesOf[output])} files, ${formatBytes(report.bytesOf[output])}`
    ),
  ];
  if (report.gifsOverGuide.length === 0) {
    lines.push(`No GIF is over ${formatBytes(report.guide)}.`);
  } else {
    lines.push(
      `${String(report.gifsOverGuide.length)} GIFs over ${formatBytes(report.guide)}:`,
      ...report.gifsOverGuide.map(
        (gif) => `  ${gif.path}  ${formatBytes(gif.bytes)}`
      )
    );
  }
  return lines.join("\n");
}

const ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Text that is safe inside HTML and inside an attribute. */
export const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (character) => ESCAPES[character]);

/** One clip's cell: the video, or the GIF where there is no video. */
function clipCell(kit, feature, entry, filesFolder, guide) {
  if (!entry) return `<td class="none">not recorded</td>`;
  const source = (output) =>
    escapeHtml(
      `${filesFolder}/${clipPath(kit.id, feature, entry.version, output)}`
    );
  const label = escapeHtml(`${kit.label}: ${feature}`);
  let player = "";
  if (entry.mp4) {
    const poster = entry.jpg ? ` poster="${source("jpg")}"` : "";
    player = `<video src="${source("mp4")}"${poster} width="${String(entry.mp4.width)}" height="${String(entry.mp4.height)}" muted loop playsinline preload="none" aria-label="${label}"></video>`;
  } else if (entry.gif) {
    player = `<img src="${source("gif")}" width="${String(entry.gif.width)}" height="${String(entry.gif.height)}" loading="lazy" alt="${label}">`;
  }
  const sizes = OUTPUTS.filter((output) => entry[output]).map((output) => {
    const over = output === "gif" && entry[output].bytes > guide;
    const text = `${output} ${formatBytes(entry[output].bytes)}`;
    return over
      ? `<a class="over" href="${source(output)}">${text}</a>`
      : `<a href="${source(output)}">${text}</a>`;
  });
  const notes = [
    `v${String(entry.version)}`,
    `${String(entry.seconds)} s`,
    ...(entry.answers === "scripted" ? ["scripted answers"] : []),
    ...(entry.live ? ["live"] : []),
  ];
  return `<td>${player}<p>${sizes.join(" · ")}</p><p class="note">${escapeHtml(notes.join(" · "))}</p></td>`;
}

const PAGE_STYLE = `
  :root { color-scheme: light dark; font: 14px/1.4 system-ui, sans-serif; }
  body { margin: 16px; }
  table { border-collapse: collapse; }
  th, td { padding: 8px; vertical-align: top; text-align: start; border-bottom: 1px solid color-mix(in srgb, currentColor 20%, transparent); }
  thead th { position: sticky; top: 0; background: Canvas; z-index: 2; }
  tbody th { position: sticky; left: 0; background: Canvas; z-index: 1; min-width: 150px; }
  video, img { display: block; width: 320px; height: auto; border-radius: 6px; background: color-mix(in srgb, currentColor 8%, transparent); }
  p { margin: 4px 0 0; }
  .note, .none { opacity: 0.7; }
  .over { color: #c0262d; font-weight: 700; }
  pre { white-space: pre-wrap; }
`;

/** Play a video while it is on screen, and only then. */
const PAGE_SCRIPT = `
  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) entry.target.play().catch(() => entry.target.setAttribute("controls", ""));
      else entry.target.pause();
    }
  }, { threshold: 0.25 });
  for (const video of document.querySelectorAll("video")) watcher.observe(video);
`;

/**
 * The page a person approves the clips on.
 *
 * @param {object} options
 * @param {import("./manifest.mjs").ClipManifest} options.manifest
 * @param {readonly import("./plan.mjs").ClipKit[]} options.kits The rows.
 * @param {readonly string[]} options.features The columns.
 * @param {string} options.filesFolder The folder of the clips, as the page
 *   links to it.
 * @param {number} [options.guide]
 * @returns {string} The page's HTML.
 */
export function approvalPage({
  manifest,
  kits,
  features,
  filesFolder,
  guide = GIF_GUIDE_BYTES,
}) {
  const head = features
    .map((feature) => `<th scope="col">${escapeHtml(feature)}</th>`)
    .join("");
  const rows = kits
    .map((kit) => {
      const cells = features
        .map((feature) =>
          clipCell(
            kit,
            feature,
            manifest.clips[kit.id]?.[feature],
            filesFolder,
            guide
          )
        )
        .join("");
      return `<tr><th scope="row">${escapeHtml(kit.label)}<p class="note">${escapeHtml(kit.id)}</p></th>${cells}</tr>`;
    })
    .join("\n");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AdaptTable clips</title>
<style>${PAGE_STYLE}</style>
</head>
<body>
<h1>AdaptTable clips</h1>
<pre>${escapeHtml(reportText(sizeReport(manifest, guide)))}</pre>
<table>
<thead><tr><th scope="col">Kit</th>${head}</tr></thead>
<tbody>
${rows}
</tbody>
</table>
<script>${PAGE_SCRIPT}</script>
</body>
</html>
`;
}
