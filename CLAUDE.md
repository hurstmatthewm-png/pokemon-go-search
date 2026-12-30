# Notes for Claude: Pokémon GO Search Builder

Read this before changing anything. It explains how the site fits together, how Matt (the owner) likes changes made, and the traps that have caught us before. Keep it up to date: if a change makes something here wrong, fix this file in the same pull request.

Live site: https://hurstmatthewm-png.github.io/pokemon-go-search/
Who uses it: Pokémon GO players, almost all on phones (Matt tests on an iPhone in Safari, and from the home screen).
Test steps: see TESTING.md.

## How Matt likes changes done

- **Plan first.** For anything beyond a typo, say what you'll change in plain English and wait for a yes.
- **One branch and one pull request per change.** Give the branch a short descriptive name (e.g. `candy-ranges`). Merge only when Matt asks.
- **Matt checks it on his iPhone.** You can't open the live site from Claude's workspace, so say exactly what to check (use TESTING.md). For risky layout or iPhone behaviour changes, offer a `test.html` copy first, and delete it once he's happy.
- **Plain English everywhere**: site text, commit messages, pull request descriptions and replies to Matt. No jargon; explain technical terms if you must use them.
- **Finish by listing every file created or changed, with where it lives.**

## Product decisions (don't undo without asking)

- English only. Other game languages were considered and dropped.
- Keep it simple: people build their own string first. "Ready-made searches" stays collapsed by default. No "include evolutions" feature: the game's own "Show Evolutionary Line" option does that.
- Free, no sign-up, no cookies, no ads. Don't add new outside scripts or services without asking. The only outside script is GoatCounter (visitor stats).
- No AI credit on the site or in the README (commit history already shows it).
- Keep the credits (PokéAPI, LeekDuck/ScrapedDuck, PvPoke) and the "fan-made, not affiliated" line in the footer and README.
- Battle League: has its own page (`guides/battle-league.html`), shows every ranked Pokémon unless a rank range is typed; fully automatic with no manual review step.
- **Main page or own page?** The main page is only for building a search. A major feature (raid counters, trade list, Battle League, events, how search works) gets its own page and a link in the `.pages` menu at the top. "Jump to" is only for sections further down the main page. Don't add the smaller guides to the menu: they're in the footer.
- Appearance: Automatic, Light and Dark, near the bottom of every page (Matt chose the bottom over the title bar, Dec 2026). He tried themes based on a dive watch, but they didn't come across well enough to be a feature. More themes may come later, so the site is built for them: see "Themes" below.
- New features get GoatCounter events through `track()`, named like the existing ones (e.g. `open-…`, `copy-…`). Record what kind of thing was used, never the full search text.
- When features change, update the Features list in README.md.

## How the site fits together

There is no build step. The files in the repo are the site.

| File | What it is |
|---|---|
| `index.html` | The main page: styles, page layout and nearly all its code. About 900 lines. |
| `themes.css` | Every colour on the site, one block per theme. Also the look of the Appearance buttons. |
| `themes.js` | Works out which theme to use, remembers the choice and adds the Appearance buttons. |
| `scripts/check-themes.mjs` | Checks that every theme can be read and reaches every page. Run it by hand after changing a colour. |
| `search-words.js` | Every tappable term (`GROUPS`) and the code for the "Finds: …" line. Used by `index.html`. |
| `qrcode.js` | Draws the QR code for the QR button. Someone else's code (qrcode-generator 2.0.4 by Kazuhiko Arase, MIT licence), copied in unchanged. Only fetched when QR is tapped. Don't edit it, and keep its licence note. |
| `pokemon-data.js` | List of every Pokémon (`window.PGS_DEX`). |
| `data/pvp.json` | Battle League leagues and PvPoke rankings. Written only by the update script. |
| `scripts/update-pvp-data.mjs` | Fetches the league calendar and rankings and writes `data/pvp.json`. |
| `.github/workflows/pvp-data.yml` | Runs the script every 6 hours **and publishes the site**. |
| `scripts/update-events.mjs` | Makes `guides/events.html` (this week's event searches) and `data/events.json`. |
| `guides/*.html` | Eight guide pages, mainly for people arriving from Google. Plain pages sharing `guides/guides.css` and `guides/guides.js` (Copy buttons and stats). Linked from the footer of `index.html`. |
| `sw.js` | Offline copy of the site ("service worker"). |
| `manifest.webmanifest`, icons, `og-image.png`, `sitemap.xml` | Home screen install, link previews and search engines. |

### index.html, top to bottom

Page sections (by id): title (scrolls away), pinned header (output box, Copy, mode buttons, Clear all, Share link, QR, "Add to my search"), `.pages` menu, Jump to row, `presets-sec` (ready-made), `ranges-sec` (Pokémon name, number ranges, tag, move name; open by default), `added-sec` (your added terms), `lists` (the tap-to-pick terms, drawn by code), `saved-sec`, `paste-sec`, footer (starting with the Appearance buttons, which `themes.js` adds).

The code is split into commented blocks, in this order:

1. **Builder core.** `GROUPS` (in `search-words.js`) lists every tappable term and its label. `state` (term → must/any/ex) and `order` hold what's picked. `build()` turns them into the string. `render()` updates the screen. After "Clear all", `undoClear` holds the old picks and the button says "Undo" until something new is picked.
   The game ignores `!` on the Attack, Defense and HP bars, so `build()` writes the other bars instead (`!4attack` becomes `0-3attack`), and `loadString()` turns that back into the red button.
2. **Plain-English line.** `describe()` and `explain()` (in `search-words.js`) produce the "Finds: …" text. `tipFor()` shows one short warning under it when the game won't do what the search seems to say. Keep tips few and certain.
3. **Name box, ranges, tag and move.** The name box uses the name, or the Pokédex number when the name would also find another family or has punctuation (same rule as the trade list builder). `rangeTerm()` makes `cp1400-1500`, `cp2000-`, `cp-1500` and so on. Custom terms go to "Your added terms" via `addCustom()`.
4. **Shared helpers.** `track()` sends a GoatCounter event. `store()` and `recall()` read and write the phone's storage.
5. **`loadString()`.** Turns any search string back into picked terms (used by Paste, presets, saved searches, share links and "Open in builder"). Only one "any of" group fits the builder, so extra comma groups are kept whole as added terms. So is a group containing a term that's also used on its own (`4*,shiny&shiny`), and `!shiny` is kept as an added term if `shiny` is also wanted. That way joining two searches never changes what they mean.
6. **Stacking.** `useSearch()` replaces the search, or joins with `&` when "Add to my search" is on.
7. **Ready-made searches.** Each is a `<button class="preset" data-str="…">` in the HTML. Write `&` as `&amp;` inside `data-str`.
8. **Saved searches**, **remember last search** and **share link** (`#s=` in the web address).
   **Shared messages contain only the search, plus the link. Never add words to them:** Matt wants friends to be able to copy the message and paste it straight into the game. (iMessage sends the link as a separate message. Some other apps join the two.) This also goes for Share list and the raid counters page. The friends list searches on the search guide send only the search, with no link. `offerFriend()` shows the "Tell a friend" bar after a copy, once per visit, and never again once it's used or closed.
   **Share link** goes straight to the phone's own share options (the search plus a link). **QR**, beside it, shows a code with only the link, because a website can't add a QR code to those options. Matt tried one panel holding the code plus separate Message, AirDrop and More options buttons in Dec 2026, and preferred this. Links open in the builder: a separate page with just a Copy button was tried in Dec 2026, and Matt preferred the builder. Phones only allow copying after a tap, so a link can't copy the search by itself. Searches too long to scan well get no code (`QR_MAX`). The QR link codes a symbol at the very end, because some cameras drop it.
9. **Trade list builder**: moved to `guides/trading.html` in Dec 2026 (see Guide pages). A few lines at the top of `index.html` pass old `#t=` links on to it. Keep them.
10. **Battle League**: moved to `guides/battle-league.html` in Dec 2026 (see Guide pages). The lines at the top of `index.html` that pass on old links cover `#pvp-sec` too.
11. Paste, Jump to, usage stats, feedback link, start-up, and registering `sw.js`.

### Themes

- Every page loads `themes.js`, then `themes.css`, before its own styles. The script runs before anything is drawn, so a page never flashes the wrong colours. It marks the page with the theme (`data-look`) and whether that's based on light or dark (`data-base`), and `themes.css` does the rest.
- Automatic is the default. It follows the phone and saves nothing.
- **Never set a colour on a page or in another style file.** Use a name from the Light list in `themes.css`, such as `var(--accent)`. The few that never change (coffee button, badges, QR code) are listed in the checker. Never check for dark mode anywhere else either, or that part will ignore what people picked.
- Use the name that matches the job, even where two share a colour today. Copy is `--accent`, Any of is `--any` and links are `--link`, so a theme can change one without the others.
- Keep Must have green, Any of blue and Exclude red in every theme.

**To add a theme** (tried out in Dec 2026 with an orange and blue one: these two edits reached every part of all nine pages):

1. Show Matt a mock-up first. He likes to see a look before deciding.
2. In `themes.js`, add a line to `THEMES`, such as `{id:"ocean",name:"Ocean",base:"dark"}`. `base` is the theme it starts from.
3. In `themes.css`, add `:root[data-look="ocean"]{…}` below Dark, with only the colours that are different.
4. Run `node scripts/check-themes.mjs` and fix what it lists. Then bump `sw.js` (trap 1).

Don't change an `id` once it's live, or people lose their choice. If a theme is removed, anyone using it goes back to Automatic.

### Feedback form

The footer's feedback button opens a Google Form owned by Matt, with the current search filled in. Answers go to his private Google Sheet. Never put answers or contact details in this repo: it's public. The link and the question's number (`entry.1035991933`) are in `index.html`. If Matt remakes the form or that question, update them.

### Things saved on people's phones and in shared links

Don't rename or change the format of these, or people lose their saved searches and old links stop working. If a format must change, read the old format too (the trade list already does this for an older layout).

- Phone storage: `pgs-saved` (saved searches, up to 50), `pgs-last` (last search), `pgs-tradelist` (trade list), `pgs-trade-allshiny` ("All shiny" is on), `pgs-trade-tradable` ("Only ones I can trade" is on), `pgs-friend-done` (don't show "Tell a friend" again), `pgs-theme` (the theme's id, such as `"dark"`, or missing for Automatic). `pgs-pvp-top` is an old setting that the page now deletes.
- Links: `#s=<search string>` (main page), `#add=<search string>` (from the trade and Battle League pages: joins the search already there) and `guides/trading.html#t=voltorb~hisui,vulpix~alola,flamigo` (name, then `~` and forms, `regular` included, joined with `+`; then `shiny`, then any "More" options, as in `vulpix~alola+shiny` or `pikachu~shiny+costume`; a last `~tradable` means "Only ones I can trade" is on). Trade links shared before the move start at the main page instead.

### pokemon-data.js

One line per Pokémon in Pokédex order: `[name, forms, family id]`. Position in the list + 1 = Pokédex number. Forms use `a` Alolan, `g` Galarian, `h` Hisuian, `p` Paldean. Currently 1,025 entries (to Pecharunt). It was made from PokéAPI and **there is no script in the repo to rebuild it**. To add new Pokémon, add entries at the end in the same format, and give new families a new family id.

### Battle League data

- The workflow runs at 17 minutes past every 6th hour (UTC), on every push to main, and on demand (GitHub > Actions > "Battle League data and site" > Run workflow).
- The script keeps the last good data if a source fails. The site still publishes, and the run is marked failed so GitHub emails Matt.
- Run it yourself: `node scripts/update-pvp-data.mjs`. For testing, set `PVP_NOW`, `PVP_EVENTS_URL` or `PVP_PVPOKE_URL`.
- If the calendar is missing a week that has already started, add it by hand (times in UTC):
  `node scripts/update-pvp-data.mjs --add-week 2026-11-24T21:00:00Z 2026-12-01T21:00:00Z "Master League and Great League"`
- Catch cups are ranked with the normal league list and limited by `age0-N` (days since the season began) plus `!mythical`.
- A cup PvPoke hasn't ranked gets a CP-limit-only search.

### Event searches page

- Matt wants this to run with no upkeep. **Never edit `guides/events.html` or `data/events.json` by hand**: change `scripts/update-events.mjs`.
- It covers Community Days, Spotlight Hours, weekly raid bosses, named raid days, Max Mondays and Gigantamax days, from the same calendar as Battle League. Other events don't list their Pokémon, so they're left out. `data/events.json` also has the raid line-ups, for the raid counters page only: see "Raid bosses" below.
- When several raid bosses share one slot (such as the Therian trio, Dec 2026), the calendar leaves its bosses list empty. `bossesFromShinies()` then uses its shiny list, but only if the names match the event's title.
- If it isn't certain which Pokémon or types are meant, it leaves that one out and adds a note to the run. Keep it that way: a wrong search is worse than none.
- Event times are local, with no time zone. The script keeps 14 hours of slack, and `guides/guides.js` hides finished events using the visitor's own clock.
- It emails (by failing the run) only after 3 days of trouble, then at most weekly. The Battle League script still emails straight away if the same calendar fails.
- Test it with `EVENTS_NOW`, `EVENTS_URL`, `RAID_SCHEDULE_URL`, `RAIDS_URL`, `GAMEMASTER_URL` and `EVENTS_OUT` (write somewhere else).

### Raid bosses

- What's on now comes from LeekDuck's own raid schedule: `leekduck.com/raids/manifest.json`, plus one small page for each line-up. Line-ups have start and end times in local time. `scripts/update-events.mjs` saves them as `lineups` in `data/events.json`, eight days ahead, and the page switches bosses by the visitor's own clock.
- `guides/raid-lineups.js` works out what's on now and which sizes are empty. The page and the script both use it, so change it there.
- **Don't go back to ScrapedDuck's raid list as the main source.** It copies one line-up at a time and swaps it late. In Dec 2026 the site showed holiday bosses in Melbourne for about 35 hours after that event ended, and had none of the three-star bosses LeekDuck listed for New Year's. It's now only a backup (`raids` in the data) for when the schedule can't be read.
- **Telling when LeekDuck is behind:** 1-star, 3-star, 5-star and Mega should each have a boss from 6 am to 10 pm. If one doesn't, the page says "not listed yet" and points to the type picker, and Matt gets one email after a day. It can't tell when one boss is missing but others of that size are listed.
- **Check LeekDuck's own page before saying it's missing something.** Its drop-down has every line-up. We got this wrong in Dec 2026 by only looking at copies. Other raid sites can mix old and new bosses, and GameInfo's and Snacknap's terms don't allow robots.
- ScrapedDuck has LeekDuck's permission to copy the site. We don't have our own yet, so read as little as possible, keep the credit, and stop if LeekDuck asks or blocks us. Never work around a block.

### Guide pages

- A new guide needs the same two theme lines at the top as the others (`themes.js`, then `themes.css`, before `guides.css`). It also needs adding to (as well as the `.pages` menu, if it's a major feature) `sitemap.xml`, the footer list in `index.html`, README.md, the "More guides" list on each guide, and the list in `scripts/update-events.mjs`.
- On every guide except raid counters (and the friends list searches on the search guide, which have no "Open in builder" because the builder only makes Pokémon searches), each search appears three times on its card: shown, in `data-copy`, and encoded in the "Open in builder" link. Change all three.
- `guides/raid-counters.html` has a type picker (`guides/raid-picker.js`). It takes this week's bosses from `data/events.json` (see "Raid bosses" above), and its type match-ups from `guides/type-chart.js`, which `scripts/update-events.mjs` also uses. Links like `raid-counters.html#fire,flying` or `#ice,steel,max,best,sturdy` fill it in.
- **Max Battle searches** (`maxSearch()` in `guides/type-chart.js`): the game can't search by Max move type, so Dynamax goes by fast move and Gigantamax goes by name. Matt tested this in the game in Dec 2026. The full list of other Dynamax bosses isn't in our source, so people pick the types and tick "Max Battle".
- **Trade list builder** (`guides/trade-builder.js` and `guides/trade-builder.css`, at the top of `guides/trading.html`). Uses names, but switches to the Pokédex number if a name would also match a different family (e.g. `mew` also finds Mewtwo) or has spaces or punctuation. `readPaste()` reads names, numbers, ranges and whole search strings (including the ones this builder makes), and must always say what it left out. Each Pokémon can be set to shiny only, which adds `&shiny` if the whole list is shiny. When Pokémon differ, each gets its own rule: `&!vulpix,alola` or `&!groudon,shiny` ("not a Groudon, or shiny"). **Never name a Pokémon a second time without the `!`** (the old `&shiny,flamigo` style): Matt found in the game that evolutions from "Show Evolutionary Line" then go missing (Dec 2026). He also confirmed that `vulpix&!vulpix,alola` keeps regular Ninetales out. The game has no word for the regular form, so "Regular" leaves the regional ones out: `arcanine&!hisui`, or `&!arcanine,!hisui` in a mixed list (both tested by Matt, with "Show Evolutionary Line" on and off). Old-style searches can still be pasted in. The less common options (`MORE`: costume, background, Gigantamax or Dynamax, XXL or XXS) sit behind a "More" button on each Pokémon to keep it simple, and work the same way. Shadow isn't an option because Shadow Pokémon can't be traded. "Only ones I can trade" adds `&!traded&!shadow`. Its `KNOWN` list of search words is copied from `GROUPS` in `search-words.js`, so add new words to both.
- **Search guide** (`guides/search-syntax.html`, with its own `.css` and `.js`): explains the symbols and lists every known term. Matt wants it as accurate as possible, so check a change against at least two sources or in the game, and update its "last checked" date. When adding a term to `GROUPS`, add it here too. The seven friends list searches were all tested by Matt in the game in Dec 2026. He also confirmed: `!4attack` doesn't work, `!@3move` finds a second charged move, `event`, `evolvemega` and `buddy` (no number) find nothing, `@counter` acts as `count` (`@1counter` is no better: about 800 of his 1,200), `@4` finds everything, `!mega1` leaves out Pokémon that can't Mega Evolve, `remotetrade` does nothing in the friends list, and `@fire` works the same with "Show Evolutionary Line" on or off (Bulbapedia says otherwise).
- `guides/trading.html` states the guaranteed lucky trade rules (catch year and limit). Since 29 December 2026 they are 2021 or earlier, and 55 trades. These have changed every New Year, so check them each December on pokemongo.com, along with "Lucky trade fodder" in the ready-made searches.
- **Battle League** (`guides/battle-league.html`, with its own `.css` and `.js`). Reads `data/pvp.json` when the page opens. Warns if the data is over 2 days old. "Add to my search" only shows if there's a search on the main page to add to.

## Traps and gotchas

1. **Bump the offline copy's version.** `sw.js` has `const CACHE = "pgs-vN"`. Phones keep `pokemon-data.js`, icons and the manifest from the offline copy until that changes. Add 1 to it in every change that touches `index.html`, `themes.css`, `themes.js`, `pokemon-data.js`, `search-words.js`, `qrcode.js`, `guides/guides.css`, `guides/guides.js`, `guides/type-chart.js`, `guides/raid-lineups.js`, `guides/raid-picker.js`, `guides/trade-builder.js`, `guides/trade-builder.css`, `guides/search-syntax.css`, `guides/search-syntax.js`, `guides/battle-league.css`, `guides/battle-league.js`, an icon or the manifest. If the page needs a new file to work offline, add it to `FILES`.
2. **A robot also saves to main.** The workflow commits `data/pvp.json`, `data/events.json` and `guides/events.html` whenever leagues, rankings or events change. Always start from the latest main, and fetch and rebase before pushing. Never edit `data/pvp.json` by hand: use `--add-week` or the script. The `checked` times in the repo's copy can look days old. That's normal, because the robot only commits when real data changes, while the published copy carries the fresh times.
3. **The workflow is the publisher.** GitHub Pages is set to publish from GitHub Actions, not from the branch. If the workflow breaks (even a typo in the `.yml`), the site stops updating. The 20-second pause before publishing is there for a known GitHub fault, so leave it in. If a run says "in progress deployment", check **Settings > Pages > Source** is set to GitHub Actions: if it's on "Deploy from a branch", the site publishes twice and the two clash. Everything except `.git`, `.github`, `scripts` and `_site` gets published, including these notes.
4. **iPhone zoom and sideways shift.** All text boxes must stay at 16px or larger (`input,textarea,select{font-size:16px!important}`), or Safari zooms in when they're tapped. Matt approved `maximum-scale=1` in the viewport tag in Nov 2026 after testing, but a later commit dropped it by accident. Check with Matt before changing the viewport tag. Don't remove the "snap back to the left edge" code (`focusout`).
5. **How the game reads a string.** `&` = AND, `,` = OR, `!` = NOT, and commas group before ampersands (`a&b,c&!d` = a AND (b OR c) AND NOT d). `build()` always puts plain must-haves first, then the any-of group, then any extra pasted OR groups, then excludes. Names match from the start (`mew` finds Mewtwo). Search words are English only.
6. **Pushing from Claude's workspace.** Clone shallow (`--depth 1`) and push with `git -c push.negotiate=true push -u origin <branch>`. If a push is refused as too large, fetch main with a depth and rebase onto it.
7. **You can't see the live site.** Requests from Claude's workspace to github.io are usually blocked. To check the page, load `index.html` in a headless browser (e.g. jsdom) with `themes.css`, `themes.js`, `pokemon-data.js` and `search-words.js` inlined, and leave the final check to Matt on his phone.
8. **Keep the Google tag.** The `google-site-verification` line near the top of `index.html` proves to Google Search Console that Matt owns the site. Removing it cuts off his Google search stats.
