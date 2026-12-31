# Unit-type math: how many types, how many units

Companion to [SPACE_CIV_REPORT.md](SPACE_CIV_REPORT.md). The requirement, as set by you: every unit has two types, every civilization has **13 to 16 units**, every civilization has **all the type strengths** (every type appears in its roster) and **all the counters** (every type is beaten by something in its roster), and nothing is left without a counter. This note records the math and the result. The report is being rewritten to match it (see the banner at the top of the report).

## The two rules, stated exactly

1. **Strengths:** every type appears in the roster, as the main or the second type of at least one unit.
2. **Counters:** every type is beaten by the **main type** of at least one unit in the roster. A stronger version also asks for **two different** main types that beat it, so that losing one unit does not leave a type unanswered.

Also: no two units in the whole game share the same pair of types, so no two units look the same, and a few contradictory pairs (such as Swarm + Armor) are not allowed.

## What the math says

| Types | Pairs possible | Roughly sensible (est. 70%) | Needed (5 civs × 13 to 16) | Result |
|---|---|---|---|---|
| 12 | 66 | 46 | 65 to 80 | **Impossible**: not enough distinct pairs |
| 14 | 91 | 63 | 65 to 80 | **Impossible** at the top, borderline at the bottom |
| **16** | 120 | 84 | 65 to 80 | **Works**, tight at 16 units per civ |
| 18 | 153 | 107 | 65 to 80 | Works |
| 20 | 190 | 133 | 65 to 80 | Works |

Every roster has 2 types per unit, so 13 units hold 26 type slots and 16 units hold 32. That is enough to fit all 16 types in a roster with room to spare, and just enough to fit all 20 with little room (13 units leave 6 spare slots).

### Search results (computer search over the whole game, not hand-built)

| Types | Units per civ | Every type present, single counter | Every type present, **two different counters** |
|---|---|---|---|
| 16 | 13 | solved (8 of 8) | not solvable (0 of 8) |
| 16 | 14 | solved (8 of 8) | **solved (8 of 8)** |
| 16 | 15 | solved (8 of 8) | **solved (8 of 8)** |
| 16 | 16 | solved (8 of 8) | **solved (8 of 8)** |
| 20 | 13 to 16 | solved (8 of 8) | **not solvable at any size (0 of 8)** |

Why 20 can't give two counters: in the 20-type web, Cracker is beaten by only one type. Two different counters for every type is impossible, whatever the roster. I could rebalance the web, but a 16-type web can be built so that every type is beaten by at least two.

## Result

**Use 16 types and 14 units per civilization** (15 or 16 where a civilization needs them).
- At 14 units, every civilization has every type in its roster and **two different counters** for every type, in all five civilizations, with no repeated pair anywhere in the game.
- At 13 units, only a single counter per type is possible.
- 16 types is easier for a player to learn than 20.
- Cost: the 16-type game has fewer distinct pairs (about 84 sensible), so 14 units × 5 civilizations (70 pairs) is already tight. 20 types has more room but only one counter per type.

## The 16 types

Dropped from the earlier 20: **Line** (an all-rounder blurred the web), **Trap** (folded into Blast, area denial), **Sniper** (folded into Piercer) and **Shield** (folded into Support). Every type is beaten by at least two others.

| Type | What it is | Beats | Loses to |
|---|---|---|---|
| **Dive** | Fast striker and raider | Blast, Siege, Support | Flak, Hider |
| **Flak** | Interceptor and point-defense | Dive, Carrier, Cracker | Armor, Jammer |
| **Carrier** | Launches small craft | Hider, Stealth, Jammer | Flak, Armor, Piercer |
| **Swarm** | Many cheap bodies | Armor, Piercer, Siege | Blast, Support |
| **Armor** | Bulk and heavy plating | Flak, Blast, Carrier | Swarm, Piercer, Boarder |
| **Piercer** | Anti-armor and long-range single-target weapons | Armor, Carrier, Boarder | Swarm, Cracker |
| **Siege** | Breaks stations | Hider, Hauler, Detector | Dive, Swarm, Boarder, Stealth |
| **Blast** | Area damage and area denial | Swarm, Stealth, Boarder | Dive, Armor |
| **Jammer** | Silences abilities, cuts links, disrupts shields | Support, Detector, Flak | Carrier, Boarder, Support |
| **Boarder** | Captures damaged ships | Armor, Siege, Jammer | Piercer, Blast, Hider |
| **Stealth** | Hidden strikers | Siege, Support, Hauler | Carrier, Blast, Detector, Cracker, Support |
| **Detector** | Reveals hidden things | Stealth, Hider, Cracker | Siege, Jammer |
| **Hider** | Burrows or anchors in rock to ambush | Dive, Hauler, Boarder | Carrier, Siege, Detector, Cracker |
| **Cracker** | Breaks rock cover, flushes out hiders | Hider, Piercer, Stealth | Flak, Detector |
| **Support** | Repair, healing, shields, buffs | Swarm, Jammer, Stealth | Dive, Jammer, Stealth |
| **Hauler** | Mines, builds, trades | (nothing: it is a target) | Siege, Stealth, Hider |

Only 6 main types are needed to beat all 16 types (a minimum, each civilization will have many more), so there is a lot of room to give each civilization its own balance.

## What is still to do

- Rebuild every civilization's roster with these 16 types: 14 units each, every type present, two counters for every type, all 70 pairs different.
- Rewrite the civilizations so that **nothing else is shared**: see the banner in the report.
- Turn the check into an automated test.
