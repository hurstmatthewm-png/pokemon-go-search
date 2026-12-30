#!/usr/bin/env node
// Makes the "This week's event searches" page (guides/events.html) and keeps it up to date by itself.
//
// What it does:
//   1. Reads Community Days, Spotlight Hours, raid bosses and Max Battles from LeekDuck's event calendar
//      (via ScrapedDuck: https://github.com/bigfoott/ScrapedDuck).
//   2. Works out exactly which Pokémon each one is about. If it can't be sure, that Pokémon is left out:
//      no search is better than a wrong one.
//   3. Looks up each raid boss's types in PvPoke's game data (MIT licence) and works out what beats it.
//   4. Reads LeekDuck's own raid schedule: every size of raid, with the dates each line-up starts and ends.
//      This is for the raid counters page, which picks what's on now by the visitor's own clock.
//   5. Saves the events and line-ups to data/events.json and writes the page.
//
// If a source is down, the last good events are kept, and finished ones still drop off the page.
// If the raid schedule can't be read, the saved line-ups are used until they finish, with ScrapedDuck's list as a backup.
// GitHub only emails about problems once they've lasted 3 days, then at most once a week.
// It also emails once if LeekDuck has had no bosses listed for a size of raid for more than a day.
//
// Runs every few hours from .github/workflows/pvp-data.yml. To run it yourself: node scripts/update-events.mjs
// For testing: EVENTS_URL, RAID_SCHEDULE_URL, RAIDS_URL, GAMEMASTER_URL, EVENTS_NOW (pretend it is this date/time), EVENTS_OUT (folder to write to).

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const ROOT = new URL("../", import.meta.url);
const OUT = process.env.EVENTS_OUT ? pathToFileURL(process.env.EVENTS_OUT.replace(/\/?$/, "/")) : ROOT;
const EVENTS_URL = process.env.EVENTS_URL || "https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/events.json";
const SCHEDULE_URL = process.env.RAID_SCHEDULE_URL || "https://leekduck.com/raids/manifest.json"; // each line-up is a small page beside it
const RAIDS_URL = process.env.RAIDS_URL || "https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/raids.json";
const GM_URL = process.env.GAMEMASTER_URL || "https://raw.githubusercontent.com/pvpoke/pvpoke/master/src/data/gamemaster.json";
const NOW = process.env.EVENTS_NOW ? Date.parse(process.env.EVENTS_NOW) : Date.now();
const SITE = "https://hurstmatthewm-png.github.io/pokemon-go-search/";
const HOUR = 36e5, DAY = 24 * HOUR;
const AHEAD = 14 * DAY;      // how far ahead the page looks
const ZONES = 14 * HOUR;     // events run on local time, so allow for every time zone
const AFTER = 24 * HOUR;     // keep Community Days and Spotlight Hours this long after they end, for the clean-up
const LINEUPS_AHEAD = 8 * DAY; // raid line-ups to save in advance, so changeovers still happen on time if a source goes down
const ALERT_AFTER = 3 * DAY, GAP_ALERT_AFTER = DAY, ALERT_AGAIN = 7 * DAY;

// Type match-ups, and working out what's on now, are shared with the raid counters page
await import("../guides/type-chart.js");
await import("../guides/raid-lineups.js");
const { CHART, weaknesses, moveSearch, maxSearch } = globalThis.PGS_TYPES;
const { gaps: raidGaps } = globalThis.PGS_RAIDS;

// ---------- which Pokémon is it? ----------
const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/♀/g, "f").replace(/♂/g, "m").replace(/[^a-z0-9]/g, "");
const REGION = { alolan: "alola", galarian: "galar", hisuian: "hisui", paldean: "paldea" };

export function makeDex(list) {
  const all = list.map((d, i) => ({ num: i + 1, name: d[0], key: d[0].toLowerCase(), n: norm(d[0]), forms: d[1], chain: d[2] }));
  const byName = new Map(all.map(e => [e.n, e]));
  // Same rule as the trade list: use the name, unless it would also find a different family or has punctuation
  const term = e => /^[a-z0-9-]+$/.test(e.key) && !all.some(o => o !== e && o.chain !== e.chain && o.key.startsWith(e.key)) ? e.key : String(e.num);
  return { all, byName, term, family: e => all.filter(o => o.chain === e.chain) };
}

// "Mega Charizard X" -> { base: Charizard, kind: "Mega X" }. Returns null unless it's certain.
export function identify(rawName, image, dex) {
  let name = String(rawName || "").trim(), region = "", kind = "", m;
  name = name.replace(/^(Shadow|Dynamax|Gigantamax)\s+/i, "");
  if ((m = name.match(/^(Mega|Primal)\s+(.*)$/i))) { kind = m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(); name = m[2]; }
  if ((m = name.match(/^(Alolan|Galarian|Hisuian|Paldean)\s+(.*)$/i))) { region = REGION[m[1].toLowerCase()]; name = m[2]; }
  if (kind === "Mega" && (m = name.match(/^(.*)\s([XYZ])$/)) && !dex.byName.has(norm(name))) { kind += " " + m[2]; name = m[1]; }
  let form = "";
  if ((m = name.match(/^(.*?)\s*\((.*)\)$/))) { form = m[2].replace(/\s*(Forme?|Mode|Style)$/i, ""); name = m[1]; }
  const id = Number((String(image || "").match(/(?:pokemon_icon_|\/pm)0*(\d+)/) || [])[1]) || 0;
  const byName = dex.byName.get(norm(name)) || null, byImage = dex.all[id - 1] || null;
  let e = null;
  if (byName && byImage) e = byName === byImage ? byName : null;            // name and picture disagree: don't guess
  else if (byName) e = byName;
  else if (byImage && norm(name).includes(byImage.n)) e = byImage;           // e.g. "Pikachu wearing a party hat"
  if (!e) return null;
  if (region && !e.forms.includes({ alola: "a", galar: "g", hisui: "h", paldea: "p" }[region])) return null;
  return { num: e.num, region, kind, form };
}

export function bossTypes(who, pokemon) {
  const same = pokemon.filter(p => p.dex === who.num && !/shadow/i.test(p.speciesId));
  const inside = p => (String(p.speciesName).match(/\((.*)\)/) || [])[1] || "";
  const clean = p => p.types.filter(t => t && t !== "none");
  const isMega = p => /^(Mega|Primal)/.test(inside(p));
  let hits;
  if (who.kind) hits = same.filter(p => norm(inside(p)) === norm(who.kind));
  else if (who.region) hits = same.filter(p => ({ alola: "Alolan", galar: "Galarian", hisui: "Hisuian", paldea: "Paldean" })[who.region] === inside(p).split(/[ ,]/)[0]);
  else {
    const plain = same.filter(p => !isMega(p) && !/^(Alolan|Galarian|Hisuian|Paldean)/.test(inside(p)));
    hits = who.form ? plain.filter(p => norm(inside(p)) === norm(who.form)) : plain.filter(p => !inside(p));
    if (!hits.length) hits = plain; // unknown costume or form: fine only if they all share the same types (checked below)
  }
  const kinds = [...new Set(hits.map(p => clean(p).slice().sort().join("/")))];
  if (kinds.length !== 1 || !kinds[0]) return null;
  const types = clean(hits[0]);
  return types.every(t => CHART[t]) ? types : null;
}

// ---------- calendar -> events ----------
const when = s => Date.parse(/Z$|[+-]\d\d:\d\d$/.test(s) ? s : s + "Z"); // local times are compared as if UTC, with ZONES as slack
const tidy = s => String(s).replace(/\.\d+/, "");

const isBattle = kind => kind === "raid" || kind === "max";

// When several bosses share one raid slot, the calendar leaves "bosses" empty and only names them under "shinies".
// Use those, but only if they match the names in the event's title exactly. Returns null unless it's certain.
export function bossesFromShinies(title, shinies) {
  const m = String(title).match(/^(.+) in (?:\S+-Star |Mega |Shadow )?(?:Raid Battles|Raids)$/i);
  if (!m || !Array.isArray(shinies) || !shinies.length) return null;
  const base = s => norm(String(s).replace(/\(.*?\)/g, "").replace(/^\s*Shadow\s+/i, ""));
  const forms = /\(/.test(m[1]);
  const names = m[1].replace(/\(.*?\)/g, "").split(/,\s*and\s+|,\s*|\s+and\s+/i).map(base).filter(Boolean);
  const found = names.map(n => shinies.filter(s => s && base(s.name) === n));
  if (!names.length || found.some(f => !f.length || (f.length > 1 && !forms))) return null;
  // The title says it's a special form, so the boss's name has to say which one
  if (forms && found.some(f => f.length === 1 && !/\(.+\)/.test(f[0].name))) return null;
  return found.flat();
}

export function readEvents(feed, dex, pokemon, prev, warnings) {
  const oldTypes = new Map(prev.flatMap(e => isBattle(e.kind) ? e.pokemon.map(p => [p.name, p.types]) : []));
  const out = [];
  for (const ev of feed) {
    if (!ev || typeof ev !== "object" || !ev.eventID || !ev.name) continue;
    let start = ev.start, end = ev.end;
    const maxMonday = ev.eventType === "max-mondays";
    if (maxMonday) {
      // Featured on the Monday, then can keep appearing until the Sunday. The calendar blanks the dates
      // once it has started, but the Monday's date is also in the ID.
      const day = (String(start || "").match(/^\d{4}-\d\d-\d\d/) || String(ev.eventID).match(/\d{4}-\d\d-\d\d$/) || [])[0];
      if (!day || !Number.isFinite(when(day + "T00:00:00"))) continue;
      start = start || day + "T06:00:00";
      end = new Date(when(day + "T00:00:00") + 7 * DAY - 6e4).toISOString().slice(0, 19);
    }
    if (!start || !end) continue;
    const s = when(start), e = when(end), x = ev.extraData || {};
    if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) continue;
    let kind, list, prefix = "";
    if (ev.eventType === "community-day") { kind = "community"; list = x.communityday && x.communityday.spawns; }
    else if (ev.eventType === "pokemon-spotlight-hour") { kind = "spotlight"; list = x.spotlight && (x.spotlight.list || [x.spotlight]); }
    else if (ev.eventType === "raid-battles") { kind = "raid"; list = x.raidbattles && x.raidbattles.bosses;
      if (x.raidbattles && !(Array.isArray(list) && list.length)) {
        list = bossesFromShinies(ev.name, x.raidbattles.shinies);
        if (!list) warnings.push(`${ev.name}: the calendar doesn't list its bosses clearly, so it was left out`);
      }
      if (/shadow raids?/i.test(ev.name)) prefix = "Shadow "; }
    else if (ev.eventType === "raid-day") {
      const m = String(ev.name).match(/^(.+?) (?:(?:Super )?(Mega|Shadow) )?Raid Day$/i);
      kind = "raid"; list = m && !/^(super|mega|shadow)\b/i.test(m[1]) ? [{ name: (m[2] ? m[2] + " " : "") + m[1] }] : null;
    } else if (maxMonday || ev.eventType === "max-battles") {
      const m = String(ev.name).match(/^(?:\[[^\]]*\]\s*)?((?:Dynamax|Gigantamax) .+?) (?:during Max Monday|Max Battle Day)$/i);
      kind = "max"; list = m ? [{ name: m[1] }] : null;
    } else continue;
    if (!Array.isArray(list) || !list.length) continue; // not announced yet
    const pokemon2 = [];
    for (const p of list) {
      const who = p && identify(p.name, p.image, dex);
      if (!who) { warnings.push(`${ev.name}: couldn't identify "${p && p.name}", so it was left out`); continue; }
      const name = prefix && !p.name.startsWith(prefix) ? prefix + p.name : p.name;
      const item = { name, num: who.num, ...(who.region ? { region: who.region } : {}) };
      if (isBattle(kind)) {
        item.types = pokemon ? bossTypes(who, pokemon) : oldTypes.get(name);
        if (!item.types) { warnings.push(`${ev.name}: couldn't confirm the types of "${p.name}", so it was left out`); continue; }
      }
      if (!pokemon2.some(q => q.name === item.name)) pokemon2.push(item);
    }
    if (pokemon2.length) out.push({ id: String(ev.eventID), kind, name: String(ev.name), start: tidy(start), end: tidy(end), ...(maxMonday ? { weekly: true } : {}), pokemon: pokemon2 });
  }
  return out;
}

// Checks a list of raid bosses, all star levels. Used for each of LeekDuck's line-ups, and for ScrapedDuck's list (the backup).
export function readRaids(feed, dex, pokemon, warnings, where = "Raid list") {
  const out = [];
  for (const b of feed) {
    if (!b || !b.name || !b.tier || !Array.isArray(b.types)) continue;
    const types = b.types.map(t => String(t && t.name || t).toLowerCase()), who = identify(b.name, b.image, dex);
    const check = who && pokemon && bossTypes(who, pokemon), same = a => a.slice().sort().join();
    if (!types.length || types.length > 2 || !types.every(t => CHART[t]) || (check && same(check) !== same(types))) {
      warnings.push(`${where}: couldn't confirm the types of "${b.name}", so it was left out`); continue;
    }
    const star = Number((String(b.tier).match(/^(\d)-Star/i) || [])[1]) || 0; // 0 = Mega and other special raids
    if (!out.some(o => o.name === b.name)) out.push({ name: String(b.name), star, types });
  }
  return out;
}

// ---------- LeekDuck's raid schedule ----------
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", eacute: "é", rsquo: "’" };
const plain = html => String(html).replace(/<[^>]*>/g, " ")
  .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, n) => String.fromCodePoint(parseInt(n, hex ? 16 : 10)))
  .replace(/&([a-z]+);/gi, (all, name) => ENTITIES[name.toLowerCase()] || all)
  .replace(/\s+/g, " ").trim();

// One line-up's page: a heading for each size of raid, then a card for each boss
export function readLineup(html) {
  const out = [];
  for (const part of String(html).split(/(?=<h2\b)/i)) {
    const head = part.match(/^<h2\b([^>]*)>([\s\S]*?)<\/h2>/i);
    if (!head) continue;
    const size = (head[1].match(/data-tier="([^"]+)"/i) || [])[1] || "";
    const tier = /^\d$/.test(size) ? `${size}-Star Raids` : size || plain(head[2]);
    for (const card of part.split(/(?=<div\s+class="card[\s"])/i).slice(1)) {
      const name = plain((card.match(/<p\s+class="name[^"]*"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || "");
      const image = (card.match(/<img[^>]*?src="([^"]*pokemon_icons[^"]*)"/i) || [])[1] || "";
      const types = [...card.matchAll(/<img[^>]*?src="[^"]*\/types\/([a-z]+)\.[^"]*"/gi)].map(m => m[1].toLowerCase());
      if (name && tier) out.push({ name, tier, image, types });
    }
  }
  return out;
}

// "2026-12-30 06:00:00 -0800" -> "2026-12-30T06:00:00". Almost every line-up runs on local time, so the zone is dropped.
// One that starts at the same moment everywhere keeps its exact time instead.
const lineupTime = (text, stamp, local) => {
  if (local === false) return Number.isFinite(stamp) ? tidy(new Date(stamp * 1000).toISOString()) : null;
  const m = String(text || "").match(/^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d:\d\d)/);
  return m ? `${m[1]}T${m[2]}` : null;
};

export async function readSchedule(prev, dex, pokemon, warnings) {
  const m = await getJSON(SCHEDULE_URL);
  const listed = [];
  for (const shadow of [false, true]) {
    for (const l of (m && m[shadow ? "shadow_raids" : "regular_raids"]) || []) {
      if (!l || !/^[a-z0-9-]+$/i.test(l.slug || "") || !l.title) continue;
      const start = lineupTime(l.start_date, l.start_timestamp, l.local_time), end = lineupTime(l.end_date, l.end_timestamp, l.local_time);
      if (!start || !end || !(when(end) > when(start))) { warnings.push(`Raid schedule: couldn't read the dates of "${l.title}", so it was left out`); continue; }
      const tags = (Array.isArray(l.tags) ? l.tags : []).join(" ");
      listed.push({ id: l.slug, title: String(l.title), start, end, ...(shadow ? { shadow } : {}), ...(/raid day/i.test(tags) ? { tag: "day" } : tags ? { tag: "event" } : {}) });
    }
  }
  if (!listed.some(l => !l.shadow)) throw new Error("no line-ups could be read (has its layout changed?)");

  const saved = new Map((prev.lineups || []).map(l => [l.id, l])), out = [], failed = [];
  for (const l of listed) {
    if (when(l.end) + ZONES <= NOW || when(l.start) - ZONES >= NOW + LINEUPS_AHEAD) continue;
    try {
      if (out.length + failed.length) await new Promise(r => setTimeout(r, SCHEDULE_URL.startsWith("https:") ? 500 : 0)); // one page at a time
      const html = await getText(new URL(l.id + ".html", SCHEDULE_URL).href), cards = readLineup(html);
      if (!cards.length && /pokemon_icons/.test(html)) throw new Error("its bosses couldn't be read (has the layout changed?)");
      const bosses = readRaids(cards, dex, pokemon, warnings, l.title);
      if (l.shadow) bosses.forEach(b => { if (!b.name.startsWith("Shadow ")) b.name = "Shadow " + b.name; });
      if (bosses.length) out.push({ ...l, bosses }); // none means they haven't been announced yet
    } catch (e) {
      failed.push(`${l.title}: ${e.message}`);
      if (saved.has(l.id)) out.push({ ...l, bosses: saved.get(l.id).bosses });
    }
  }
  if (failed.length && !out.some(l => !l.shadow)) throw new Error(failed[0]);
  return { lineups: out, failed };
}

const endsAt = e => when(e.end) + (isBattle(e.kind) ? 0 : AFTER);

// ---------- events -> searches ----------
const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const cap = s => s[0].toUpperCase() + s.slice(1);

export function searches(e, dex) {
  const cards = [];
  if (isBattle(e.kind)) {
    const max = e.kind === "max", search = max ? maxSearch : moveSearch;
    for (const p of e.pokemon) {
      const w = weaknesses(p.types);
      const typed = `${p.name} is ${p.types.map(cap).join(" and ")} type.`;
      if (w.double.length) cards.push({ id: e.kind + "-best", name: `Best types against ${p.name}`, text: `${typed} It’s doubly weak to ${list(w.double.map(cap))}, so ${max ? "these Max attacks" : "these moves"} do the most damage.`, str: search(w.double) });
      if (w.all.length > w.double.length) cards.push({ id: e.kind + "-all", name: `Everything strong against ${p.name}`, text: `${w.double.length ? "" : typed + " "}Finds Pokémon with ${max ? `a ${w.all.map(cap).join(", ").replace(/, ([^,]*)$/, " or $1")} Max attack` : `a fast and a charged move from ${list(w.all.map(cap))}`}.`, str: search(w.all) });
    }
    return cards;
  }
  // Forms from different regions can't share one search, so give each region its own
  const groups = new Map();
  for (const p of e.pokemon) { const k = p.region || ""; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); }
  for (const [region, ps] of groups) {
    const terms = [...new Set(ps.flatMap(p => dex.family(dex.all[p.num - 1])).map(dex.term))];
    const base = terms.join(",") + (region ? "&" + region : "") + "&age0";
    const who = groups.size > 1 ? ": " + list(ps.map(p => p.name)) : "";
    cards.push({ id: "keep", name: "Worth keeping" + who, text: "Shinies, plus anything with 3 or 4 stars.", str: base + "&3*,4*,shiny" });
    if (e.kind === "community") cards.push({ id: "great-league", name: "Great League picks" + who, text: "Low Attack, high Defense and HP. Check the CP after evolving.", str: base + "&0-1attack&3-4defense&3-4hp&cp-1500" });
    cards.push({ id: "transfer", name: "Likely transfers" + who, text: "0 to 2 stars and nothing special. " + (e.kind === "community" ? "Tag your Great League picks first, because tagged Pokémon are left out." : "Tagged and favourite Pokémon are left out."), str: base + "&0*,1*,2*&!shiny&!lucky&!shadow&!purified&!costume&!background&!dynamax&!gigantamax&!xxl&!xxs&!favorite&!#" });
  }
  return cards;
}

// ---------- the page ----------
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const link = s => "../#s=" + encodeURIComponent(s);
const fmt = (t, o) => new Intl.DateTimeFormat("en-AU", { timeZone: "UTC", ...o }).format(when(t.replace(/Z$/, "")));
const dayOf = t => fmt(t, { weekday: "long", day: "numeric", month: "long" });
const timeOf = t => fmt(t, { hour: "numeric", minute: "2-digit", hour12: true }).replace(":00", "").replace(/\s/g, " ");
function dates(e) {
  if (e.weekly) return `Featured ${dayOf(e.start)}, then can keep appearing until ${dayOf(e.end)}`;
  return t10(e.start) === t10(e.end) ? `${dayOf(e.start)}, ${timeOf(e.start)} to ${timeOf(e.end)} local time` : `${dayOf(e.start)} to ${dayOf(e.end)}`;
}
const t10 = t => t.slice(0, 10);
// Finish time for the page's own clock: written without a zone, so each visitor's phone reads it as local
function hideAt(e) {
  if (isBattle(e.kind)) return e.end;
  const z = /Z$/.test(e.end);
  return new Date(when(e.end) + AFTER).toISOString().slice(0, 19) + (z ? "Z" : "");
}

export function page(events, dex) {
  const live = events.filter(e => endsAt(e) + ZONES > NOW && when(e.start) - ZONES < NOW + AHEAD)
    .sort((a, b) => when(a.start) - when(b.start) || a.name.localeCompare(b.name));
  const SECTIONS = [
    ["community", "Community Day", "Use these on the day. <code>age0</code> means caught in the last 24 hours, so they only look at fresh catches."],
    ["spotlight", "Spotlight Hours", "Use these on the night, once the hour is over."],
    ["raid", "Raid bosses", "Each search finds your Pokémon with moves that beat the boss. Sort by CP to bring your strongest to the top."],
    ["max", "Max Battles", "These only find Pokémon that can join a Max Battle. For Dynamax they check the fast move, because that sets the type of the Max attack. For Gigantamax they go by its fixed G-Max attack."]
  ];
  const body = SECTIONS.map(([kind, title, intro]) => {
    const es = live.filter(e => e.kind === kind);
    if (!es.length) return "";
    return `    <section>
      <h2>${title}</h2>
      <p>${intro}</p>
${es.map(e => `      <div class="event" data-start="${esc(e.start)}" data-end="${esc(e.end)}" data-hide="${esc(hideAt(e))}">
        <h3>${esc(e.name.replace(/ in (?:\S+-Star |Mega |Shadow )?(?:Raid Battles|Raids)$| during Max Monday$/i, ""))} <span class="badge" hidden></span></h3>
        <p class="when">${esc(dates(e))}</p>
${searches(e, dex).map(c => `        <div class="card">
          <h4>${esc(c.name)}</h4>
          <p>${esc(c.text)}</p>
          <code class="str">${esc(c.str)}</code>
          <div class="btns"><button type="button" data-copy="${esc(c.str)}" data-name="${c.id}">Copy</button><a href="${esc(link(c.str))}" data-open="${c.id}">Open in builder</a></div>
        </div>
`).join("")}      </div>
`).join("")}    </section>
`;
  }).join("");
  const title = "Pokémon GO event search strings: Community Day, Spotlight Hour and raids";
  const desc = "Ready-to-copy Pokémon GO search strings for this week’s Community Day, Spotlight Hours, raid bosses and Max Battles: what to keep, what to transfer and what to battle with.";
  return `<!DOCTYPE html>
<!-- Made by scripts/update-events.mjs. Don't edit this file by hand: change the script instead. -->
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${SITE}guides/events.html">
<meta name="theme-color" content="#2563eb">
<link rel="icon" type="image/png" sizes="32x32" href="../favicon-32.png">
<link rel="apple-touch-icon" href="../apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Pokémon GO Search Builder">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${SITE}guides/events.html">
<meta property="og:image" content="${SITE}og-image.png">
<meta name="twitter:card" content="summary_large_image">
<script src="../themes.js"></script>
<link rel="stylesheet" href="../themes.css">
<link rel="stylesheet" href="guides.css">
<script data-goatcounter="https://muttchew.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
<script src="guides.js" defer></script>
</head>
<body data-guide="events">
  <nav><a href="../">← Pokémon GO Search Builder</a></nav>
  <main>
    <h1>This week’s event searches</h1>
    <p>Copy a search, then paste it into the search bar in your Pokémon storage. This page covers what’s on now and the next two weeks, and updates by itself.</p>
${body}    <p id="no-events"${body ? " hidden" : ""}>No events to show right now. Try the guides below, which work any time.</p>
    <h2>Before you transfer</h2>
    <p>Transfers can’t be undone, so scroll through the results first. For your whole storage, see <a href="transfer-junk.html">transfer junk safely</a>.</p>
    <h2>Guides</h2>
    <ul>
      <li><a href="battle-league.html">Battle League: what’s on now</a></li>
      <li><a href="search-syntax.html">How search works, and every search term</a></li>
      <li><a href="transfer-junk.html">Transfer junk safely</a></li>
      <li><a href="great-ultra-league-ivs.html">Great and Ultra League IVs</a></li>
      <li><a href="hundos-nundos.html">Hundos and nundos</a></li>
      <li><a href="raid-counters.html">Raid counters by type</a></li>
      <li><a href="trading.html">Trading searches</a></li>
    </ul>
  </main>
  <footer>Event dates from <a href="https://leekduck.com/events/">LeekDuck</a> (via <a href="https://github.com/bigfoott/ScrapedDuck">ScrapedDuck</a>). Raid boss types from <a href="https://pvpoke.com/">PvPoke</a> (MIT licence). Events can change, so check in the game. Fan-made tool. Not affiliated with or endorsed by Niantic, Nintendo or The Pokémon Company. Pokémon and Pokémon GO are trademarks of their respective owners.</footer>
</body>
</html>
`;
}

// ---------- main ----------
async function getText(url) {
  if (url.startsWith("file:")) return readFile(new URL(url), "utf8");
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { "User-Agent": `pokemon-go-search data job (+${SITE})` } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) { last = e; if (i < 2) await new Promise(r => setTimeout(r, 2000 * (i + 1))); }
  }
  throw last;
}

const getJSON = async url => JSON.parse(await getText(url));

async function main() {
  if (!Number.isFinite(NOW)) throw new Error("EVENTS_NOW is not a valid date");
  const w = {};
  new Function("window", await readFile(new URL("pokemon-data.js", ROOT), "utf8"))(w);
  const dex = makeDex(w.PGS_DEX);
  let prev = {};
  try { prev = JSON.parse(await readFile(new URL("data/events.json", OUT), "utf8")); } catch { /* first run */ }
  const saved = Array.isArray(prev.events) ? prev.events : [];
  const problems = [], warnings = [];

  let pokemon = null, events = saved;
  try {
    const gm = await getJSON(GM_URL);
    if (!gm || !Array.isArray(gm.pokemon) || gm.pokemon.length < 500) throw new Error("game data is missing parts");
    pokemon = gm.pokemon;
  } catch (e) { problems.push(`PvPoke game data: ${e.message}`); }
  try {
    const feed = await getJSON(EVENTS_URL);
    if (!Array.isArray(feed) || feed.length < 5) throw new Error("event list is empty or not a list");
    const fresh = readEvents(feed, dex, pokemon, saved, warnings);
    // If there are plenty of raid and Community Day entries but none can be read, the calendar's layout has changed
    if (!fresh.length && feed.some(e => e && /^(raid-battles|community-day|pokemon-spotlight-hour)$/.test(e.eventType))) throw new Error("no events could be read (has its layout changed?)");
    // An event that has started is kept even if the calendar has dropped it; one that hasn't may have been cancelled.
    // (The calendar sometimes blanks the dates of events that are already on, so those count as dropped too.)
    const ids = new Set(fresh.map(e => e.id));
    events = fresh.concat(saved.filter(e => !ids.has(e.id) && !feed.some(f => f && f.eventID === e.id && f.start && f.end) && when(e.start) <= NOW));
  } catch (e) { problems.push(`Event calendar (ScrapedDuck): ${e.message}`); }
  let lineups = Array.isArray(prev.lineups) ? prev.lineups : [], raids = [];
  try {
    const schedule = await readSchedule(prev, dex, pokemon, warnings);
    lineups = schedule.lineups;
    problems.push(...schedule.failed.map(f => `Raid schedule (LeekDuck): ${f}`));
  } catch (e) {
    problems.push(`Raid schedule (LeekDuck): ${e.message}`);
    // The saved line-ups have dates, so they stay right until they finish. ScrapedDuck's list fills in after that.
    try {
      raids = readRaids(await getJSON(RAIDS_URL), dex, pokemon, warnings);
      if (!raids.length) throw new Error("raid list is empty or couldn't be read");
    } catch (e2) {
      problems.push(`Raid list (ScrapedDuck): ${e2.message}`);
      // It has no dates, so an old copy can't be trusted for long
      raids = prev.brokenSince && NOW - Date.parse(prev.brokenSince) >= ALERT_AFTER ? [] : prev.raids || [];
    }
  }
  lineups = lineups.filter(l => when(l.end) + ZONES > NOW).sort((a, b) => when(a.start) - when(b.start) || a.id.localeCompare(b.id));
  events = events.filter(e => endsAt(e) + ZONES > NOW).sort((a, b) => when(a.start) - when(b.start) || a.id.localeCompare(b.id));

  // Only raise the alarm if it has been broken for days
  const data = { version: 2, about: "Made by scripts/update-events.mjs. Raid line-ups: LeekDuck. Calendar: LeekDuck via ScrapedDuck. Types: PvPoke (MIT licence).", events, lineups, ...(raids.length ? { raids } : {}) };
  let alert = "", gap = "";
  if (problems.length) {
    data.brokenSince = prev.brokenSince || new Date(NOW).toISOString();
    if (prev.lastAlert) data.lastAlert = prev.lastAlert;
    if (NOW - Date.parse(data.brokenSince) >= ALERT_AFTER && (!prev.lastAlert || NOW - Date.parse(prev.lastAlert) >= ALERT_AGAIN)) {
      alert = `Broken since ${data.brokenSince.slice(0, 10)}. ${problems.join("; ")}`;
      data.lastAlert = new Date(NOW).toISOString();
    }
  }
  // Is LeekDuck missing a whole size of raid? The page says so straight away. The email waits a day, as short gaps are normal.
  // Checked for the middle of the day, whatever time this runs, because raids stop overnight.
  const gaps = {}, stamp = new Date(NOW).toISOString();
  for (const size of raidGaps(data, when(stamp.slice(0, 10) + "T12:00:00"), when)) gaps[size] = (prev.gaps && prev.gaps[size]) || { since: stamp };
  const tell = Object.keys(gaps).filter(size => NOW - Date.parse(gaps[size].since) >= GAP_ALERT_AFTER && !gaps[size].told); // one email for each gap
  tell.forEach(size => { gaps[size] = { ...gaps[size], told: stamp }; });
  if (tell.length) gap = `LeekDuck hasn't listed any ${list(tell)} raid bosses for more than a day, so visitors see "not listed yet" there`;
  if (Object.keys(gaps).length) data.gaps = gaps;

  const text = JSON.stringify(data, null, 1) + "\n";
  const changed = JSON.stringify(prev) !== JSON.stringify(data);
  await mkdir(new URL("data/", OUT), { recursive: true });
  await mkdir(new URL("guides/", OUT), { recursive: true });
  const html = page(events, dex); // made first, so a problem here never leaves the two files out of step
  await writeFile(new URL("data/events.json", OUT), text);
  await writeFile(new URL("guides/events.html", OUT), html);

  console.log(`${events.length} events and ${lineups.length} raid line-ups saved${raids.length ? `, with ${raids.length} bosses from the backup list` : ""}, ${changed ? "changed" : "no change"}.`);
  if (Object.keys(gaps).length) console.log(`No bosses listed for: ${Object.keys(gaps).join(", ")}`);
  for (const p of problems) console.log("Problem: " + p);
  for (const x of warnings) console.log("Note: " + x);
  if (process.env.GITHUB_OUTPUT) {
    const one = s => s.replace(/[\r\n]+/g, " ").slice(0, 900);
    appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\nalert=${one(alert)}\ngap=${one(gap)}\nnotes=${one([...problems, ...warnings].join("; "))}\n`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(e => { console.error(e); process.exit(1); });
