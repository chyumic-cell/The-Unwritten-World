# The five civilization trees

Companion to [SPACE_GAME_PLAN.md](SPACE_GAME_PLAN.md). This is a design draft: names, roles and numbers-free rules, to be tuned in play. Nothing here is built yet.

## 0. The one thing they share

The five trees share **nothing a player touches**: not unit names, not production flow, not how research works, not what the economy runs on, not the shape of the roster. The only shared thing is a hidden **counter web** (below), which exists so that nothing in the game is unanswerable. Every unit, satellite and station carries a *Beats* and a *Loses to* tag from this web, and every civilization must own at least one unit that answers every tag.

### The counter web

| Tag | Role | Beats | Loses to |
|---|---|---|---|
| **SWARM** | Many cheap bodies | ARMOR, PIERCE, SIEGE | AREA, TRACK |
| **AREA** | Splash and clouds | SWARM, BOARD | DIVE, ARMOR |
| **DIVE** | Fast strikers and raiders | AREA, SIEGE, SUPPORT, ECON | TRACK, LINE |
| **TRACK** | Flak, interceptors, nets | DIVE, BOARD | ARMOR, AREA |
| **LINE** | General-purpose mid ship | DIVE, SIEGE, SUPPORT | ARMOR, AREA, PIERCE |
| **ARMOR** | Capital-class bulk | TRACK, AREA, LINE | PIERCE, BOARD, SWARM |
| **PIERCE** | Anti-armor, slow | ARMOR | SWARM, DIVE |
| **BOARD** | Capture crippled ships | ARMOR (when damaged) | TRACK, AREA |
| **STEALTH** | Hidden strikers | SIEGE, SUPPORT | DETECT |
| **DETECT** | Sensors and scouts | exposes STEALTH | everything armed |
| **SUPPORT** | Repair, shields, buffs | (makes others stronger) | DIVE, DISRUPT, STEALTH |
| **DISRUPT** | Jamming, silence, cutting links | SUPPORT, ability-heavy units | SWARM, DIVE |
| **SIEGE** | Breaks stations | structures | DIVE, SWARM, STEALTH |
| **CRACK** | Flushes out units hiding in or anchored to rock; breaks cover | rock-hiders | TRACK, DIVE |
| **ECON** | Miners, builders, traders | (nothing) | DIVE |

**Audit rule (to become an automated test):** every civilization has at least one unit of each of PIERCE or SWARM (answering ARMOR), AREA (answering SWARM), TRACK (answering DIVE), DETECT (answering STEALTH), DISRUPT (answering SUPPORT), SIEGE, and CRACK. No civilization needs *all* tags as its own units. Having gaps is part of what makes them different.

Each civilization also has its own **mechanic counters** (what beats its signature trick), listed in its section.

---

## 1. Meridian Compact (humans): the generalist

**The gap it fills:** reliable, flexible and well-supplied. The only civilization that can field every role, at the price of slow reaction and expensive switching.
**Economy:** Tugs carry Ore and Oil (ice) to Smelters. Aetherite pays for research, Rift Crystals for capital ships. Supply comes from Habitat Rings.
**Production flow:** a classic three-tier ladder (small craft, medium hulls, capitals). Production stations take physical **add-ons** that unlock units.
**3D identity:** fleets work best stacked in a flat **deck**. Weapons fire in arcs, so a ship caught above or below the guns is safe. Gyro Mounts tech closes the gap.
**Research:** an **Engineering Bay** with a normal tech tree (prerequisites, one thing at a time).

### Stations and satellites
| Name | Does | Loses to |
|---|---|---|
| Command Deck | HQ. Builds Tugs. *Recon Sweep* reveals an area for 8 s | SIEGE |
| Habitat Ring | Supply | DIVE |
| Smelter | Drop-off for Ore and Oil | DIVE |
| Drill Platform | Extracts from a rock | DIVE |
| Fabrication Yard | Small craft. Add-ons: **Flak Spine**, **Cloak Lab** | SIEGE |
| Slipway | Medium hulls. Add-ons: **Munitions Rack**, **Armor Foundry** | SIEGE |
| Dockyard Gantry | Capitals | SIEGE, BOARD-type effects |
| Engineering Bay | Research | SIEGE |
| Trade Exchange | Hauler contracts | DIVE |
| Bastion | Turrets in fixed arcs | SIEGE, and anything above or below its arcs |
| **Picket Satellite** | Vision and detection ring | DIVE |
| **Flak Satellite** | Defends against fast ships | ARMOR, AREA |
| **Lance Satellite** | Defends against capitals (Rift cost) | SWARM, DIVE |
| **Relay Satellite** | Extends supply range, repairs ships in its range | DIVE |

### Units
| Unit | Tag | What it does | Beats | Loses to |
|---|---|---|---|---|
| Tug | ECON | Mines, builds, repairs hulls | | DIVE |
| Surveyor | DETECT | Scout with a detector | STEALTH | everything armed |
| Lancer | LINE | The all-rounder | DIVE, SIEGE | ARMOR, AREA |
| Hornet | DIVE | Fast striker | AREA, SIEGE, ECON | TRACK, LINE |
| Spine Frigate | TRACK | Flak. *Suppressive Fire* slows what it hits | DIVE | ARMOR, AREA |
| Scatter Corvette | AREA | Shrapnel cone | SWARM | DIVE, ARMOR |
| Lance Cruiser | PIERCE | Slow, strong against hulls | ARMOR | SWARM, DIVE |
| Bulwark | ARMOR | Tough mid-capital | TRACK, AREA | PIERCE |
| Hammer | SIEGE | *Siege Mode*: deploys, long range, can't move | structures | DIVE, STEALTH |
| Mender | SUPPORT | Field repair. *Stim Field* boosts rate of fire | | DIVE, DISRUPT |
| Shade | STEALTH | *Cloak* 15 s, first shot hits triple | SUPPORT, SIEGE | DETECT |
| Jammer | DISRUPT | *EMP pulse*: silences abilities and cloaks, drops link networks | SUPPORT | SWARM, DIVE |
| Rockhound | CRACK | Seeker torpedoes that explode inside cavities in rock | rock-hiders | TRACK |
| Dreadnought | ARMOR | Capital. Launches Hornets | LINE, AREA | PIERCE, SWARM |
| Hauler | ECON | Trade ship | | DIVE |

### Technologies (no flat +damage upgrades)
**Economy:** Modular Extraction (faster mining near stations) → **Borehead Engineering** (deep mining, rocks never fully run out) · **Convoy Contracts** (trade).
**Doctrine:** Suppressive Fire · **Deck Doctrine** (ships stacked in layers cover each other's arcs) · **Gyro Mounts** (arcs reach above and below) · Field Repair (Menders fix hulls in the field) · Siege Mode · Recon Sweep · **Drop-Tank Boosters** (burst of speed) · Stim Protocol · Dreadnought Charter.

### Their weak spots and what beats their tricks
- Slow to switch: add-ons take time to build.
- Beaten from above or below the arcs (answered by Gyro Mounts and satellites).
- **Deck Doctrine** breaks if the formation is split (answer: DIVE and AREA).

---

## 2. The Lattice (machines): network and attrition

**The gap it fills:** information, mass and area denial. No individual matters, the network does.
**Economy:** **no workers.** Nodes extract on their own. Ore and Aetherite are the main flows, Oil is coolant (spent by Overclock), Rift upgrades the Kernel. The special counter is **Charge**, which is also supply.
**Production flow:** everything is produced by powered stations **linked** to the Kernel. A break in the links shuts production off. Small drones **merge** into heavier ones at a Merge Cradle.
**3D identity:** **relay beams** need a clear line of sight, so rock matters. Nodes anchor to rock and link in 3D.
**Research:** a **Compiler** runs *Protocols* in parallel (no queue). Each Protocol can be switched on and off later.

### Stations and satellites
| Name | Does | Loses to |
|---|---|---|
| Kernel | HQ. Charge store and link hub | SIEGE |
| Seed Node | Cheap expansion that grows on rock. Must link back | DIVE, DISRUPT |
| Siphon | Autonomous extraction | DIVE |
| Capacitor | Raises Charge cap (supply) | DIVE |
| Forge | Produces swarm drones (powered) | DISRUPT (cut link) |
| Merge Cradle | Merges drones into heavy forms | SIEGE |
| Compiler | Protocols (research) | DISRUPT |
| **Beam Pylon** (satellite) | Extends link range and line of sight | DIVE, DISRUPT |
| **Mirror Satellite** | Reflects enemy beams and denies a zone | PIERCE, SIEGE |
| Lens Array | Long-charge structure-killing beam | DIVE, SWARM |
| Barter Node | Trade with Couriers | DIVE |
| Recycler | Turns wrecks into Ore | DIVE |

### Units
| Unit | Tag | What it does | Beats | Loses to |
|---|---|---|---|---|
| Weaver | ECON | Builds nodes. Doesn't mine | | DIVE |
| Mote | SWARM | Tiny, cheap. 4 Motes merge into a **Cluster** | ARMOR, PIERCE, SIEGE | AREA, TRACK |
| Prism | AREA | Refracting beam hits everything in a line | SWARM | DIVE, ARMOR |
| Sentry Array | TRACK | Point-defense drone | DIVE | ARMOR, SIEGE |
| Needle | PIERCE | Charge-up railgun | ARMOR | SWARM, DIVE |
| Monolith | ARMOR | Shielded, merges from Clusters. Recharges between fights | TRACK, AREA | PIERCE, SWARM |
| Arbiter Lens | SIEGE | Deployed beam | structures | DIVE, SWARM |
| Eye | DETECT | Scans, extends line of sight | STEALTH | everything armed |
| Static | DISRUPT | Jams: silences abilities, **cuts enemy beams and links** | SUPPORT | SWARM, DIVE |
| Cleaver | CRACK | Drill-drone that bores into rock | rock-hiders | TRACK |
| Nanite Cloud | SUPPORT | Heals and shields in an area | | DIVE, DISRUPT |
| Courier | ECON | Trade drone | | DIVE |

### Protocols (technologies)
**Economy:** Link Doctrine (extraction faster with more links) → **Autonomous Deep Drilling** (deep mining) · **Barter Protocol** (trade) · **Cold Storage** (bigger Capacitors).
**Network:** **Redundant Paths** (links reroute around a cut) · Recall (teleport units to a Kernel or Node) · Fortress Mode (nodes harden, can't move).
**Military:** **Mass Replication** (Forges build Motes in batches) · Overclock (units and nodes faster for 20 s, costs Oil and Charge) · **Beam Focus** (beams chain between linked units) · Mirror Plating (reflects part of beam damage) · Distributed Shielding (shield shared across a cluster).

### Their weak spots
- **Network:** cut the links and production, vision and Recall fail (answer for the Lattice: Redundant Paths, and killing the raiders with Sentry Arrays).
- **No fast ships:** vulnerable to DIVE (answered by Sentry Arrays and Monoliths).
- Mirror Satellites are beaten by PIERCE.

---

## 3. The Seedfold (void-born): grow, hide, morph

**The gap it fills:** ambush, regeneration and mass inside rock. No ships and no technology: the creatures fly in vacuum on their own.
**Economy:** **Gleaners** harvest ice and rock into **Biomass** at Blooms. Oil (ice) is the main flow, Aetherite is light, Ore is bone. Rift powers mutations.
**Production flow:** Brood Pits hatch only **larvae**. Larvae **morph** into adult forms in a Cocoon, and the adult form is a permanent choice. Everything is **grown**: stations take time and can't be rushed, but repair themselves.
**3D identity:** creatures **burrow into asteroids** (hidden, healing) and strike from inside. They have no long-range weapons.
**Research:** **Gene Vault** *Mutations*: every slot offers **one of two** exclusive choices.

### Growths and clouds
| Name | Does | Loses to |
|---|---|---|
| Heartseed | HQ. Grows from a seed | SIEGE |
| Bloom | Feeding point and supply | DIVE |
| Root-Tap | Extractor that grows into a rock. Can't move | CRACK-type attacks cutting the root, SIEGE |
| Brood Pit | Hatches larvae | SIEGE |
| Cocoon | Morphs larvae into adults | SIEGE |
| Great Womb | Hatches giants | SIEGE |
| Gene Vault | Mutations | SIEGE |
| Den | Burrow shelter in rock: hides and heals units | CRACK, AREA |
| Thorn Hedge | Static defense grown on a rock | SIEGE, PIERCE |
| **Spore Mine** (floating trap) | Explodes near enemies | DETECT, TRACK |
| **Pollen Cloud** (floating) | Vision and slows enemies | AREA |
| Exchange Bloom | Trade | DIVE |

### Units (larva → adult)
| Unit | Tag | What it does | Beats | Loses to |
|---|---|---|---|---|
| Gleaner | ECON | Harvests and grows structures | | DIVE |
| Skitter (larva) | SWARM | Hatched in broods of 6 | ARMOR, SIEGE | AREA, TRACK |
| Spitter (from Skitter) | AREA | Acid cloud that lingers | SWARM | DIVE, ARMOR |
| Glider (from Skitter) | DIVE | Fast striker | AREA, SIEGE, ECON | TRACK |
| Borer (from Skitter) | CRACK | Tunnels into rock and flushes defenders | rock-hiders | TRACK |
| Flit (larva) | TRACK | A flock that intercepts projectiles and fast ships | DIVE | ARMOR, AREA |
| Whisker (from Flit) | DETECT | Senses through rock by scent | STEALTH | everything armed |
| Nursemaid (from Flit) | SUPPORT | Heals and grows armor | | DIVE, DISRUPT |
| Wriggler (larva) | (none) | A plain larva that becomes a heavy form | | everything |
| Leviathan (from Wriggler) | ARMOR | Huge, regenerates | TRACK, AREA | BOARD, SWARM |
| Corroder (from Wriggler) | SIEGE | Slow acid that eats structures | structures | DIVE, SWARM |
| Hush (from Wriggler) | DISRUPT | Pheromone fog: confuses enemies for a few seconds | SUPPORT | SWARM, DIVE |
| Spore Seeder (from Wriggler) | (anti-ARMOR) | Spores that do damage over time and slow production | ARMOR | DIVE, DETECT-based clears |
| Drift Moth (from Flit) | STEALTH | Mimics space debris | SUPPORT, SIEGE | DETECT |
| Pollen Courier | ECON | Trade | | DIVE |

### Mutations (technologies): pick one of two per slot
**Economy (no choice):** Symbiotic Roots (Gleaners faster near Blooms) · **Taproot** (deep mining: Root-Taps regrow rock) · Pollen Trade.
**Choices:**
- **Litters:** *Large Litters* (8 Skitters, frail) or *Hardened Litters* (4 Skitters, tough).
- **Glands:** *Lingering Acid* (Spitter clouds last longer) or *Spreading Acid* (Corroder acid hops between structures).
- **Skin:** *Rock-Skin* (units hide inside rock) or *Sunscale* (regenerate in light, can't hide).
- **Wings:** *Updraft Wings* (Gliders strike from further) or *Hunting Wings* (Gliders go after Gleaners first).
- **Mind:** *Hive Whisper* (Hush has a larger area) or *Pack Instinct* (broods share targets).
- **Morph:** *Rapid Pupation* (morphing twice as fast) or *Double Molt* (a stronger elite form, costs Rift).

### Their weak spots
- **No range:** anything that outranges them wins (answer: forward Thorn Hedges and Spore Mines).
- **Hiding is conditional:** Rock-Skin is countered by CRACK and AREA.
- **Slow growth:** early game is slow and a lost Bloom hurts.
- **Their answer to ARMOR is SWARM plus Spore Seeders**, because they have no long-range lance.

---

## 4. The Tidewrights (field-tech aliens): control the battlefield

**The gap it fills:** pull, push and hold. Few units, each strong, and strongest near their **Wells**.
**Economy:** **Tide-Pumps** pull Aetherite and Rift out of rock by gravity. No workers. Ore is only **ballast** for Anchors. The special counter is **Resonance**, built by keeping units in harmony near a Well.
**Production flow:** units are **sung** into being at a Well and only inside an **Anchor's** radius. Singing takes longer far from a Well. Stations have no hull. They are *fields* held by gravity wells.
**3D identity:** wells are spheres. **Slingshots** boost ships around Anchors and rock, and the same field can throw an asteroid.
**Research:** the **Archive of Tides** has three *chords* (Pull, Push, Hold), each three notes deep, plus a short economy line.

### Fields and buoys
| Name | Does | Loses to |
|---|---|---|
| Sounding Anchor | HQ. Needs a very heavy rock | SIEGE, destroying its rock |
| Lesser Anchor | Expansion. Needs heavy rock | SIEGE |
| Tide-Pump | Autonomous extraction | DIVE |
| Harmony Ring | Supply, builds Resonance | DISRUPT |
| Chorister Well | Sings small constructs | DISRUPT (Null Field) |
| Cadence Forge | Sings medium constructs | DISRUPT |
| Grand Cadence | Sings capitals | DISRUPT |
| Archive of Tides | Harmonics | SIEGE |
| **Pulse Buoy** (satellite) | Detects distortions (stealth, cloaks) | DIVE |
| **Null Buoy** (satellite) | Dispels enemy fields and abilities | PIERCE |
| **Lens Buoy** (satellite) | Focuses allied fire into one point | DIVE |
| Weir | A gravity trap that slows and pins ships | AREA, PIERCE |
| Tidal Exchange | Trade | DIVE |

### Constructs
| Unit | Tag | What it does | Beats | Loses to |
|---|---|---|---|---|
| Drawer | ECON | Sings Anchors. Doesn't mine | | DIVE |
| Wake | LINE | The general construct | DIVE, SIEGE | ARMOR, AREA |
| Skim | DIVE | Slingshots in at speed | AREA, SIEGE, ECON | TRACK |
| Crest | AREA | Gravity burst that pulls groups together, then crushes | clumps | DIVE, ARMOR |
| Counterwave | TRACK | Bends projectiles away | DIVE | ARMOR |
| Breaker | ARMOR | Shielded, hull-less titan | TRACK, AREA | PIERCE |
| Undertow | PIERCE | Collapses a gravity lance onto a hull | ARMOR | DIVE |
| Mirage | STEALTH | Bends light | SUPPORT, SIEGE | DETECT |
| Ripple | DETECT | Reads gravity distortions | STEALTH | everything armed |
| Cadence | SUPPORT | Harmonic shield for allies | | DIVE, DISRUPT |
| Dissonance | DISRUPT | Breaks enemy shields and silences abilities in an area | SUPPORT | DIVE |
| Sunder | CRACK | Shatters rock with resonance, scattering the pieces | rock-hiders | TRACK |
| Slingwright | SIEGE | Throws asteroids. Needs heavy rock nearby | structures | DIVE, STEALTH |
| Ferry | ECON | Trade | | DIVE |

### Harmonics (technologies)
**Pull chord:** Tidal Draw (collectors pull rock to themselves) → Gravity Lens (stronger area pull) → **Singularity Seed** (crush clumped ships).
**Push chord:** Repel Pulse → **Slingshot Lanes** (units boost around Anchors) → Ejecta Volley (cheaper asteroid throws).
**Hold chord:** Stasis Ring (slow an area) → **Mooring** (pins a single ship) → **Null Field** (silence and dispel in an area).
**Economy:** **Deep Draw** (deep mining) · **Tidal Commerce** (trade) · Anchor Seeding (cheaper expansion).

### Their weak spots
- **Fixed to heavy rock:** if the rock is mined out or shattered the Anchor falls (answer: fast Skims, CRACK, siege).
- **Few units:** each loss hurts. Singing takes time away from Wells.
- **Null Fields** also hit their own fields: friendly fire if misplaced.
- **No swarm:** against SWARM they use Crest and Weirs.

---

## 5. The Cometborn (nomads): bases that fly, units that refit

**The gap it fills:** mobility, adaptation and theft. They answer whatever you build by refitting.
**Economy:** **Ice Cutters** cut ice from comets and ice rocks (Oil is the main flow). **Wrecks are resources:** a Salvage Gantry turns wrecks into Ore and into **Salvage**, the special counter that pays for research. Aetherite is scarce, Rift comes from wrecked cores.
**Production flow:** there are no fixed stations. **Arks** fly. A hull is built once, then fitted with a **rig** (module) that decides its role. Any hull can be **refit** at a Rigging Yard or a Mother Ark in a few seconds, so the player answers the enemy fleet in the field.
**3D identity:** arks can be moved to any height. A moving base is the fastest way to take a better position, and the most exposed.
**Research:** the **Reverse Lab** runs *Lore*. Each Lore costs **Salvage**, and some require a wreck of a specific type.

### Arks, rigs and satellites
| Name | Does | Loses to |
|---|---|---|
| Mother Ark | HQ. Flies. Builds hulls | SIEGE, DIVE in transit |
| Cargo Ark | Mobile drop-off | DIVE |
| Ice Cutter | Clamps to ice and cuts it. Can unclamp and move | DIVE |
| Bunk Ark | Supply | DIVE |
| Raider Bay | Small hulls | SIEGE |
| Rigging Yard | Medium hulls, **refits** | SIEGE |
| Great Hull | Joins arks into a capital | BOARD, PIERCE |
| Salvage Gantry | Wrecks into Ore and Salvage | DIVE |
| Reverse Lab | Lore | SIEGE |
| Floating Market | Trade | DIVE |
| **Burn Rig** (add-on) | Lets any ark lift off | DISRUPT |
| **Lantern Satellite** | Vision | DIVE |
| **Snare Net** (satellite) | Slows and tangles ships | AREA |
| **Decoy Satellite** | Fakes an ark's signature | DETECT |

### Hulls and rigs (units)
| Hull | Rig it can mount | Tag | What it does | Beats | Loses to |
|---|---|---|---|---|---|
| Rigger | (none) | ECON | Builds, salvages, refits | | DIVE |
| Skiff | Corsair | DIVE | Steals Ore from enemy drop-offs | AREA, SIEGE, ECON | TRACK |
| Skiff | Flak | TRACK | Net-guns slow fast ships | DIVE | ARMOR |
| Skiff | Sensor | DETECT | Lantern scouting | STEALTH | everything armed |
| Skiff | Mimic | STEALTH | Hides as debris, strongest among wrecks | SUPPORT, SIEGE | DETECT |
| Barge | Chaff | AREA | Debris cloud | SWARM | DIVE, ARMOR |
| Barge | Harpoon | PIERCE | Hits and tethers: drags a ship closer | ARMOR | DIVE |
| Barge | Boarding | BOARD | Captures ships under half health | ARMOR | TRACK, AREA |
| Barge | Tinker | SUPPORT | Repairs and refits in the field | | DIVE, DISRUPT |
| Barge | Jangle | DISRUPT | Radio noise: scrambles orders, blocks beams | SUPPORT | DIVE |
| Hulk (ice-armored) | Ablative | ARMOR | Sheds armor layers and keeps fighting | TRACK, AREA | PIERCE, BOARD |
| Hulk | Ram | CRACK | Rams rock to break cover | rock-hiders | TRACK |
| Hulk | Powder | SIEGE | Slow demolition charge | structures | DIVE, TRACK |
| Pedlar | (none) | ECON | Trade | | DIVE |

### Lore (technologies)
**Economy:** **Ice Cutting** · **Deep Comet Tap** (deep mining: comets re-supply the cutter) · **Floating Market** (trade).
**Mobility:** **Burn Rig** (arks lift off) · Convoy Drift (arks in formation protect each other) · **Hard Burn** (an ark accelerates and rams).
**Adaptation:** **Refit Doctrine** (faster refit) · **Captured Pattern** (a wreck of another civilization's ship unlocks one captured design) · Scrap Swarm (wrecks yield free Gnaw drones).
**Combat:** Ablative Ice · Net Doctrine (nets stack) · **Boarding Drill** (Boarders can capture stations).

### Their weak spots
- **Static defense is weak:** arks have to unlock to move and are fragile while moving.
- **Refitting takes time:** a surprise fleet of the wrong type can hit before they adapt.
- **Salvage dependence:** research stalls if nobody fights near them.
- **Boarders are fragile** (answered by TRACK and AREA).

---

## 6. Does everyone answer everything?

| Threat | Compact | Lattice | Seedfold | Tidewrights | Cometborn |
|---|---|---|---|---|---|
| **SWARM** | Scatter Corvette | Prism | Spitter | Crest | Chaff Barge |
| **DIVE** | Spine Frigate, Flak Sat | Sentry Array | Flit | Counterwave | Flak Skiff |
| **ARMOR** | Lance Cruiser, Lance Sat | Needle (and Motes) | Spore Seeder (and Skitters) | Undertow | Harpoon, Boarding Barge |
| **STEALTH** | Surveyor, Picket Sat | Eye | Whisker | Ripple, Pulse Buoy | Sensor Skiff |
| **SUPPORT** | Jammer | Static | Hush | Dissonance | Jangle Barge |
| **SIEGE (stations)** | Hammer | Arbiter Lens, Lens Array | Corroder | Slingwright | Powder Hulk |
| **AREA (clumps)** | Hornet | Monolith | Glider | Skim | Corsair Skiff |
| **Rock-hiders** | Rockhound | Cleaver | Borer | Sunder | Ram Hulk |
| **Their own trick** | EMP (Jammer) | Cut links (Static, Hornet raids) | Hunt burrowers (Rockhound, Sunder) | Dispel (Null Buoy, fast strikes on Anchors) | Strike while refitting (any fast fleet) |

**What the table shows:** every threat has an answer unit in every civilization. The *same threat* is answered by completely different tools in each one (a cloud, a beam, a creature, a gravity burst, a refit hull).

## 7. Implementation notes

- All five are built with the existing **civilization mechanics engine**, one module per civilization. Each civilization defines its own roster, production flow and tech structure, so there is no shared "role template" for units.
- **Special counters** (Charge, Biomass, Resonance, Salvage) use the same kind of per-civilization counter as the Fracture's Reptilian Captives and Symbiote Biomass.
- Every unit, structure and satellite gets a **Beats / Loses to** tag in data. An **automated test** checks that every civilization has an answer unit for every tag in section 0, and that no unit has an empty *Loses to*.
- Naming is deliberately different across civilizations (industrial English, designations, organic names, musical names, patchwork names), so players can recognise a civilization from a single unit name.
