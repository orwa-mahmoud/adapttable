/**
 * Where the recorder and the publish command keep their files.
 *
 * The clips are media, and Git ignores them: they live in one folder outside
 * the tracked tree, `.clips` in the repository unless `CLIPS_DIR` names
 * another. Until they are published that folder is the only copy, so
 * `CLIPS_DIR` should point outside a worktree that will be removed.
 */
import { isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** The repository's root. */
export const REPO_ROOT = fileURLToPath(new URL("../../", import.meta.url));

/**
 * The clips folder.
 *
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {string} An absolute path.
 */
export function clipsDir(env = process.env) {
  const named = env.CLIPS_DIR?.trim();
  if (!named) return join(REPO_ROOT, ".clips");
  return isAbsolute(named) ? named : resolve(REPO_ROOT, named);
}

/**
 * The folder that is published as it stands: the clips, and nothing else.
 *
 * @param {string} dir The clips folder.
 * @returns {string}
 */
export const filesDir = (dir) => join(dir, "files");

/**
 * The recorder's working folder: frames while a clip is encoded, the cuts a
 * tour is joined from, and each play's result.
 *
 * @param {string} dir The clips folder.
 * @returns {string}
 */
export const workDir = (dir) => join(dir, "work");

/**
 * The working folder of a run that records no clip, apart from the recorder's
 * own: the results there tell which clips are left to record.
 *
 * @param {string} work The recorder's working folder.
 * @param {"dry-run" | "answers"} mode
 * @returns {string}
 */
export const trialDir = (work, mode) => join(work, mode);

/**
 * A name that is safe as one folder or file name.
 *
 * @param {string} text A kit id or a feature, `vue/element-plus`.
 * @returns {string} `vue__element-plus`.
 */
export const flatName = (text) => text.replaceAll("/", "__");

/**
 * Where one play writes its result for the command to read.
 *
 * @param {string} work The recorder's working folder.
 * @param {string} kit The kit's id.
 * @param {string} feature
 * @returns {string}
 */
export const resultPath = (work, kit, feature) =>
  join(work, "results", `${flatName(kit)}__${feature}.json`);

/**
 * Where the frames of one play are kept while it is encoded.
 *
 * @param {string} work The recorder's working folder.
 * @param {string} kit The kit's id.
 * @param {string} feature
 * @returns {string}
 */
export const framesPath = (work, kit, feature) =>
  join(work, "frames", `${flatName(kit)}__${feature}`);
