import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";

import { shimCommand } from "./shim-command.mjs";

/** The command line `cmd.exe` receives on Windows. */
const windowsLine = (command, args) =>
  shimCommand(command, args, {}, "win32")[1].at(-1);

describe("shim command", () => {
  it("starts the command directly outside Windows", () => {
    const options = { cwd: "/repo" };
    assert.deepEqual(shimCommand("pnpm", ["run", "a b"], options, "linux"), [
      "pnpm",
      ["run", "a b"],
      options,
    ]);
  });

  it("goes through cmd.exe on Windows and keeps the caller's options", () => {
    const [file, args, options] = shimCommand(
      "pnpm",
      ["run", "test:coverage"],
      { cwd: "C:\\repo", stdio: "inherit" },
      "win32"
    );
    assert.equal(file, process.env.ComSpec ?? "cmd.exe");
    assert.deepEqual(args, ["/d", "/s", "/c", '"pnpm run test:coverage"']);
    assert.deepEqual(options, {
      cwd: "C:\\repo",
      stdio: "inherit",
      windowsVerbatimArguments: true,
    });
  });

  it("quotes paths with spaces and cmd.exe operators", () => {
    assert.equal(
      windowsLine("C:\\Program Files\\nodejs\\npm", ["vue@^3.5.0", "a&b"]),
      '""C:\\Program Files\\nodejs\\npm" "vue@^3.5.0" "a&b""'
    );
    assert.equal(
      windowsLine("tsc", ["", "C:\\a b\\"]),
      '"tsc "" "C:\\a b\\\\""'
    );
  });

  it("rejects what cmd.exe would expand or split", () => {
    for (const value of ["%PATH%", 'a"b', "a\nb"]) {
      assert.throws(() => windowsLine("pnpm", [value]), /through cmd\.exe/);
    }
  });

  it("starts the installed npm on this platform", () => {
    const npm = join(dirname(process.execPath), "npm");
    const version = execFileSync(
      ...shimCommand(npm, ["--version"], { encoding: "utf8" })
    );
    assert.match(version, /^\d+\.\d+\.\d+/);
  });
});
