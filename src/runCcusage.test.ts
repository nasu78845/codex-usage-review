import assert from "node:assert/strict";
import { CCUSAGE_PACKAGE_SPEC, resolveNpxCommand } from "./runCcusage.js";

assert.equal(resolveNpxCommand("win32"), "npx.cmd");
assert.equal(resolveNpxCommand("linux"), "npx");
assert.equal(resolveNpxCommand("darwin"), "npx");
assert.equal(CCUSAGE_PACKAGE_SPEC, "ccusage@20.0.14");
assert.ok(!CCUSAGE_PACKAGE_SPEC.endsWith("@latest"));

console.log("run ccusage unit tests passed");
