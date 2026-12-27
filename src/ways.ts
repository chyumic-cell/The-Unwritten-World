// Ways of war: every one of the twenty peoples fights as a group in its own way, out of what the old world left them.
// A realm's armies fight in the way of the people of its capital. A way changes how fast a host marches, where it fights
// best and worst, how it wins and how it loses: what it does to a beaten enemy, whether it breaks, melts away or stands
// and dies, how quickly it takes towns, what it costs, and how far from home it can go. Every way has a strength and a
// weakness; none wins everywhere. The same rules hold for the player and every other realm.
import {W as GW,clamp} from './core.ts';
import {capitalOf} from './game.ts';
export type Way={
 name:string;how:string;good:string;bad:string;
 win:string;lose:string;              // a line for the battle report, when this way wins or loses
 pace:number;                         // days for a step on land, times this (below 1 is faster)
 atk:number;def:number;               // strength when attacking, and when defending its own land
 open:number[];openK:number;          // ground where it is stronger
 rough:number[];roughK:number;        // ground where it is weaker
 bite:number;                         // how much more a beaten enemy loses to it
 hurt:number;                         // its own losses, times this
 bleed:number;                        // an enemy's losses, times this, win or lose
 rout:''|'melt'|'stand';              // beaten: melts away with fewer losses, or stands and will not scatter
 siege:number;far:number;             // speed of sieges; sickness far from home
 raise:number;upkeep:number;          // soldiers a province can raise, and their pay
 motor:number;iron:number;drill:number;// how much vehicles, weapons and drill count for it
 sea:number;                          // sea crossings: time and seasickness, times this
 scorch:number;                       // each month an enemy host in its land loses this share to hunger and cold
 mass:number;                         // stronger when it has more soldiers than the enemy, and weaker with fewer
 look:Look};
export type Look={head:string;arm:string;ride:string;form:string;cloak?:string;skin:number};
// biomes: 0 grass 1 forest 2 desert 3 highland 4 ice 5 tundra 6 taiga 7 steppe 8 badlands 9 jungle 10 savanna 11 marsh
const N={pace:1,atk:1,def:1,open:[] as number[],openK:1,rough:[] as number[],roughK:1,bite:1,hurt:1,bleed:1,rout:'' as Way['rout'],siege:1,far:1,raise:1,upkeep:1,motor:1,iron:1,drill:1,sea:1,scorch:0,mass:0};
const way=(o:Partial<Way>&{name:string;how:string;good:string;bad:string;win:string;lose:string;look:Look}):Way=>({...N,...o});
export const WAYS:Way[]=[
 way({name:'Outrider Horde',how:'A loose swarm of riders on motorbikes and quad bikes. They ride fast, strike from every side, wheel away and come again.',good:'The fastest host in the world. Deadly on open grass, steppe, savanna and desert, and it rides down a beaten enemy.',bad:'Slow at sieges, weak when it has to hold a town, and lost in forest, jungle, marsh and mountains.',
  win:'The outriders rode down the beaten as they ran.',lose:'The riders scattered across the plain.',pace:.62,atk:1.1,def:.88,open:[0,7,10,2],openK:1.22,rough:[1,9,11,3],roughK:.82,bite:1.5,siege:.6,look:{head:'goggles',arm:'blade',ride:'bike',form:'swarm',skin:1}}),
 way({name:'Shield Wall',how:'Riot shields locked edge to edge, pole-blades thrust over the top. A slow block that pushes forward and does not break.',good:'Very hard to beat when it holds its ground, and loses few soldiers. A beaten wall walks back in order instead of running.',bad:'Slow on the march, and the wall comes apart in forest, jungle and mountains.',
  win:'The shield wall pushed them off the field.',lose:'The wall stepped back in good order.',pace:1.2,atk:1,def:1.28,hurt:.72,rough:[3,1,9],roughK:.9,rout:'stand',look:{head:'crest',arm:'pike',ride:'',form:'block',skin:0}}),
 way({name:'Iron Riders',how:'War-trucks and riders hung with welded plate. Everything goes into one crushing charge.',good:'The hardest charge in the world, and on vehicles it is terrible.',bad:'Costly to pay and arm. Without iron for its plate it is half the host it should be, and it raises fewer soldiers.',
  win:'The iron charge broke their line in one blow.',lose:'The plated trucks stalled and were swarmed.',atk:1.25,def:.95,open:[0,7,2,10,8],openK:1.1,motor:1.6,iron:2,upkeep:1.3,raise:.85,look:{head:'visor',arm:'lance',ride:'truck',form:'wedge',skin:2}}),
 way({name:'Trench Line',how:'They dig. Wire, sandbags and holes in the ground, and rifles waiting behind them.',good:'The best defenders in the world. Attacking them on their own land is a slaughter.',bad:'Poor and slow when they have to attack.',
  win:'The attackers died on the wire.',lose:'They were dug out of their holes one by one.',pace:1.15,atk:.82,def:1.38,hurt:.9,look:{head:'brodie',arm:'rifle',ride:'sandbags',form:'line',skin:3}}),
 way({name:'Ghost Raiders',how:'Small bands that strike at night from the trees and are gone by morning.',good:'Masters of forest, jungle, taiga and marsh. Beaten, they melt away and lose few.',bad:'Weak in the open, and poor at taking towns.',
  win:'They came out of the dark and were gone by morning.',lose:'They melted back into the trees.',open:[1,9,11,6],openK:1.27,rough:[0,7,2,10],roughK:.8,rout:'melt',hurt:.8,siege:.72,def:1.08,look:{head:'hood',arm:'bow',ride:'',form:'scatter',cloak:'#3d4a32',skin:1}}),
 way({name:'Volley Line',how:'Two ranks of rifles that fire by turns on a shouted count. Everything depends on the count.',good:'Well drilled, nothing stands against it, and drilling makes it better faster than anyone.',bad:'Fresh recruits who have not drilled are weaker than anyone else’s.',
  win:'Volley after volley, until their line was gone.',lose:'The count broke and the line with it.',drill:2,def:1.04,look:{head:'cap',arm:'rifle',ride:'',form:'ranks',skin:0}}),
 way({name:'Great Levy',how:'Everyone marches: farmers, smiths, children of fifteen. A tide of people with whatever they could carry.',good:'Half again as many soldiers from every province, cheap to keep, and it swamps a smaller enemy.',bad:'Each soldier is worth less, and it loses many in every battle.',
  win:'The tide of people swamped them.',lose:'The crowd broke and ran.',raise:1.6,upkeep:.7,atk:.92,def:.95,hurt:1.15,mass:.3,look:{head:'rag',arm:'tool',ride:'',form:'crowd',skin:3}}),
 way({name:'Dune Runners',how:'Sand-sailers and dune buggies that cross a desert in a night and fight where they please.',good:'Masters of desert, badlands and savanna, quick on the march, and hardy far from home.',bad:'Lost in forest, jungle, marsh and ice, and not good at holding a town.',
  win:'They sailed in out of the dust and cut them apart.',lose:'The dune runners turned and were gone into the sand.',pace:.8,far:.5,open:[2,8,10],openK:1.25,rough:[1,9,11,4],roughK:.84,def:.92,look:{head:'wrap',arm:'longrifle',ride:'sail',form:'swarm',skin:2}}),
 way({name:'Sappers',how:'Tunnels, ladders and charges under the walls. They come to take towns.',good:'They take towns twice as fast as anyone.',bad:'Ordinary in a field battle, and slow on the road with all their gear.',
  win:'They dug in and blew a path through.',lose:'The sappers fell back to their tunnels.',siege:2,atk:.95,pace:1.1,look:{head:'hardhat',arm:'pick',ride:'',form:'column',skin:0}}),
 way({name:'Mountain Companies',how:'Rope, crossbows and rockfall. They hold the passes and the cliffs.',good:'Nearly unbeatable in highlands, badlands and on the ice, and steady defenders.',bad:'Ordinary in forest and weaker on open plains and marsh.',
  win:'They came down off the heights and the rocks came with them.',lose:'They climbed back up to the passes.',open:[3,8,4],openK:1.35,rough:[0,7,11],roughK:.86,def:1.1,look:{head:'fur',arm:'crossbow',ride:'',form:'stagger',skin:3}}),
 way({name:'Sea Wolves',how:'They come from the water. Fast boats, a beach before dawn, and a hard fight straight off the boats.',good:'They cross the sea in half the time and land ready to fight, and they hit hard.',bad:'Poor defenders and slow at sieges.',
  win:'They came off the boats swinging.',lose:'The sea wolves ran for their boats.',sea:.4,atk:1.14,def:.9,siege:.8,look:{head:'horns',arm:'axe',ride:'',form:'wedge',skin:0}}),
 way({name:'Oathsworn',how:'Every soldier swears to die before running, and most of them keep the oath.',good:'They hit hard and never scatter, however badly they are beaten.',bad:'They die in great numbers, winning or losing.',
  win:'The oathsworn hacked through and did not stop.',lose:'They died where they stood, as they swore.',atk:1.15,rout:'stand',hurt:1.22,look:{head:'skull',arm:'greatblade',ride:'',form:'wedge',skin:1}}),
 way({name:'Free Companies',how:'Paid professionals with good guns and old soldiers in charge. Few, costly and very good.',good:'Strong attacking and defending, and they lose fewer soldiers.',bad:'Each province gives far fewer soldiers, and they cost much more to keep.',
  win:'The companies did their work and counted their pay.',lose:'The companies pulled back to save their soldiers.',raise:.7,upkeep:1.4,atk:1.2,def:1.18,hurt:.85,look:{head:'beret',arm:'rifle',ride:'',form:'squares',skin:2}}),
 way({name:'Scorched Earth',how:'They give ground and burn it behind them, and let hunger and cold kill the invader.',good:'An enemy host in their land loses soldiers every month to hunger and cold.',bad:'Weak when they attack, and they suffer far from home themselves.',
  win:'They waited until the invader was starving, then struck.',lose:'They burned the fields and fell back.',scorch:.03,atk:.88,def:.96,far:1.3,look:{head:'ushanka',arm:'torch',ride:'',form:'line',skin:3}}),
 way({name:'Truck Ring',how:'Armoured buses chained into a ring, guns through the slits: a fort that drives.',good:'Hard to break anywhere, and better on vehicles than most.',bad:'The slowest host on the road.',
  win:'They broke against the truck ring.',lose:'The ring was broken open.',pace:1.3,atk:1.05,def:1.2,motor:1.3,look:{head:'cap2',arm:'rifle',ride:'wagon',form:'ring',skin:2}}),
 way({name:'Skirmish Screen',how:'Snipers and runners who never close. They bleed an enemy from a distance and slip away.',good:'Every enemy loses more soldiers fighting them, win or lose, and they lose few.',bad:'They rarely win a battle outright, and are poor at sieges.',
  win:'Shot by shot, they bled them white.',lose:'The skirmishers slipped away and kept shooting.',bleed:1.35,hurt:.8,atk:.9,def:.9,siege:.8,look:{head:'boonie',arm:'scope',ride:'',form:'pairs',cloak:'#55603d',skin:1}}),
 way({name:'Snow Walkers',how:'Skis, white cloaks and rifles. Winter is their home.',good:'Masters of ice, tundra and taiga, quick on the march and hardy far from home.',bad:'Lost in desert, jungle and savanna.',
  win:'White shapes came out of the snow, and then nothing.',lose:'They skied off into the white.',open:[4,5,6],openK:1.35,rough:[2,9,10],roughK:.84,far:.7,pace:.9,look:{head:'whitehood',arm:'rifle',ride:'skis',form:'column',cloak:'#e8eef2',skin:0}}),
 way({name:'Steel Column',how:'Tanks and trucks that drive deep and fast before the enemy can turn.',good:'On vehicles it is the strongest and fastest column in the world.',bad:'On foot it is weaker than most, and without fuel its machines are dead weight.',
  win:'The column drove straight through them.',lose:'The column was cut off and ground to a halt.',motor:2,atk:.9,def:.92,look:{head:'tanker',arm:'smg',ride:'tank',form:'column',skin:2}}),
 way({name:'Horns of the Bull',how:'The chest holds the enemy while the two horns run round and close behind them.',good:'With more soldiers than the enemy it surrounds and crushes them, and few of the beaten escape.',bad:'With fewer soldiers the horns cannot close, and it is weak.',
  win:'The horns closed behind them, and few got out.',lose:'The horns could not close.',mass:.4,bite:1.3,look:{head:'plume',arm:'spear',ride:'',form:'crescent',skin:3}}),
 way({name:'Barrage',how:'Old shells, mortars and rockets. Grind everything to dust first, then walk in.',good:'Strong attacking and defending, and quick at sieges.',bad:'Slow, costly, and without iron for its shells it is nearly helpless.',
  win:'The barrage did the work before anyone charged.',lose:'The guns ran out of shells.',atk:1.15,def:1.15,pace:1.25,iron:2.5,siege:1.3,upkeep:1.15,look:{head:'kepi',arm:'tube',ride:'gun',form:'guns',skin:0}})];
// Which people a province mostly belongs to.
export const peopleOf=(p:any)=>{const s=p.shares?.[0]||[];let k=0;for(let i=1;i<s.length;i++)if(s[i]>s[k])k=i;return k;};
// A realm fights in the way of the people of its capital.
export const wayIndex=(w:any,g:any,root:string)=>{if(g?.ways?.[root]!==undefined)return g.ways[root];const c=capitalOf(w,g,root);return peopleOf(w.provinces[c]??w.provinces[0]);};
export const wayOf=(w:any,g:any,root:string)=>WAYS[wayIndex(w,g,root)];
export const biomeAt=(w:any,prov:number)=>{const p=w.provinces[prov];return w.biome?w.biome[Math.round(p.y)*GW+Math.round(p.x)]:0;};
// How strong an army fights here: its weapons, vehicles and drill, weighed by its way, the ground and who holds it.
// An army keeps the way it was raised and drilled in.
export const armyWay=(a:any)=>WAYS[a.way??-1]??PLAIN;
const PLAIN=way({name:'Plain host',how:'',good:'',bad:'',win:'',lose:'',look:{head:'cap',arm:'rifle',ride:'',form:'block',skin:0}});
export function fightK(w:any,a:any,prov:number,defending:boolean,men:number,foes:number){const v=armyWay(a),b=biomeAt(w,prov);
 const arms=1-.2*v.iron*(1-(a.arms??1)),motor=a.motor?(a.dry?.92:1+.3*v.motor):1,drill=1-.15*v.drill+(a.drill??10)*v.drill/300;
 const ground=v.open.includes(b)?v.openK:v.rough.includes(b)?v.roughK:1,side=defending?v.def:v.atk,many=v.mass?1+v.mass*clamp(men/Math.max(1,foes)-1,-.6,1):1;
 return Math.max(.2,arms)*motor*drill*ground*side*many;}
// Days for one step on land, as this way marches with the gear it has.
export const paceK=(a:any)=>{const v=armyWay(a);return v.pace*(a.motor?a.dry?1.35:Math.max(.3,1-.45*v.motor):1);};
// The plain words for what a way of war does, for the cards.
export const wayText=(v:Way)=>({name:v.name,how:v.how,good:v.good,bad:v.bad});
