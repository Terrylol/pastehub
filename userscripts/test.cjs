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
new Function(s);
console.log("metadata and source OK");
