# Simulation contracts

The full design is in GAME_DESIGN.md; these are implementation invariants, not a reduced replacement.

## Working today

- Year 1 is fixed. New campaigns have independent one-province polities, fixed generated counts/shares and no organized faith. No pregame political history.
- IDs, connected footprints and shared boundary geometry persist. Camera and map mode changes never move residents, towns or time.
- Demographic distributions normalize to one. Similarity sums smaller common shares, excludes unavailable dimensions, and never includes distance or political loyalty. Province/country references weight residents.
- Every active territorial child has exactly one immediate parent. Cycles and duplicate grouping are invalid. New regions need at least two distinct direct children. Direct sovereign rule is valid.
- Ordinary edits cannot create one-child intermediate units. Secession can leave a provisional survivor; the user can dissolve its office and promote the child. Empty offices archive; provinces never disappear. Transfers validate on a copy before commit.
- Membership intervals retain all ancestors, archived offices and revision/day boundaries. Geography and demographics are unchanged by reorganization.
- Saves include model arrays, politics, selection and camera. Unknown versions fail explicitly.

## Required as simulation lands

- Conserve people through births/deaths/marriages/migration/recruitment/casualties/refugees. Joint traits move together; named characters cannot be counted twice. Depopulated land remains permanent and resettlable.
- Conserve money and goods; separate private receipts, local budgets, treasury and internal transfers. Merchant sales are not treasury income. Use delivered prices and real accessibility for automatic trade, with lawful authority checked before every agreement.
- Succession evaluates eligibility, nomination, selection, confirmation and distribution. Permit institutional non-dynastic continuation. Never invent an emergency heir; warn early, and end the campaign when no legal replacement exists.
- Administrative capacity depends on workload, distance, communication, staff, funding, institutions and crises. Delegation has costs and capture risks. Gradual pressures and previews, not a flat daily rebellion roll or forced periodic reorganization.
- Maintain ancestry, upbringing, identity, languages, citizenship, allegiance and acceptance separately. No innate ability or moral traits assigned by ethnicity. All people are human and may intermarry.
- Faith genealogy retains permanent unlimited ancestry; observer recognition is separate. Zero actual followers permanently extinguishes a branch while descendants survive. Root totals include living descendant branches. No faith placeholder in real starts.
- Armies move continuously through traversable geography, even within one large province. Routes expose time/access/cost. Auto-resolve battles on proximity and terrain, not shared province membership. Occupation is not annexation. No manual logistics/convoy/division system.
- Treat atrocities non-graphically with accounted deaths, displacement, origin, family ties and durable audience-specific consequences. Do not erase ruined provinces or historical claims.
- Actor-specific knowledge includes source/confidence/date. Player and AI issue the same legal commands under the same constraints. Unknown details cannot leak through forecasts or AI decisions.
- Daily military, immediate urgent events, monthly economy, quarterly migration/strategy, annual slow changes, and staggered structural reviews. No one-citizen-per-frame simulation.
- No mandatory end year/victory. Quiet intervals are valid. 65/25/10 event proportions are diagnostics, not quotas.

## Calendar and people (Phase 2 start)
12 months of 30 days. Monthly: mortality (age plus epidemic/famine shocks), births, marriage (no siblings or parent-child; wife moves to husband's province). Quarterly: migration to the least crowded neighbour (counts move, none created). Yearly: 8-year leader term review; seats may stay empty, no invented heirs. Population is conserved: initial + births − deaths + arrivals − departures.

## War (src/war.ts)
- **Armies are residents.** Raising `n` soldiers removes `n` people from the home province (recorded as `moveOut`), costs 0.5 coin each, and is limited by the charter's defence (militia 10%, levy 15%, guard 20% of residents, minus soldiers already serving). Upkeep is 0.12 coin per soldier per month from the home province; unpaid armies lose morale and 6% of strength a month, and dissolve at zero morale. Disbanding returns the survivors (`moveIn`). The invariant `raised = returned + fallen + serving` is checked in `validateWar`.
- **Movement** is along the province graph at 3.2 map cells per day. Orders show the route and the arrival time before they are confirmed.
- **Wars** are declared between neighbouring sovereign realms (border, raid, insult, ambition). A realm cannot fight the same opponent again for four years after a peace, and nobody attacks the player in the first three years.
- **Battles** happen daily when armies of realms at war share a province: power = strength × (0.55 + 0.45 × morale) × commander skill × (1.18 if defending) × a random factor. Losers lose 15 to 50% of their men and retreat; winners lose 4 to 20%.
- **Sieges and occupation**: an army alone in an enemy province accumulates `strength / (0.3 × residents + 250)` a day; at 8 the province is occupied (tax receipts fall 80%, stability −15). Capturing a capital counts more toward war score.
- **Peace** ends an AI war when either side is clearly ahead (score ±40) or after 14 months; a war the player is in never ends by itself, however long it runs or whatever the score: only the player ends it (or accepts an offer, or negotiated terms). The winner takes the provinces it occupies through the validated `transfer` command (or, if the loser would be left with nothing, the loser is united into the winner). A province that cannot be moved lawfully is paid for in coin. With no winner both sides go home. The player can seek peace at any time; being attacked opens a decision (muster, buy peace, defy).
- **AI** raises hosts when at war, marches on the nearest enemy province, returns home at peace, and picks weaker neighbours to attack, more often when the ruler is Bold or Ruthless and less often when Cautious.

## Events, faith and relations (src/events.ts)
- A deck of event types (land, trade, court, people, culture and language, faith, diplomacy, war) is drawn monthly. Each has a weight computed from live state (season, hunger, stability, taxes, who lives in the province, which neighbours exist, whether at war). Each option states its cost; chance-based outcomes say their odds.
- In the game on screen the player's random events follow the time really played, not the calendar (src/pace.ts): at the slowest speed three openers two minutes apart, then a new one every 10 minutes, and a story or follow-up already under way goes on after at least 5. The wait runs faster at higher speeds (a new event every 7.5, 5 and 3.5 minutes) and stands still while paused. Matters that arise from the world itself (war, famine, factions, trade offers) keep their own timing. Without a screen (tests, tools) the monthly rolls below apply.
- The player's realm draws one event with probability 0.5 plus 3% per extra province (capped at 0.8), never more than 3 open at once, and each event cools down 18 months per province. AI realms draw at 10% a month and answer by ruler character (Ruthless, Bold, Cautious, Compassionate, Devout).
- **Faith** starts with nothing. Preachers found faiths with two tenets (Harvest, Charity, Trade, Warrior, Scholar); faiths spread to neighbours at 1.2% a month × devotion, and split only when a faith spans three or more provinces. Tenets pay out monthly. The Religion map layer draws each faith.
- **Relations**: realm-to-realm opinion (−100 to 100) moves with pacts, gifts, insults, marriages and war, and fades 15% a year. Court bonds (feuds, friendships) are recorded with the people involved.
- **Not yet dynamic**: culture, language and ethnicity shares are still the static starting fields. Events react to them (tensions, language disputes, migrants) but they do not drift over time.

## Terrain
Twelve land types from latitude, altitude and rain: grassland, forest, desert, highland, ice, tundra, taiga, steppe, badlands, jungle, savanna, marsh. Each world places 0 to 4 lakes of random size inside its continents; enclosed water is drawn in a different colour from the sea.

## Winning, the coalition and statecraft (December 2026)

**Victory.** The campaign is won when the player's realm holds every province in the world. The end screen says "Victory" and the world keeps running for observation. The two ways to lose are unchanged: the capital is absorbed, or the line has no lawful heir. The header shows dominion as held/total.

**The coalition.** Fear = 15 + 45 × the player's share of the world (share capped at 0.8) + infamy. Each year, AI realms within two borders of the player join if their opinion of the player is below the fear value. Realms are excluded while they have a treaty with the player or for five years after being bribed out. A member leaves when:
- its opinion rises to fear + 10;
- it signs a treaty;
- it moves out of range;
- it is at war with another member.

The coalition strikes when its combined power reaches 0.7 × the player's power, or 0.45 × if the player is already at war. Each month it then has a chance to strike (8%, or 15% if the player is already at war). Every member declares its own war, and the next strike waits six years. Fear is bounded and reversible: there is no yearly opinion drain, and infamy falls by a sixth each year.

**Infamy.** It rises by:
- 6 per province the player wins in a war;
- 3 per province of a realm the player demands submission from;
- 10 when a discord plot is discovered;
- 25 for declaring war on a treaty partner. That breach also gives every neighbour −15 opinion of the player.

**Who marches.** Each member's will to march = .3 + .6 × (fear − opinion)/60 − 1.6 × share of its income lost to sanctions − 1.2 × share of its income that comes from trade with the player − .4 if it is in another war. It marches at .5 or more. Only willing members count toward a strike. If the player attacks one member, each other member decides separately: willing ones join with chance .35 + .5 × will, the rest stand aside.

**Identity.** Uniting gives a realm a new political id. `src/ids.ts` carries opinions, truces, wars, armies, treaties, trade and the coalition across. (Before 21 December 2026 all of these were silently lost on every annexation.)

**Sea lanes** (`src/sea.ts`). Generated worlds have several separate landmasses. Lanes join every shore; armies, war declarations and trade can use them. A crossing takes twice the distance time plus 15 days and costs the army 15 morale. People, languages and sickness still spread only over land. (Before this, conquering the whole world was impossible.)

**Trade** (`src/trade.ts`). A standing deal pays both sides .003 × √(population A × population B) coin a month, × .6 if there is a realm in between. At most five partners each. Needs opinion of at least −25; ends below −50. The player is always asked.

**Sanctions.** An embargo cuts only the sanctioner's own trade. Full sanctions also make each of the target's partners choose. A partner follows only if its yearly trade with the sanctioner ≥ (2 − opinion of the sanctioner/200) × its yearly trade with the target + a reputation price. The price is 4% of its yearly income × (1 + opinion of the target/60), doubled for coalition allies. A partner that refuses loses its trade with the sanctioner, and the sanctioner loses it too. Costs in opinion: target −30 toward the sanctioner and −15 toward each follower; refusers −8 toward the sanctioner; friends of the target −6. The player gains 5 infamy (2 for an embargo), plus 15 if it breaks a treaty. Lost trade also lowers stability on both sides. Partners reconsider yearly. A target losing 8% or more may ask for terms: leave the coalition for eight years, or pay 30% of a year's income. AI realms sanction only when the target would lose at least 10% and they would lose at most 4%.

**Bonds** (`src/bonds.ts`). kinship = .3 culture + .25 language + .25 ethnicity + .2 faith, shared with the capital. history = 1 − e^(−years together/35). bond = 1 − (1 − kinship)(1 − .7 × history). Stability moves by (bond − .5) × 3 a month. A province that returns to a former realm keeps half its old years.

**Rebellion.** Separatists recruit provinces with bond below .4, or below .65 with stability below 38; settled provinces leave them. A rising takes the least attached connected provinces, at most 15% of the realm and never more than four. No second rising for eight years. An AI realm cannot crack again for twenty years.

**Idle coin.** Beyond two years of income, 3% of the excess is lost each month, for every realm.

**Statecraft** (Diplomacy tab):
- **Gifts:** once a year per court. Token 2% of its yearly income (min 60) for +10; generous 6% (min 150) for +20; lavish 15% (min 400) for +35. Infamy reduces the effect; it is halved once opinion is 40 or more.
- **Treaty:** ten years out of the coalition. Needs opinion of at least 25 + infamy/2. Costs 40 + 10% of its yearly income.
- **Bribe out:** leaves for five years. Costs 60 + 35% of its yearly income × (1 + 2 × share); once a year per court. Success chance .35 + .04 × diplomacy + (opinion + 50)/250 − infamy/150, clamped to .05–.85.
- **Sow discord:** 90 coin, once a year, on two realms that share a border or two coalition members. −35 between them. Coalition members may split (.35 + .05 × intelligence) and bordering realms may go to war (.3 + .05 × intelligence). Discovery chance .3 − .025 × intelligence.
- **Demand submission:** once every three years; neighbours of at most three provinces and at least 6× weaker. Works best on kin. Chance capped at .6.

**AI fracture needs a cause:** a succession crisis, average stability below 45, or a war recently lost. Only provinces with weak bonds leave.

**Measured, 21 December 2026** (`tools/domination-run.mjs`, council charter). Final rules, 250 years, seeds dom1–dom4: the "brute" bot (war only) peaked at 18, 16, 13 and 15 provinces; the "schemer" (same generalship plus statecraft) at 17, 24, 87 and 66. Schemer for up to 400 years, seeds dom2–dom7: dom3 won in year 294; dom2, dom4, dom5 and dom6 were alive with 47, 82, 50 and 85; dom7 was absorbed in year 8. AI-only worlds (`tools/world-history.mjs`, 200 years, before the last rebellion change, which affects only the player's realm): largest realms 27–30.

## Diplomacy first (December 2026, second pass)
Where this section differs from the one above, this section is current.

**Neutrals and the league** (`outrage` in `src/factions.ts`). A court is neutral if its opinion of the player is above −30, it is not in the coalition, it has not attacked the player in ten years and it is not ready to strike. When the player attacks a neutral, every court bordering the player or the victim decides alone whether to join a league: .2 + .3 × kinship with the victim + (20 − opinion of the player)/150 + opinion of the victim/250 + .14 per neutral attacked in ten years − .12 if it trades with the player; halved for a war agreed with an ally. Courts with a treaty, under the player's protection, bribed out or paid to stand aside do not join. Members swear for six years. The league does not march for three years, and below a tenth of the world it only marches on its own after three neutrals have been attacked. It does defend its members (below a tenth of the world, at most two come at once). The war dialog names the courts likely to join before war is declared. This rule applies to the player's wars, not to wars between AI realms.

**Deals** (`src/deals.ts`, "Make a deal…" in Diplomacy). Each shows whether it would be accepted and why.
- **Protection:** a court of up to four provinces, at least 2.5× weaker, pays a tenth of its income and must be defended. After twelve years of trust it may ask to join. The player is always asked. Abandoning or attacking a ward costs trust everywhere. AI realms do this too, and may offer the player protection.
- **Buying land:** a border province the seller is not closely bonded to. Price 3.6 × residents × (.6 + bond) × (1.3 − opinion/200) × (1 + 3 × share of the world). One sale per court in ten years.
- **Joint war:** both must border the enemy. Each keeps what it takes. Half the usual infamy.
- **Standing aside:** 80 coin + a quarter of its yearly income keeps a court out of one named war for four years.

**Closing ranks.** Once the player holds 30% of the world, coalition members stop attacking each other and small ones may join a larger, related one. Bribes get less likely to work above 30% and each time the same court is bribed. Above 40% the coalition may strike every three years instead of six.

**Rivals** (`src/rivals.ts`). Neighbours judge whether the player means to attack, from soldiers near the border, past wars and the strength gap, less trust. They arm, buy time with coin for a treaty, swear mutual defence, and strike first only if they think they would win.

**Colonies** (`src/colonies.ts`). Overseas land with little kinship and weak bonds is a colony. Extract, develop or self-rule sets how much it pays and how fast it drifts towards independence. At 60 it asks for freedom, at 100 it rises.

**Unrest.** A realm can lose a province to long unrest at most once in twenty years (was five).

**Clock.** Speeds are .5, 1.5, 4 and 12 days a second. Skip ahead (N) runs until something needs the player, for at most a year.

## What you can see (session 7)

- Two provinces out from your land you see clearly. Up to four you know the place, but not what happens there. Beyond that the map is dark. A sea crossing counts as two provinces.
- Places you have seen stay on the map as they were on the last day you saw them.
- Armies, protected courts and spies extend your sight. Unknown courts cannot be sent gifts, treaties, trade or sanctions.
- A paid spy costs coin to send and 6 a month. Your ruler's intelligence sets how many you may have. Each month a spy may be caught (0.8% to 8%), which costs 12 opinion.
- Every other court follows the same distances. Without a clear view of a rival's capital, its guess of that rival's strength is wrong by up to 30% either way. Other courts send spies too, also at you.

## Random beginnings

- Opening the game makes a new world with a random seed, and the start is a random independent town away from your last four starts. `?seed=name` opens a fixed world. A campaign in progress is resumed.
- Every culture, language and ethnicity gets a random homeland. For each of the three, up to three of the twenty peoples also live in a second, far-off place. Never more than two places.

## The ministries (src/council.ts)

Five ministries: Foreign Ministry, War Ministry, Ministry of Coin and Works, Spy Agency, Ministry of Schools and Faith. The player picks every minister, a real named person. Loyalty depends on character, home province, kinship, time served and pay; below 40 they may steal, and below 45 other courts may lure them away. The largest provinces after the capital expect one of their own to lead a ministry.

- Teams: 1, plus one for every 4 points of the minister's skill, plus one each at 5, 15 and 40 provinces, plus up to 3 paid by the month (12 + 2 per province each).
- Every kind of work has a limit on places at once (1 to 3). One place holds at most two ministries, and one ministry does one thing there.
- With n teams out each works at 1/√n of full strength, so four teams do twice the work of one.
- Every team shows on the map with words. The Ministries map layer colours the places where they work.

## The deep state (src/deepstate.ts)

- Each ministry has a hold from 0 to 100. It drifts (at most +0.8 a month) to about 22 × log2(provinces / 6), more with extra teams and long-serving ministers, less with loyal ones. Under eight provinces it is nothing.
- Good: teams get up to 40% more done. Bad: a new order takes 3 days per point to begin (90 points = nine months); calling a team back takes half that. Moving a team costs both.
- From 25 points a ministry may give itself work, more often as its hold grows and its minister's loyalty falls. It may take a team off your order, and it may hide what it does (chance = hold / 150). Hidden work can be looked into for coin, or comes out by itself (5% a month).
- When it ends or is caught, a decision card asks what to do. Ten kinds of affair, three answers each. Doing nothing means looking the other way, which adds 6 points of hold.
- Changing ministers adds 8 points; the teams carry on under the next one. Cleaning a ministry out takes 35 points off, costs coin, stops its teams for four months, and can be done once in three years.
- Only the player's realm has ministries and a deep state.

Other courts do not run ministries. They get drill for their armies from their ruler's military skill, propose marriages to you and try to hire your officials.

## Late game

Great wars last longer the larger the empire (up to three times), hosts grow with the realm, and from year 200 to 400 the part of a giant that must be held before all of it falls drops from 50% to 28%.

## Running a large realm (src/offices.ts, src/divisions.ts)
- Up to five levels: district, region, province, state, union. A seat of government can look after only so many units itself (8 under loose rule, 6 shared, 4 tight). Past that, income and order fall; adding a level cures it but each level keeps 3% of the coin.
- Loose, shared or tight hold trades coin against calm. It can be changed once in two years.
- Governors gather their own following and may lead their whole division out. A dictator can replace any leader; a free realm can replace only those of subject or colonial land. A stranger (language, ethnicity, shared history, corruption) angers the people.
- Conquered people are subjects, not citizens. Subjects pay more, fight less, and in time ask for rights or independence. Citizenship lets them move to the great towns, which changes those towns and causes tension.
- Soldiers standing in subject land (3% of its people) take away most of the anger. War sends refugees to neighbours, who may let them in, camp them or shut the border; every choice has a cost.

## Towns and cities (src/towns.ts, src/cities.ts)
- A town drifts toward the size its place supports: seat of power, roads, ports, trade. About fifteen years to go half the way.
- On the map every so many residents is one home. Order: houses fill the plots of the district; then multi-floor blocks (3 homes) replace them from the middle; when every plot is used, skyscrapers (9 homes) and spill-over begin together, one person moving next door for each one housed in a tower. Those who move are residents of the neighbouring district and build first on the side facing the city. Few cross into another realm.
- A tenth of the people a growing town gains each month settle in the smaller towns next to it, split evenly. They bring their language, faith, customs and citizenship, their share of the town's coin, and its learning. What a town receives this way is not passed on again.
- No plot is on water, behind a ridge, or outside its district, and no roof may stand in front of water behind it (checked at the usual tilt; at other tilts a roof may overlap a shore a little).
- Twenty cultures, twenty ways of building (ten roof forms, two families of proportions, own colours). A town's buildings follow its people's shares, so migration changes its look.
- Deserters, men of unpaid armies and 40% of those struck in battle go home instead of dying, and families are larger where land is empty. Before this the world lost half its people in 200 years.

## Planets (src/land.ts, src/maps.ts)
- Fourteen kinds of planet. Every seed is a new land, and one kind has several layouts (a supercontinent has five). The form shows a sketch of the world before it is made.
- Sizes 100, 200, 300, 500, 750 and 1,000 provinces. 1,500 was dropped: 8.3 s for one game year. The planet's size follows from the number of provinces and the kind of planet; the player does not set it.
- Age: a young planet has sharp mountains and much iron; an old one is worn down and has much fuel; a mature one lies between.

## Goods (src/goods.ts)
- Iron, fuel and ten luxuries lie in the ground in amounts of 1 to 6. The Resources layer shows them.
- Ten soldiers need 1 iron, or they fight 20% weaker. Vehicles cost .2 iron and .6 coin a soldier, make an army 30% stronger and nearly twice as fast, and burn fuel. Without fuel they are slower than men on foot.
- People want more kinds of luxury as the realm grows (up to 6). Having them all adds 6 contentment, having none takes 5.
- Contracts last ten years. War or sanctions end them.

## Map views (src/styles.ts)
- Satellite, Medieval, Modern, Digital. Each has its own colours, lettering, buildings and way to show every layer.

## Family history and claims by blood (src/kin.ts, src/people.ts)
Every living person starts with real parents and grandparents (great-grandparents in ruling houses), all dead or old before Year 1, so siblings, cousins, uncles and nephews exist from the first day, some of them across borders. Parents are at least 18 years older. Heirs are taken from the ruler's real kin: children, grandchildren, siblings, nephews, cousins. Being related to another ruler gives a claim: strong enough on its own for close kin, and for more distant kin it makes forging a claim faster and safer. Close kin cannot marry. Only family living in your realm can be married off, and both must be 18.

## Levels of government (src/divisions.ts, src/borders.ts)
2 to 10 levels: country, commonwealth, federation, viceroyalty, dominion, territory, state, province, region, district. The number a realm can use depends on its size: `min(8, ceil(log2 districts) - 1)` levels between country and district, so all ten need about 257 districts. A unit's border line is chosen by how many levels it has below it, the same all the way round. With many levels, small islands join the nearest part of the mainland instead of using up a cut.

## The capital (src/capital.ts)
- Distance is counted in districts crossed from the capital, by land or sea lane. The first 3 are free, plus one for every level of government. Beyond that each step costs 2% of coin (at most 20%) and 0.6 stability (at most 6). The same rule applies to every realm.
- Moving in peace costs coin by population and distance, 12 stability in the old capital and 3 elsewhere, and can be done once in 15 years. Years lived together count for three quarters.
- With an enemy next to, besieging or holding the capital, the court can flee at once: no price, but 15%, 40% or 80% of the capital's coin is lost, and 7 stability everywhere (14 in the old capital). The player is asked when a siege begins or the capital falls.
- A ruler whose people differ from those of the new capital (less than 60% alike) rules as a minority: up to 12 stability in the capital and a quarter of that everywhere. Marrying someone from the capital cuts it by 60%; an heir born there ends it.
- Other rulers of 12 or more districts move to a much more central seat when one exists, at most once in 50 years.

## Phones (src/phone.ts)
Below 760 pixels wide, or 520 high, the same panels become sheets over the lower part of the screen, one at a time, with a bar of five buttons at the bottom. No rule or control differs.

## Changing how you rule (src/reform.ts)
Government & policies, Government, "Change rule". The ruler stays in place.
- Who leads: to an elected council costs 4 stability in the capital and 2 elsewhere, to a chief 6 and 3, to a ruling family 10 and 6. The old families resent the first two, the common people the third. A council's first election is eight years later.
- Every town starts under a ruling family, and the founding charter offers that first. Where a family dies out, the town chooses a chief for life within a year. The player is the exception: with no heir, the campaign ends.
- Who inherits, within a ruling family: 3 and 1. Both need 30% stability in the capital and can be changed once in five years.
- Defence can change at any time: a levy costs 0.02 coin per resident to set up, a paid guard 0.05.

## A world that wraps around (src/core.ts, src/world.ts, src/sea.ts)
Chosen once, on the new-world screen ("Does the world wrap around?"), and never changed in play: no wrap, east and west joined (like a globe; the default for new worlds), north and south joined, or both. Older saves keep flat edges.
- A joined edge is real. Neighbouring cells, province borders, distances, sea lanes, marches, trade routes and the map view all go the short way across it, so two lands at opposite ends of the map can be close neighbours across the water.
- The generator keeps open sea along a joined edge, so no continent is cut in two by it; the water on either side eases to one depth so the join does not show.
- With both edges joined the world is shaped like a ring doughnut, not a ball: a flat map cannot close both ways like a true globe.

## Sailing past closed borders (src/war.ts, src/sea.ts)
Closed borders bar marching, never sailing. If no route by land and the usual sea lanes avoids closed land, the army takes ship from any coast it may use to any coast on the same stretch of water, and lands only where it may go. Sea legs are slow, as before.

## Empty council seats (src/council.ts)
When a minister dies, is driven out, becomes ruler, or finds their home no longer in your realm, the notice says which (for a death: the age and the cause), that the ministry's work waits, and that a new minister can be appointed in the Council. The game pauses at any speed.

## Wars across the water, and wars nobody can fight

A realm may declare war on anyone. A neighbour, or a realm whose coast its ships can reach from a coast of its own, can be fought: that is how colonies are taken. If neither side can reach the other by land or by sea, the war is not ended but ignored: after six months with no battle it goes quiet. No peace is signed and it still stands, but it wears no one down. If either side later finds a way to reach the other, it wakes up.

## The enemy of my enemy

When a realm goes to war, every court already at war with the same foe, or that loathes it (opinion -40 or worse), thinks better of the attacker, and a little more with every battle won against that foe. The player is told who approves.

## Rallying others to a war

Every few months each side of a war tries to talk one more court into joining. The court asked weighs it for itself: how much it hates the enemy, how much it likes the one asking, whether together they would be stronger, whether it can reach the enemy at all, and whether it is already fighting elsewhere. A refusal costs the asker a little goodwill. The player can be asked (and may refuse at a small cost), and can ask others from the war card. Defence pacts are separate: they are oaths and are answered automatically. A sworn defender calls up its soldiers the same day. It marches to its friend's side when the two together are strong enough for the enemy's army there; if not, it attacks a town that army has left empty. Sworn countries may cross each other's land. If a defender does not come, the player is told why and the pact ends.

## Splitting armies

An army standing still can split off any number of its soldiers as a new army with the same training, arms and spirit, to send to another front. Armies standing together can still be merged.

## What held peoples want

Conquered subjects and colonies weigh three choices: citizenship (worth it when they feel part of the realm, it is doing well, and subject taxes weigh on them), independence (worth it when they are many beside the realm, far from its heart, angry and lightly watched) and staying as they are (worth it when the realm shields them from a much stronger neighbour, treats them lightly, and they are too few to stand alone). The weighing decides whether a subject people asks for rights at all, what a colony asks for, how fast a colony's wish for independence grows, and when other rulers grant citizenship. Colonies can be made citizens. Conquered and colonised people drift slowly to the capital and spill into neighbouring districts of the realm, carrying their language, looks and faith; citizens move faster.

## What regions think of each other

Every region has a view of every other, from hostile to brotherly, made of reasons: shared or foreign ways, a different faith next door, living under the same crown (and for how long), resentment of a capital that rules without granting rights, envy of a richer place, tension over newcomers, and war or occupation between their realms. The Views map colours the whole world by what the chosen region thinks; the province panel lists who it is warm and cold towards, and why.

## Rules for single places

Tax, grain purchases and public works can be set for one place. Such a place keeps its own rules when the realm-wide sliders change, until it is told to follow the realm again. The Government page lists what each place needs (restless, short of grain, ready to grow, tense with newcomers).

## Governors as political actors

The leader of each division's seat is its governor, a real person. Besides the power the division builds up, each governor has ability, loyalty, popularity, ambition, and corruption both as it truly is and as the court believes it to be. Loyalty drifts each month with the ruler's charm, how tightly the realm is held, the governor's own power and traits, and how other officials were treated. Disloyal governors gather power faster and hand over less tax; true corruption takes coin whatever the court believes. Inspectors (for coin) reveal the truth. Dismissal goes through the realm's recall and can fail. What follows depends on the case: removing someone believed corrupt pleases people; removing someone believed honest and able frightens every other official; a popular governor leaves an angry land; a powerful one keeps stirring their old land for years. Disloyal, powerful and ambitious governors are reported as plotting. Other rulers dismiss governors by the same rules. The Government page shows the whole tree of offices, opened and closed level by level.

## Deaths in the ruler's family

The death of the ruler's spouse, child, parent or heir pauses the game, says who they were to the ruler and what it means: who is heir now, or that no heir remains. When a ruler dies, the succession notice lists each minister's loyalty to the new ruler and who may turn against them. News reaches the court on the day it happens.

## Map prices

A place on a chart is worth what it cost to survey, how rare it is (knowledge loses value as copies spread) and how much it matters to the buyer: land next to what they already know, and places with resources, are worth more. Every new place is worth at least 3 coin, so a large chart is never sold for next to nothing. Courts trade fragments of at most six places at a time, the ones that matter most to the buyer.

## Peoples and homelands

Most provinces are home to one people; mixed provinces lie almost entirely on the borders between peoples, and very mixed provinces are rare. A test keeps it that way.

## Breaking a truce

A truce no longer stops a declaration of war. Breaking one is an oath broken: the other side and its neighbours think much less of you (-12 opinion), your own people are uneasy (-4 stability), and for the player infamy rises by 20.

## Marriages for policy

Political matches have no upper age and no limit on the age gap: any two unmarried adults (16 or older) of opposite sex who are not close kin can be matched. The ruling family offered in a match includes children, grandchildren, brothers and sisters and their children. Other candidates are the ten most able unmarried notables anywhere in the realm, those of the capital first. Children, grandchildren, nephews and nieces of sitting rulers are not married off by chance before thirty, so courts keep someone to offer.

## Ministers' loyalty

A minister's loyalty scales how much their ministry gets done: a fully loyal minister works at full pace, a minister with no loyalty at about two thirds. Every minister dismissed in the last three years costs the others 5 loyalty (at most 15). A dismissed minister who was able and loyal leaves wronged and stirs up their home province for three years.

## What sets stability

Each month every province's stability drifts a fifth of the way toward a target. The target starts at 62 and is the sum of nine parts: how honest, competent, strong, just and generous the people think the ruler is and how much they like the ruler (each measure 0 to 100; every 5 points from the middle moves the target 1), quality of life (mostly safety, plus food, crowding and comforts), the economy (taxes, unpaid guards and the ruler's economic skill) and war weariness. The province panel lists the parts, largest first.

## Public opinion of the ruler

Each province holds six opinions of its ruler: honest or corrupt, competent or not, strong or weak, just or cruel, generous or greedy, liked or disliked. Each month they drift toward what the facts suggest (the ruler's and governor's skills and corruption, taxes, hunger, public works, how the war goes, enemy soldiers present, citizens' rights, faith) and event choices push them away from it. A new ruler starts mostly afresh: seven tenths of the old opinion is forgotten.

A people ruled from a capital of another descent, tongue or customs like the ruler less, and one governed in a tongue it does not speak thinks the rule unjust. A ruler who carries the people's own blood (from either parent) softens the descent penalty there, and a governor from among them helps too.

## What people think of the ruler

Every living person has an opinion of the player's ruler, 0 to 100, shown with its reasons on their page and on each governor's card: their nature (loyal, ambitious, proud), whether their home feels part of the realm, family ties, shared blood, the ruler's charm, what their town thinks of the ruler, and for ministers years of service, pay raises and recent dismissals.

## Arranged marriages and heirs

Children take one heritage from each parent. When arranging a match you can choose a province of your realm: partners are then sorted by how much of its people's blood they carry, and each shows the share their children would have. No age limit or age gap blocks a match; a bride past 44 is only warned that no heirs will come.

## Migration between peoples

Each month people move both ways between capitals that trade with each other, and between a capital and every place its realm holds, carrying their descent, tongue and customs. A held place whose people are not yet citizens (a colony or conquered land) receives the rulers' people (officials, settlers, garrison families, merchants) at 0.19% of its own size a month, steadily, so after ten years about a fifth of it descends from the home realm; its own people reach the capital at 0.07% a month. Once its people are citizens both flows speed up: 0.28% a month in and 0.15% out. Land long joined to the realm trades 0.12% and 0.08%. Every move carries the sender's whole mix in proportion, so a town that is already mixed sends some of each of its cultures, languages and ethnicities. These steady flows do not by themselves stir the tension that sudden waves of newcomers bring.

## Naming an heir

Where the throne goes to the ablest kin, the ruler may name the heir among their children, brothers and sisters and spouse (Family, "Who rules after you"). The named heir inherits if alive and at least 16; otherwise the ablest does. Naming anyone but the ablest adult costs 2 stability in the capital. Your own family may be married off wherever they live: only the other person's court is asked, and your kin are ranked by your throne, not by the place they live. The match list can be limited to people living in one of your districts. Only notable folk are tracked by name, so when you look for a match ordinary people step forward too, in the district you choose (or else your capital and the person's home): up to one unmarried adult of each sex per 200 residents (at most 8 a district), aged 18 to 32, of the district's main culture. They appear only in the match list, not among your notable people, unless they marry.

## People carry their ways

Every move of people carries their culture, language and ethnicity: settlers and the capital's exchange with its colonies, traders, refugees, people leaving for a better life, and people leaving crowded towns. The place they settle shifts toward theirs by the movers' share of its new population. The town panel shows who lives there now, not the map's starting pattern. The first maps spread every language thinly over every town (about 3% each); that even background is removed once when a game runs, leaving the languages really spoken there.

## Resettlement

Choose one of your districts and Resettle: pick where they come from and how many, from 2% up to all of them, as often as you like. It costs 0.4 coin a person from the capital, takes 4 stability from the place they leave and 2 from the place they reach, and newcomers unlike the locals stir unrest there for a while. They bring their culture, language and ethnicity and stay, whoever rules the place later. There is no limit on how many or how often: a ruler may build one great city.

## What computer courts do

Each month every computer court may, at small chances: resettle 3 to 8% of its capital into its least like-minded district (3%); send 8% of its capital's coin as war funds to a court it likes (opinion 40+) fighting someone it does not (5%); stage a false flag setting a neighbour against a court it hates (0.4%), found out three times in ten. Courts winning a war demand land, as they do of you.

## A person's heritage

A person's culture and ethnicity are half the father's and half the mother's, back through the family. Someone whose parents are unknown takes their culture from the two lines they carry and their ethnicity from the people of their birthplace. Their native language is the main tongue of their birthplace; if they live somewhere with another main tongue they speak that too. Births are recorded from now on; for older people the mother's home stands in for their birthplace.

## Trade between towns

Trade runs by itself. Each month a town's merchants may spot an opening in a town up to two steps away: one that has what theirs lacks (grain, timber, iron, fuel, a luxury) or wants what theirs has. A link starts small and grows toward what the opening is worth: more goods to swap, bigger towns and a shorter road are worth more. Inside a realm nothing stands in the way. Between realms each side's customs cut it (a tenth by default; every point of customs chokes two points of trade), and without carrier rights it is a quarter smaller. Only sanctions stop it, and a sanctioned link withers. A link brings both towns coin and each crown its customs, carries a little of each town's culture, language and ethnicity to the other, and moves people toward the better life. A town's trade raises its quality of life, slowly builds its workshops (jobs and industry, up to half way) and raises how many people it can hold. A town that loses its trade to high customs or sanctions becomes poorer and people drift away. The player sets only the customs rate (Government, Growth and quality of life) and sanctions; the trade itself is read in each town's panel.

## Bringing people in

Choose another court's town you know and Invite people to your realm: pick your town and how many to ask (1% to 50%). The better life is in your town than in theirs, the more of them answer (from a tenth to all). Each costs a coin; their court resents it; not while at war with them. Your neighbours' people also come by themselves when your towns are better places to live.

## Citizens and subjects move as they are

Each district holds a share of citizens and of subjects. Moving people inside the realm keeps what they are: citizens put among subjects stay citizens, subjects put in a citizens' town stay subjects. Taxes, calm, mood and how many soldiers a district gives follow the share. Granting rights, a new conquest or taking rights away applies to everyone living there at that moment.

The country has one rule for becoming a citizen (by grant, by birth or by time), and any town can have its own instead: Government, Citizenship, Where. A town's own rule also works in conquered towns and colonies, which the country's rule does not reach. It lapses if the town changes hands.

Tax and every service (settler incentives, schools, housing and the rest) can also be set for one town alone: Government, Services for your people, Where. How far the town's mayor or governor goes along depends on how much you control:

- 10 (dictator): exactly what you set.
- 7 to 9: you decide; they only tweak how the money is spent.
- 4 to 6: they set their town's tax and services. Where you set a town yourself, they follow you in part.
- 0 to 3: they run their town their own way, and take what you set as advice.

Greedy and ambitious mayors take more tax, kind and generous ones less, and all of them less when the town is angry.

## Stirring up trouble

The Spy Agency's Stir trouble builds up trouble in the chosen town every month, and at half the pace in the rest of that country. A skilled spymaster is faster. While it is there the town cannot calm down, and from 20% it breaks out: strikes that empty the treasury, riots, soldiers who refuse orders, burned buildings. A town driven below 20 stability for three months throws out its leader, and one that is not the capital may leave the country. When the agents stop or are caught, the trouble fades by 6 points a month.

## Children

A married woman of 18 to 41 may bear a child at least eighteen months after the last, at about 6% a month (9% in ruling families). Fathers have no age limit. About one person in sixteen, man or woman, can never have children; profiles and marriage offers say so. Children of ruling families are always born as named people, however crowded their town.

## Paying armies

Each month an army costs 0.12 coin a soldier (more while training or overseas). It is paid from its home district's coin, then the capital's, then the realm's other districts, richest first. Only when the whole realm cannot pay does it go unpaid: morale falls 12 and 6% of the men leave, with a warning that pauses the game; at morale 0 it dissolves and the men go home.

## The draft

A district can field a share of its people set by its charter (militia 10%, levy 15%, guard 20%; half for subject lands). Everyone it has drafted counts against that share until they come home alive, by disbanding, going home after a war, desertion or returning from service abroad. Soldiers killed stay counted: their places free up only as young people come of age, about a twenty-seventh of the district's pool each year (the fighting years run roughly from 18 to 45), so an army lost to the last man takes about a generation to replace. Merging armies carries the count with the soldiers. The raise screen says how many drafted people have died.

## Land in deals and demands

In the deals window either side can put districts on the table, never a capital and never a court's last district. A district is valued at its share of its realm's income over fifteen years plus a little for its people; a computer court parts with its own land only for three times that, and not at all to a court it distrusts (opinion below 0). Giving land away costs 3 stability in your capital. In war, a court that is winning against you (score 20 or more, after six months) names its price once a year: the districts it already holds, then border districts, up to what it hopes to win and at most two fifths of your realm. Handing them over ends the war at once and costs 6 stability in your capital; refusing keeps the war going. The peace table in Diplomacy still lets you offer something else instead.

## Helping a court at war

Any court you know that is at war, except with you, can be helped from its card in Diplomacy ("Help in their war…"). It does not need to be an ally: helping a neutral court against a shared enemy works the same way. War funds (5%, 15% or 35% of your coin) and grain (10%, 25% or 50% of your stores) go to its capital; the goodwill gained is measured against its yearly income or its people's monthly food, up to +25 or +20, and each court it is fighting thinks 4 or 3 worse of you. One shipment every 60 days. Volunteers (half or all of one of your armies at rest, at least 20) fight under its banner: +1 goodwill per 40 soldiers (5 to 30), and its enemies think 10 worse of you. When it is at peace, after three years, or if it disbands them, the survivors come home to your capital. Joining its war against one of its enemies gives +25 goodwill. If that enemy started the war, or its armies stand on the helped court's land, it counts as the defence of an ally: no infamy, no outrage and no defence pacts called against you.

## Voyages and the map

Armies at sea follow the real water route round coasts and continents, and a voyage takes as long as that route. Waters crossed by the player's fleets and sea trade lanes stay charted on the map. District and region borders are drawn as light dashes over a dark edge, at a thickness that stays readable however many provinces share the map.

## Events, faith and relations (src/events.ts)
- A deck of 31 event types (land, trade, court, people, culture and language, faith, diplomacy, war) is drawn monthly. Each has a weight computed from live state (season, hunger, stability, taxes, who lives in the province, which neighbours exist, whether at war). Each option states its cost; chance-based outcomes say their odds.
- The player's realm draws one event with probability 0.5 plus 3% per extra province (capped at 0.8), never more than 3 open at once, and each event cools down 18 months per province. AI realms draw at 10% a month and answer by ruler character (Ruthless, Bold, Cautious, Compassionate, Devout).
- **Faith** starts with nothing. Preachers found faiths with two tenets (Harvest, Charity, Trade, Warrior, Scholar); faiths spread to neighbours at 1.2% a month × devotion, and split only when a faith spans three or more provinces. Tenets pay out monthly. The Religion map layer draws each faith.
- **Relations**: realm-to-realm opinion (−100 to 100) moves with pacts, gifts, insults, marriages and war, and fades 15% a year. Court bonds (feuds, friendships) are recorded with the people involved.
- **Not yet dynamic**: culture, language and ethnicity shares are still the static starting fields. Events react to them (tensions, language disputes, migrants) but they do not drift over time.

## Terrain
Twelve land types from latitude, altitude and rain: grassland, forest, desert, highland, ice, tundra, taiga, steppe, badlands, jungle, savanna, marsh. Each world places 0 to 4 lakes of random size inside its continents; enclosed water is drawn in a different colour from the sea.

## Winning, the coalition and statecraft (December 2026)

**Victory.** The campaign is won when the player's realm holds every province in the world. The end screen says "Victory" and the world keeps running for observation. The two ways to lose are unchanged: the capital is absorbed, or the line has no lawful heir. The header shows dominion as held/total.

**The coalition.** Fear = 15 + 45 × the player's share of the world (share capped at 0.8) + infamy. Each year, AI realms within two borders of the player join if their opinion of the player is below the fear value. Realms are excluded while they have a treaty with the player or for five years after being bribed out. A member leaves when:
- its opinion rises to fear + 10;
- it signs a treaty;
- it moves out of range;
- it is at war with another member.

The coalition strikes when its combined power reaches 0.7 × the player's power, or 0.45 × if the player is already at war. Each month it then has a chance to strike (8%, or 15% if the player is already at war). Every member declares its own war, and the next strike waits six years. Fear is bounded and reversible: there is no yearly opinion drain, and infamy falls by a sixth each year.

**Infamy.** It rises by:
- 6 per province the player wins in a war;
- 3 per province of a realm the player demands submission from;
- 10 when a discord plot is discovered;
- 25 for declaring war on a treaty partner. That breach also gives every neighbour −15 opinion of the player.

**Who marches.** Each member's will to march = .3 + .6 × (fear − opinion)/60 − 1.6 × share of its income lost to sanctions − 1.2 × share of its income that comes from trade with the player − .4 if it is in another war. It marches at .5 or more. Only willing members count toward a strike. If the player attacks one member, each other member decides separately: willing ones join with chance .35 + .5 × will, the rest stand aside.

**Identity.** Uniting gives a realm a new political id. `src/ids.ts` carries opinions, truces, wars, armies, treaties, trade and the coalition across. (Before 21 December 2026 all of these were silently lost on every annexation.)

**Sea lanes** (`src/sea.ts`). Generated worlds have several separate landmasses. Lanes join every shore; armies, war declarations and trade can use them. A crossing takes twice the distance time plus 15 days and costs the army 15 morale. People, languages and sickness still spread only over land. (Before this, conquering the whole world was impossible.)

**Trade** (`src/trade.ts`). A standing deal pays both sides .003 × √(population A × population B) coin a month, × .6 if there is a realm in between. At most five partners each. Needs opinion of at least −25; ends below −50. The player is always asked.

**Sanctions.** An embargo cuts only the sanctioner's own trade. Full sanctions also make each of the target's partners choose. A partner follows only if its yearly trade with the sanctioner ≥ (2 − opinion of the sanctioner/200) × its yearly trade with the target + a reputation price. The price is 4% of its yearly income × (1 + opinion of the target/60), doubled for coalition allies. A partner that refuses loses its trade with the sanctioner, and the sanctioner loses it too. Costs in opinion: target −30 toward the sanctioner and −15 toward each follower; refusers −8 toward the sanctioner; friends of the target −6. The player gains 5 infamy (2 for an embargo), plus 15 if it breaks a treaty. Lost trade also lowers stability on both sides. Partners reconsider yearly. A target losing 8% or more may ask for terms: leave the coalition for eight years, or pay 30% of a year's income. AI realms sanction only when the target would lose at least 10% and they would lose at most 4%.

**Bonds** (`src/bonds.ts`). kinship = .3 culture + .25 language + .25 ethnicity + .2 faith, shared with the capital. history = 1 − e^(−years together/35). bond = 1 − (1 − kinship)(1 − .7 × history). Stability moves by (bond − .5) × 3 a month. A province that returns to a former realm keeps half its old years.

**Rebellion.** Separatists recruit provinces with bond below .4, or below .65 with stability below 38; settled provinces leave them. A rising takes the least attached connected provinces, at most 15% of the realm and never more than four. No second rising for eight years. An AI realm cannot crack again for twenty years.

**Idle coin.** Beyond two years of income, 3% of the excess is lost each month, for every realm.

**Statecraft** (Diplomacy tab):
- **Gifts:** once a year per court. Token 2% of its yearly income (min 60) for +10; generous 6% (min 150) for +20; lavish 15% (min 400) for +35. Infamy reduces the effect; it is halved once opinion is 40 or more.
- **Treaty:** ten years out of the coalition. Needs opinion of at least 25 + infamy/2. Costs 40 + 10% of its yearly income.
- **Bribe out:** leaves for five years. Costs 60 + 35% of its yearly income × (1 + 2 × share); once a year per court. Success chance .35 + .04 × diplomacy + (opinion + 50)/250 − infamy/150, clamped to .05–.85.
- **Sow discord:** 90 coin, once a year, on two realms that share a border or two coalition members. −35 between them. Coalition members may split (.35 + .05 × intelligence) and bordering realms may go to war (.3 + .05 × intelligence). Discovery chance .3 − .025 × intelligence.
- **Demand submission:** once every three years; neighbours of at most three provinces and at least 6× weaker. Works best on kin. Chance capped at .6.

**AI fracture needs a cause:** a succession crisis, average stability below 45, or a war recently lost. Only provinces with weak bonds leave.

**Measured, 21 December 2026** (`tools/domination-run.mjs`, council charter). Final rules, 250 years, seeds dom1–dom4: the "brute" bot (war only) peaked at 18, 16, 13 and 15 provinces; the "schemer" (same generalship plus statecraft) at 17, 24, 87 and 66. Schemer for up to 400 years, seeds dom2–dom7: dom3 won in year 294; dom2, dom4, dom5 and dom6 were alive with 47, 82, 50 and 85; dom7 was absorbed in year 8. AI-only worlds (`tools/world-history.mjs`, 200 years, before the last rebellion change, which affects only the player's realm): largest realms 27–30.

## Diplomacy first (December 2026, second pass)
Where this section differs from the one above, this section is current.

**Neutrals and the league** (`outrage` in `src/factions.ts`). A court is neutral if its opinion of the player is above −30, it is not in the coalition, it has not attacked the player in ten years and it is not ready to strike. When the player attacks a neutral, every court bordering the player or the victim decides alone whether to join a league: .2 + .3 × kinship with the victim + (20 − opinion of the player)/150 + opinion of the victim/250 + .14 per neutral attacked in ten years − .12 if it trades with the player; halved for a war agreed with an ally. Courts with a treaty, under the player's protection, bribed out or paid to stand aside do not join. Members swear for six years. The league does not march for three years, and below a tenth of the world it only marches on its own after three neutrals have been attacked. It does defend its members (below a tenth of the world, at most two come at once). The war dialog names the courts likely to join before war is declared. This rule applies to the player's wars, not to wars between AI realms.

**Deals** (`src/deals.ts`, "Make a deal…" in Diplomacy). Each shows whether it would be accepted and why.
- **Protection:** a court of up to four provinces, at least 2.5× weaker, pays a tenth of its income and must be defended. After twelve years of trust it may ask to join. The player is always asked. Abandoning or attacking a ward costs trust everywhere. AI realms do this too, and may offer the player protection.
- **Buying land:** a border province the seller is not closely bonded to. Price 3.6 × residents × (.6 + bond) × (1.3 − opinion/200) × (1 + 3 × share of the world). One sale per court in ten years.
- **Joint war:** both must border the enemy. Each keeps what it takes. Half the usual infamy.
- **Standing aside:** 80 coin + a quarter of its yearly income keeps a court out of one named war for four years.

**Closing ranks.** Once the player holds 30% of the world, coalition members stop attacking each other and small ones may join a larger, related one. Bribes get less likely to work above 30% and each time the same court is bribed. Above 40% the coalition may strike every three years instead of six.

**Rivals** (`src/rivals.ts`). Neighbours judge whether the player means to attack, from soldiers near the border, past wars and the strength gap, less trust. They arm, buy time with coin for a treaty, swear mutual defence, and strike first only if they think they would win.

**Colonies** (`src/colonies.ts`). Overseas land with little kinship and weak bonds is a colony. Extract, develop or self-rule sets how much it pays and how fast it drifts towards independence. At 60 it asks for freedom, at 100 it rises.

**Unrest.** A realm can lose a province to long unrest at most once in twenty years (was five).

**Clock.** Speeds are .5, 1.5, 4 and 12 days a second. Skip ahead (N) runs until something needs the player, for at most a year.

## What you can see (session 7)

- Two provinces out from your land you see clearly. Up to four you know the place, but not what happens there. Beyond that the map is dark. A sea crossing counts as two provinces.
- Places you have seen stay on the map as they were on the last day you saw them.
- Armies, protected courts and spies extend your sight. Unknown courts cannot be sent gifts, treaties, trade or sanctions.
- A paid spy costs coin to send and 6 a month. Your ruler's intelligence sets how many you may have. Each month a spy may be caught (0.8% to 8%), which costs 12 opinion.
- Every other court follows the same distances. Without a clear view of a rival's capital, its guess of that rival's strength is wrong by up to 30% either way. Other courts send spies too, also at you.

## Random beginnings

- Opening the game makes a new world with a random seed, and the start is a random independent town away from your last four starts. `?seed=name` opens a fixed world. A campaign in progress is resumed.
- Every culture, language and ethnicity gets a random homeland. For each of the three, up to three of the twenty peoples also live in a second, far-off place. Never more than two places.

## The ministries (src/council.ts)

Five ministries: Foreign Ministry, War Ministry, Ministry of Coin and Works, Spy Agency, Ministry of Schools and Faith. The player picks every minister, a real named person. Loyalty depends on character, home province, kinship, time served and pay; below 40 they may steal, and below 45 other courts may lure them away. The largest provinces after the capital expect one of their own to lead a ministry.

- Teams: 1, plus one for every 4 points of the minister's skill, plus one each at 5, 15 and 40 provinces, plus up to 3 paid by the month (12 + 2 per province each).
- Every kind of work has a limit on places at once (1 to 3). One place holds at most two ministries, and one ministry does one thing there.
- With n teams out each works at 1/√n of full strength, so four teams do twice the work of one.
- Every team shows on the map with words. The Ministries map layer colours the places where they work.

## The deep state (src/deepstate.ts)

- Each ministry has a hold from 0 to 100. It drifts (at most +0.8 a month) to about 22 × log2(provinces / 6), more with extra teams and long-serving ministers, less with loyal ones. Under eight provinces it is nothing.
- Good: teams get up to 40% more done. Bad: a new order takes 3 days per point to begin (90 points = nine months); calling a team back takes half that. Moving a team costs both.
- From 25 points a ministry may give itself work, more often as its hold grows and its minister's loyalty falls. It may take a team off your order, and it may hide what it does (chance = hold / 150). Hidden work can be looked into for coin, or comes out by itself (5% a month).
- When it ends or is caught, a decision card asks what to do. Ten kinds of affair, three answers each. Doing nothing means looking the other way, which adds 6 points of hold.
- Changing ministers adds 8 points; the teams carry on under the next one. Cleaning a ministry out takes 35 points off, costs coin, stops its teams for four months, and can be done once in three years.
- Only the player's realm has ministries and a deep state.

Other courts do not run ministries. They get drill for their armies from their ruler's military skill, propose marriages to you and try to hire your officials.

## Late game

Great wars last longer the larger the empire (up to three times), hosts grow with the realm, and from year 200 to 400 the part of a giant that must be held before all of it falls drops from 50% to 28%.

## Running a large realm (src/offices.ts, src/divisions.ts)
- Up to five levels: district, region, province, state, union. A seat of government can look after only so many units itself (8 under loose rule, 6 shared, 4 tight). Past that, income and order fall; adding a level cures it but each level keeps 3% of the coin.
- Loose, shared or tight hold trades coin against calm. It can be changed once in two years.
- Governors gather their own following and may lead their whole division out. A dictator can replace any leader; a free realm can replace only those of subject or colonial land. A stranger (language, ethnicity, shared history, corruption) angers the people.
- Conquered people are subjects, not citizens. Subjects pay more, fight less, and in time ask for rights or independence. Citizenship lets them move to the great towns, which changes those towns and causes tension.
- Soldiers standing in subject land (3% of its people) take away most of the anger. War sends refugees to neighbours, who may let them in, camp them or shut the border; every choice has a cost.

## Towns and cities (src/towns.ts, src/cities.ts)
- A town drifts toward the size its place supports: seat of power, roads, ports, trade. About fifteen years to go half the way.
- On the map every so many residents is one home. Order: houses fill the plots of the district; then multi-floor blocks (3 homes) replace them from the middle; when every plot is used, skyscrapers (9 homes) and spill-over begin together, one person moving next door for each one housed in a tower. Those who move are residents of the neighbouring district and build first on the side facing the city. Few cross into another realm.
- A tenth of the people a growing town gains each month settle in the smaller towns next to it, split evenly. They bring their language, faith, customs and citizenship, their share of the town's coin, and its learning. What a town receives this way is not passed on again.
- No plot is on water, behind a ridge, or outside its district, and no roof may stand in front of water behind it (checked at the usual tilt; at other tilts a roof may overlap a shore a little).
- Twenty cultures, twenty ways of building (ten roof forms, two families of proportions, own colours). A town's buildings follow its people's shares, so migration changes its look.
- Deserters, men of unpaid armies and 40% of those struck in battle go home instead of dying, and families are larger where land is empty. Before this the world lost half its people in 200 years.

## Planets (src/land.ts, src/maps.ts)
- Fourteen kinds of planet. Every seed is a new land, and one kind has several layouts (a supercontinent has five). The form shows a sketch of the world before it is made.
- Sizes 100, 200, 300, 500, 750 and 1,000 provinces. 1,500 was dropped: 8.3 s for one game year. The planet's size follows from the number of provinces and the kind of planet; the player does not set it.
- Age: a young planet has sharp mountains and much iron; an old one is worn down and has much fuel; a mature one lies between.

## Goods (src/goods.ts)
- Iron, fuel and ten luxuries lie in the ground in amounts of 1 to 6. The Resources layer shows them.
- Ten soldiers need 1 iron, or they fight 20% weaker. Vehicles cost .2 iron and .6 coin a soldier, make an army 30% stronger and nearly twice as fast, and burn fuel. Without fuel they are slower than men on foot.
- People want more kinds of luxury as the realm grows (up to 6). Having them all adds 6 contentment, having none takes 5.
- Contracts last ten years. War or sanctions end them.

## Map views (src/styles.ts)
- Satellite, Medieval, Modern, Digital. Each has its own colours, lettering, buildings and way to show every layer.

## Family history and claims by blood (src/kin.ts, src/people.ts)
Every living person starts with real parents and grandparents (great-grandparents in ruling houses), all dead or old before Year 1, so siblings, cousins, uncles and nephews exist from the first day, some of them across borders. Parents are at least 18 years older. Heirs are taken from the ruler's real kin: children, grandchildren, siblings, nephews, cousins. Being related to another ruler gives a claim: strong enough on its own for close kin, and for more distant kin it makes forging a claim faster and safer. Close kin cannot marry. Only family living in your realm can be married off, and both must be 18.

## Levels of government (src/divisions.ts, src/borders.ts)
2 to 10 levels: country, commonwealth, federation, viceroyalty, dominion, territory, state, province, region, district. The number a realm can use depends on its size: `min(8, ceil(log2 districts) - 1)` levels between country and district, so all ten need about 257 districts. A unit's border line is chosen by how many levels it has below it, the same all the way round. With many levels, small islands join the nearest part of the mainland instead of using up a cut.

## The capital (src/capital.ts)
- Distance is counted in districts crossed from the capital, by land or sea lane. The first 3 are free, plus one for every level of government. Beyond that each step costs 2% of coin (at most 20%) and 0.6 stability (at most 6). The same rule applies to every realm.
- Moving in peace costs coin by population and distance, 12 stability in the old capital and 3 elsewhere, and can be done once in 15 years. Years lived together count for three quarters.
- With an enemy next to, besieging or holding the capital, the court can flee at once: no price, but 15%, 40% or 80% of the capital's coin is lost, and 7 stability everywhere (14 in the old capital). The player is asked when a siege begins or the capital falls.
- A ruler whose people differ from those of the new capital (less than 60% alike) rules as a minority: up to 12 stability in the capital and a quarter of that everywhere. Marrying someone from the capital cuts it by 60%; an heir born there ends it.
- Other rulers of 12 or more districts move to a much more central seat when one exists, at most once in 50 years.

## Phones (src/phone.ts)
Below 760 pixels wide, or 520 high, the same panels become sheets over the lower part of the screen, one at a time, with a bar of five buttons at the bottom. No rule or control differs.

## Changing how you rule (src/reform.ts)
Government & policies, Government, "Change rule". The ruler stays in place.
- Who leads: to an elected council costs 4 stability in the capital and 2 elsewhere, to a chief 6 and 3, to a ruling family 10 and 6. The old families resent the first two, the common people the third. A council's first election is eight years later.
- Every town starts under a ruling family, and the founding charter offers that first. Where a family dies out, the town chooses a chief for life within a year. The player is the exception: with no heir, the campaign ends.
- Who inherits, within a ruling family: 3 and 1. Both need 30% stability in the capital and can be changed once in five years.
- Defence can change at any time: a levy costs 0.02 coin per resident to set up, a paid guard 0.05.

## A world that wraps around (src/core.ts, src/world.ts, src/sea.ts)
Chosen once, on the new-world screen ("Does the world wrap around?"), and never changed in play: no wrap, east and west joined (like a globe; the default for new worlds), north and south joined, or both. Older saves keep flat edges.
- A joined edge is real. Neighbouring cells, province borders, distances, sea lanes, marches, trade routes and the map view all go the short way across it, so two lands at opposite ends of the map can be close neighbours across the water.
- The generator keeps open sea along a joined edge, so no continent is cut in two by it; the water on either side eases to one depth so the join does not show.
- With both edges joined the world is shaped like a ring doughnut, not a ball: a flat map cannot close both ways like a true globe.

## Sailing past closed borders (src/war.ts, src/sea.ts)
Closed borders bar marching, never sailing. If no route by land and the usual sea lanes avoids closed land, the army takes ship from any coast it may use to any coast on the same stretch of water, and lands only where it may go. Sea legs are slow, as before.

## Empty council seats (src/council.ts)
When a minister dies, is driven out, becomes ruler, or finds their home no longer in your realm, the notice says which (for a death: the age and the cause), that the ministry's work waits, and that a new minister can be appointed in the Council. The game pauses at any speed.

## Wars across the water, and wars nobody can fight

A realm may declare war on anyone. A neighbour, or a realm whose coast its ships can reach from a coast of its own, can be fought: that is how colonies are taken. If neither side can reach the other by land or by sea, the war is not ended but ignored: after six months with no battle it goes quiet. No peace is signed and it still stands, but it wears no one down. If either side later finds a way to reach the other, it wakes up.

## The enemy of my enemy

When a realm goes to war, every court already at war with the same foe, or that loathes it (opinion -40 or worse), thinks better of the attacker, and a little more with every battle won against that foe. The player is told who approves.

## Rallying others to a war

Every few months each side of a war tries to talk one more court into joining. The court asked weighs it for itself: how much it hates the enemy, how much it likes the one asking, whether together they would be stronger, whether it can reach the enemy at all, and whether it is already fighting elsewhere. A refusal costs the asker a little goodwill. The player can be asked (and may refuse at a small cost), and can ask others from the war card. Defence pacts are separate: they are oaths and are answered automatically. A sworn defender calls up its soldiers the same day. It marches to its friend's side when the two together are strong enough for the enemy's army there; if not, it attacks a town that army has left empty. Sworn countries may cross each other's land. If a defender does not come, the player is told why and the pact ends.

## Splitting armies

An army standing still can split off any number of its soldiers as a new army with the same training, arms and spirit, to send to another front. Armies standing together can still be merged.

## What held peoples want

Conquered subjects and colonies weigh three choices: citizenship (worth it when they feel part of the realm, it is doing well, and subject taxes weigh on them), independence (worth it when they are many beside the realm, far from its heart, angry and lightly watched) and staying as they are (worth it when the realm shields them from a much stronger neighbour, treats them lightly, and they are too few to stand alone). The weighing decides whether a subject people asks for rights at all, what a colony asks for, how fast a colony's wish for independence grows, and when other rulers grant citizenship. Colonies can be made citizens. Conquered and colonised people drift slowly to the capital and spill into neighbouring districts of the realm, carrying their language, looks and faith; citizens move faster.

## What regions think of each other

Every region has a view of every other, from hostile to brotherly, made of reasons: shared or foreign ways, a different faith next door, living under the same crown (and for how long), resentment of a capital that rules without granting rights, envy of a richer place, tension over newcomers, and war or occupation between their realms. The Views map colours the whole world by what the chosen region thinks; the province panel lists who it is warm and cold towards, and why.

## Rules for single places

Tax, grain purchases and public works can be set for one place. Such a place keeps its own rules when the realm-wide sliders change, until it is told to follow the realm again. The Government page lists what each place needs (restless, short of grain, ready to grow, tense with newcomers).

## Governors as political actors

The leader of each division's seat is its governor, a real person. Besides the power the division builds up, each governor has ability, loyalty, popularity, ambition, and corruption both as it truly is and as the court believes it to be. Loyalty drifts each month with the ruler's charm, how tightly the realm is held, the governor's own power and traits, and how other officials were treated. Disloyal governors gather power faster and hand over less tax; true corruption takes coin whatever the court believes. Inspectors (for coin) reveal the truth. Dismissal goes through the realm's recall and can fail. What follows depends on the case: removing someone believed corrupt pleases people; removing someone believed honest and able frightens every other official; a popular governor leaves an angry land; a powerful one keeps stirring their old land for years. Disloyal, powerful and ambitious governors are reported as plotting. Other rulers dismiss governors by the same rules. The Government page shows the whole tree of offices, opened and closed level by level.

## Deaths in the ruler's family

The death of the ruler's spouse, child, parent or heir pauses the game, says who they were to the ruler and what it means: who is heir now, or that no heir remains. When a ruler dies, the succession notice lists each minister's loyalty to the new ruler and who may turn against them. News reaches the court on the day it happens.

## Map prices

A place on a chart is worth what it cost to survey, how rare it is (knowledge loses value as copies spread) and how much it matters to the buyer: land next to what they already know, and places with resources, are worth more. Every new place is worth at least 3 coin, so a large chart is never sold for next to nothing. Courts trade fragments of at most six places at a time, the ones that matter most to the buyer.

## Peoples and homelands

Most provinces are home to one people; mixed provinces lie almost entirely on the borders between peoples, and very mixed provinces are rare. A test keeps it that way.

## Breaking a truce

A truce no longer stops a declaration of war. Breaking one is an oath broken: the other side and its neighbours think much less of you (-12 opinion), your own people are uneasy (-4 stability), and for the player infamy rises by 20.

## Marriages for policy

Political matches have no upper age and no limit on the age gap: any two unmarried adults (16 or older) of opposite sex who are not close kin can be matched. The ruling family offered in a match includes children, grandchildren, brothers and sisters and their children. Other candidates are the ten most able unmarried notables anywhere in the realm, those of the capital first. Children, grandchildren, nephews and nieces of sitting rulers are not married off by chance before thirty, so courts keep someone to offer.

## Ministers' loyalty

A minister's loyalty scales how much their ministry gets done: a fully loyal minister works at full pace, a minister with no loyalty at about two thirds. Every minister dismissed in the last three years costs the others 5 loyalty (at most 15). A dismissed minister who was able and loyal leaves wronged and stirs up their home province for three years.

## What sets stability

Each month every province's stability drifts a fifth of the way toward a target. The target starts at 62 and is moved by taxes, hunger, confidence in the ruler, rationing, unpaid guards, officials and corruption, comforts and luxuries, war weariness and resentment of the crown. The province panel lists these parts for your own provinces, largest first.

## Events

The deck holds 62 written events and 138 story kits (200 situations). Choices also say what they do to the people's opinion of the ruler. A story kit fills its slots differently each time (about 43,000 versions in all) and each of its three choices leads, some months later, to a follow-up with three more choices (1,242 follow-up choices). Every choice in the newer kits costs something: coin, calm, people, grain or works.

## Feeding hungry towns

A town with less than about five weeks of grain goes hungry. Each of your towns shows its grain in its panel, with two buttons once it holds less than three months: Send grain here carries grain from your towns that hold more than three months (free), and Buy grain pays coin from every treasury in the realm (capital first). The hunger warning offers the same two choices.


## Grave news and quiet news

Deaths in the ruler's family or the council, a siege laid to one of your towns, a town lost, war declared on you, a revolt and the like stop the game and wait in the middle of the screen until OK is pressed. Everything else gathers quietly in one news line you can open. Speeds are half a day, a day and a half, three days and six days a second: what a large world can hold without stopping.


## A realm keeps its name

A realm is known by the name it first had, even after it loses or moves the town it was named after. A new realm rising in a town another realm is named after is called Free and the town's name. Whoever holds the town a living country is named after, however it came by it, has a claim on that whole country for as long as it holds the town. The old country never accepts it. The claim is a reason for war that costs little standing, a war fought for it may take every town of that country (other wars stop at five), and computer countries press it too.


## Two kinds of resettlement

Encouraged resettlement offers land and houses (about 2.5 coin a settler, from the realm's treasuries); only those who want to go move, more when the new town is a better place to live, and nobody is angered. Forced resettlement moves everyone named (0.4 coin each) but citizens driven from their homes resent it: up to about 26 stability lost where they leave and some in the capital, unless the ruler governs by decree. Subjects can be moved with little trouble.


## Peoples keep to their own

Where peoples meet, only towns where they are nearly even hold both; the heartlands are one people. Where one people is the majority, others slowly take up its tongue (about half in fifteen years), its customs (twenty) and, through marriage, its blood (about sixty). People moving for a better life strongly prefer towns of their own kind. Everyone judges strangers harshly: rulers of another descent, tongue or customs are disliked far more than before; a half-blood ruler counts only a quarter as one of them; a town split between peoples resents it. These read who lives there now, so resettlement changes them.


## Other courts invest

Computer courts fund the same growth programmes as the player (farms, industry, settlers, healers, homes, markets, schools), spending their savings over about four years plus a third of their income.

## Religion: denominations and their family trees

Every faith is a denomination in a family tree. A denomination keeps its parent and its original religion forever, even when the parent dies out, and trees can grow without limit. Each has its own doctrine (five axes), structure, seat, leader, legitimacy, prestige, symbol, founding date and history. Families and denominations are counted without double counting: a person belongs to exactly one denomination, or to the folk ways.

Each town holds shares of several denominations at once; what is left over follows the folk ways. The faith shown for a town is its largest share. Old saves are converted when they are opened: each old faith keeps its id, a child named "Parent · Place" finds its parent and gets a proper name (the old name is kept as "also called").

Names are the root name plus at most two descriptors. The first is geographic ("Eastern", "Western", then place names); the second comes from a founder, reform, school or practice. Descriptors never stack beyond two, and no two living denominations share a name.

Symbols are drawn from two families of simple shapes, angular or curved. A branch inherits its parent's symbol with one change (a line, shape, ring, dots, border, curve, turn, symmetry, or a removal). No real-world religious symbols are used.

## Religion: how close two faiths feel

Distance is counted in steps through the family tree, up, down or sideways: a parent or a sibling is one step, a first cousin two, a second cousin three, and each generation "removed" adds one. A branch six generations below its ancestor is six steps away, and so is a third cousin twice removed. Doctrine that has drifted apart, and long years since the split, add to the distance.

How it is seen is subjective. Each faith has its own tolerance; central structures are stricter, open doctrines more forgiving, and a parent judges a young breakaway more harshly than the breakaway judges it. A faith sees another as the same faith, a branch of the same religion, heretics, or another religion. Close branches and second cousins usually still see one religion. Around five or six steps faiths begin to see another religion: at six steps about half do, at seven nearly all. One faith may call a distant branch another religion while a closer branch still calls it its own.

Every faith teaches that it is the true one and that the others strayed.

When a branch and the main body of its religion both see each other as another religion, the branch becomes a religion of its own: it takes a new name (the old one is remembered), its own colour, and its later branches are named after it. Its ancestry never changes, and the family tree still shows where it came from. A state religion held "by family" no longer covers it.

Political hostility is kept separately: close branches competing for the same faithful can be bitter rivals. Closeness affects opinion between courts, how fast conversion goes, legitimacy, alliances, the mood of towns, and whether a holy war is possible.

## Religion: spreading a faith

Open any town you can see (your own, a neighbour's, a distant or foreign one) and press **Send missionaries…**, or pick the town from the list in Government → Religion → Missions. Choose the denomination, how (missionaries, a mission station, schools, a community, an institution, scholars, charity, pilgrimages, settling a minority, or promotion), funding, missionaries, and scope (one town, its land, the whole country, or all your own towns). Before you begin you see the cost a month, the expected converts, and what helps or holds the work back: distance, how close the local faiths feel, local opposition, laws, funding, missionary skill and prestige.

Conversion is gradual. People are taken mostly from the folk ways, then from faiths that feel distant; the more a community grows, the slower each further gain. Several faiths can be preached in one town at once. Every mission keeps a record (followers, gains, losses, cost, effectiveness, diplomatic effect, what holds it back) and can be funded up or down, given more or fewer missionaries, retargeted, suspended, resumed, recalled or ended.

Foreign courts answer missions in their land: welcome, tolerate, restrict, expel, prohibit, counter-preaching, or demands. You can ask permission first. Other courts send missions too, including into your towns, and you can see them and set your own policy towards them.

Faith also spreads by itself: through neighbours, migrants carrying their faith, seats and institutions, a state religion's promotion, a town's majority, and prestige. Once a year a powerful neighbouring faith may press a court to convert; the court can accept or resist.

## Religion: state religion and laws

The ruler's faith, the state religion and the people's faith are separate things. A realm may have no official religion, one denomination, a whole family, or several. Each denomination can be official, favoured, tolerated, restricted or illegal, and seven regulations cover worship, institutions, building, education, funding, appointments and domestic practice. Bans work gradually: an illegal faith loses followers slowly (a restricted one more slowly), towns that hold it resent the law, and the law can be reversed at any time.

Languages and cultures can likewise be permitted, restricted or made illegal. They fade slowly under such laws and recover when the law is lifted; the identity systems themselves are unchanged.

## Religion: schisms, seats and leaders

Disputes start from causes (doctrine, a disputed succession, corruption, distance from the seat, reform, politics). Several courts take part and each chooses: support the leadership or a challenger, stay loyal, demand reform, seek autonomy, a competing seat, a new denomination, independence, reconciliation or reunification. The outcome depends on the strength of the courts on each side and on the followers in and near their lands. When a split happens, people divide town by town; a whole country never converts at once. Splits are hard to win, need a faith old enough to have grown apart, and do not repeat for a few years, but they keep happening.

Founding a faith, or claiming legitimacy, shows a preview first: who supports, opposes or is undecided, the support needed, expected followers, legitimacy, who would recognise and who condemn, and the consequences. You can approach courts and finance clergy. You may go ahead without support, at the risk of being called heretics.

Seats sit in towns. A seat can be requested, backed, competed for, financed and challenged; hosting one brings prestige and pilgrims but also pressure. Conquering a seat's town does not grant authority over the faith. Leaders are characters who age, die, can grow corrupt, and are replaced through candidates; a weak succession can start a dispute. Centralised structures hold together better and resist splits but anger reformers; decentralised ones bend more easily and break more easily.

## Religion: holy places and the custodians of the seats

Each faith has holy places: the town where its religion began, the town where it began itself, and its seat. Towns of a faith are pleased when their own ruler holds its holy places, and aggrieved when a ruler of another religion holds them; holding a faith's holy places gives its believers a cause for holy war.

The ruler whose realm holds a faith's seat is its custodian, and can lean on its head (Religion → Disputes & seats → Seats you keep):

- Ask for a blessing on your rule: towns of that faith in your realm are content for five years.
- Have the head condemn a ruler: that ruler's towns of the faith grow restless for three years, and the faith's courts think less of them.
- Take a share of the offerings: three years of pilgrims' coin at once.
- Replace the head with your own man: the faithful may refuse him and start a dispute.
- Endow the seat: coin for standing, prestige and the clergy's favour.

Every lever but the endowment costs the faith standing or costs you the goodwill of its courts, and each can be used only every few years. Conquering the seat's town makes you custodian, not head of the faith. The other courts use the same levers: devout rulers endow, rulers at war have their enemies condemned, ruthless ones skim the offerings or, rarely, put their own man in charge.

## Fixing broken numbers in saves

A fault in encouraged resettlement once moved "NaN" (not a number) people, which then spread through a town's people, coin and records. The fault is fixed. When a save is opened, any such broken numbers are mended: a town that lost count of its people is given a fair estimate from how full similar towns are, broken coin, food and records are cleared, and the town's running totals are made to agree again.

## Religion: holy war and extinction

A holy war needs a cause and support: a faith that feels like another religion, real hostility, and enough backing. If it is not allowed, the war dialog says why. A denomination with fewer than one follower left is marked extinct; its history and its place in the tree are kept, and its descendants continue.

## Religion: what the other courts do

Other courts set laws, send and answer missions, choose sides in disputes, back seats and candidates, press their neighbours, and occasionally declare holy wars, using the same rules as the player.

Limits: there is no separate spread along trade routes; trade contact is approximated through neighbours and contact.

## Settings you can feel (December 2026)

Every public setting has a large result and a real price, and the bars on the Government screen show both, worked out by the same sums the month uses (`effectOf` and `effectOfTax` in budgets.ts). The same rules hold for every country.

- **Settlers** (settlers.ts): full incentives bring up to a tenth of a town's people a year from other countries and from other towns of the realm, nearest and unhappiest places first, at 2 coin a head on top of the monthly cost. Citizenship by time brings about 3% a year, by birth 1%; taxes below 10% and paid housing bring some too. Nobody is created. War, unrest, hunger and a town with no homes left cut the number; an empty chest stops the paid ones.
- **Services**: enough of a service is worth up to 14 calm (watch), 10 (festivals), 9 (relief), 8 (temples), 7 (courts) and 5 (radio), and twice the need of any of these does as much harm. People expect a decent government: 6 calm are taken off everywhere. Healers cut deaths by up to 36% and clean water by 24%; housing raises births by up to 30% and builds homes; markets add up to 35% to tax receipts, courts 15%, learning 55%, farms 15% and workshops 50%. A plain town with none of these pays 72% of the basic rate.
- **Farms and workshops** end at the level that is paid for, in two or three years. Full farms add 60% to the harvest.
- **Radio** makes mayors loyal, **temples** deepen the faith, **courts** cut what officials steal by up to 70%, and full **walls** make sieges three times as long.
- **Taxes** above 15% cost 1.7 calm a point, and quality of life as well; below it they win 1.4 a point.
- **Fields** can reach +50%; once there, no more coin is taken for them.

## Rulers who learn from the player (src/learn.ts)

Once the player has fought at least three wars of their own and won about two thirds of them, the game reads how: the share prepared with a claim, the years between wars, the size of the victims, the coin in the chest and what the towns were given. Clever rulers (intelligence and judgment) take the lesson up, more of them as the decades pass; it belongs to the ruler, so an heir may not have it. A pupil waits until it is rested, calm and has the coin, pays for papers on one small neighbour that looks at least a third weaker, waits over a year for them, and strikes with everyone if it is still stronger. It also leans its spending toward what the player pays for. Pupils see and pay no less than others, leave sworn friends alone, and may not attack the player in the first eight years. The lesson is kept on the device and handed to the next game; before there is one, a built-in lesson from a long campaign is used.

## Changes after player and reviewer reports, end of December 2026

- **Saved games.** Starting a new game no longer replaces the last one. The last four earlier games are kept, and a save made with the Save button has a place of its own that autosaves never touch. All of them are under Load.
- **Your own armies.** Under a general, an army you give an order (march, halt or drill) stays yours until you press Return to general. Detachments and merged armies keep this.
- **Faiths and languages under a ban.** People who hide what they are still count. The map and the town page show what is declared, and say when more is hidden.
- **Aims.** There are three aims from the first day, and their coin rewards grow with your income.
- **Factions.** Buying off a faction's leaders costs more in a populous country.
- **The first ruler** is not carried off by a chance illness or accident in the first three years of a campaign.

## The Treasury and the account book

Government & policies, Treasury, holds every rule about coin: Taxes, Services, Towns (rules of their own) and Ledger. A change is tried out first: the monthly balance follows the sliders, and nothing is in force until Apply. Discard drops it.

The ledger is counted, not estimated. The month's work is done step by step, and after each step the difference in the country's chests is written down under that step's name, so the lines always add up to what really happened. Next month's column repeats the same sums with the rules as they stand (or as they are being tried out). Events and answers cannot be foretold and are shown as a question mark.

## What each country wants (src/agendas.ts)

Every country but the player's has one aim: all who share its language, customs, descent or faith under its flag, safety, trade, or the whole world. The aim is looked at again once a year. It decides whom the country likes, whom it swears pacts with, whom it attacks and why. A country can so be with the player or against them for its own reasons; the country's card and the Talk screen name the aim and the reason.

From the fourth year its envoys may come with an offer or a demand: a pact against a shared enemy, a joint war, coin for standing aside, or rights for a people in the player's towns. Every answer has the effect written under it. An aim that is reached never ends the game. Only ruling every province wins.

## Great aims (src/goals.ts)

Ten long aims stand beside the small ones. Each pays once and none of them ends the game.

## The end of a campaign (src/epilogue.ts)

When a campaign ends, the game shows years, rulers, the most towns ever held and the wars won. After a defeat it names what was wrong in the last month before it: no soldiers, a stronger enemy, several wars at once, no sworn friend, unhappy towns, no heir. The facts are kept once a month while the player rules.

## The first claim, ultimatums and the rival (src/opening.ts)

A campaign founded on the screen begins with a neighbour claiming the player's land: hand it over within seven days, or it is war. The ruler who claims it is the player's rival. Refusing, or saying nothing, starts a real war at once or on the seventh day. A country with one town that gives in, or that loses this first war, lives on under the rival: it loses 15 stability and pays every year for twenty years, until it declares war to be free. Any later lost war can end the campaign as before.

The rival stays for the whole game. They speak up every other year, their successor takes over the quarrel, and seven years or more after the last demand or war they may claim a border town, again with seven days to answer. When they fall another neighbour becomes the rival; beating them gives +8 stability everywhere.

Much stronger neighbours also send ultimatums from year 8, with the same seven days. The player can send one to any neighbour without a treaty: a border town, or yearly coin for ten years. They give in when the player looks two to three times as strong, their sworn friends included; otherwise the war is declared on the seventh day.

Seven firsts are cheered once in a campaign, each with +3 stability. The line at the top also says what is coming next. The simulation without a screen has no first claim.

## Claims to a seat (src/throne.ts)

In every country, all game long, grown kin of the ruler, or under elected rule whoever came closest to winning, may call the ruler a usurper. It is likeliest under a new ruler or where people are unhappy. Support runs from 0 to 100% and grows faster in an unhappy country, with a well-liked claimant, with a neighbour's shelter and after a change of ruler. Meanwhile the capital loses up to about 2 stability a month. At 100% a claimant tries a coup, which soldiers and calm in the capital make harder; against a player with several towns the least attached ones rise instead. The player can hold a vote, arrest, buy off or ignore a claimant, take in claimants from abroad for a claim on their capital, or pay for their cause.
