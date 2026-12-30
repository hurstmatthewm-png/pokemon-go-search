# Pokémon GO Search Builder

**▶ Use it here: https://hurstmatthewm-png.github.io/pokemon-go-search/**

Build Pokémon GO search strings by tapping instead of typing. Pick what you want to include, allow or exclude (IVs, types, shiny, legendary, CP and HP ranges, tags, moves and more), then copy the result and paste it into the search bar in the game.

![Preview](og-image.png)

## Features

- Tap-to-build: green = must have, blue = any of, red = exclude
- Undo if you tap Clear all by mistake
- Raid and Max Battle counters: pick one of this week's bosses, or any types, and get a search for what beats it
- Raid helpers: find Pokémon that are strong against, or weak to, any type
- Add a Pokémon by name, with suggestions as you type and help with spelling
- Number ranges for CP, HP, distance, age and Pokédex number
- Custom tags and move names
- One-tap copy
- Ready-made searches: transfer junk, duplicates, hundos, nundos, Great/Ultra League candidates, lucky trade fodder and more
- Save your own searches with a name (stored on your device, no account)
- Stack searches: turn on “Add to my search” at the top, and ready-made searches, saved searches, “Open in builder” and Paste add to what's already in the builder instead of replacing it (e.g. a Battle League ranking plus the Great League IV shape)
- Links at the top to each page: raid counters, trade list builder, Battle League, this week’s events and how search works
- Picks up where you left off
- Share a search with a friend: Share link opens your phone's usual share options (Messages, AirDrop and so on), and QR shows a code to scan. The link opens the search in the builder, ready to copy or change
- Tell a friend about the site
- Paste in any search string to edit it
- Send feedback: a short form with no login, with your current search filled in
- [Trade list builder](https://hurstmatthewm-png.github.io/pokemon-go-search/guides/trading.html), on its own page: pick shinies, regular or regional forms (e.g. Hisuian Voltorb but not Kanto Voltorb, or the other way round), costumes, backgrounds, Gigantamax, Dynamax and size, or only Pokémon you can still trade, with name suggestions, Pokédex numbers, pasted search strings, spell-checking and shareable lists
- [Battle League: what's on now](https://hurstmatthewm-png.github.io/pokemon-go-search/guides/battle-league.html), on its own page: a ready-made search for each GO Battle League league and cup that's currently live. By default it finds everything that can enter (the CP limit plus the cup's allowed types and banned Pokémon), so you can just tap Copy. Switch to “PvPoke ranked” to use PvPoke's rankings instead: type any rank range (e.g. 1 to 100), or leave it blank for every ranked Pokémon. Updates itself every few hours
- Light, dark or automatic appearance: pick one near the bottom of any page. Automatic follows your phone
- Works offline once you've opened it
- Works on any phone; add it to your home screen to use it like an app
- Free, no sign-up, no cookies

## Guides

- [How search works, every search term, and friends list searches](https://hurstmatthewm-png.github.io/pokemon-go-search/guides/search-syntax.html)
- [This week’s event searches](https://hurstmatthewm-png.github.io/pokemon-go-search/guides/events.html) (updates by itself)
- [Transfer junk safely](https://hurstmatthewm-png.github.io/pokemon-go-search/guides/transfer-junk.html)
- [Great and Ultra League IVs](https://hurstmatthewm-png.github.io/pokemon-go-search/guides/great-ultra-league-ivs.html)
- [Hundos and nundos](https://hurstmatthewm-png.github.io/pokemon-go-search/guides/hundos-nundos.html)
- [Raid counters by type](https://hurstmatthewm-png.github.io/pokemon-go-search/guides/raid-counters.html)
- [Trade list builder and trading searches](https://hurstmatthewm-png.github.io/pokemon-go-search/guides/trading.html)

## How search strings work

In Pokémon GO, `&` means AND, `,` means OR and `!` means NOT. Commas group before ampersands, so `a&b,c&!d` reads as "a AND (b OR c) AND NOT d".

## Support

If it saves you time, you can [buy me a coffee](https://buymeacoffee.com/muttchew) ☕

Pokémon names and regional form data from [PokéAPI](https://github.com/PokeAPI/pokeapi) (BSD-3-Clause).

Raid bosses from [LeekDuck](https://leekduck.com/raid-bosses/). Battle League and event dates from [LeekDuck](https://leekduck.com/events/) via [ScrapedDuck](https://github.com/bigfoott/ScrapedDuck). PvP rankings from [PvPoke](https://github.com/pvpoke/pvpoke) (MIT licence).

QR codes drawn with [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT licence).

## How the Battle League page and event searches stay up to date

A GitHub Actions workflow (`.github/workflows/pvp-data.yml`) runs every 6 hours. It runs `scripts/update-pvp-data.mjs`, which reads the league calendar, PvPoke's rankings and each cup's entry rules, and saves them to `data/pvp.json`, then publishes the site. If a source is down or sends something odd, the last good data is kept, the site still publishes, and the run is marked as failed so GitHub sends an email. The site warns visitors if the data is more than 2 days old.

The same workflow runs `scripts/update-events.mjs`, which makes the event searches page (`guides/events.html`) from the same calendar. If the calendar is down, the last good events are kept and finished ones still disappear.

---

Fan-made tool. Not affiliated with or endorsed by Niantic, Nintendo or The Pokémon Company.
