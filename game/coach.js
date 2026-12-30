// Plain help for someone who has never played: who to attack, where to send the army, who to hire, what to spend.
// Everything here uses what the player's own court would know, and only the ordinary rules of the game.
import {realm,playerRoot,capitalOf,realmName,sovereign} from './game.js';
import {wornOf} from './worn.js';import {ensureWar,neighboursOfRealm,atWar,pathTo,closedTo,mayPass} from './war.js';
import {warPower,guardsOf} from './rivals.js';import {leaguesOf} from './leagues.js';
import {judged,blur} from './sight.js';
import {lordOf} from './deals.js';
import {SEATS,officers,candidates,appoint} from './council.js';
import {YEAR} from './sim.js';import {aiBudget,ensureBudgets,SKEYS} from './budgets.js';
                                                                                                                                     
/** Who has promised to fight beside a country if you attack it: sworn protectors and fellow members of a defence league. */
export function helpersOf(s    ,me       ,f       )         {const g=s.sim.game,day=s.sim.day,out=new Set        (guardsOf(g,f,day));for(const L of leaguesOf(g,f))if(L.kind==='defence')for(const m of L.members)out.add(m);
 return [...out].filter(m=>m!==me&&m!==f&&realm(s.world,m).length&&lordOf(g,m)!==me&&(g.treaties?.[m]||0)<=day);}
/** The countries next to you, weakest first, as your court judges them. */
export function targets(s    )         {const w=s.world,g=s.sim.game,me=playerRoot(w,g);if(!me||g.player?.over)return [];const mine=Math.max(1,warPower(s,me));
 return neighboursOfRealm(w,me).filter(f=>!atWar(g,me,f)&&realm(w,f).length).map(f=>{const alone=mine/Math.max(1,judged(s,me,f)),H=helpersOf(s,me,f),ratio=H.length?mine/Math.max(1,judged(s,me,f)+H.reduce((t,m)=>t+judged(s,me,m),0)):alone,friend=(g.treaties?.[f]||0)>s.sim.day,lord=lordOf(g,f),R=realm(w,f);
  const tone=ratio>=1.4?'good':ratio>=.8?'even':'bad';
  return {root:f,name:realmName(w,g,f),prov:capitalOf(w,g,f),people:R.reduce((t       ,i       )=>t+w.provinces[i].population,0),ratio,tone,word:H.length&&tone!=='good'&&alone>=1.4?'Weaker than you alone, but not with friends':tone==='good'?'Weaker than you':tone==='even'?'About as strong as you':'Stronger than you',
   note:friend?'You have a treaty with them. Attacking breaks your word.':lord===me?'You protect them.':lord?`Protected by ${realmName(w,g,lord)}, who will fight too.`:H.length?`${H.slice(0,2).map(m=>realmName(w,g,m)).join(H.length>2?', ':' and ')}${H.length>2?` and ${H.length-2} more`:''} promised to fight beside them.`:'',skip:friend||!!lord}                         ;}).sort((a    ,b    )=>Number(a.skip)-Number(b.skip)||b.ratio-a.ratio);}
/** How hard it would be to begin here: against the neighbours this town would have. */
                                     export const TONE_NAME                    ={good:'Easy',even:'Medium',bad:'Hard'},TONE_COLOUR                      ={good:[96,140,88],even:[201,146,66],bad:[176,48,40]};
export function startAt(s    ,i       )                                    {const w=s.world,rt=sovereign(w,i),N=neighboursOfRealm(w,rt);if(!N.length)return {word:'No neighbours by land: a quiet but slow start.',tone:'even',easy:0};
 const mine=Math.max(1,warPower(s,rt)),R=N.map(f=>mine/Math.max(1,warPower(s,f))),weak=R.filter(x=>x>=1.4).length,strong=R.filter(x=>x<.6).length,easy=weak-strong*1.5;
 return weak&&easy>=1?{word:`Easy start: ${weak} of ${N.length} neighbours are weaker than you.`,tone:'good',easy}:strong>N.length/2||!weak?{word:'Hard start: most neighbours are as strong as you or stronger.',tone:'bad',easy}:{word:'Medium start: some neighbours are weaker, some stronger.',tone:'even',easy};}
/** How hard every place would be to begin at; worked out once a month at most, since the map is coloured by it. */
const startMemo=new WeakMap                               ();
export function startTones(s    )       {const key=Math.floor((s.sim?.day||0)/30)+':'+s.world.revision,had=startMemo.get(s.world);if(had?.key===key)return had.tones;const tones=s.world.provinces.map((_    ,i       )=>startAt(s,i).tone);startMemo.set(s.world,{key,tones});return tones;}
/** The weakest neighbour worth attacking, or null when all of them are too strong or are friends. */
export const bestTarget=(s    )            =>targets(s).find((t    )=>!t.skip&&t.tone==='good')||null;
/** Why not to start a war just now, in plain words; '' when nothing speaks against it. */
export function restWhy(s    )       {const w=s.world,g=s.sim.game,me=playerRoot(w,g) ,W=ensureWar(g),ends=W.wars.filter((x    )=>!x.open&&(x.a===me||x.b===me)&&x.end!==undefined).map((x    )=>x.end),since=s.sim.day-Math.max(-1e9,...ends),tired=wornOf(s,me)>=12,angry=realm(w,me).filter((i       )=>g.stab[i]<45),mine=W.armies.filter((a    )=>a.owner===me);
 const hurt=mine.length&&mine.reduce((t       ,a    )=>t+a.str*a.morale,0)/Math.max(1,mine.reduce((t       ,a    )=>t+a.str,0))<60;
 if((g.player.infamy||0)>=30)return 'Other countries are afraid of you and may join together. Wait, and make friends before the next war.';
 if(tired)return 'Your people are tired of war. Give them a few years of peace.';if(angry.length)return angry.length===1?`The people of ${w.provinces[angry[0]].name} are unhappy. Calm them before the next war.`:`${angry.length} of your towns are unhappy. Calm them before the next war.`;if(since<YEAR)return 'You have just been at war. Rest for a year and let your army recover.';if(hurt)return 'Your soldiers are worn out. Let them rest before the next war.';return '';}
/** The soldiers on each side, the enemy's as your court guesses them. */
export function menOf(s    ,foe       )                            {const g=s.sim.game,me=playerRoot(s.world,g) ,A=ensureWar(g).armies,n=(r       )=>A.filter((a    )=>a.owner===r).reduce((t       ,a    )=>t+a.str,0);return {mine:Math.round(n(me)),theirs:Math.round(n(foe)*blur(s,me,foe)/10)*10};}
/** The nearest enemy town this army can march to. */
export function nearestTown(s    ,a    ,foe       )       {const w=s.world,shut=closedTo(s,a.owner);let best=-1,len=Infinity;for(const i of realm(w,foe)){if(!mayPass(s,a.owner,i))continue;const p=pathTo(w,a.at,i,shut);if(p&&p.length&&p.length<len){best=i;len=p.length;}}return best;}
/** Fill every empty ministry with the best person there is for it. */
export function fillSeats(s    )       {const o=officers(s.sim.game);let n=0;for(const k of Object.keys(SEATS)){if(o[k])continue;const c=[...candidates(s,k)].sort((a    ,b    )=>b.skill+b.loyal/40-a.skill-a.loyal/40)[0];if(!c)continue;appoint(s,k,c.q.id);n++;}
 return n?`${n} minister${n===1?'':'s'} chosen. You can change them whenever you like.`:'Nobody in your country is free to serve.';}
/** Let the treasurer share out what the realm can afford, the way other courts do it; or stop all of it. */
export function spendFor(s    ,stop=false)       {const me=playerRoot(s.world,s.sim.game) ,B=ensureBudgets(s),plan=stop?null:aiBudget(s,me);
 /* never more than two fifths of what taxes bring in, so the realm keeps getting richer */
 if(plan){const w=s.world,g=s.sim.game,R=realm(w,me),pop=R.reduce((t       ,i       )=>t+w.provinces[i].population,0),tax=R.reduce((t       ,i       )=>t+w.provinces[i].population*g.tax[i]*.2,0),cost=SKEYS.reduce((t,k)=>t+plan[k],0)*pop/100,f=cost?Math.min(1,tax*.4/cost):1;for(const k of SKEYS)plan[k]=Math.floor(plan[k]*f*100)/100;}
 for(const k of SKEYS)B.realm[k]=plan?plan[k]:0;return stop?'All spending on services stopped.':'Your treasurer has shared out what you can afford. Change any of it below.';}
