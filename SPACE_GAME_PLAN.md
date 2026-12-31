# Space RTS plan (working title *The Fracture: Deep Border*)

A new real-time strategy game built from the code of **[chyumic-cell/the-fracture](https://github.com/chyumic-cell/the-fracture)**. Same bones as The Fracture (workers, base-building, production, research, unit counters, AI opponents, pause menu, saves), but in a **3D volume of space**: units move up and down as well as sideways, **asteroids are the terrain and the obstacles**, **space stations replace buildings**, and there are **five civilizations** that play differently.

> **Correction:** an earlier version of this file was written against the *Blood & Border* repo (a grand-strategy game) because I hadn't found `the-fracture`. That was the wrong game and the plan didn't fit. This version replaces it and is based on the code in `the-fracture`.
>
> **What this plan rests on:** I read the README, `AGENTS.md`, the civilization docs, `data.js`, `civilizations.js`, `civ-mechanics.js`, `sprite-mesh.js`, `art.js`, `terrain.js`, `simulation.js`, `march.js`, `air-flight.js` and the start of several civilization modules. The rest I judged from file names and sizes. Phase 0 includes a full audit before anything is deleted.

---

## 1. The idea

You start with a command station, a handful of miner drones and a patch of rock. You mine asteroids, build stations, research, build a fleet and destroy the other players' headquarters, as in The Fracture. The difference is the space: enemies can come from above, below or around an asteroid, rock blocks movement and sight, and a station can sit on a rock or float in the void.

---

## 2. What The Fracture gives us, and what it doesn't

**What I found:** a dependency-free browser RTS (plain scripts, no build step, plays from `file://`, tests with `node tests/*.cjs`). Twelve civilizations, a four-resource economy (Ore, Oil, Aetherite, Rift Crystals), tech trees, building add-ons, 10 AI difficulty levels, a 35-mission campaign, about 9,600 recorded voice lines. About 3.9 MB of source, and 239 test files.

| Part | What it is | For the space game |
|---|---|---|
| `simulation.js`, `data.js`, `combat.js`, `projectiles.js` | The RTS engine: tile map, entities with `x,y`, orders, production, research, combat | **Keep, but make 3D.** This is the main engineering job (section 4). |
| `civ-mechanics.js` + `src/civs/*.js` | A rules engine where each civilization registers its own mechanics (add-ons, siege mode, brood, relay extraction, cloak...) | **Keep as is.** It's exactly the structure five different civilizations need. |
| `ai*.js` (about 10 files) | Scouting, economy, expansion, combat, logistics, difficulty levels | **Keep and adapt** to 3D positions. Re-calibrate afterwards (the old ladder results won't apply). |
| `sprite-mesh.js` | A software rasterizer that draws authored geometry (`box`, `cylinder`, `loft`, `wedge`, `orb`, `rings`...) with a material table (`metal`, `glass`, `glow`, `bio`, `chitin`...), baked self-shadow and team-colour painting | **The model-building toolkit stays.** How it's displayed changes (section 4.4). |
| `art-review.html`, async/worker art pipeline, scaffold construction stages | Inspector for every model, background drawing of sprites, build-progress scaffolds | **Keep.** Re-use the inspector for ships and stations. |
| `help.js`, `main-menu.js`, `roster-ui.js`, `audio.js`, `save-codec.js` | UI, help text, audio, saves | **Keep and re-skin.** Bump the save version. |
| `terrain.js`, `map-layouts.js`, `environments.js`, all unit/building art (about 20 `*-art.js` files) | Ground, water, cliffs, trees; humanoid and vehicle art | **Replace.** Space has none of it. |
| Naval, air-versus-ground, cliffs, water (around 190 lines mention water, 140 naval, 190 air) | Domain rules | **Simplify.** In space every unit flies. The counters become fighter versus capital ship. |
| Campaign (`campaign-*.js`, 35 missions), `voice-bank.js` and `voice-packs.js` (about 1.5 MB of code plus about 400 MB of audio), `legacy/`, `dist/`, the 12 reference sheets | The story and its recordings | **Keep the machinery, write new content.** The scene director, scene UI, cast system, objective rules, choice tracking and journal are reusable. The 35 missions and their dialogue are about the ground war, so the space game gets its own campaign (Phase 8). The voice system carries over, but the recordings are redone for new units (Phase 9). Voices ship as a separate download so the repo and itch.io file limits stay manageable. |
| 239 test files and about 100 calibration reports in `docs/` | Regression suites and AI ladder results | **Triage in Phase 0.** Keep the engine tests, port the ones that still make sense, drop the ladder results. |

**Where to put it:** a **new repo** (a copy with fresh history, without the audio, campaign and reports). That keeps The Fracture shippable. `AGENTS.md` says the project must stay dependency-free and offline-capable, and I'd keep that rule.

---

## 3. The five civilizations

Each civilization is built from the existing mechanics engine, starting from the closest Fracture civilization's *mechanics* (not its art, which is all ground-based). **Closest match** below is my judgment from names and the docs I read, to be confirmed in the audit. Names are placeholders. Each differs in how it relates to the 3D map, because that is what makes the map matter.

| | **Meridian Compact** | **The Lattice** | **The Seedfold** | **The Tidewrights** | **The Cometborn** |
|---|---|---|---|---|---|
| **Who** | Humans | Machine collective | **Void-born aliens: live in vacuum unaided, no ships** | Aliens with **gravity and field technology** | Aliens on **mobile ice-ark bases** |
| **Closest match** | Humans (add-ons, siege mode, field repair, recon sweep) | Machines (energy shields, powered production, autonomous extraction, salvage, recall, overclock) | Insects / Symbiotes (brood, castes, biomass) | Elder races / Wizards (Aetherite-driven abilities) | None really. Mobile bases are new |
| **Builds** | Modules shipped in and bolted on. Production stations take **add-ons** | **Replicates:** new nodes grow from existing ones and need a power link | **Grows** outposts from seeds. Slow, can't be rushed, self-repairing | **Shapes:** stations have no hull, they are held in place by a gravity well anchored to a heavy rock | **Bases fly.** Every station can lift off and move to a new site |
| **Moves** | Ordinary thrusters. Fast on the main plane, slower climbing | Medium speed. **Relay beams** link nodes, and asteroids block the line of sight | **Swims freely** in any direction, hides **inside** asteroids (stealth and healing) | **Slingshots:** boosts around heavy bodies, and a gravity well can pull units | Slow and heavy |
| **Economy** | Miner drones carry loads to a depot. Strong trade | **No workers:** autonomous extraction. The more links, the faster | Brood workers. Uses a **biomass** counter, as the Symbiotes do | Miners with **gravity collectors** that pull rock toward them | **Comet-harvesters and salvage:** gets resources from wrecks and ice |
| **Signature units** | Artillery with *Siege Mode*; Commando with *Cloak*; Medic with *Stim Field* | Drone swarms; Recall; Overclock; Fortress Mode | Hatched broods (one order, many bodies, each fragile); burrowers | Gravity-well caster; **asteroid thrower** (turns obstacles into weapons) | Boarding craft; ark-guns; wreck-salvagers |
| **Weakness** | Slow to react, needs add-ons | Break the beams and nodes go dormant | Wide voids stop it. Slow growth | Needs heavy rock to anchor. Fixed stations | Moving bases are vulnerable during transit |
| **Look** | Angular, cream and orange, spinning rings | Crystalline, silver, cyan glow | Curved, translucent, amber and green | Floating arcs and rings, no hull, violet and gold | Rough ice and stone, lamp-lit, patched |

**The full unit, station, satellite and technology trees for each civilization are in [SPACE_CIV_REPORT.md](SPACE_CIV_REPORT.md).** They share nothing a player touches, and a 20-type counter system, with two types per unit, guarantees every unit has an answer.

**Why these five work together:** one asteroid field is a wall to the Lattice's beams, a hiding place for the Seedfold, an anchor and a weapon for the Tidewrights, a hunting ground for the Cometborn, and cover that the Compact has to fly around. Every map plays differently depending on who is in it.

**Build order:** Compact, then Lattice, then Seedfold, then Tidewrights, then Cometborn. The game is playable and testable after each one. The Cometborn come last because lifting off a whole base touches production, supply and AI.

**Rules of the original that I'd keep:** every civilization needs a way to trade, units that fill the air-ground-sea roles (here, small fast ships, medium ships and capital ships), and deep-mining upgrades so resources never truly run out. The identity doc's goal is "civilizations as different as StarCraft's races", so five done properly is better than twelve done thinly.

---

## 4. The 3D map

You said you have ideas for how to build it. This is my starting position, with the decision points marked so yours can slot in or replace mine.

### 4.1 What has to change in the simulation

Today the world is a square grid of tiles (`game.tile(x,y)`) with a height level, water and cliffs, and every entity has `x,y`. In space:

- **Positions become `x,y,z`.** Distance, range checks, projectiles and collisions become 3D.
- **The tile map becomes a coarse voxel grid** (nav cells about 4 units across). Each cell stores whether it's blocked by rock, how dense the dust is, and who has seen it.
- **Map volume replaces map size.** The current sizes (100 to 700 square) become volumes: for example Small 200 × 200 × 80 and Colossal 700 × 700 × 200. **The default is Deep: true 3D, with enemies able to come from every direction.** The thickness setting (Flat, Layered, Deep) stays, but Flat is only a training mode and a debugging aid for the engine. It is not how the game is meant to be played.
- **Domains go away.** There is no ground, air or naval. Everything is in space. The Fracture treats air as special in about 190 places, and I'd turn those into size classes.
- **Pathfinding.** The ground version uses a tile path. In 3D I'd use **A\* on the nav grid** for long routes plus **local steering** around rock and other ships, with paths cached and invalidated when an asteroid is mined or destroyed. Big groups get a shared route (the Fracture's `march.js` and group-movement doc already do this in 2D).
- **Scale of change:** from a quick count, `.tile(` is used in 8 files, `rebuildNav` in 4, the distance helper in 16. It is a **contained** change in the engine files, but it touches the AI files too.

### 4.2 Asteroids: obstacles, resources and more

| Role | How it works |
|---|---|
| **Blocks movement** | Rock is solid. Ships route around it. Dense fields slow big ships. |
| **Blocks sight and beams** | Line of sight is checked against rock. Lattice beams and sensors are blocked. |
| **Resource** | Each rock holds Ore, Oil (ice), Aetherite or Rift Crystals, like mineral patches. Mining shrinks and eventually removes it, which **opens paths** and changes the map. |
| **Build site** | Stations can anchor to rock. Free-floating stations are allowed but need power. |
| **Cover** | Ships can hide behind or inside rock. The Seedfold can burrow. |
| **Weapon** | Tidewrights can throw rocks. Big rocks that drift into a fight are a hazard. |

### 4.3 Generating a map

The existing flow (terrain noise, then layouts, then start positions, then resource placement, with options Scarce to Abundant and random / balanced / contested) carries over:

1. **Density field.** 3D noise gives filaments and voids (belts and gaps), with a map **layout** like today's Natural / Mountain Passes / Steppes / Labyrinth: Open Belt, Twin Discs, Pillars (tall vertical columns), Rock Maze, Hollow Shell.
2. **Rocks.** Placed by density, each with a size, resource and shape. A clear bubble is left around every start.
3. **Starts.** Same rules as `randomStarts()` (minimum separation, balanced quality), measured in 3D. A fairness check makes sure every start has the same amount of reachable rock.
4. **Resources.** Same options as now, plus a **contested** mode that puts the richest rocks between players.
5. **Determinism.** Same seed, same map. Rendering never touches the simulation's random numbers.

### 4.4 How it's drawn: the biggest decision

The Fracture's look comes from **pre-rendered sprites in 8 directions on an isometric map**. A camera that can orbit and look up and down changes that. Two options, and I think the way to decide is to **build both for one scene and look at them** (Phase 1):

| | **A. Direction sprites in 3D** | **B. Real meshes with a sprite-style shader** |
|---|---|---|
| **How** | Render each model from many view angles (a sphere of views, not just 8) with `SpriteMesh`, and draw the nearest as a billboard | Record the triangles `SpriteMesh` already generates (its primitives appear to go through `triangle()`, so this should be possible), and draw them live in WebGL |
| **Look** | Exactly the current pixel-art feel, with visible snapping between angles | Close to it if done with flat or banded lighting, an outline pass and a low internal resolution scaled up with nearest-neighbour |
| **Cost** | Hundreds of views per model, drawn slowly. The Fracture already needed workers and staged loading just for 8 views | No precompute. Instant load |
| **Lighting** | Baked, so it can't respond to turning ships | Live, and can cast shadows from asteroids onto stations |
| **Thousands of rocks** | Hard | Easy (instanced) |
| **Close-ups** | Soft when zoomed in | Always sharp |

**My recommendation is B**, keeping `SpriteMesh` as the toolkit that makes the models and for the UI portraits and icons it already makes. B needs WebGL2, written directly with no library, which still works from `file://` and respects the "no dependencies" rule. **If the side-by-side shows B doesn't feel like The Fracture, we use A, or a mix** (A for units, B for rocks). The first thing to check in Phase 1 is whether recording `SpriteMesh` really captures every model.

*Animation:* the old art animates walking, attacking and falling. Spaceships are mostly rigid (thrusters, rotating turrets, hatch doors), so animation becomes much simpler.

### 4.5 Controls in 3D (the other big design problem)

- **Camera:** orbit, pan and zoom around a focus point. Pan moves along the focus plane, with keys to raise and lower it. Snap buttons for top-down and side views.
- **Seeing depth:** a faint reference plane with a **drop-line** from each selected unit, depth fog, and a **layer slider** that fades everything outside a height range.
- **Selection:** drag a box on screen. Double-click selects visible units of the same type. A *same layer only* toggle stops you grabbing ships behind the target.
- **Orders on an object:** right-click a rock, ship or station and you get the usual gather / attack / repair / dock order. One click, because the target already has a height.
- **Two places to give orders, each for a different job.**
  - **The main screen: close orders.** Attack, follow, mine, repair, dock, guard and build are all given here by right-clicking an object (one click, the target already has a height). A right-click on empty space does a short move to a point at the group's own height.
  - **The tactical map: far orders and height changes.** A panel that is always on screen, built for sending units a long way and for choosing where in 3D they go. It has two views, **top-down (width and length)** and **side (length and height)**.
- **How a far move works on the tactical map:**
  1. **Click 1 on the top-down view:** pick where on the flat map to go.
  2. **The panel flips** to the side view. It shows a slice of space at the width you picked, so you see the rocks and ships really there. **Click 2** picks the height, the order is given, and the panel flips back. Only the small panel turns, not the main screen.
  - The slice is a band a few units wide, with things near its edge faded. The planned route is drawn on it.
- **Zoom on the tactical map:** a **far** level (the whole map, for crossing the level) and a **close** level (the area around your selected group, for precise placement and height). The mouse wheel or buttons switch between them, and a middle level can be added if the two feel too far apart.
- **Shortcuts so it isn't slow in a fight:** Shift-click on the tactical map means "same height as the group" (one click). The last height is remembered. Escape cancels during the flip.
- **Open questions to test in Phase 1:** whether the side view should always face the same way or turn toward the group's direction of travel, what ships at different heights do (keep their spread or all go to the clicked height), and whether the panel should be dockable and resizable.
- **Building placement:** a ghost that snaps to a rock's surface, or floats at the chosen height.
- **Minimap:** the tactical map above doubles as the minimap. Clicking sets the camera focus when you're not giving an order.
- **Control groups, hotkeys, help tooltips:** unchanged.
- **Phone support:** not a goal of The Fracture today. I'd leave it out of scope unless you say otherwise.

### 4.6 Fog of war

The current fog is a per-player array of tiles. In 3D it becomes a per-player array of **voxels** (explored and currently visible), updated by each unit's sensor sphere, **blocked by rock** along the line of sight. Station vision, detectors and stealth work as today. Fog is shown by dimming and hiding enemies and showing a faint boundary shell, with remembered stations drawn as ghosts.

### 4.7 Performance targets (to be measured, not promised)

The Fracture already supports "colossal" maps. The target is a few hundred units and several thousand visible rocks at 60 frames/s on a desktop. Instancing, frustum culling and distance LOD make that plausible; sim cost is dominated by pathfinding and vision, so those get tests early.

### 4.8 The space feeling

The map being 3D is not enough. It has to *feel* like space. This is a design goal for every phase, not a polish pass.

**What you see**
- **A real sky:** a starfield and a nebula backdrop that stay put as you move, so turning the camera feels like turning in space. Distant planets, a sun or two, and a gas giant as scenery.
- **Light from a star:** one dominant light source with hard shadows. Rock casts shadows on stations and ships. A fleet in shadow is harder to see, so *which side of the rock the sun is on* matters.
- **Parallax and scale:** near rocks slide past quickly while far ones barely move. Capital ships and stations are huge next to fighters, and zooming in on a station should be impressive.
- **Alive rocks:** asteroids tumble slowly (visual only, the sim treats them as fixed). Dust drifts. Mining throws debris.
- **Depth haze:** distance fog is tinted by dust and nebula colour, so far rock fades into the dark. This is also the main depth cue.
- **Ships look like they are in space:** engine glow and trails, thruster flares when turning, running lights, glowing windows on stations, shield flickers, beams and tracers, and explosions that expand in all directions.

**How it moves**
- **Banking and turning:** ships pitch, yaw and roll toward their target, and big ships turn slowly. No unit slides sideways into place like a ground sprite.
- **Fights in three dimensions:** ships attack from above, below and behind rock. There is no "front line". Fleets hold **3D formations** (sphere, wedge, wall, screen above and below) in place of the ground formations in `tactics.js`.
- **Cover is rock and shadow,** not high ground.

**How it sounds**
- A hull-muffled soundscape: engines, metal and distant impacts rather than open-air battle noise, with low music. Sounds get quieter and duller as the camera zooms out.

**How it feels to look around**
- The camera orbits freely, including over the top and underneath. Zoom runs from a whole-map overview down to a single ship, with the view changing smoothly (cluster, sector, station) as you go.
- The selection and order tools in 4.5 are designed so that flying around the battle is a pleasure and not a chore.

---

## 5. Stations and ships

**Stations replace buildings.** The Fracture's building kinds map over directly:

| Fracture kind | Space station |
|---|---|
| `hq` | **Command Station** (all five civs have a distinct core) |
| `house` | **Habitat** (population cap) |
| `depot` / `extractor` / `deepMine` | **Refinery**, **Mining platform**, **Deep drill** |
| `inf` | **Hangar** (small ships) |
| `armor` | **Drydock** (medium ships) |
| `air` | **Launch bay** (fighters and bombers) |
| `lab` / `elite` | **Research station**, **Elite yard** (capital ships) |
| `defense` | **Bastion** (turrets and shields) |
| trade post / dock | **Trade station** (merchants) |

Add-ons (physical extensions on production buildings, which the Fracture does for Humans) carry over as **docked modules**. Construction scaffolds become **assembly frames**.

**Units become ships and creatures.** The role table in `data.js` (`worker`, `scout`, `melee`, `rifle`, `aa`, `support`, `heavy`, `tank`, `siege`, `fighter`, `gunship`, `elite`, `stealth`, `giant`) maps to: miner drone, scout, interceptor, corvette, flak ship, repair tender, assault frigate, cruiser, siege platform, fighter, bomber, elite, stealth ship, dreadnought. The four resources become **Ore** (metal), **Oil** (ice and volatiles), **Aetherite** (energy crystals) and **Rift Crystals** (exotic matter). I kept the names that suit space and I'd rename the others later if you want.

The Seedfold has **no ships**: its units are creatures, and its production buildings are hatcheries and grown pods.

---

## 6. Phases

Effort: **S** = one session, **M** = a few, **L** = many.

| Phase | Goal | Done when | Effort |
|---|---|---|---|
| **0. Fork and audit** | New repo from `the-fracture` without audio, campaign, `legacy/`, `dist/`. Get the game running as it is. Run the full test suite for a baseline. List every module as keep / adapt / replace / drop. Count the 2D assumptions. | The ground game still runs in the new repo. Written audit and a short list of tests that matter. | S |
| **1. The 3D map spike** | A WebGL2 view of a generated asteroid field with a starfield and nebula backdrop, a sun with shadows, one placeholder station and a few ships with engine glow. Orbit camera, reference plane, drop-lines, picking, **both** rendering options (A and B) on the same scene. Confirms `SpriteMesh` can be recorded. | You can fly around and look at both looks side by side. We choose. | **L** |
| **2. 3D simulation** | Positions, movement, pathfinding around rock, projectiles, voxel fog, 3D formations, in the engine. Headless tests. | A group of ships flies a route around an asteroid and a fight plays out in 3D, in tests, before any art exists. | **L** |
| **3. One playable economy (Compact)** | Mining, stations, production, research, the build menu and placement in 3D, with placeholder-quality stations and ships. | You can play a base-building opening against nothing. | L |
| **4. AI in 3D** | Adapt scouting, expansion, defense and attack to 3D. | The AI plays a full match against you and against itself. | L |
| **5. Art pass for the Compact** | Real station and ship models, effects, sounds, UI. | One civilization looks and sounds finished. | L |
| **6. The other four civilizations**, one at a time | Mechanics module, models, AI tuning. Order: Lattice, Seedfold, Tidewrights, Cometborn. | After each, it's playable and feels different from the others. | L each |
| **7. Maps, balance, polish** | Layouts, difficulty ladder, tutorial, menu, win conditions. | A stranger can play a full match. | L |
| **8. Story campaign** | A new campaign for the space setting, built on the scene and choice system from The Fracture. You write the screenplay and I don't reword it. Missions use the 3D map (ambushes inside rock fields, escorts through belts, stations that must be held). | Every mission plays to the end, and choices carry forward. | **L** |
| **9. Voices and music** | Unit voice lines and scene music for the five civilizations, with the existing pack system. | Every unit speaks, packed so the game stays within file limits. | L |

**Why the spike comes first:** the 3D map is the one part of this plan that could fail outright, and everything else depends on it. Your ideas for how to build it are best brought in before phase 1.

**Full depth is the goal.** The campaign and the voices are not cut. They come after the skirmish game because they need finished units, stations and maps to build on. The old campaign's *engine* (scenes, choices that carry forward, a journal, skip and pause) is reused.

---

## 7. Testing

- Keep the `node tests/*.cjs` style. Port the engine tests (orders, combat, production, economy, saves). New tests cover map determinism, 3D pathing, line-of-sight, voxel fog, picking math and every civilization's mechanics.
- Real-browser checks with Playwright (installed here). I can take screenshots to check the 3D view after each visible change, including WebGL through the software renderer.
- The AI match harnesses (`ai-matches`, long-session, endurance) get ported once the AI runs.

## 8. Risks

| Risk | Handling |
|---|---|
| **3D controls feel clumsy** | The tools in 4.5, tested early and tuned on Deep maps. A *Flat* thickness exists only for learning and debugging, not as the way out. |
| **Rendering B doesn't feel like The Fracture** | Decide with a side-by-side in Phase 1, and keep A as a fallback. |
| **Pathfinding cost in 3D** | Coarse nav grid, cached routes, shared routes for groups, tested at colossal scale early. |
| **Five civilizations is a lot** | Staged: the game is playable after each. The Cometborn are the first to cut. |
| **AI re-calibration is expensive** (the original needed dozens of reports) | Start with fewer difficulty levels, and calibrate by simple win-rate matches. |
| **Art volume** (about 20 art files today) | A shape grammar and shared module kit, with per-civilization silhouettes and palettes. |
| **File and repo size** | The voices are bundled into packs, as The Fracture does, and shipped as a separate download if needed. Itch.io's 1,000-file limit stays in mind. |

## 9. Questions

1. **The five civilizations:** do these fit what you imagined? Especially the *Tidewrights* (field-tech aliens) and *Cometborn* (mobile bases).
2. **Your 3D map ideas:** where do they differ from section 4? The volume shape, how orders work, how depth is shown?
3. **New repo, or a folder here?** I recommend a new repo (I can offer you the create-repo form when you're ready).
4. **Do you want to keep the Fracture's four resources and names?** I kept them, re-themed.
5. **Phone or tablet support:** not planned, since the original doesn't have it. Yes or no?
6. **Campaign story:** do you have the space story in mind, or should I propose one? Will the voice lines be recorded the same way as in The Fracture?
