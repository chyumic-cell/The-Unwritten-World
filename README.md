# Blood & Border

A single-player grand-strategy game that runs in a web browser, on a computer or a phone. You begin as the ruler of one
town in a world with no countries and no history, and everything that follows is made by you and the other rulers.

**To put it on itch.io:** press the green **Code** button, then **Download ZIP**, and upload that file as it is.

There is nothing to install and no account. The game runs entirely in your browser, and saves stay on your own device.

## How to play

1. Tap a town, then the gold **Rule this town** button.
2. Choose how your people are led: an elected council, a family, or a chief.
3. Press play. The box at the top suggests what to do next, and the game pauses whenever you have a decision to make.

| I want to… | Where |
|---|---|
| Marry, or marry off my children | **Government & policies → Family → Find a spouse** (everyone must be 18) |
| See people in other places | Tap a place, then **People**, or **Government & policies → People** |
| Know who rules after me | **You → Succession** |
| Move my capital | **Government & policies → Government → Your capital**, or tap a place, then **Move my capital here** |
| Divide my land into regions, provinces and states | **Government & policies → Government** |
| Deal with another ruler | Tap their land, or **Government & policies → Diplomacy** |
| Set taxes and services, see where the coin goes | **Government & policies → Treasury** |
| See what a country wants, and whether it is with you or against you | **Government & policies → Diplomacy** |
| Raise soldiers or make peace | **Government & policies → Military** |
| Change how the map looks | **Map settings** on a phone, the bottom bar on a computer |

On a phone: drag to move, pinch to zoom. On a computer: drag, mouse wheel, Space to pause, 1–5 for speed.

## What is in it

- Worlds of 100 to 1,000 districts, many kinds of planet, three ages of the land, four map styles.
- Families with parents, siblings and cousins from the first day, and claims to thrones by blood.
- Ministries, up to ten levels of government, unrest, plots, colonies, trade goods, faiths, war and negotiated peace.
- Winning means holding the whole world. It is meant to be hard, and force alone is meant to be the worst way to try.

## Run it yourself

Needs Node.js 24 or later. There are no packages to install.

```
npm run build
npm start
```

Then open http://127.0.0.1:4173.

`npm test` runs the checks. The source is in `src/`; `npm run build` turns it into `game/`, which is what the page loads, and the rules are written down in `SIMULATION_RULES.md`.

The menu picture is an image file; the map, the towns and the faces are drawn by the game's own code. This is a work in progress.
