/** Minimal shape of a Node-style `process` global, typed locally so the
 * package needs no Node type dependency. */
interface ProcessLike {
  env?: Record<string, string | undefined>;
}

/** True outside production builds. Bundlers inline `NODE_ENV` and drop the
 * dev-only branches; without a bundler (plain browser) this stays on. */
function isDev(): boolean {
  const proc = (globalThis as { process?: ProcessLike }).process;
  return proc?.env?.NODE_ENV !== "production";
}

const seen = /* @__PURE__ */ new Set<string>();

/**
 * Log a development-only warning once per unique message. Silent in
 * production builds, never throws — safe to call from render paths via
 * effects. Used for misconfiguration that would otherwise fail silently
 * (a sort that cannot resolve, duplicate column keys, …).
 *
 * @param message - What went wrong and what to do about it. A warning that
 *   takes looking for passes a function instead, which finds every message: a
 *   production build drops the call, and the looking with it.
 * @param cause - The caught error behind it, logged as it is with its stack.
 *   Another error under the same message is another warning.
 */
export function devWarn(
  message: string | (() => readonly string[]),
  ...cause: [error?: unknown]
): void {
  if (!isDev()) return;
  for (const text of typeof message === "string" ? [message] : message()) {
    const key = text + cause.map(String).join("");
    if (seen.has(key)) continue;
    seen.add(key);
    console.warn(`[adapttable] ${text}`, ...cause);
  }
}

/** Test-only seam: forget which warnings have fired. */
export function resetDevWarnings(): void {
  seen.clear();
}
