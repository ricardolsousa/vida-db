// Checks that every locale in messages/ has the same keys and placeholders as en.json.
// Usage: npm run messages (runs automatically before dev and build).
import { readdirSync, readFileSync } from "node:fs";

const dir = new URL("../messages/", import.meta.url);
const load = (file) => JSON.parse(readFileSync(new URL(file, dir), "utf8"));

// { "Today.title": "Today", ... }
function flatten(obj, prefix = "", out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object") flatten(v, key, out);
    else out[key] = String(v);
  }
  return out;
}

// Top-level ICU arguments only: "{days, plural, ... {in # days}}" -> ["days"]
function placeholders(text) {
  const names = new Set();
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "{") {
      if (depth === 0) names.add(text.slice(i + 1).match(/^\s*(\w+)/)?.[1]);
      depth++;
    } else if (text[i] === "}") depth--;
  }
  names.delete(undefined);
  return [...names].sort().join(",");
}

const base = flatten(load("en.json"));
const problems = [];

for (const file of readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "en.json")) {
  const other = flatten(load(file));
  for (const key of Object.keys(base)) {
    if (!(key in other)) problems.push(`${file}: missing "${key}"`);
    else if (!other[key].trim()) problems.push(`${file}: empty "${key}"`);
    else if (placeholders(base[key]) !== placeholders(other[key]))
      problems.push(`${file}: "${key}" placeholders differ from en.json`);
  }
  for (const key of Object.keys(other)) if (!(key in base)) problems.push(`${file}: extra "${key}" not in en.json`);
}

if (problems.length) {
  console.error(`Translation check failed:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`messages: ${Object.keys(base).length} keys, all locales complete`);
