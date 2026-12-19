# Slayers 2 Loadout Optimizer

A web tool for **Slayers 2** that picks the best gear, weapon, titles and runes for the stat you care about, using the game's own item data and formulas. Tell it what to maximize, tell it what you own, and it builds a loadout and shows the same stat totals the game shows.

It is a plain static site: no build step, no framework, no server. Everything you enter is stored in your own browser.

> Unofficial fan project. It is not affiliated with or endorsed by the developers of Slayers 2 or by Roblox.

## What it does

The site has three pages.

**Optimizer**
- Choose what to maximize (average damage, M1 damage, crit hit damage, a single stat, and more) plus an optional secondary goal that breaks ties.
- Press **Generate build** to search for the best set. It covers gear slots, the weapon, three boost titles and three runes.
- Set minimums ("Set minimum") so the build must reach a stat floor, such as a Block Points target.
- Rules in Settings: only items you own, only unlocked titles, include runes, include the lantern, and let the tool pick the weapon for you.
- A **Stat totals** panel mirrors the game's stat screen. Click a stat to see where each part of its number comes from.
- Save results as **Loadouts**, and keep separate **Profiles** (for example, one per character). Each loadout remembers its own optimization goal.
- Exclude individual items from the search with the switch on each card.

**My items**
- Mark which items, titles and runes you own, and set the tier and refine level of each item.
- Items you don't own are read at their best (tier 3, +10) so you can see what they would add.
- Runes are entered by hand with their rolled stats, since each rune rolls its own.

**Character**
- Skill tree points for the Stats tree.
- Race progression, clan, and weapon mastery levels, all of which feed into your stat totals.

Your data can be moved between browsers with **Settings → Backup and restore** (Export / Import data as JSON).

## Running it

You need nothing installed. Either open `index.html` in a browser, or serve the folder so the service worker works (it provides offline use):

```bash
python -m http.server 8000
# then open http://localhost:8000
```

Hosting works on any static host, such as GitHub Pages. There is nothing to build.

## How the numbers work

The calculations follow the game's data, and the main formulas are written down in `app.js` so they can be checked:

- **M1 damage** = (3 × weapon mastery multiplier + Additional Damage) × (1 + Additional Damage Factor) × 1.12. The 1.12 is a constant fitted to in-game readings rather than one found in the game's data.
- **Crit damage** = M1 damage × (1 + 0.5 + Crit Damage Factor), where 0.5 is the game's crit bonus.
- **Weapon mastery multiplier** = 1 + level × 1.35 / 150, with levels up to 400.
- **Armor** (the game merged Damage Reduction and Damage Reduction Factor into it) = Damage Reduction Factor × 200 + Damage Reduction × 8, and damage taken is multiplied by 1 − Armor / (Armor + 120). The data files keep the two old stats; `app.js` folds them into Armor on load. **Movement Speed Factor** above 0.25 counts at 40%.
- **Tier and refine**: tiers 1 to 3 multiply an item's stats by 1, 1.15 and 1.3. Refine levels +0 to +10 apply a per-stat multiplier on refinable items.
- **Conditional skills** (Keen Focus, Onslaught, Sunder, Overwhelm, Last Stand, Answer the Blow): the game gives these no stat numbers, so `COND` in `app.js` lists what each adds while its condition holds. With **Settings → Conditional Calculation** on (the default), a skill that is On on the Skill Tree page counts as if its condition were met, and shows as its own "Conditional skills" row when you click a stat. Turn the setting off to use only the numbers the game's stat screen shows, or turn a single skill Off to leave just that one out. The damage ones are added into Additional Damage Factor, which is an assumption; the game may multiply them separately.
- **Display rounding**: the Stat totals panel floors Max Health and Max Stamina and rounds Block Points to match the game's panel. The optimizer search itself keeps the exact values.

Small differences from the game, usually under 0.1 on a damage number, can come from rounding or from rune values typed with fewer decimals than the game stores.

## Project layout

| File | What it holds |
|---|---|
| `index.html` | Page structure and dialogs |
| `app.js` | The app: optimizer search, stat math, all pages, saving and loading |
| `data.js` | Item, title, stat and rune data extracted from the game (`DATA`) |
| `tree.js` | Skill tree, race progression, mastery rules and clans (`TREE`, `PROG`, `MASTERY`, `CLANS`) |
| `style.css`, `ui.css` | Styling |
| `sw.js` | Service worker: icons are cached, everything else is network-first so updates show on the next load |
| `icons/` | Item, stat, rune and skill icons as `<asset id>.webp` |
| `tools/download_icons.py` | Downloads every icon listed in `data.js` and `tree.js` into `icons/` |
| `logo.svg`, `bg.svg` | Branding and background |

## Updating the data

When the game updates, `data.js` and `tree.js` are the files to regenerate. Both start with a header comment describing exactly which parts of the game's data they come from and what each field means.

To fetch icons for new items afterwards:

```bash
pip install pillow
python tools/download_icons.py
```

The script skips icons you already have, so it is safe to rerun. If you replace an icon's picture under the same id, bump the cache name `C` in `sw.js` so browsers refetch it.

## Saved data

Everything is kept in your browser's local storage, under keys that start with `ouwland-`. That covers owned items, tier and refine levels, titles, runes, skill tree points, progression, clan, mastery, loadouts and profiles. Clearing site data removes it, so use the JSON export first if you want a backup.
