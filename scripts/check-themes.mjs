// Checks every theme before it goes live: can all the text be read, is anything missing, and will it reach every page?
// Run it after changing themes.css or themes.js: node scripts/check-themes.mjs
// It's only for whoever is working on the site. It isn't published, and nothing runs it automatically.
import { readFile, readdir } from "node:fs/promises";

const ROOT = new URL("../", import.meta.url);
const read = file => readFile(new URL(file, ROOT), "utf8");
const problems = [];

// Text (or tick), what it sits on, the lowest score allowed, and where it's seen.
// Scores run from 1 (invisible) to 21 (black on white). 4.5 is the usual minimum for text (the WCAG AA standard).
// Bold button labels and ticks are easier to make out, so those can go down to 3.
const PAIRS = [
  ["ink", "bg", 4.5, "text on the page"],
  ["ink", "card", 4.5, "text on panels and plain buttons"],
  ["ink", "bar", 4.5, "text in the pinned search bar"],
  ["ink", "tip", 4.5, "tips under the finished search"],
  ["ink", "must-bg", 4.5, "terms chosen as Must have"],
  ["ink", "any-bg", 4.5, "terms chosen as Any of"],
  ["ink", "ex-bg", 4.5, "terms chosen as Exclude"],
  ["muted", "bg", 4.5, "small grey text on the page"],
  ["muted", "card", 4.5, "small grey text on panels"],
  ["muted", "bar", 4.5, "the \"Finds\" line in the pinned search bar"],
  ["muted", "must-bg", 4.5, "small text on Must have terms"],
  ["muted", "any-bg", 4.5, "small text on Any of terms"],
  ["muted", "ex-bg", 4.5, "small text on Exclude terms"],
  ["heading", "card", 4.5, "section headings on the main page"],
  ["box-ink", "box", 4.5, "the finished search, and boxes to type in"],
  ["link", "bg", 4.5, "links on the page"],
  ["link", "card", 4.5, "links and searches on panels"],
  ["danger", "card", 4.5, "delete buttons and warnings on panels"],
  ["danger", "bg", 4, "the old data warning on the Battle League page"],
  ["top-ink", "top", 4.5, "the main page's title"],
  ["top-link", "top", 4.5, "the link back to the builder"],
  ["on-accent", "accent", 4.5, "Copy and other main buttons"],
  ["on-mode", "must", 3, "the Must have button"],
  ["on-mode", "any", 3, "the Any of button"],
  ["on-mode", "ex", 3, "the Exclude button"],
  ["must-mark", "must-bg", 3, "the tick on Must have terms"],
  ["any-mark", "any-bg", 3, "the mark on Any of terms"],
  ["ex-mark", "ex-bg", 3, "the cross on Exclude terms"]
];

// Colours that are meant to stay the same in every theme. Any other colour set outside themes.css is a mistake.
const FIXED = {
  "index.html": ["#ffdd00", "#1d1d1d", "#fff"],            // Buy me a coffee, and the QR code's white background
  "guides/guides.css": ["#1a7f43", "#6b7280", "#fff"]      // "On now" and "Just finished" badges
};

// ---------- read the themes ----------
const js = (await read("themes.js")).replace(/^\s*\/\/.*$/gm, "");
const css = (await read("themes.css")).replace(/\/\*[\s\S]*?\*\//g, "");
const themes = [...js.matchAll(/\{\s*id:\s*"([^"]*)",\s*name:\s*"([^"]*)",\s*base:\s*"([^"]*)"\s*\}/g)].map(([, id, name, base]) => ({ id, name, base }));
const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, where, inside]) => ({
  where: where.trim(),
  colours: Object.fromEntries([...inside.matchAll(/--([a-z-]+)\s*:\s*([^;]+)/g)].map(m => [m[1], m[2].trim()]))
}));
const block = part => Object.assign({}, ...blocks.filter(b => b.where.includes(part)).map(b => b.colours));
const light = block('[data-base="light"]'), dark = block('[data-base="dark"]');

if (themes.length < 2 || !Object.keys(light).length || !Object.keys(dark).length) problems.push("Light and Dark couldn't be read. Has the layout of themes.js or themes.css changed?");
for (const t of themes) {
  if (!/^[a-z0-9-]+$/.test(t.id)) problems.push(`${t.name}: its id ("${t.id}") should only use small letters, numbers and dashes.`);
  if (themes.filter(x => x.id === t.id).length > 1) problems.push(`Two themes share the id "${t.id}".`);
  if (!["light", "dark"].includes(t.base)) problems.push(`${t.name}: its base has to be "light" or "dark", not "${t.base}".`);
  if (!["light", "dark"].includes(t.id) && !Object.keys(block(`[data-look="${t.id}"]`)).length) problems.push(`${t.name}: it's in themes.js but has no colours in themes.css.`);
}
for (const id of new Set([...css.matchAll(/\[data-look="([^"]+)"\]/g)].map(m => m[1]))) if (!themes.some(t => t.id === id)) problems.push(`"${id}" has colours in themes.css but isn't in the list in themes.js, so nobody can pick it.`);
for (const b of blocks) for (const name of Object.keys(b.colours)) if (!(name in light)) problems.push(`--${name} isn't in the Light list. Is it a typing mistake? (${b.where})`);

// ---------- can everything be read? ----------
function brightness(hex) {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, "$&$&") : hex;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function score(a, b) {
  const [hi, lo] = [brightness(a), brightness(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
for (const t of themes) {
  const all = { ...light, ...(t.base === "dark" ? dark : {}), ...block(`[data-look="${t.id}"]`) };
  const value = (name, depth = 0) => {
    const follow = /^var\(--([a-z-]+)\)$/.exec(all[name] || "");
    return follow && depth < 9 ? value(follow[1], depth + 1) : all[name];
  };
  let checked = 0, lowest = null;
  for (const [text, on, min, what] of PAIRS) {
    const a = value(text), b = value(on);
    if (![a, b].every(c => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c || ""))) { problems.push(`${t.name}: can't check ${what}. Write --${text} and --${on} as # colours, such as #1d2333.`); continue; }
    const s = score(a, b);
    checked++;
    if (!lowest || s / min < lowest.s / lowest.min) lowest = { s, min, what };
    if (s < min) problems.push(`${t.name}: ${what} is too faint. It scores ${s.toFixed(1)} and needs ${min} (--${text} ${a} on --${on} ${b}).`);
  }
  console.log(`${t.name}: ${checked} colour pairs checked. Closest to the limit: ${lowest ? `${lowest.what}, ${lowest.s.toFixed(1)} (needs ${lowest.min})` : "none"}.`);
}

// ---------- will it reach every page? ----------
const guides = (await readdir(new URL("guides/", ROOT))).map(f => "guides/" + f);
const pages = ["index.html", ...guides.filter(f => f.endsWith(".html")), "scripts/update-events.mjs"]; // that script makes the events page
for (const f of pages) {
  const s = await read(f), up = f === "index.html" ? "" : "../";
  const at = [s.indexOf(`<script src="${up}themes.js"></script>`), s.indexOf(`<link rel="stylesheet" href="${up}themes.css">`)];
  const own = s.search(/<style>|<link rel="stylesheet" href="(?!(\.\.\/)?themes\.css)/);
  if (at.includes(-1)) problems.push(`${f} doesn't load themes.js and themes.css, so its colours won't work.`);
  else if (Math.max(...at) > own) problems.push(`${f} has to load themes.js and themes.css before its own styles.`);
}
const sw = await read("sw.js");
for (const f of ["themes.css", "themes.js"]) if (!sw.includes(`"./${f}"`)) problems.push(`${f} isn't in the FILES list in sw.js, so it won't work offline.`);

// ---------- is any colour set somewhere it can't change? ----------
for (const f of ["index.html", ...guides.filter(x => x.endsWith(".css"))]) {
  const s = await read(f), styles = (f.endsWith(".css") ? s : [...s.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join("\n")).replace(/\/\*[\s\S]*?\*\//g, "");
  const insides = [...styles.matchAll(/\{([^{}]*)\}/g)].map(m => m[1]).join("\n"); // leaves out names such as #added
  const colours = [...insides.matchAll(/[:\s,(](#[0-9a-f]{3,8}|(?:rgb|hsl)a?\([^)]*\))/gi)].map(m => m[1]).filter(c => !/^rgba\(0, ?0, ?0,/.test(c)); // see-through black is for shadows
  for (const c of new Set(colours)) if (!(FIXED[f] || []).includes(c)) problems.push(`${f} sets ${c} itself. Use a colour from themes.css, or add it to FIXED here if it should never change.`);
  if (/prefers-color-scheme/.test(styles)) problems.push(`${f} checks for dark mode itself, so it would ignore what people pick. Put the colour in themes.css.`);
}
for (const f of ["index.html", ...guides.filter(x => /\.(css|js|html)$/.test(x))]) for (const name of new Set([...(await read(f)).matchAll(/var\(--([a-z-]+)/g)].map(m => m[1]))) if (!(name in light)) problems.push(`${f} uses --${name}, which isn't in themes.css.`);

if (problems.length) { console.log(`\n${problems.length} to fix:`); for (const p of new Set(problems)) console.log("- " + p); process.exitCode = 1; }
else console.log("\nAll good.");
