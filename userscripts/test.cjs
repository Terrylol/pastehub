const fs = require("node:fs"),
  assert = require("node:assert/strict");
const p = __dirname + "/PasteHub.user.js";
assert(fs.existsSync(p), "missing userscript");
const s = fs.readFileSync(p, "utf8");
assert(s.startsWith("// ==UserScript=="));
assert(s.includes("@connect      www.defu5.top"));
assert(!s.includes("innerHTML"));
assert.equal((s.match(/^\/\/ @description(?:\S*)\s/gm) || []).length, 12);
assert(!s.includes("@connect      *"));
assert(s.includes("@license      MIT"), "missing @license");
assert(/@license\s+(MIT|Apache-2\.0|Apache 2\.0|GPL-3\.0|GPLv3|GPL-2\.0|ISC|MPL-2\.0|BSD-2-Clause|BSD-3-Clause|Unlicense|CC0-1\.0)/.test(s), "@license value not recognised by Greasy Fork");
assert(!s.includes("@updateURL") && !s.includes("@downloadURL"));
new Function(s);
console.log("metadata and source OK");
