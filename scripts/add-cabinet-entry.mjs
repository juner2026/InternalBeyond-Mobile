import {existsSync, readFileSync, statSync, writeFileSync, renameSync, unlinkSync} from "node:fs";
const root = new URL("../", import.meta.url);
const file = new URL("index.html", root);
const dir = "assets/cabinet/";
const names = ["cabinet-storage-v13.js", "cabinet-renderer-v13.js", "cabinet-desktop-bridge.js", "cabinet-controller-v13.js"];
const args = process.argv.slice(2);
const write = args.length === 1 ? args[0] === "--write" : false;
if (args.length !== 0 && !write) throw Error("Usage: node scripts/add-cabinet-entry.mjs [--write]");
for (const name of names) {
  const path = new URL(dir + name, root);
  if (!existsSync(path) || !statSync(path).isFile()) throw Error("Missing module: " + name);
}
const source = readFileSync(file, "utf8");
const nl = source.includes("\r\n") ? "\r\n" : "\n";
const lt = String.fromCharCode(60), gt = String.fromCharCode(62);
const begin = lt + "!-- ib-cabinet-v13-entry --" + gt;
const end = lt + "!-- /ib-cabinet-v13-entry --" + gt;
const lines = [begin];
for (const name of names) lines.push(lt + "script src=\"./" + dir + name + "\"" + gt + lt + "/script" + gt);
lines.push(end);
const entry = lines.join(nl);
for (const id of ["gd-card", "page-profile", "sec-profile-cal", "sb-desk"]) {
  const q = String.fromCharCode(39);
  if (!source.includes("id=\"" + id + "\"") && !source.includes("id=" + q + id + q)) throw Error("Missing IB element: " + id);
}
if (source.includes(entry) && source.split(begin).length === 2 && source.split(end).length === 2) {
  console.log("Already installed; nothing written.");
} else {
  if (source.includes(begin) || source.includes(end) || names.some(function (name) { return source.includes(dir + name); })) throw Error("Existing or partial Cabinet entry; review index.html.");
  const body = lt + "/body" + gt;
  const at = source.toLowerCase().lastIndexOf(body);
  if (at === -1 || source.slice(at + body.length).trim().toLowerCase() !== lt + "/html" + gt) throw Error("Cannot locate final body and html tags.");
  if (!write) console.log("Dry run. Would insert:\n" + entry);
  else {
    const temp = new URL(".index.cabinet.tmp", root);
    const result = source.slice(0, at) + nl + entry + nl + source.slice(at);
    writeFileSync(temp, result, {flag:"wx", mode:statSync(file).mode & 511});
    try {
      if (readFileSync(file, "utf8") !== source) throw Error("index.html changed; review and retry.");
      renameSync(temp, file);
    } catch (error) {
      unlinkSync(temp);
      throw error;
    }
    console.log("Entry installed. Review git diff -- index.html before committing.");
  }
}
