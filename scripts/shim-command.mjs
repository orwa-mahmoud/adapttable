/**
 * Start a package manager or a `node_modules/.bin` tool on every platform.
 *
 * On Windows these are `.cmd` shims. Node does not find one by its bare name
 * (ENOENT) and refuses to start one without a shell (EINVAL, since the fix for
 * CVE-2024-27980), so there the command goes through `cmd.exe`. Name the tool
 * without an extension: `cmd.exe` picks the `.cmd` or `.exe` that is installed.
 */

/** Characters `cmd.exe` and the shims pass through without quotes. */
const PLAIN = /^[\w./:@\\-]+$/;

/** `cmd.exe` cannot carry these literally, even inside quotes. */
const UNSAFE = /["%\r\n]/;

/** @param {string} value */
function quote(value) {
  if (UNSAFE.test(value)) {
    throw new Error(`cannot pass ${JSON.stringify(value)} through cmd.exe`);
  }
  // A bare command name stays unquoted: a shim started as `"pnpm"` can resolve
  // its own folder (%~dp0) to the working directory.
  if (PLAIN.test(value)) return value;
  // A trailing backslash would otherwise escape the closing quote.
  return `"${value.replace(/\\$/, "\\\\")}"`;
}

/**
 * Arguments for `spawn`, `spawnSync` or `execFileSync`:
 * `execFileSync(...shimCommand("pnpm", ["run", "lint"], { cwd }))`.
 *
 * @template {object} T
 * @param {string} command a bare name or a path, without `.cmd`
 * @param {readonly string[]} args
 * @param {T} [options] options for the child process
 * @param {NodeJS.Platform} [platform]
 * @returns {[string, string[], T & { windowsVerbatimArguments?: boolean }]}
 */
export function shimCommand(
  command,
  args,
  options = {},
  platform = process.platform
) {
  if (platform !== "win32") return [command, [...args], options];
  const line = [command, ...args].map(quote).join(" ");
  return [
    process.env.ComSpec ?? "cmd.exe",
    // `/s` strips only the outer quotes, and Node must not add its own.
    ["/d", "/s", "/c", `"${line}"`],
    { ...options, windowsVerbatimArguments: true },
  ];
}
