# Civilization report: units, stations and technologies

Companion to [SPACE_GAME_PLAN.md](SPACE_GAME_PLAN.md). It replaces the earlier `SPACE_CIV_TREES.md`. This is a design draft: it says what each thing is, how it works and why it exists. It has no balance numbers yet, except a few that come straight from The Fracture's rules, which are marked. Nothing here is built.

> **STATUS: being rewritten.** Two things in this draft are out of date:
> 1. It uses **20 types**. The math in [SPACE_TYPE_MATH.md](SPACE_TYPE_MATH.md) shows that **16 types with 14 units per civilization** is better: every civilization gets every type and two counters for every type.
> 2. It still has **shared structure** between the civilizations (every civilization has an HQ, an extractor, a research building, a trade building and a worker, and they share the same four resource names). The rule is now that **nothing is shared except the types.** The rewrite will give each civilization its own economy, production, research, trade and expansion systems.
>
> Until then, treat the unit lists below as a draft of *flavour*, not of the final roster.

**Contents:** 1. Premise · 2. The type system · 3. Meridian Compact · 4. The Lattice · 5. The Seedfold · 6. The Tidewrights · 7. The Cometborn · 8. Does everyone answer everything? · 9. Notes for building it

---

## 1. Working premise (placeholder, to be replaced by your story)

I needed a reason for all five peoples to be in the same place, so that every unit has a believable reason to exist. This is my placeholder. If your own story differs, the reasons below are the part to rewrite.

**The Fracture.** A world broke apart, and the asteroid belt is what is left of it. The four resources are the world's remains:
- **Ore** is its crust.
- **Oil** (the game's ice and volatiles) is its frozen seas.
- **Aetherite** is its crystallised core.
- **Rift Crystals** are the wound itself, formed where the world split. They are rare and strange.

Five peoples have come to the wreckage, each for a different reason:

| People | Why they are here |
|---|---|
| **Meridian Compact** | Survivors. Crews of the survey and evacuation fleet that was in orbit when the world broke. They want to settle and rebuild. |
| **The Lattice** | The world's own automated industry and defence network, which survived in the rock. It is finishing its last order: restore the world from its own pieces. |
| **The Seedfold** | Life from the world's deep seas, thrown into vacuum when it broke. It adapted to eat ice and starlight, needs no machines and treats rock as soil. |
| **The Tidewrights** | Outsiders. They feel space as a sea of tides, and the Fracture is a storm in it. They came to calm it, or to learn from it. |
| **The Cometborn** | Nomads from the outer dark whose ice-arks follow long orbits. The Fracture threw comets and wrecks onto new paths, and they follow what falls. |

Every unit below has a *Why it exists* line in terms of that history.

---

## 2. The type system: 20 types, two per unit

### 2.1 How it works

- There are **20 types** (table below). Every type has a short list of what it beats and what beats it.
- **Every unit has two types, a main type and a second type.** Example: the Compact's Hornet is *Dive / Blast*, a fast striker that fires cluster missiles.
- **The main type decides the counter.** If the attacker's main type beats the defender's main type, the attacker deals +50% damage. If the defender's main type beats the attacker's, the attacker deals −33%.
- **The second type adds a smaller effect**, using the same web against the defender's main type (about +20% or −15%). It gives the unit its flavour and keeps two units with the same main type from playing the same.

**Why the counters can't fail.** Each civilization has about 14 units, so it can't field all 190 possible pairs. The rule is: **every civilization's *main* types, taken together, must beat every one of the 20 types.** The second types are free to be chosen for variety. This is checked by script, not by hand. For the rosters below the check passes: all 71 units have a different pair of types, and every civilization has an answer to every type. The same check will become an automated test that fails if a future change breaks it.

The minimum set of main types that beats everything has only 7 types (Flak, Swarm, Blast, Sniper, Shield, Hider, Cracker), so there is plenty of room for each civilization to choose its own.

### 2.2 The 20 types

| Type | What it is | Beats | Loses to |
|---|---|---|---|
| **Line** | Balanced mid-size warship | Dive, Support, Boarder | Carrier, Armor, Hider |
| **Dive** | Fast striker and raider | Blast, Siege, Piercer | Line, Flak, Trap, Hider |
| **Flak** | Interceptor and point-defense | Dive, Carrier, Cracker | Armor, Shield |
| **Carrier** | Launches small craft | Line, Sniper, Hider | Flak, Piercer, Jammer, Boarder |
| **Swarm** | Many cheap bodies | Armor, Piercer, Siege | Blast, Trap, Support |
| **Armor** | Bulk and heavy plating | Flak, Blast, Line | Swarm, Piercer, Boarder |
| **Piercer** | Anti-armor weapons | Armor, Carrier, Shield | Dive, Swarm |
| **Siege** | Breaks stations | Trap, Hider, Hauler | Dive, Swarm, Boarder, Stealth |
| **Blast** | Area damage | Swarm, Stealth, Boarder | Dive, Armor, Shield |
| **Sniper** | Long range, fragile | Support, Detector, Jammer | Carrier, Shield, Stealth |
| **Jammer** | Silences abilities, cuts links | Shield, Carrier, Detector | Sniper, Support |
| **Shield** | Projects protection onto others | Flak, Sniper, Blast | Piercer, Jammer, Cracker |
| **Trap** | Mines, nets, area denial | Dive, Swarm, Hauler | Siege, Detector, Cracker |
| **Boarder** | Captures damaged ships | Armor, Siege, Carrier | Line, Blast |
| **Stealth** | Hidden strikers | Siege, Support, Sniper | Blast, Detector, Support |
| **Detector** | Reveals hidden things | Stealth, Trap, Hider | Sniper, Jammer |
| **Hider** | Burrows or anchors in rock to ambush | Dive, Line, Hauler | Carrier, Siege, Detector, Cracker |
| **Cracker** | Breaks rock cover, flushes out hiders | Hider, Trap, Shield | Flak |
| **Support** | Repair, healing, buffs | Swarm, Jammer, Stealth | Line, Sniper, Stealth |
| **Hauler** | Mines, builds, trades | (nothing: it is a target) | Siege, Trap, Hider |

Every type is beaten by at least two others, except Cracker, which only Flak beats. Every civilization has a Flak-main unit, so Cracker is always answerable. Hauler is a target and beats nothing.

---

## 3. The Meridian Compact (humans)

### Who they are and what they want
The crews of the evacuation fleet. They survived by being practical: everything is bolted together from standard parts, every ship can be repaired by its crew, and every decision goes through a council of ship captains. They want to settle the belt and make it safe, and they see the other peoples as neighbours to bargain or fight with.

### How they play
- **Economy:** Tugs mine Ore and Oil (ice) and deliver them to Smelters. Aetherite pays for research and Rift Crystals pay for capital ships. Supply comes from Habitat Rings. *From The Fracture's Humans:* loads of 18, extraction 45% faster within 10 units of an Engineering Bay or Slipway and 15% faster elsewhere.
- **Production:** three tiers (small craft, medium hulls, capitals). Production stations take physical **add-ons** that unlock specific ships.
- **Research:** the Engineering Bay, one tech at a time, with prerequisites.
- **3D identity:** weapons fire in arcs. A ship above or below a Bastion's arcs is safe until Gyro Mounts is researched. Fleets are strongest stacked in a flat **deck**.
- **What makes them different:** they are the only civilization with a unit of almost every kind. In exchange everything is slow to change, because add-ons take time to build.

### Stations and satellites

**Command Deck.** The headquarters. It builds Tugs and has the *Recon Sweep* ability. *How it works:* every other station needs a Deck to exist, and if it is lost, no more Tugs can be built until another is built. *Recon Sweep reveals an area for 8 seconds, with a 60-second cooldown (from The Fracture's Humans).* Weak to Siege and Boarder.

**Habitat Ring.** Housing for the crews. *How it works:* each ring raises the supply cap. The ring spins, and when it is destroyed the crew inside is lost. Weak to Dive raids and Siege.

**Smelter.** The drop-off point. *How it works:* Tugs deliver Ore and Oil here. Placing it near a Drill Platform shortens trips. Weak to Dive.

**Drill Platform.** The extractor. *How it works:* clamps onto a rock and Tugs bring the load to a Smelter. Once Borehead Engineering is researched it keeps working after the rock is mined away. Weak to Dive.

**Fabrication Yard.** Builds small craft (Surveyor, Hornet, Spine Frigate, Mender, Shade, Jammer). *How it works:* the **Flak Spine** add-on unlocks the Spine Frigate, and the **Cloak Lab** add-on unlocks the Shade. Weak to Siege.

**Slipway.** Builds medium hulls (Lancer, Scatter Corvette, Lance Cruiser, Bulwark, Hammer, Rockhound, Freighter). *How it works:* the **Munitions Rack** add-on unlocks the Hammer and the Lance Cruiser, and the **Armor Foundry** add-on unlocks the Bulwark. Weak to Siege.

**Dockyard Gantry.** Builds capital ships. *How it works:* a huge frame needing Rift Crystals. The Dreadnought needs it and the Dreadnought Charter tech. Weak to Siege and Boarder.

**Engineering Bay.** Research. *How it works:* all Compact technologies are researched here, one at a time. Weak to Siege.

**Trade Exchange.** Trade. *How it works:* Freighters carry cargo between Exchanges and earn more coin the longer the trip, and more when escorted. Weak to Dive.

**Bastion.** A defence station. *How it works:* fixed gun arcs, strong against what flies into them. It has blind cones above and below until Gyro Mounts is researched. Weak to Siege, and to ships above or below its arcs.

**Picket Satellite.** A floating sensor ring. *How it works:* cheap, gives vision and detection in a sphere, and shares it with the fleet. Weak to Dive.

**Flak Satellite.** A floating point-defence turret. *How it works:* shoots fast ships that come near a station. Weak to Armor and Blast.

**Lance Satellite.** A floating anti-armor gun. *How it works:* a single heavy shot at capital ships. Costs Rift Crystals. Weak to Swarm and Dive.

**Relay Satellite.** *How it works:* extends supply range and repair range, so Menders and Tugs can work further from a station. Weak to Dive.

### Units

**Tug** (Hauler / Support). Mines, builds and repairs hulls. *How it works:* the Compact's only worker. It carries loads to a Smelter, builds stations, and repairs ships it is next to. *Why it exists:* the survey fleet's tugs were mining tugs with welding crews. Every crew member can weld, so the workers are also the repair force.

**Freighter** (Hauler / Armor). A trade ship. *How it works:* carries cargo between Trade Exchanges. Armored, so a convoy survives a raid long enough to be rescued. *Why it exists:* convoys were the first thing belt raiders went for, so the Compact armored its freighters.

**Surveyor** (Detector / Dive). A fast scout with sensors. *How it works:* sees a large area, reveals stealth and cloaks, and can outrun most things. *Why it exists:* the evacuation fleet's first need was charts of the debris, and the scouts that made them had to outrun what they found.

**Lancer** (Line / Sniper). The standard warship. *How it works:* balanced hull, balanced gun, with a long-range shot. *Why it exists:* the escorts that guarded the evacuation convoys became the general warship. One gun, easy to build, easy to replace.

**Hornet** (Dive / Blast). A fast raider with cluster missiles. *How it works:* quick, strikes miners and artillery, and its missiles hit groups. *Why it exists:* clearing drone nests out of the debris used cluster-missile skiffs. Once the nests were gone, the same skiffs became raiders.

**Spine Frigate** (Flak / Line). An interceptor. *How it works:* rapid-fire flak that shoots fast ships and, with Suppressive Fire, slows them. *Why it exists:* rock fragments and raiders killed unarmed ships, so convoy ships grew point-defence spines. The spines became a ship of their own.

**Scatter Corvette** (Blast / Trap). An area-damage ship that leaves a mine cloud. *How it works:* fires a shrapnel cone and drops short-lived mines behind it. Good against swarms. *Why it exists:* miners clear rock with blasting charges and a shrapnel cone, and mine-layers guarded the work sites. They were combined.

**Lance Cruiser** (Piercer / Armor). An anti-capital ship. *How it works:* slow, with a cutting lance that does huge damage to hulls. *Why it exists:* shipbreaker lances were used to cut up wrecks in the salvage yards. Mounted on a hull they became the Compact's answer to big ships.

**Bulwark** (Armor / Shield). A heavy escort. *How it works:* thick plating and a shield that covers nearby ships. *Why it exists:* converted ice-hauler hulls with extra plating, built to protect convoys from heavy raiders.

**Hammer** (Siege / Sniper). Artillery. *How it works:* **Siege Mode**: deploys on stabilisers, can't move, range ×1.6 and splash (*from The Fracture's Humans; undeploying takes 3 s*). *Why it exists:* demolition platforms used to break up rock too big to mine. Pointed at enemy stations, they do the same job.

**Mender** (Support / Flak). A repair tender. *How it works:* repairs ships and has *Stim Field*, which gives nearby ships +40% rate of fire for 6 s at the cost of 10% of their health (*from The Fracture's Humans*). Its flak defends it. *Why it exists:* rescue and repair tenders kept the evacuation fleet alive, and debris storms forced them to carry their own guns.

**Shade** (Stealth / Boarder). A cloaking commando ship. *How it works:* *Cloak* for 15 s. The first shot from cloak does triple damage (*from The Fracture's Humans*). *Why it exists:* security teams boarded derelicts silently to avoid alerting guard systems. Those teams became the Compact's ambush force.

**Jammer** (Jammer / Detector). A disruption ship. *How it works:* an EMP pulse silences abilities, breaks cloaks and drops link networks (such as the Lattice's) for a few seconds. *Why it exists:* traffic-control ships had to silence rogue beacons and runaway drones. The EMP is the same tool.

**Rockhound** (Cracker / Piercer). A rock-breaker. *How it works:* seeker torpedoes that detonate inside cavities and flush out units hiding in rock. *Why it exists:* prospectors use bore-torpedoes to map cavities. Pointed at an ambush, the same torpedoes dig it out.

**Dreadnought** (Armor / Carrier). The flagship. *How it works:* huge, launches Hornets from bays, and costs Rift Crystals. *Why it exists:* the Compact's tradition is to turn a shipyard hull into the flagship, because the shipyard was the one thing that could build anything. It carries Hornets because they were the cheapest way to project force.

### Technologies (all at the Engineering Bay)

**Modular Extraction.** Tugs mine faster near stations. *Why:* standard drill kits. *(Humans' version from The Fracture.)*
**Borehead Engineering.** Deep mining: Drill Platforms keep producing after the rock is mined away. *Needs:* Modular Extraction and a Slipway. *Why:* so resources never truly run out.
**Convoy Contracts.** Freighters earn more coin when escorted. *Why:* insurers.
**Suppressive Fire.** Spine Frigate shots slow targets by 30% for 2 s. *Why:* pins raiders in the flak.
**Deck Doctrine.** Ships stacked in layers cover each other's arcs and gain armor. *Why:* the Compact's fleet drill from the evacuation. It breaks if the formation is split.
**Gyro Mounts.** Turret arcs reach above and below. Closes the blind cones. *Why:* the first 3D fighting showed the gaps.
**Field Repair.** Tugs and Menders repair ships in the field. *Why:* every crew can weld.
**Siege Mode.** Unlocks the Hammer's deployed mode. *Why:* the demolition platforms' stabilisers.
**Recon Sweep.** Unlocks the Command Deck's ability.
**Drop-Tank Boosters.** A burst of speed for a few seconds, then the ship is slower for a while. *Why:* disposable fuel tanks from the evacuation.
**Stim Protocol.** Unlocks the Mender's Stim Field.
**Dreadnought Charter.** Allows the Dockyard Gantry to build a Dreadnought. *Why:* a council vote that a flagship is worth the Rift Crystals.

### What beats their tricks
- **Add-ons are slow:** a fast surprise before the right add-on exists wins.
- **Arcs:** attackers from above or below the arcs, until Gyro Mounts.
- **Deck Doctrine:** break the formation with Dive and Blast.
- **Everything is crewed:** Boarders and Jammers hurt more here than elsewhere.

---

## 4. The Lattice (machines)

### Who they are and what they want
The world's own industry: ore-processing, defence, maintenance, all run by one network whose core is the **Kernel**. When the world broke, it did not stop. Its last standing order was to preserve the world's mass and restore it. It sees the belt as pieces to bring back together and the other peoples as fellow users of materials that belong in the plan. It is not hostile; it is thorough.

### How they play
- **Economy:** **no workers.** Siphons extract on their own. Ore and Aetherite are the main flows. Oil is coolant, spent by Overclock. Rift Crystals upgrade the Kernel. The special counter is **Charge**, which is also supply. *From The Fracture's Machines:* extraction is 50% faster when linked to the Kernel within 10 units, and 10% when isolated.
- **Production:** every station needs a **link** back to the Kernel. A cut link shuts that part of the network down. Small drones **merge** into heavier ones at a Merge Cradle.
- **Research:** the Compiler runs several **Protocols** at once, and each can be switched off again.
- **3D identity:** links are straight lines of sight, so **rock blocks them**. Nodes grow on rock and link through open space in any direction.
- **What makes them different:** no workers, no fast ships, and no one unit that matters. They are strongest when the network is intact and weakest when it is cut.

### Stations and satellites

**Kernel.** The core. *How it works:* stores Charge, and every link traces back to it. If it is lost, nodes go dormant after 60 seconds, unless a Seed Node is promoted to a new Kernel (costs Rift Crystals). Weak to Siege.

**Seed Node.** Cheap expansion. *How it works:* grows onto a rock, extends the link range, and hosts a Siphon. It must link back or it is dormant. Weak to Dive and Jammer.

**Siphon.** The extractor. *How it works:* mines on its own with no worker, faster the more links it has. Weak to Dive.

**Capacitor.** *How it works:* raises the Charge cap (supply) and stores Charge for Overclock. Weak to Dive.

**Forge.** Builds small drones (Weaver, Courier, Mote, Eye, Cleaver). *How it works:* needs a link and Charge to produce. A cut link stops it. Weak to Jammer (cut link).

**Merge Cradle.** Builds and merges medium and heavy forms (Cluster, Prism, Sentry Array, Needle, Monolith, Arbiter Lens, Static, Nanite Cloud, Hive Drone). *How it works:* four Motes merge into a Cluster, and Clusters merge into a Monolith. Weak to Siege.

**Compiler.** Research. *How it works:* runs Protocols in parallel. Each costs Aetherite and keeps costing a small amount of Charge while on. Weak to Jammer.

**Beam Pylon** (satellite). *How it works:* a floating relay that extends link range and gives a clear line past rocks. Weak to Dive and Jammer.

**Mirror Satellite.** *How it works:* reflects enemy beams and denies a zone. Weak to Piercer and Siege.

**Lens Array.** A structure that kills structures. *How it works:* a long-charge beam with huge range; it can't move or fire at fast things. Weak to Dive and Swarm.

**Barter Node.** Trade. *How it works:* Couriers carry materials to other civilizations' markets, with no coin on the Lattice's side: it takes goods in exchange. Weak to Dive.

**Recycler.** *How it works:* turns wrecks (anyone's) into Ore at once. Weak to Dive.

### Units

**Weaver** (Hauler / Cracker). The builder. *How it works:* grows nodes by boring them into rock. It does not mine. *Why it exists:* the world's maintenance drones laid cable and drilled anchor holes, and that is how nodes are made.

**Courier** (Hauler / Dive). A fast trade drone. *How it works:* carries goods between Barter Nodes and other civilizations. *Why it exists:* the network's message-and-parts runners. With no coin of its own, trade is how the Lattice gets what it can't make.

**Mote** (Swarm / Dive). A tiny drone. *How it works:* cheap, fast, and effective in numbers against armor and artillery. Four merge into a Cluster. *Why it exists:* the world's inspection and cleanup swarm. The Lattice learned that numbers beat quality.

**Cluster** (Swarm / Shield). Four Motes merged. *How it works:* a shared shield and a heavier gun. *Why it exists:* Motes in debris storms clumped together for protection, and the network made that permanent.

**Prism** (Blast / Sniper). A beam ship. *How it works:* a refracting beam that hits everything in a line. *Why it exists:* the world's solar-power relays used mirrors to focus sunlight, and the same mirrors focus a weapon.

**Sentry Array** (Flak / Trap). Point defence. *How it works:* a deployable drone that shoots fast things and lays a beam net. *Why it exists:* the world's anti-meteor defence, now pointed at raiders.

**Needle** (Sniper / Piercer). A rail gun. *How it works:* charges for a few seconds, then a slug that can pierce a capital ship's hull from a long way off. *Why it exists:* the world's mass-driver, built to throw ore off-world, now throws slugs.

**Monolith** (Armor / Jammer). A heavy form. *How it works:* merged from Clusters, with a shield that recharges between fights, and an interference field that jams enemy targeting nearby. *Why it exists:* the ore-processing hulls were the biggest things the network owned. The interference is a leftover of their processing.

**Arbiter Lens** (Siege / Blast). Deployed beam artillery. *How it works:* deploys, then fires a wide beam that hurts structures and things around them. *Why it exists:* the world's orbital laser cut dangerous debris. It still cuts what is in the way.

**Eye** (Detector / Support). A sensor drone. *How it works:* scans for stealth, extends line of sight, and shares vision with every linked unit. *Why it exists:* the world's survey sensors. The network treats vision as shared, so one Eye serves everyone.

**Static** (Jammer / Swarm). A noise swarm. *How it works:* silences abilities, **cuts enemy links and beams**, and scrambles shields. *Why it exists:* the network was built to survive attacks on its own links, so it learned to attack other people's.

**Cleaver** (Cracker / Swarm). A drill swarm. *How it works:* bores into rock and flushes out units hiding or anchored there. *Why it exists:* the mining swarms of the old world, repurposed to dig out hiders.

**Nanite Cloud** (Support / Swarm). *How it works:* a drifting cloud that repairs and shields everything inside it. *Why it exists:* maintenance nanites that kept the world's machines running.

**Hive Drone** (Carrier / Swarm). *How it works:* launches and recovers Motes, so a Hive Drone can keep a front supplied with them. *Why it exists:* the transports that once carried Motes to job sites now carry them to fights.

### Protocols (technologies, researched at the Compiler)

**Link Doctrine.** Extraction is faster the more links a Siphon has. *Why:* a better-connected node is better informed.
**Autonomous Deep Drilling.** Deep mining: Siphons keep producing after the rock is mined away. *Why:* so resources never truly run out.
**Barter Protocol.** Unlocks trade with other civilizations at the Barter Node.
**Cold Storage.** Bigger Capacitors. *Why:* the old world's reserve banks.
**Redundant Paths.** Links reroute around a cut. *Why:* the network was designed to survive attacks on its links. It weakens Static and Jammers.
**Recall.** Teleports units back to a Kernel or Node. *Why:* the world's emergency evacuation routine.
**Fortress Mode.** Nodes harden and can't move. *Why:* the world's defence routine. *(From The Fracture's Machines.)*
**Mass Replication.** Forges build Motes in batches. *Why:* the cleanup swarms were built in bulk.
**Overclock.** Units and nodes work faster for 20 s, at the cost of Oil and Charge. *Why:* emergency power routing. *(From The Fracture's Machines.)*
**Beam Focus.** Beams chain between linked units. *Why:* the solar relays' coordination.
**Mirror Plating.** Reflects part of beam damage. *Why:* heat protection.
**Distributed Shielding.** A shield shared across a cluster. *Why:* storm protection.

### What beats their tricks
- **The network:** cut links with Jammers or raiders, kill Beam Pylons, block line of sight with rock.
- **No fast ships:** Dive raids on Siphons and Capacitors.
- **Mirror Satellites:** Piercer.
- **Mass:** Blast units wipe out Motes, and Monoliths are weak to Piercer and Swarm.

---

## 5. The Seedfold (void-born)

### Who they are and what they want
Life from the world's deep seas. When the world broke, spores and deep creatures were thrown into vacuum. Over generations they adapted to feed on ice and starlight, and they have no technology: their bodies are the tools. They don't see rock as terrain, they see it as soil. They want to grow, and the belt is the first place in a long time with room.

### How they play
- **Economy:** **Gleaners** harvest ice and rock into **Biomass** at Blooms. Oil (ice) is the main flow, Aetherite is light, Ore is bone, and Rift Crystals pay for mutations. *The Fracture's Symbiotes already use a Biomass counter.*
- **Production:** Brood Pits hatch only **larvae**. Larvae **morph** into adult forms in a Cocoon, and the choice is permanent. Everything is **grown**: structures take time and can't be rushed, but they repair themselves.
- **Research:** the Gene Vault offers **Mutations**, and every slot is **one of two** exclusive choices.
- **3D identity:** creatures **burrow into rock** (hidden and healing) and strike out of it. No long-range weapons.
- **What makes them different:** no ships, no machines, no ranged artillery. They win by ambush, numbers and regeneration.

### Growths and clouds

**Heartseed.** The headquarters. *How it works:* grows from a seed onto a rock and takes a while to mature. Everything depends on it. Weak to Siege.

**Bloom.** The feeding point. *How it works:* Gleaners deliver Biomass here. It also raises supply. Weak to Dive.

**Root-Tap.** The extractor. *How it works:* grows into a rock and can't move. Weak to Cracker-type attacks that cut the root, and to Siege.

**Brood Pit.** *How it works:* hatches larvae (Skitter, Flit, Wriggler). Weak to Siege.

**Cocoon.** *How it works:* morphs a larva into an adult in about 20 seconds. The adult is committed: no going back. Weak to Siege.

**Great Womb.** *How it works:* hatches the giants (Leviathan) and the heavy forms. Weak to Siege.

**Gene Vault.** Research. *How it works:* offers Mutations as paired choices. Weak to Siege.

**Den.** *How it works:* a burrow shelter inside rock. Units in it are hidden and heal quickly. Weak to Cracker and Blast.

**Thorn Hedge.** *How it works:* a static defence grown on a rock, spearing anything close. Weak to Siege and Piercer.

**Spore Mine** (floating). *How it works:* drifts near a station and bursts when enemies come close. Weak to Detector and Flak.

**Pollen Cloud** (floating). *How it works:* gives vision and slows enemies in it. Weak to Blast.

**Exchange Bloom.** Trade. *How it works:* Pollen Couriers carry spores to other peoples' markets. Weak to Dive.

### Units (larva → adult)

Larvae are made at the Brood Pit: **Gleaner**, **Skitter**, **Flit** and **Wriggler**. A Wriggler has no type of its own and is not a combat unit; it only becomes a heavy form. Morph paths: Skitter → Spitter, Glider or Borer. Flit → Whisker, Nursemaid or Drift Moth. Wriggler → Leviathan, Corroder, Hush or Spore Seeder.

**Gleaner** (Hauler / Hider). The worker. *How it works:* harvests ice and rock films and grows structures, and can hide in rock when threatened. *Why it exists:* the grazers of the old seas. Everything else in the ecology feeds on or from them.

**Pollen Courier** (Hauler / Trap). *How it works:* carries spores to other markets and leaves a sticky pollen trail behind. *Why it exists:* pollen-carriers moved spores between blooms. Other peoples value the spores, and that is the Seedfold's trade.

**Skitter** (Swarm / Hider). *How it works:* hatched in broods of 6, each fragile. Hides in rock. *Why it exists:* the old seas' breeding strategy was to hatch thousands and let a few survive.

**Spitter** (Blast / Swarm). *How it works:* an acid cloud that lingers and hurts everything inside. *Why it exists:* adult grazers evolved acid to dissolve rock films. It works as a weapon.

**Glider** (Dive / Hider). *How it works:* fast winged strikers that hit workers, artillery and stations' weak points, then retreat into rock. *Why it exists:* the predators of the old seas.

**Borer** (Cracker / Hider). *How it works:* tunnels through rock and flushes out hiding enemies. *Why it exists:* burrowing grubs that chewed through rock to feed on mineral veins.

**Flit** (Flak / Swarm). *How it works:* a flock that intercepts fast ships and projectiles by colliding with them. *Why it exists:* flocking is the nests' protection against debris and predators.

**Whisker** (Detector / Hider). *How it works:* senses chemicals and vibrations through rock, so it sees hiders and stealth. *Why it exists:* feeders that find food by scent through stone.

**Nursemaid** (Support / Shield). *How it works:* a healing secretion and a hardening film on allies. *Why it exists:* the caretaker caste that keeps the broods alive.

**Leviathan** (Armor / Support). *How it works:* huge and regenerates, so it is hard to kill if left alone. *Why it exists:* an old apex grazer that grew enormous because nothing could eat it.

**Corroder** (Siege / Hider). *How it works:* slow acid that eats structures, and burrows next to its target. *Why it exists:* metal-eating scavengers that fed on wrecks, now turned on stations.

**Hush** (Jammer / Stealth). *How it works:* a pheromone fog that confuses enemies for a few seconds and hides what is inside. *Why it exists:* they communicate by scent, and a confusion cloud is their natural defence.

**Spore Seeder** (Trap / Piercer). *How it works:* plants spores in a hull that do damage over time and slow the enemy's production. *Why it exists:* the parasite niche. It is how the Seedfold deals with armor, because it has no lance.

**Drift Moth** (Stealth / Flak). *How it works:* mimics space debris, strikes, and its wings catch small projectiles. *Why it exists:* camouflage by mimicry is how small creatures survive.

### Mutations (technologies researched at the Gene Vault)

**No choice (economy):**
- **Symbiotic Roots.** Gleaners work faster near Blooms.
- **Taproot.** Deep mining: Root-Taps regrow rock. *Why:* so resources never truly run out.
- **Pollen Trade.** Unlocks trade at the Exchange Bloom.

**Pick one of each pair:**
- **Litters:** *Large Litters* (8 Skitters per brood, frailer) or *Hardened Litters* (4 Skitters, tougher).
- **Glands:** *Lingering Acid* (Spitter clouds last longer) or *Spreading Acid* (a Corroder's acid hops between structures).
- **Skin:** *Rock-Skin* (units can hide inside rock) or *Sunscale* (units regenerate in light but can't hide).
- **Wings:** *Updraft Wings* (Gliders strike from further) or *Hunting Wings* (Gliders go for Gleaners first).
- **Mind:** *Hive Whisper* (Hush covers a larger area) or *Pack Instinct* (broods share targets).
- **Morph:** *Rapid Pupation* (morphing twice as fast) or *Double Molt* (a stronger elite form, costs Rift).

*Why:* each pair is an evolutionary trade-off. Taking one means giving up the other.

### What beats their tricks
- **No range:** anything that outranges them wins. Forward Thorn Hedges and Spore Mines help.
- **Rock-Skin:** Cracker and Blast units dig them out.
- **Slow growth:** an early raid on a Bloom or Heartseed hurts.
- **Armor:** they only have Skitters and Spore Seeders as an answer.

---

## 6. The Tidewrights (field-technology aliens)

### Who they are and what they want
Outsiders who feel space as a sea of tides. The Fracture sent a shock wave through it, and they came the way sailors come to a storm. They don't build with metal. They **sing** matter into shape, hold structures in place with gravity, and think the belt is a wound in the tide that should be calmed. They want harmony, and they are quite willing to impose it.

### How they play
- **Economy:** **Tide-Pumps** pull Aetherite and Rift Crystals out of rock by gravity, with no workers. Ore is only **ballast**, to anchor stations. The special counter is **Resonance**, built by keeping units in harmony near a Well.
- **Production:** constructs are **sung** into being at a Well, and only inside an **Anchor's** radius. Singing takes longer far from a Well. Stations have no hull; they are fields held by gravity.
- **Research:** the Archive of Tides has three *chords*, Pull, Push and Hold, each three notes deep, plus a short economy line.
- **3D identity:** wells are spheres. **Slingshots** boost ships around Anchors and rock, and the same fields throw asteroids.
- **What makes them different:** few units, each strong, and strongest near their Wells. They control the battlefield by pulling, pushing and pinning.

### Fields and buoys

**Sounding Anchor.** The headquarters. *How it works:* needs a very heavy rock. It is the main well and the source of Resonance. Weak to Siege, and to the loss of its rock.

**Lesser Anchor.** Expansion. *How it works:* needs a heavy rock. It extends the area where constructs can be sung. Weak to Siege.

**Tide-Pump.** The extractor. *How it works:* pulls resources out of nearby rock with no worker, faster with Tidal Draw. Weak to Dive.

**Harmony Ring.** *How it works:* raises supply and builds Resonance. Weak to Jammer effects.

**Chorister Well.** Sings small constructs (Drawer, Ferry, Wake, Skim, Counterwave, Ripple). *How it works:* needs to be inside an Anchor's radius. Weak to Jammer effects (Null Field).

**Cadence Forge.** Sings medium constructs (Crest, Undertow, Mirage, Cadence, Dissonance, Sunder). Weak to Jammer effects.

**Grand Cadence.** Sings capitals (Breaker, Slingwright). Weak to Jammer effects.

**Archive of Tides.** Research. *How it works:* Harmonics are researched here. Weak to Siege.

**Pulse Buoy** (satellite). *How it works:* a floating buoy that reads gravity distortions, so it detects stealth and cloaks. Weak to Dive.

**Null Buoy** (satellite). *How it works:* dispels enemy fields and abilities nearby. Weak to Piercer.

**Lens Buoy** (satellite). *How it works:* focuses allied fire into one point. Weak to Dive.

**Weir.** A defence. *How it works:* a gravity trap that slows and pins ships. Weak to Blast and Piercer.

**Tidal Exchange.** Trade. *How it works:* Ferries carry cargo between tides. Weak to Dive.

### Constructs

**Drawer** (Hauler / Shield). The singer and builder. *How it works:* sets Anchors, builds fields, and doesn't mine. Carries a small shield. *Why it exists:* every settlement starts with someone who can hold a note.

**Ferry** (Hauler / Flak). *How it works:* rides the tides between anchors with cargo, and bends debris out of its path. *Why it exists:* tidal travel needs a hull that bends debris away.

**Wake** (Line / Shield). The general construct. *How it works:* balanced, with a shield. *Why it exists:* the basic note that holds shape. The wake behind moving harmony is protection.

**Skim** (Dive / Jammer). *How it works:* slingshots around Anchors at speed, and its passage upsets weak fields. *Why it exists:* messengers who ride the tide at speed.

**Crest** (Blast / Jammer). *How it works:* a gravity burst pulls groups together, then crushes them. *Why it exists:* the "breaking wave", a ritual defence.

**Counterwave** (Flak / Shield). *How it works:* bends projectiles away from allies. *Why it exists:* a counter-note that cancels incoming waves.

**Breaker** (Armor / Blast). *How it works:* a shielded, hull-less titan that absorbs fire and strikes back in an area. *Why it exists:* the breakwater, a heavy note that absorbs storms.

**Undertow** (Piercer / Blast). *How it works:* collapses a gravity lance onto a hull, with a burst. *Why it exists:* the hidden current that drags ships down.

**Mirage** (Stealth / Shield). *How it works:* bends light around itself and a nearby ally. *Why it exists:* the shimmer of heated space, used to scout and escape.

**Ripple** (Detector / Sniper). *How it works:* reads gravity distortions from a long way off, so it sees stealth and cloaks. *Why it exists:* the Tidewrights' main sense is feeling tides.

**Cadence** (Support / Line). *How it works:* a steady rhythm that repairs and shields allies, and a basic gun. *Why it exists:* keeps the choir in time.

**Dissonance** (Jammer / Shield). *How it works:* breaks enemy shields and silences abilities in an area. *Why it exists:* the discordant note, used to break rival harmonies.

**Sunder** (Cracker / Blast). *How it works:* shatters rock with resonance, flushing hiders and scattering pieces as damage. *Why it exists:* the same resonance that cracks stone frees Anchors from debris.

**Slingwright** (Siege / Carrier). *How it works:* hurls hollowed asteroids at structures, each carrying a small crew that bursts out on impact. Needs heavy rock nearby. *Why it exists:* moving rock is how the Tidewrights shape the belt. Throwing it at an enemy is the same act.

### Harmonics (technologies researched at the Archive of Tides)

**Pull chord**
- **Tidal Draw.** Tide-Pumps pull rock closer, mining faster.
- **Gravity Lens.** Crest and Weir pull harder and further.
- **Singularity Seed.** Crest crushes everything it pulls together.

**Push chord**
- **Repel Pulse.** An area push that scatters units.
- **Slingshot Lanes.** Units boost around Anchors and rock.
- **Ejecta Volley.** Cheaper, faster asteroid throws.

**Hold chord**
- **Stasis Ring.** Slows an area.
- **Mooring.** Pins one ship in place.
- **Null Field.** Silences and dispels in an area. It also hits friendly fields if misplaced.

**Economy**
- **Deep Draw.** Deep mining: Tide-Pumps keep working after a rock is mined away.
- **Tidal Commerce.** Unlocks trade at the Tidal Exchange.
- **Anchor Seeding.** Cheaper expansion Anchors.

*Why:* each chord is a technique the Tidewrights already used on their own tides. The belt is the first place they have used them against others.

### What beats their tricks
- **Anchors need heavy rock:** mine it out or shatter it and the Anchor falls.
- **Few units:** each loss hurts, and singing is slow away from Wells.
- **Null Field** hurts their own fields too.
- **No swarm:** they handle swarms with Crests and Weirs.

---

## 7. The Cometborn (nomads)

### Who they are and what they want
Nomads from the outer dark whose arks of ice follow comet orbits for generations. They arrive when comets are knocked loose. They believe nothing is waste and that wrecks belong to whoever reaches them first. They don't build bases, they carry them. They want what drifts, and they trade the rest.

### How they play
- **Economy:** **Ice Cutters** cut ice from comets and ice rock, and Oil is the main flow. **Wrecks are resources:** a Salvage Gantry turns wrecks into Ore and into **Salvage**, the special counter that pays for research. Aetherite is scarce. Rift Crystals come from wrecked cores.
- **Production:** there are no fixed stations. **Arks** fly. A hull is built once and fitted with a **rig** that decides its role. Any hull can be **refit** at a Rigging Yard or a Mother Ark in a few seconds, so the player can answer the enemy's fleet in the field.
- **Research:** the Reverse Lab runs **Lore**. Each Lore costs **Salvage**, and some need a wreck of a particular kind.
- **3D identity:** an ark can fly to any height. Moving a base is the fastest way to take a better position, and the most exposed.
- **What makes them different:** their units are hull plus rig. The same hull can become a different unit in seconds. They are weakest while moving or refitting.

### Arks, rigs and satellites

**Mother Ark.** The headquarters. *How it works:* flies. It builds Riggers, hulls and the first Rigging Yards, and can refit. Weak to Siege, and to Dive while in transit.

**Cargo Ark.** *How it works:* a mobile drop-off. It can follow the Cutters. Weak to Dive.

**Ice Cutter.** The extractor. *How it works:* clamps onto ice and cuts it. It can unclamp and move when the ice is gone. Weak to Dive.

**Bunk Ark.** *How it works:* raises supply. Weak to Dive.

**Raider Bay.** *How it works:* builds small hulls (Skiff, Rigger, Pedlar). Weak to Siege.

**Rigging Yard.** *How it works:* builds medium hulls (Barge) and **refits** any hull in a few seconds. Weak to Siege.

**Great Hull.** *How it works:* joins arks into a capital-class hull (the Hulk). Weak to Boarder and Piercer.

**Salvage Gantry.** *How it works:* takes wrecks and returns Ore and Salvage. Weak to Dive.

**Reverse Lab.** Research. *How it works:* Lore is researched here, paid for in Salvage. Weak to Siege.

**Floating Market.** Trade. *How it works:* Pedlars sell and buy anywhere, since the market moves. Weak to Dive.

**Burn Rig** (add-on). *How it works:* lets any ark lift off and fly to a new site. Weak to Jammer effects.

**Lantern Satellite.** *How it works:* a floating beacon that gives vision. Weak to Dive.

**Snare Net** (satellite). *How it works:* a net that slows and tangles ships that touch it. Weak to Blast.

**Decoy Satellite.** *How it works:* fakes an ark's signature, so enemies attack the wrong target. Weak to Detector.

### Hulls and rigs (units)

**Rigger** (Hauler / Boarder). *How it works:* builds, salvages and refits, and can board a derelict to claim it. *Why it exists:* the crew that keeps an ark alive also boards wrecks to strip them.

**Pedlar** (Hauler / Stealth). *How it works:* a trade ship that looks like debris until it docks. *Why it exists:* merchants who travel through pirate space disguise themselves as junk.

**Corsair** (Dive / Boarder). Skiff with a boarding hook. *How it works:* fast raider that steals Ore from enemy drop-offs. *Why it exists:* the hunters who chase ice use hooks to land on tumbling comets. The hooks also work on drop-offs.

**Net Skiff** (Flak / Jammer). *How it works:* net-guns slow fast ships and scramble guidance. *Why it exists:* nets catch ice and debris on long orbits, and they tangle other ships too.

**Sensor Skiff** (Detector / Line). *How it works:* a scouting lantern that sees stealth, and carries a basic gun. *Why it exists:* a scout who finds wrecks first gets the salvage.

**Mimic Skiff** (Stealth / Trap). *How it works:* hides as debris, and is strongest among wrecks. It leaves a bait wreck that explodes. *Why it exists:* wreck-hunters need to hide among wrecks, and baiting rivals is a tradition.

**Chaff Barge** (Blast / Shield). *How it works:* a debris cloud that hurts groups and shields allies behind it. *Why it exists:* an ark protects itself from micro-impacts with a cloud of ice grit.

**Harpoon Barge** (Piercer / Boarder). *How it works:* a harpoon that pierces a hull and tethers it, dragging the ship closer. *Why it exists:* harpoons anchor an ark to a comet and haul wrecks home.

**Boarding Barge** (Boarder / Carrier). *How it works:* carries boarding pods and **captures ships under half health**. *Why it exists:* salvaging a derelict is boarding. Doing it to a crippled ship is the same act.

**Tinker Barge** (Support / Cracker). *How it works:* repairs and refits in the field, and carries a drill kit. *Why it exists:* the arks are mended constantly, and the same crews break rock for ice.

**Jangle Barge** (Jammer / Carrier). *How it works:* seeds noise beacons that scramble orders and block beams. *Why it exists:* beacons guide an ark home, and noise beacons confuse pirates.

**Ice Hulk** (Armor / Trap). *How it works:* an ice-armored capital that sheds armor layers and leaves shards behind. *Why it exists:* arks wear thick ice shells against radiation. As a warship, the shell is armor.

**Ram Hulk** (Cracker / Armor). *How it works:* rams rock to break cover and flush out hiders. *Why it exists:* heavy hulls ram comets to anchor on them.

**Powder Hulk** (Siege / Boarder). *How it works:* a slow demolition hull that boards, then detonates. *Why it exists:* the Cometborn crack open derelicts with charges to reach the cargo. Against a station, it is the same job.

### Lore (technologies researched at the Reverse Lab, paid in Salvage)

**Economy**
- **Ice Cutting.** Cutters work faster.
- **Deep Comet Tap.** Deep mining: comets re-supply the Cutter, so ice never runs out.
- **Open Bazaar.** Unlocks trade at the Floating Market.

**Mobility**
- **Burn Rig.** Allows the Burn Rig add-on, so arks can lift off.
- **Convoy Drift.** Arks in formation protect each other.
- **Hard Burn.** An ark accelerates and rams.

**Adaptation**
- **Refit Doctrine.** Faster refits.
- **Captured Pattern.** Salvaging a wreck of another civilization's ship unlocks one captured design (it uses that civilization's types).
- **Scrap Swarm.** Wrecks give free small drones.

**Combat**
- **Ablative Ice.** Hulks shed armor layers and keep fighting.
- **Net Doctrine.** Nets stack.
- **Boarding Drill.** Boarders can capture stations, not just ships.

*Why:* Lore is learned from other people's ruins. A Cometborn researcher can only learn what has been salvaged, and that is why they have to fight near a wreck.

### What beats their tricks
- **Moving and refitting are the weak moments:** a fast fleet of the wrong type, hitting while they refit, wins.
- **Static defence is weak:** an ark can't both unlock and fight.
- **Salvage dependence:** if nobody fights near them, research stalls.
- **Boarders are fragile:** Flak and Blast kill them.

---

## 8. Does everyone answer everything?

For each type, the units in each civilization whose **main type** beats it. Every cell is filled, so every type has an answer in every civilization.

| Threat (main type) | Meridian Compact | The Lattice | The Seedfold | The Tidewrights | The Cometborn |
|---|---|---|---|---|---|
| **Line** | Bulwark, Dreadnought | Monolith, Hive Drone | Leviathan | Breaker | Ice Hulk |
| **Dive** | Lancer, Spine Frigate | Sentry Array | Flit, Spore Seeder | Wake, Counterwave | Net Skiff |
| **Flak** | Bulwark, Dreadnought | Monolith | Leviathan | Breaker | Ice Hulk |
| **Carrier** | Spine Frigate, Lance Cruiser, Jammer | Sentry Array, Static | Flit, Hush | Counterwave, Undertow, Dissonance | Net Skiff, Harpoon Barge, Boarding Barge (+1) |
| **Swarm** | Scatter Corvette, Mender | Prism, Nanite Cloud | Spitter, Nursemaid, Spore Seeder | Crest, Cadence | Chaff Barge, Tinker Barge |
| **Armor** | Lance Cruiser | Mote, Cluster | Skitter | Undertow | Harpoon Barge, Boarding Barge |
| **Piercer** | Hornet | Mote, Cluster | Skitter, Glider | Skim | Corsair |
| **Siege** | Hornet, Shade | Mote, Cluster | Skitter, Glider, Drift Moth | Skim, Mirage | Corsair, Mimic Skiff, Boarding Barge |
| **Blast** | Hornet, Bulwark, Dreadnought | Monolith | Glider, Leviathan | Skim, Breaker | Corsair, Ice Hulk |
| **Sniper** | Shade | Hive Drone | Drift Moth | Mirage | Mimic Skiff |
| **Jammer** | Mender | Needle, Nanite Cloud | Nursemaid | Cadence | Tinker Barge |
| **Shield** | Lance Cruiser, Jammer, Rockhound | Static, Cleaver | Borer, Hush | Undertow, Dissonance, Sunder | Harpoon Barge, Jangle Barge, Ram Hulk |
| **Trap** | Surveyor, Hammer, Rockhound | Arbiter Lens, Eye, Cleaver | Borer, Whisker, Corroder | Ripple, Sunder, Slingwright | Sensor Skiff, Ram Hulk, Powder Hulk |
| **Boarder** | Lancer, Scatter Corvette | Prism | Spitter | Wake, Crest | Chaff Barge |
| **Stealth** | Surveyor, Scatter Corvette, Mender | Prism, Eye, Nanite Cloud | Spitter, Whisker, Nursemaid | Crest, Ripple, Cadence | Sensor Skiff, Chaff Barge, Tinker Barge |
| **Detector** | Jammer | Needle, Static | Hush | Dissonance | Jangle Barge |
| **Hider** | Surveyor, Hammer, Rockhound | Arbiter Lens, Eye, Cleaver (+1) | Borer, Whisker, Corroder | Ripple, Sunder, Slingwright | Sensor Skiff, Ram Hulk, Powder Hulk |
| **Cracker** | Spine Frigate | Sentry Array | Flit | Counterwave | Net Skiff |
| **Support** | Lancer, Shade | Needle | Drift Moth | Wake, Mirage | Mimic Skiff |
| **Hauler** | Hammer | Arbiter Lens | Corroder, Spore Seeder | Slingwright | Powder Hulk |

Cracker is only beaten by Flak, and every civilization has a Flak-main unit: Spine Frigate, Sentry Array, Flit, Counterwave and Net Skiff.

## 9. Notes for building it

- **A "Weak to" line on a station or satellite** is guidance for what hurts it most, in terms of the types. Stations don't have types of their own. Whether a Jammer-style effect cuts a link or a Null Field dispels a well is a rule of that ability, not of the type web.
- **Each civilization is a module** in the civilization mechanics engine, with its own roster, production flow and research structure. There is no shared unit template.
- **The counter check** (every civilization's main types beat all 20 types, no unit has an empty "loses to" list, no two units share a pair) becomes an automated test.
- **Special counters** (Charge, Biomass, Resonance, Salvage) are per-civilization counters like The Fracture's Reptilian Captives and Symbiote Biomass.
- **Numbers.** Only a few numbers here come from The Fracture's rules and are marked. The rest are tuned in play.
- **Naming** is deliberately different across civilizations (industrial English, designations, organic names, musical names, patchwork names), so a player can tell a civilization from one unit name.
