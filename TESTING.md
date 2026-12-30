# Testing the site

Two parts:

1. **Must-match searches.** Exact strings the site has to keep producing. Claude checks these before every pull request by loading `index.html` in a headless browser. Anyone can also check them by hand.
2. **Phone checklist.** About 10 minutes on an iPhone in Safari, done by Matt after a change goes live.

If a change is meant to alter one of the results below, update this file in the same pull request and say why.

Last checked against the site: 22 Dec 2026 (all matched).

## 1. Must-match searches

### Tapping terms

| Do this | Search box must show |
|---|---|
| Must have: `4*`. Any of: `shiny`, `lucky`. Exclude: `traded` | `4*&shiny,lucky&!traded` |
| …same, and the line under it reads | `4 terms · Finds: 4★ 100%, (shiny or lucky), not traded` |
| …then tap `traded` again while in Exclude mode | `4*&shiny,lucky` |

Undo: with `4*&shiny,lucky&!traded` built, tap Clear all. The box empties and the button says "Undo". Wait a second and tap it: the same search comes back. Clear again and tap any term: the button goes back to "Clear all".

| Tap in Must have mode | Line under the box reads |
|---|---|
| `>dragon` | `Finds: strong against Dragon` |
| `<fire` | `Finds: weak to Fire` |
| `count2-` | `Finds: you have 2 or more` |
| `candykm20` | `Finds: 20 km per buddy candy` |

### Pokémon name box

From a cleared builder each time, in Must have mode:

| Type and Add | Search box must show |
|---|---|
| `Pikachu` | `pikachu` |
| `mew` | `151`, and the line under it reads "Mew (#151)" |
| `mr mime` | `122` |
| `25` | `pikachu` |
| `pikachoo` | nothing yet: it asks "Did you mean" and offers Pikachu |
| `pikachu`, then `eevee` | `pikachu&eevee`, with a tip to use "Any of" |
| `pikachu, eevee` | nothing: it points to the trade list builder |

### Number ranges, tag and move name

Add CP 1400 to 1500, HP max 100, XL candy min 296, Pokédex 1 to 151, Age 7 to 7, Tag `#PvP` and Move `@Hydro Pump`, in that order. The search box must show:

`cp1400-1500&hp-100&countcandyxl296-&1-151&age7&#pvp&@hydro pump`

### Paste to edit

| Paste | Search box must show |
|---|---|
| `4*&shiny,lucky&!traded` | `4*&shiny,lucky&!traded` |
| `shiny,lucky&0*,1*&!favorite` | `shiny,lucky&0*,1*&!favorite` (second OR group kept whole) |
| `!shiny,lucky&4*` | `4*&!shiny,lucky` (same meaning, reordered) |
| `4*,shiny&shiny` | `shiny&4*,shiny` (the group is kept whole) |
| `shiny&!shiny` | `shiny&!shiny` (finds nothing in the game, which is what it says) |
| `  4* & shiny , lucky  ` (extra spaces) | `4*&shiny,lucky` |

| `shiny;lucky\|fire` | `fire&shiny,lucky` (the game takes `;` as a comma and a bar as `&`) |
| `!4attack` | `0-3attack`, with the `4attack` button red |
| `!2hp&shiny` | `shiny&0-1hp,3-4hp`, with the `2hp` button red |
| `buddy` | `buddy1-` |

### Tips

Paste each one. A blue tip must show under "Finds:". None shows for `4*&shiny,lucky&!traded`.

| Paste | Tip is about |
|---|---|
| `event` | using `costume` |
| `@counter` | using `@1fighting` |
| `(shiny,lucky)&fire` | brackets |
| `!shiny,!lucky` | using `!shiny&!lucky` |
| `!mega1` | hiding Pokémon that can't Mega Evolve |
| `mew` | also finding Mewtwo |
| `mr mime` | punctuation |
| `!4attack` | asking for the other bars |

### Ready-made searches

Tap each of the 14 from a cleared builder. Each must show exactly the string printed on its button.

### Add to my search (stacking)

Paste `4*`, turn on "Add to my search", then tap "Shinies to trade". Must show:

`4*&shiny&!traded&!shadow&!favorite&!legendary&!mythical`

Then Clear all, turn the switch off, paste `4*,shiny`, turn it on and tap "Shinies to trade" again. Must show:

`shiny&4*,shiny&!traded&!shadow&!favorite&!legendary&!mythical`

### Trade list builder (`guides/trading.html`)

| Type and Add | Trade list search must show |
|---|---|
| `hisuian voltorb, alolan vulpix, flamigo` | `voltorb,vulpix,flamigo&!voltorb,hisui&!vulpix,alola` |
| `alolan vulpix, alolan sandshrew` | `vulpix,sandshrew&alola` |
| `mew` | `151` (the name would also find Mewtwo) |
| `mr. mime` | `122` (name has punctuation) |
| `pikachu` | `pikachu` |
| `galarian ponyta, ponyta` | `ponyta`, with Ponyta set to "Any form" and a note saying so (same if added the other way round) |
| `151, #122, 25` | `151,122,pikachu` |
| `1-9` | the first nine Pokémon |
| `voltorb,vulpix,flamigo&!voltorb,hisui&!vulpix,alola` | exactly the same search |
| `voltorb,vulpix,flamigo&alola,hisui,flamigo` (old style) | `voltorb,vulpix,flamigo&!voltorb,hisui&!vulpix,alola` |
| `voltorb,!25&shiny` | `voltorb&shiny`, with "Left out: !25." |
| `shiny groudon, shiny alolan vulpix, flamigo` | `groudon,vulpix,flamigo&!vulpix,alola&!groudon,shiny&!vulpix,shiny` |
| `groudon,vulpix,flamigo&!vulpix,alola&!groudon,shiny&!vulpix,shiny` | exactly the same search |
| `groudon, lugia`, then tap "All shiny" | `groudon,lugia&shiny` |
| `shiny groudon, groudon` | `groudon`, with a note saying it's set to shiny or not |
| `regular arcanine` | `arcanine&!hisui` |
| `regular arcanine, snorlax` | `arcanine,snorlax&!arcanine,!hisui` |
| `arcanine,snorlax&!arcanine,!hisui` | exactly the same search, with Regular picked for Arcanine |
| `regular meowth` | `meowth&!alola&!galar` |
| `regular arcanine, hisuian arcanine` | `arcanine` (every form is the same as "Any form") |
| `costume pikachu, snorlax` | `pikachu,snorlax&!pikachu,costume` |
| `gmax gengar, dynamax gengar` | `gengar&gigantamax,dynamax` |
| `shiny costume pikachu, xxl snorlax` | `pikachu,snorlax&!pikachu,shiny&!pikachu,costume&!snorlax,xxl` |
| `pikachu,snorlax&!pikachu,costume&!traded&!shadow` | exactly the same search, with "Only ones I can trade" on |
| `shiny porygon2, porygon` | `porygon2,porygon&!porygon2,shiny` |
| `1500` | nothing, with a message that the list goes up to 1025 |

### Share link

After building `4*&shiny,lucky&!traded`, the web address must end in `#s=4*%26shiny%2Clucky%26!traded`. Opening that link in a new tab must load the same search.

Share link shares the search as text, plus that link. Where the browser can't share, it copies the link instead.

### QR code

- QR opens a panel with only a code and a close button.
- Scanning the QR code gives a link that shows the same search. Check `4*` on its own too: the `*` must not go missing.
- A search too long to scan well (such as `1,2,3` and so on up to 400) shows no code and says to use Share link instead.

### Themes

- `node scripts/check-themes.mjs` must end with "All good."
- With nothing chosen, every page follows the phone's light or dark setting, and changes with it while open.
- Tap Dark on a phone set to light, then open each page: all nine are dark, with no flash of light first. Light on a phone set to dark works the same way.
- Tap Automatic: `pgs-theme` is removed from the phone's storage.
- An unknown saved theme (such as `"ocean"`) counts as Automatic.

### Battle League data script

These come from `scripts/update-pvp-data.mjs` (run with Node):

| League name from the calendar | Must be read as |
|---|---|
| `Great League: Mega Edition, Ultra League: Mega Edition, and Master League \| Daydream Destinations` | three leagues: Great League: Mega Edition, Ultra League: Mega Edition, Master League |
| `Great League` | 1,500 CP, no Megas, list `all-1500` |
| `Ultra League: Mega Edition` | 2,500 CP, Megas, list `mega-2500` |
| `Mega Catch Cup: Great League Edition` | catch cup, 1,500 CP, Megas, list `mega-1500` |
| `Some Unknown Cup` | 1,500 CP marked as a guess, no ranking list (CP limit only) |

## 2. Phone checklist (iPhone, Safari)

Wait a couple of minutes after the change is merged, then close and reopen the tab.

**Layout**
- [ ] Tap into the CP min box and type a number. The page doesn't zoom in, and doesn't stay shifted sideways after you leave the box.
- [ ] Scroll down. The title scrolls away, and the search box and buttons stay pinned at the top.
- [ ] Turn the phone sideways and back. Nothing is cut off.

**Builder**
- [ ] Build `4*&shiny,lucky&!traded` by tapping (see above). Copy, then paste it into the game's search. It finds what you'd expect.
- [ ] Clear all empties the search and turns into Undo. Undo brings it back. Filter the list with "fire": only matching terms show.
- [ ] Add a CP range and a tag. They appear under "Your added terms". ✕ removes one, and Clear all (tap twice) removes all.

**Ready-made, saved, paste, share**
- [ ] Ready-made searches is closed when the page opens. Open it, and tap two of them.
- [ ] Save a search with a name, reload the page, and it's still in "Your saved searches". Delete it (tap ✕ twice).
- [ ] Reload the page: your last search comes back.
- [ ] Clear all, Share link, QR and Add to my search all fit on one row.
- [ ] Share link opens the usual share sheet straight away. The link opens the same search.
- [ ] Paste a string and tap Load: terms light up.
- [ ] Turn on "Add to my search", then tap a ready-made search: it adds to the search instead of replacing it.

**Sharing**
- [ ] Copy a search: a "Tell a friend" bar appears at the bottom, and goes away after about 10 seconds.
- [ ] Copy another in the same visit: the bar doesn't come back.
- [ ] Reload, copy again, and tap ✕ on the bar. Reload and copy once more: it stays away for good.
- [ ] Share link, Share list, and Share on the raid counters page, sent by iMessage: one message with only the search, and a separate link. Copy the first message and paste it into the game: it works as is.
- [ ] Pick only `4*`, tap QR, and scan the code with another phone's camera: the builder opens with `4*` filled in. Try a long one too, such as Transfer junk.
- [ ] Close the panel with ✕, and by tapping outside it.
- [ ] Share link, then AirDrop, to another iPhone: after Accept, the search opens in the builder.
- [ ] Tap Share link, then QR, with nothing picked: Share link says "Pick some terms first".
- [ ] Open the shared raid link: the same types and tick boxes are filled in.

**Appearance** (near the bottom of every page)
- [ ] Automatic is picked to start with, and the site matches the phone.
- [ ] Tap Dark, then Light: the page changes straight away. Tap into a box, and open the QR panel: both match.
- [ ] Pick the opposite of your phone's setting, then open a few other pages: they all match. Close the tab and come back: it's remembered.
- [ ] Tap Automatic, then change the phone between light and dark: the site follows.
- [ ] Do the same from the home screen icon. It remembers its own choice, separate from Safari.

**Trade list** (its own page: `guides/trading.html`)
- [ ] "Trade list builder" at the top of the main page opens it.
- [ ] A trade list made before the move is still there.
- [ ] An old link (the main page address with `#t=voltorb~hisui,vulpix~alola` on the end) opens the trade page with that list.
- [ ] Open a shared list, add a Pokémon, then refresh: the added one is still there.
- [ ] With a search already in the main builder, "Add to my search" on the trade page joins the two. "Open in builder" replaces it.
- [ ] Type "voltor": suggestions appear. Pick Voltorb, then tap Hisuian.
- [ ] Tap ✨ Shiny on one Pokémon, copy, and paste it into the game: that one only shows shinies, the rest show both.
- [ ] Make a list with one form picked and Pikachu on "any", paste it into the game and tick "Show Evolutionary Line": Pichu and Raichu show too.
- [ ] Add Arcanine and Snorlax, then tap Regular on Arcanine. In the game, no Hisuian Arcanine shows, and every Snorlax does.
- [ ] Tap More on Pikachu, then Costume. Tap Less: Costume still shows. Paste the search into the game: only costumed Pikachu show.
- [ ] Turn on "Only ones I can trade": the search ends in `&!traded&!shadow`.
- [ ] Tap "All shiny", then add another Pokémon: it's shiny too. Turn one off: "All shiny" goes off and the others stay shiny.
- [ ] Paste a list from Notes with one Pokémon per line: each one is added.
- [ ] Type a misspelling (e.g. "pikachoo"): it offers "Pikachu".
- [ ] Share list opens the share sheet. The link opens the same list.

**Battle League** (its own page: `guides/battle-league.html`)
- [ ] "Battle League" at the top of the main page opens it. An old link (the main page address with `#pvp-sec` on the end) does too.
- [ ] Each live league shows with its end time, rules and a search. There's no "out of date" warning.
- [ ] Type a rank range (e.g. 1 to 20): the search shortens. Copy, then paste it into the game.
- [ ] "Open in builder" loads it on the main page. With a search already there, "Add to my search" joins the two.

**Home screen and offline**
- [ ] Open the site from the home screen icon: it opens full screen, without Safari's bars.
- [ ] Turn on flight mode and reopen it from the home screen: it still loads and builds searches.

**This week's events**
- [ ] "This week's events" at the top of the main page opens it. Anything on right now says "On now".
- [ ] No finished events are showing (Community Days and Spotlight Hours stay for a day afterwards, marked "Just finished").
- [ ] Copy a raid search into the game: it finds Pokémon with the right move types.

**Raid counters page**
- [ ] Tap Fire and Flying. It says "Doubly weak to Rock. Also weak to Water and Electric.", and the search starts `@1water,@1electric,@1rock&`.
- [ ] Tick "Best moves only": the search becomes `@1rock&@2rock,@3rock`. Tick the second box too: `&!<fire&!<flying` is added.
- [ ] Tap Electric and Flying: Ground isn't included.
- [ ] "1 and 3-star" and "5-star and Mega" match what's in raids in the game. A size with no bosses says "not listed yet" instead.
- [ ] After raids change over (usually 6 am, or 8 pm when an event ends), the old bosses are gone.
- [ ] Tap one of this week's bosses: its types fill in. Try each tab.
- [ ] Tap a Dynamax boss: "Max Battle" is ticked. Tap a raid boss: it's unticked.
- [ ] Tap Ice and Steel with "Max Battle" ticked and "Best moves only" unticked: `maxmove1-&dynamax,charizard,cinderace,centiskorch,machamp,sandaconda&@1fire,@1fighting,@1ground,gigantamax`.

**Guides**
- [ ] Each of the guides opens from the bottom of the page.
- [ ] On a guide, Copy says "Copied!", and "Open in builder" loads the same search.
- [ ] From the home screen icon, the link at the top of a guide takes you back to the builder.

**Search guide** (`guides/search-syntax.html`)
- [ ] "How search works" at the top of the main page opens it.
- [ ] Tap a term in the glossary: it says "Copied!" and pastes into the game.
- [ ] "Friends list and Pokédex" near the top jumps to the friends list searches. Copy one and paste it into your friends list.
- [ ] Tap Share on one and send it: the message is only the search, with no link or extra words.
- [ ] Type "candy" in the glossary's box: only matching terms show. Clear it and they all come back.

**Other**
- [ ] The five page links at the top of the main page each open the right page.
- [ ] The two Jump to buttons scroll to their sections.
- [ ] The Buy me a coffee button opens the coffee page.
- [ ] Build a search, then tap "Send feedback or an idea" at the bottom: the form opens without asking you to sign in, and your search is already in the search string box.
- [ ] A day later, GoatCounter shows events for anything new you added.

## After the automatic data job changes

If `scripts/update-pvp-data.mjs` or the workflow changed:
- [ ] GitHub > Actions > "Battle League data and site" > Run workflow. The run goes green.
- [ ] The run's log lists the live leagues and ranking lists.
- [ ] The Battle League page says "Checked less than an hour ago".
