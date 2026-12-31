import {leaguesMonth,resolveLeague,validateLeagues} from './leagues.ts';import {setCalm,shift,arriveCalm,heading,orderK,DRIFT} from './calm.ts';import {openOf} from './desk.ts';
import {ensureRel,faithSteps} from './faith.ts';
import {note} from './trace.ts';import {shakeupSteps} from './shakeup.ts';
import {clearFloor} from './sim.ts';import {aiCourtsMonth} from './aicourts.ts';import {cityTradeSteps} from './citytrade.ts';import {aidMonth} from './aid.ts';import {draftMonth} from './war.ts';import {validateOaths} from './oaths.ts';
import {beginCommerce,closeCommerce} from './commerce.ts';
import {resolveSailor,resolveHomeSailor} from './charts.ts';
// Phase 2/3 playable layer. Headless and deterministic. Every polity (player or AI) runs through the same
// economy, the same decisions and the same legal actions; only the choosing differs. See SIMULATION_RULES.md.
import {ensureRoads,roadsMonth,validateRoads} from './roads.ts';
import {troubleMonth,troubleIn,troublePaid} from './trouble.ts';import {learnYear} from './learn.ts';import {tieOf} from './ripples.ts';import {settlersMonth} from './settlers.ts';import {capitalMonth,resolveFlight} from './capital.ts';import {theatreMonth,resolveTheatre} from './theatre.ts';import {ownersMonth} from './handover.ts';import {budgetsMonth,incomeK,calmParts,GAIN} from './budgets.ts';
import {kinWord} from './kin.ts';import {betrothalsMonth,betrothalOf} from './betrothal.ts';import {growthMonth,qolOf} from './growth.ts';
import {refugeesMonth,newcomersMonth,resolveRefugees} from './refugees.ts';
import {townsMonth} from './towns.ts';import {guardiansMonth,resolveGuardian} from './guardians.ts';import {townsYear,updateBuildings,buildingSteps} from './cities.ts';
import {goodsSteps,resolveGoods,luxuryCalm,validateGoods} from './goods.ts';
import {officesMonth,officeEffects,resolveOffice,validateOffices,tradeMingle} from './offices.ts';import {moodMonth} from './mood.ts';
import {councilMonth,resolveCourt,validateCouncil,councilView} from './council.ts';import {resolveDeep} from './deepstate.ts';
import {spiesDay,spiesMonth,validateSpies,mustKnow,recordKnowledge} from './sight.ts';
import {rng,clamp} from './core.ts';
import {heirs,adjacency,capacity,age,addEvent,elect,rulesElsewhere,foundCharter,DEFENSE,advance as simAdvance,stepMonth,stepQuarter,stepYear,MONTH,YEAR,score} from './sim.ts';
import {owners,root,command,children} from './politics.ts';
import {besieged,lateAge,ensureWar,warDay,aiWar,quietWars,validateWar,declareWar} from './war.ts';
import {eventsMonth,applyEvent,aiPick,ensureFaith,opinion,addOpinion} from './events.ts';import {sagasMonth} from './sagas.ts';import {SAGA_BOOKS} from './sagabook.ts';void SAGA_BOOKS;
import {tally,tallyTowns,closeBooks} from './books.ts';import {remember} from './epilogue.ts';import {thronesMonth,resolveThrone,validateThrones,uprising} from './throne.ts';import {foodMark,marksMonth,forgetDead} from './marks.ts';import {resolveOpening,nemesisMonth,firstsMonth,dueDay} from './opening.ts';import {goalsMonth} from './goals.ts';import {agendasMonth,resolveAgenda,validateAgendas} from './agendas.ts';
import {factionsMonth,resolveFaction,validateFactions,ultimatumMonth,resolveUltimatum,aiFracture,coalitionMonth,defiance} from './factions.ts';import {subjectOf} from './offices.ts';

import {rekeyRealm,absorbRealm} from './ids.ts';
import {rivalsMonth,resolveBargain,validateRivals} from './rivals.ts';
import {coloniesMonth,resolveColony,validateColonies} from './colonies.ts';
import {governanceMonth,validateOfficials} from './governance.ts';
import {dealsMonth,resolveDeal,resolveRally,rallyMonth,validateDeals} from './deals.ts';
import {tradeMonth,resolveTrade,resolveSanction,resolveTerms,yearlyIncome,validateTrade} from './trade.ts';
import {bondsMonth,bondOf} from './bonds.ts';
import {termsMonth,resolveCession,resolveLandDemand} from './terms.ts';

export const GUARD_COST:Record<string,number>={militia:.002,levy:.006,guard:.012};
export const DEFENSE_POWER:Record<string,number>={militia:.5,levy:.75,guard:1.1};
const GRAIN_PER_COIN=4;           // what one coin buys at the granary
const TAX_YIELD=.2;               // coin per resident per month at a tax rate of 100%
const REMIT=.2;                   // share of a member province's receipts sent to the capital of a union

export function initGame(w:any,sim:any){
 const n=w.provinces.length,g:any={version:1,player:null,capital:{},decisions:[],nextDecision:1,works:new Array(n).fill(0),
  treasury:w.provinces.map((p:any)=>Math.round(p.initialPopulation*.35)),food:w.provinces.map((p:any)=>Math.round(p.initialPopulation*2.2)),
  tax:new Array(n).fill(.15),alloc:w.provinces.map(()=>({granary:.2,works:.2})),stab:new Array(n).fill(60),low:new Array(n).fill(0),
  ration:new Array(n).fill(0),cool:w.provinces.map(()=>({raid:0,proposal:0})),
  last:w.provinces.map(()=>({open:0,income:0,remitOut:0,remitIn:0,guards:0,granary:0,works:0,close:0,foodOpen:0,harvest:0,eaten:0,bought:0,rotted:0,foodClose:0,unfed:0})),
  totals:{coin:0},notices:[],nextNotice:1,noticeSeen:0};
 ensureWar(g);
 g.totals.coin=g.treasury.reduce((s:number,v:number)=>s+v,0);
 sim.hunger=new Array(n).fill(0);
 updateBuildings({world:w,sim:{...sim,game:g}});ensureRoads({world:w,sim:{...sim,game:g}});recordKnowledge({world:w,sim:{...sim,game:g}});return g;}

const leaderOf=(sim:any,id:string)=>{const l=sim.leaders[id];return l?sim.people[l.id-1]:null;};
export const sovereign=(w:any,i:number)=>owners(w).sov[i];
// A realm keeps the name it first had, as the Romans of the east kept theirs long after Rome was lost: losing or moving
// the capital does not rename it. A new realm that rises in a town another realm is still named after is told apart.
export function realmName(w:any,g:any,rootId:string):string{const m=(g.realmNames??={});let v=m[rootId];if(v)return v;
 if(g.capital[rootId]===undefined&&!/^g\d+$/.test(rootId)){const i=owners(w).realms.get(rootId)?.[0];return i===undefined?'an unknown country':w.provinces[i].name;} // born this moment, its seat not chosen yet: nothing is written down
 const base=w.provinces[capitalOf(w,g,rootId)]?.name||'an unknown country',living=owners(w).realms,taken=new Set(Object.entries(m).filter(([k])=>k!==rootId&&living.has(k)).map(([,x])=>x));
 v=[base,'Free '+base,'New '+base].find(x=>!taken.has(x))||'Free '+base;m[rootId]=v;(g.realmSeats??={})[rootId]=capitalOf(w,g,rootId);return v;}
// Whoever holds the town a realm is named after claims to be that realm, with a right to all its lands. The old court
// never accepts it; the claim is a reason for war over the whole country, and it lasts for as long as the town is held,
// however it was gained.
export const seatClaim=(s:any,a:string,b:string)=>{const t=s.sim.game.realmSeats?.[b];return a!==b&&t!==undefined&&sovereign(s.world,t)===a&&owners(s.world).realms.has(b);};
// Says it once when such a town changes hands: seatHeld remembers who holds the name town of each country that has lost it.
export function seatNews(s:any){const w=s.world,g=s.sim.game,living=owners(w).realms,held=(g.seatHeld??={}),seats=(g.realmSeats??={}),me=g.player&&!g.player.over?playerRoot(w,g):null;delete g.seatClaims;
 for(const k of Object.keys(held))if(!living.has(k))delete held[k];
 for(const b of living.keys() as Iterable<string>){const name=g.realmNames?.[b];if(!name)continue;
  if(seats[b]===undefined){const i=w.provinces.findIndex((p:any)=>p.name===name.replace(/^(Free|New) /,''));if(i<0)continue;seats[b]=i;}
  const a=sovereign(w,seats[b]);if(a===b){delete held[b];continue;}if(held[b]===a)continue;held[b]=a;const town=w.provinces[seats[b]].name;
  if(a===me)notify(g,s.sim,'claim',seats[b],`You hold ${town}, the town ${name} is named after. For as long as you hold it you have a claim on all of ${name}: a reason for war that frightens other countries less, and in that war you may take every town it has.`);
  else if(b===me){notify(g,s.sim,'claim',seats[b],`${realmName(w,g,a)} holds ${town}, the town your country is named after, and claims all of ${name}. Your people still call your country ${name}, and so does everyone else. The claim ends if you take ${town} back.`);bigNotice(g);}}}
export function nameRealms(s:any){const w=s.world,g=s.sim.game;
 // Worlds from before 25 December: growing countries were wrongly renamed "Free" after their first conquest. Given back once.
 if(!g.namesMended){g.namesMended=true;const m=g.realmNames||{},living=[...owners(w).realms.keys()] as string[];for(const k of living){const v=m[k];if(v?.startsWith('Free ')&&!living.some(q=>m[q]===v.slice(5)))m[k]=v.slice(5);}}
 for(const p of w.provinces){const rt=sovereign(w,p.index??w.provinces.indexOf(p));if(!g.realmNames?.[rt])realmName(w,g,rt);}seatNews(s);}
export function capitalOf(w:any,g:any,rootId:string){const c=g.capital[rootId];if(c!==undefined)return c;const m=/^g(\d+)$/.exec(rootId);return m?Number(m[1]):0;}
export function realm(w:any,rootId:string){return (owners(w).realms.get(rootId)||[]).slice();}
export const playerRoot=(w:any,g:any)=>g.player?root(w,w.provinces[g.player.prov].id):null;
const lead=(sim:any,w:any,i:number)=>leaderOf(sim,w.provinces[i].id);
const skill=(p:any,k:number)=>p?p.sk[k]:3;

// ---- The monthly economy ------------------------------------------------------------------------------
function* economy(w:any,sim:any,g:any,month:number):Generator<void,void,void>{
 const r=rng(w.settings.seed+'/game/economy/'+month),m=month%12,season=1+.22*Math.cos((m-6.5)/12*Math.PI*2),n=w.provinces.length;
 const you=g.player&&!g.player.over?playerRoot(w,g):null,bitter=you?Math.round(defiance({world:w,sim}).name*20):0;
 const luxury=new Map<string,number>(),lux=(rt:string)=>{let v=luxury.get(rt);if(v===undefined)luxury.set(rt,v=luxuryCalm({world:w,sim},rt));return v;};
 const income=new Array(n).fill(0),office=officeEffects(w,g,sim),shut=besieged({world:w,sim});
 yield;for(let i=0;i<n;i++){if(i%80===79)yield;const p=w.provinces[i],L=g.last[i],ld=lead(sim,w,i),ch=sim.charters[p.id];
  const open=g.treasury[i];let coin=open;
  // Food: harvest, then consumption, then rot. Shortage is the fraction of residents left unfed.
  const harvest=Math.round(p.initialPopulation*1.6*season*clamp(.9+.12*(r()+r()+r()-1.5)*2,.6,1.2)*(1+Math.min(.5,g.works[i]))*(1+.6*(g.growth?.farmland?.[i]||0)*tieOf({world:w,sim},'farms',i))*(1+(skill(ld,4)-5)*.01)*Math.max(.8,p.pull??1)*(1+foodMark({world:w,sim},i))*(1+(orderK(g.stab[i])-1)*.6)*(shut.has(i)?.25:1)/* the enemy camps in the fields, and no truck gets in: a siege eats the stores */),need=p.population;
  const foodOpen=g.food[i];let food=foodOpen+harvest;const eaten=Math.min(food,need);food-=eaten;
  const unfed=need-eaten,cap=need*12,rotted=Math.floor(Math.min(food,cap)*.01+Math.max(0,food-cap)*.08);food-=rotted; // grain beyond a year of need spoils quickly
  // Tax receipts, guard upkeep (paid only from money actually held), granary and public-works spending.
  const occupied=g.war&&g.war.occ[i]!==undefined,lift=incomeK({world:w,sim},i),ind=(g.growth?.industry?.[i]||0)*tieOf({world:w,sim},'industry',i),receipts=Math.round(p.population*g.tax[i]*TAX_YIELD*(.8+.04*skill(ld,1))*(occupied?.2:1)*office[i].coin*(1+GAIN.industry*ind)*lift*orderK(g.stab[i]));
  coin+=receipts;
  const guards=Math.min(coin,Math.round(p.population*GUARD_COST[ch.defense]));coin-=guards;
  const a=g.alloc[i],gSpend=food>need*12||shut.has(i)?0:Math.min(coin,Math.round(receipts*a.granary)),bought=gSpend*GRAIN_PER_COIN;coin-=gSpend;food+=bought;
  const wSpend=g.works[i]>=.5?0/* the fields are as good as they can get: keep the coin */:Math.min(coin,Math.round(receipts*a.works));coin-=wSpend;g.works[i]+=wSpend/(p.initialPopulation*4);
  Object.assign(L,{open,rate:g.tax[i],k:lift,ind,income:receipts,remitOut:0,remitIn:0,guards,granary:gSpend,works:wSpend,close:0,foodOpen,harvest,eaten,bought,rotted,foodClose:0,unfed});
  g.food[i]=food;g.treasury[i]=coin;income[i]=receipts;
  sim.hunger[i]=need?unfed/need*.05:0;
  g.paid=g.paid||[];g.paid[i]=guards>=Math.round(p.population*GUARD_COST[ch.defense])*.999;
  // Stability drifts to a target set by taxes, hunger and the ruler.
  // Each part is kept, so the province panel can say what holds people's calm up and what pulls it down.
  // Quality of life is the province's own score (safety above all, then food, jobs, cost of living, imports and programmes),
  // leaving out law and order, which is stability itself; hunger and rationing weigh extra, and comforts count too.
  const Q=qolOf({world:w,sim:sim.game===g?sim:{...sim,game:g}},i),qol:[string,number][]=[...Q.parts.filter((x:any)=>x.label!=='Law and order').map((x:any)=>[x.label,x.v*.3] as [string,number]),['hunger',-(need?unfed/need*160:0)],['rationing',g.ration[i]>0?-6:0],['comforts and luxuries',lux(sovereign(w,i))]];
  // Stability is the sum of nine things: the six measures of public opinion of the ruler, quality of life, the economy and war weariness.
  const M=g.mood,mv=(k:string)=>((M?.[k]?.[i]??50)-50)*.2,crownBitter=bitter&&sovereign(w,i)===you&&subjectOf(w,g,i)?bitter:0;
  const parts:[string,number][]=[['Seen as honest or corrupt',mv('honest')],['Seen as competent or not',mv('able')+office[i].calm+(ld?0:-10)],['Seen as strong or weak',mv('strong')],['Seen as just or cruel',mv('just')-crownBitter],['Seen as generous or greedy',mv('generous')],['Liked or disliked',mv('liked')],
   ['Quality of life',qol.reduce((t,x)=>t+x[1],0)],['Economy',-(g.tax[i]-.15)*(g.tax[i]>.15?170:140)+(skill(ld,4)-5)*.8],['War weariness',-(g.worn?.[i]||0)*.12],...calmParts({world:w,sim},i)];
  const target=62+parts.reduce((t,x)=>t+x[1],0);CALM.set(g,(CALM.get(g)||[]));CALM.get(g)![i]={target,parts,qol};
  arriveCalm(g,i);g.stab[i]=clamp(g.stab[i]+(target-heading(g,i))*DRIFT,0,100);if(g.ration[i]>0)g.ration[i]--;}
 if(g.worn)for(let i=0;i<n;i++)if(g.worn[i])g.worn[i]=Math.max(0,g.worn[i]-.35); // peace heals slowly
 // Unions send a share of each member's receipts to the capital. A transfer moves coin; it creates none.
 for(let i=0;i<n;i++){const rid=sovereign(w,i),cap=capitalOf(w,g,rid);if(cap===i||income[i]<=0)continue;const t=Math.min(g.treasury[i],Math.round(income[i]*REMIT));g.treasury[i]-=t;g.treasury[cap]+=t;g.last[i].remitOut=t;g.last[cap].remitIn+=t;}
 for(let i=0;i<n;i++){g.last[i].close=g.treasury[i];g.last[i].foodClose=g.food[i];}
}

// ---- Decisions: one shape for every polity ---------------------------------------------------------------
type Option={key:string;label:string;detail:string};
function open(g:any,sim:any,w:any,kind:string,prov:number,text:string,options:Option[],extra:any={},deadlineDays=60){
 const d:any={id:g.nextDecision++,kind,prov,day:sim.day,deadline:sim.day+deadlineDays,text,options,status:'open',...extra};g.decisions.push(d);return d;}
const isPlayer=(w:any,g:any,prov:number)=>g.player&&!g.player.over&&sovereign(w,prov)===playerRoot(w,g)&&capitalOf(w,g,sovereign(w,prov))===prov;
export const openDecisions=(g:any)=>g.decisions.filter((d:any)=>d.status==='open');

const fmt=(n:number)=>Math.round(n).toLocaleString('en-US');
// Feeding a hungry town. Grain can be bought with coin from anywhere in the realm, or carried from your other towns
// that hold more than three months of it.
const SAFE_MONTHS=3;
export function grainHelp(s:any,i:number){const w=s.world,g=s.sim.game,rt=sovereign(w,i),pop=w.provinces[i].population,need=Math.max(0,Math.round(pop*SAFE_MONTHS-g.food[i])),rl=realm(w,rt);
 const spare=rl.filter((j:number)=>j!==i).reduce((t:number,j:number)=>t+Math.max(0,Math.round(g.food[j]-w.provinces[j].population*SAFE_MONTHS)),0),coin=rl.reduce((t:number,j:number)=>t+Math.max(0,g.treasury[j]),0),cost=Math.max(10,Math.ceil(Math.min(need,pop*1.4)/GRAIN_PER_COIN));
 const shut=besieged(s).has(i);return {months:g.food[i]/Math.max(1,pop),need,spare,coin,cost,shut,canBuy:!shut&&need>0&&coin>0,canSend:!shut&&need>0&&spare>0};}
const takeCoin=(w:any,g:any,rt:string,home:number,sum:number)=>{let due=sum;for(const j of [home,capitalOf(w,g,rt),...realm(w,rt).slice().sort((a:number,b:number)=>g.treasury[b]-g.treasury[a])]){const t=Math.min(due,Math.max(0,g.treasury[j]));g.treasury[j]-=t;due-=t;if(due<=0)break;}return sum-due;};
export function buyGrain(s:any,i:number){const w=s.world,g=s.sim.game,h=grainHelp(s,i),name=w.provinces[i].name;if(!h.need)return `${name} already holds three months of grain.`;if(h.shut)throw Error(`${name} is under siege: no truck gets through.`);if(!h.coin)throw Error('There is no coin anywhere in the country.');
 const paid=takeCoin(w,g,sovereign(w,i),i,Math.min(h.cost,h.coin)),got=paid*GRAIN_PER_COIN;g.food[i]+=got;return `Bought ${fmt(got)} grain for ${name} with ${fmt(paid)} coin from the country's treasuries. It now holds ${(g.food[i]/Math.max(1,w.provinces[i].population)).toFixed(1)} months of grain.`;}
export function sendGrain(s:any,i:number){const w=s.world,g=s.sim.game,h=grainHelp(s,i),name=w.provinces[i].name;if(!h.need)return `${name} already holds three months of grain.`;if(h.shut)throw Error(`${name} is under siege: no truck gets through.`);if(!h.spare)throw Error('None of your other towns has grain to spare: buy it instead.');
 let due=Math.min(h.need,h.spare);const from:string[]=[];for(const j of realm(w,sovereign(w,i)).filter((j:number)=>j!==i).sort((a:number,b:number)=>(g.food[b]-w.provinces[b].population*SAFE_MONTHS)-(g.food[a]-w.provinces[a].population*SAFE_MONTHS))){const x=Math.min(due,Math.max(0,Math.round(g.food[j]-w.provinces[j].population*SAFE_MONTHS)));if(x<=0)break;g.food[j]-=x;g.food[i]+=x;due-=x;from.push(w.provinces[j].name);if(due<=0)break;}
 return `Trucks brought grain to ${name} from ${from.slice(0,4).join(', ')}${from.length>4?' and others':''}. It now holds ${(g.food[i]/Math.max(1,w.provinces[i].population)).toFixed(1)} months of grain.`;}
function famineCost(w:any,g:any,i:number){const p=w.provinces[i];return Math.max(10,Math.round(p.population*1.4/GRAIN_PER_COIN));}

// Applies an option to the world. Costs are real: coin leaves the treasury, grain enters the stores.
export function resolve(s:any,id:number,key:string,byDeadline=false){
 const w=s.world,sim=s.sim,g=sim.game,d=g.decisions.find((x:any)=>x.id===id);if(!d||d.status!=='open')throw Error('Decision is not open');
 if(!d.options.some((o:Option)=>o.key===key))throw Error('Not an option of this decision');
 const i=d.prov,p=w.provinces[i],r=rng(w.settings.seed+'/game/decision/'+d.id),ld=lead(sim,w,i),name=p.name;let result='';
 if(d.kind==='famine'){
  if(key==='buy'){try{result=buyGrain(s,i);}catch(e:any){result=e.message;}}
  else if(key==='send'){try{result=sendGrain(s,i);}catch(e:any){result=e.message;}}
  else if(key==='ration'){g.ration[i]=3;g.food[i]+=Math.round(p.population*.45);shift(g,i,-(8));result=`${name} rationed for three months, stretching the stores at a cost in goodwill.`;}
  else result=`${name} did nothing about the shortage.`;}
 else if(d.kind==='raid'){const ch=sim.charters[p.id],def=DEFENSE_POWER[ch.defense]*(g.paid?.[i]===false?.5:1)*(1+(skill(ld,2)-5)*.05);
  if(key==='pay'){const c=Math.min(g.treasury[i],Math.round(p.population*.25));g.treasury[i]-=c;result=`${name} paid raiders ${fmt(c)} coin to leave.`;shift(g,i,-(3));}
  else if(key==='fight'){if(def*(.8+.4*r())>d.strength){shift(g,i,(5));result=`${name}'s ${ch.defense==='guard'?'guards':ch.defense==='levy'?'levy':'militia'} drove the raiders off (defence ${def.toFixed(2)} against ${d.strength.toFixed(2)}).`;}
   else{const dead=Math.max(1,Math.round(p.population*.012)),lost=Math.round(g.food[i]*.3);p.population-=dead;sim.ledger.deaths[i]+=dead;g.food[i]-=lost;shift(g,i,-(8));result=`${name} fought and lost (defence ${def.toFixed(2)} against ${d.strength.toFixed(2)}): ${dead} died and ${fmt(lost)} grain was taken.`;}}
  else{const lost=Math.round(g.food[i]*.15);g.food[i]-=lost;shift(g,i,-(5));result=`${name} hid and let the raiders take ${fmt(lost)} grain.`;}}
 else if(d.kind==='union'){if(key==='accept'){const ap=unionAppraisal(s,d.from,i);result=ap.ok?makePact(s,i,d.from,ap.enemy).text:`It is too late to help ${w.provinces[d.from].name}: ${ap.reasons.filter((x:string)=>/No one|holding|not |distrust|at war/.test(x)).join(' ')}`;}else{result=`${name} refused to help ${w.provinces[d.from].name}.`;addOpinion(g,sovereign(w,d.from),sovereign(w,i),-15);}}
 else if(d.kind==='faction'){result=resolveFaction(s,d,key);}
 else if(d.kind==='ultimatum'){result=resolveUltimatum(s,d,key);}
 else if(d.kind==='trade'){result=resolveTrade(s,d,key);}
 else if(d.kind==='goods'){result=resolveGoods(s,d,key);}
 else if(d.kind==='sanction'){result=resolveSanction(s,d,key);}
 else if(d.kind==='bargain'){result=resolveBargain(s,d,key);}
 else if(d.kind==='agenda'){result=resolveAgenda(s,d,key);}else if(d.kind==='opening'){result=resolveOpening(s,d,key);}else if(d.kind==='throne'){result=resolveThrone(s,d,key);}
 else if(d.kind==='cession'){result=resolveCession(s,d,key);}else if(d.kind==='landdemand'){result=resolveLandDemand(s,d,key);}
 else if(d.kind==='homage'){const alive=w.provinces.some((_:any,i:number)=>sovereign(w,i)===d.from);result=key!=='accept'?'They remain free, for now.':!alive?'That country no longer exists.':joinRealms(s,capitalOf(w,g,d.from),g.player.prov,`${realmName(w,g,d.from)} bowed to ${w.provinces[g.player.prov].name}`);}
 else if(['honour','join','protection','jointwar'].includes(d.kind)){result=resolveDeal(s,d,key);}
 else if(d.kind==='rally'){result=resolveRally(s,d,key);}
 else if(d.kind==='refugees'){result=resolveRefugees(s,d,key);}else if(d.kind==='guardian'){result=resolveGuardian(s,d,key);}else if(d.kind==='league'){result=resolveLeague(s,d,key);}
 else if(d.kind==='rights'||d.kind==='mixing'||d.kind==='desk'||d.kind==='governor'){result=resolveOffice(s,d,key);}
 else if(d.kind==='deepstate'){result=resolveDeep(s,d,key);}
 else if(d.kind==='marriage'||d.kind==='poach'){result=resolveCourt(s,d,key);}
 else if(d.kind==='flight'){result=resolveFlight(s,d,key);}else if(d.kind==='theatre'){result=resolveTheatre(s,d,key);}
 else if(d.kind==='colony'){result=resolveColony(s,d,key);}
 else if(d.kind==='sailor'){result=resolveSailor(s,d,key);}else if(d.kind==='homesailor'){result=resolveHomeSailor(s,d,key);}
 else if(d.kind==='terms'){result=resolveTerms(s,d,key);}
 else if(d.kind==='event'){result=applyEvent(s,d,key);}
 else throw Error('Unknown decision kind');
 d.status='done';d.chosen=key;d.result=result;d.resolved=sim.day;d.byDeadline=byDeadline;
 addEvent(sim,sim.day,'decision',i,[],result);
 return result;}

// Merge two sovereign realms by agreement; `capitalProv` keeps the capital. Uses the same political command as the sandbox.
export function joinRealms(s:any,absorbed:number,capitalProv:number,why:string){{const g=s.sim.game,w=s.world;for(const i of realm(w,sovereign(w,absorbed)))shift(g,i,-((why==='conquest'?20:6)));}
 const w=s.world,g=s.sim.game,a=sovereign(w,absorbed),b=sovereign(w,capitalProv);if(a===b)throw Error('Already one country');
 const name=w.provinces[capitalProv].name+' Union',winner=realmName(w,g,b),loser=realmName(w,g,a);
 s.world=command(w,{type:'unite',ids:[b,a],name});
 const nr=root(s.world,s.world.provinces[capitalProv].id);g.capital[nr]=capitalOf(w,g,b);
 rekeyRealm(g,b,nr);absorbRealm(g,a,nr,s.sim.day); // the surviving realm keeps its friends, enemies, treaties and wars
 const text=why==='conquest'?`${winner} conquered the last of ${loser}.`:`${why}.`;addEvent(s.sim,s.sim.day,'union',capitalProv,[],text);
 return text;}

// Would the realm of `joiner` agree to join the realm of `host`? The joiner's own condition and leader decide.
// Same function for every asker, human or AI.
// A realm gives up its independence only to be saved. It must be under attack and losing, its people must share
// yours in culture, blood and faith, and it must trust you. Then it offers a pact: rescue us and we will join you.
const overlap=(w:any,a:number,b:number,d:number)=>{const x=w.provinces[a].shares[d]||[],y=w.provinces[b].shares[d]||[];if(!x.length||!y.length)return d===0?0:1;return x.reduce((t:number,v:number,k:number)=>t+Math.min(v,y[k]||0),0);};
export function threatOf(s:any,rootId:string,exclude?:string){const g=s.sim.game,W=g.war;if(!W)return null;return openOf(W.wars).filter((x:any)=>x.open&&x.b===rootId&&x.a!==exclude).sort((x:any,y:any)=>y.score-x.score)[0]||null;}
export function unionAppraisal(s:any,joiner:number,host:number){
 const w=s.world,sim=s.sim,g=sim.game,adj=adjacency(w),reasons:string[]=[],jr=sovereign(w,joiner),hr=sovereign(w,host),rj=realm(w,jr),rh=realm(w,hr);
 if(jr===hr)return {ok:false,score:0,reasons:['Already one country.']};
 if(!rj.some(a=>adj[a].some(b=>rh.includes(b))))return {ok:false,score:0,reasons:['Their lands do not touch yours.']};
 const jc=capitalOf(w,g,jr),hc=capitalOf(w,g,hr),ld=lead(sim,w,jc);let ok=true,sc=0;
 const threat=threatOf(s,jr,hr),enemy=threat?threat.a:null;
 if(!threat){ok=false;reasons.push('No one threatens them. A free people does not give up its independence for nothing.');}
 else{const en=realmName(w,g,enemy),stronger=realm(w,enemy).length>rj.length;if(threat.score<10&&!stronger){ok=false;reasons.push(`They are holding their own against ${en} and do not need saving.`);}else{sc+=.3;reasons.push(`They are being overrun by ${en} and need a protector.`);}}
 const cu=overlap(w,jc,hc,0),et=overlap(w,jc,hc,2),fa=g.faith?.[jc]>=0&&g.faith?.[hc]>=0?(g.faith[jc]===g.faith[hc]?1:0):overlap(w,jc,hc,3);
 if(cu<.55){ok=false;reasons.push('Their customs are not yours; they would rather fall than be ruled by strangers.');}else{sc+=.2;reasons.push('They share your customs.');}
 if(et<.5){ok=false;reasons.push('They are not your kin.');}else{sc+=.15;reasons.push('They are your kin.');}
 if(fa<.5){ok=false;reasons.push('They worship differently.');}else{sc+=.1;reasons.push('They share your faith.');}
 const op=opinion(g,jr,hr);if(op<25){ok=false;reasons.push(op<=-20?'They distrust you.':'They do not yet trust you enough (opinion '+Math.round(op)+', needs 25).');}else{sc+=op/200;reasons.push('They trust you.');}
 if(ld?.tr?.includes(0)&&!(threat&&threat.score>40)){ok=false;reasons.push('Their leader is ambitious and would rather fight on alone.');}
 if(g.war?.wars?.some((x:any)=>x.open&&(x.a===hr&&x.b===jr||x.a===jr&&x.b===hr))){ok=false;reasons.push('You are at war with them.');}
 return {ok,score:sc,reasons,enemy};}

// Pacts of protection: the host goes to war with the invader; when that war ends without the invader winning,
// the rescued realm joins the host. If the rescued realm is beaten first, the pact dies.
export function pactsMonth(s:any){const sim=s.sim,g=sim.game;if(!g.pacts?.length)return;
 for(const pc of g.pacts.slice()){const w=s.world,W=g.war,wr=W?.wars.find((x:any)=>x.id===pc.war);const alive=(rt:string)=>w.provinces.some((p:any,i:number)=>sovereign(w,i)===rt);
  if(!alive(pc.joiner)||!alive(pc.host)){g.pacts.splice(g.pacts.indexOf(pc),1);continue;}
  if(wr&&wr.open){if(sim.day-pc.day>YEAR*8){g.pacts.splice(g.pacts.indexOf(pc),1);}continue;}
  g.pacts.splice(g.pacts.indexOf(pc),1);const jn=realmName(w,g,pc.joiner),hn=realmName(w,g,pc.host);
  const lost=wr&&wr.score>0;const mineH=g.player&&!g.player.over&&pc.host===playerRoot(w,g);
  if(lost){const t=`${jn} was beaten before it could be saved; the pact with ${hn} is void.`;addEvent(sim,sim.day,'pact',capitalOf(w,g,pc.host),[],t);if(mineH)notify(g,sim,'pact',capitalOf(w,g,pc.host),t);continue;}
  try{const t=joinRealms(s,capitalOf(w,g,pc.joiner),capitalOf(w,g,pc.host),`${jn}, saved from invasion, joined ${hn} as it had promised`);if(mineH){g.player.lastUnion=sim.day;notify(g,sim,'union',capitalOf(s.world,g,playerRoot(s.world,g)),t);}}catch{}}}

// `host` asks the realm of `joiner` to join it; the host keeps the capital.
// A gift of coin from the capital improves another realm's opinion of yours; once a year per realm.
// Gifts are sized to the wealth of the court that receives them: what delights a village insults an empire. A giver
// feared for recent conquests is trusted less, and a court that is already fond of you is harder to move further.
export const GIFTS:Record<string,{label:string;share:number;min:number;op:number}>={token:{label:'Token gift',share:.02,min:60,op:10},generous:{label:'Generous gift',share:.06,min:150,op:20},lavish:{label:'Lavish gift',share:.15,min:400,op:35}};
export function giftOffer(s:any,toRoot:string,size='token'){const g=s.sim.game,q=GIFTS[size];if(!q)throw Error('Unknown gift');const cost=Math.max(q.min,Math.round(yearlyIncome(s,toRoot)*q.share)),op=opinion(g,playerRoot(s.world,g)!,toRoot);
 return {cost,gain:Math.max(1,Math.round(q.op*Math.max(.35,1-(g.player?.infamy||0)/120)*(op>=40?.5:1)))};}
export function sendGift(s:any,toRoot:string,size='token'){const w=s.world,sim=s.sim,g=sim.game;if(!g.player||g.player.over)throw Error('No campaign');const rt=playerRoot(w,g)!,cap=capitalOf(w,g,rt);
 g.giftAt??={};if((g.giftAt[toRoot]??-1e9)>sim.day-360)throw Error('You sent them a gift less than a year ago.');if(toRoot===rt)throw Error('You cannot send a gift to your own country.');mustKnow(s,toRoot);
 const {cost,gain}=giftOffer(s,toRoot,size),mineP=[cap,...realm(w,rt).filter((i:number)=>i!==cap)],have=mineP.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0);if(have<cost)throw Error(`Your country needs ${cost} coin for that gift.`);
 {let due=cost;for(const i of mineP){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}}g.treasury[capitalOf(w,g,toRoot)]+=cost;g.giftAt[toRoot]=sim.day;addOpinion(g,rt,toRoot,gain);const nm=realmName(w,g,toRoot);notify(g,sim,'gift',cap,`Gifts sent to ${nm}: their opinion of you rises by ${gain}.`);return `Gift of ${cost} coin sent to ${nm} (+${gain} opinion).`;}
export function proposeUnion(s:any,host:number,joiner:number){const from=host,to=joiner,g0=s.sim.game,tr=sovereign(s.world,to);
 if(g0.player&&!g0.player.over&&sovereign(s.world,from)===playerRoot(s.world,g0)){g0.unionAsk??={};const last=g0.unionAsk[tr];if(last!==undefined&&s.sim.day-last<YEAR)return {accepted:false,text:`${s.world.provinces[to].name} heard your offer less than a year ago and will not hear it again yet.`};g0.unionAsk[tr]=s.sim.day;}
 if(g0.player&&!g0.player.over&&sovereign(s.world,from)===playerRoot(s.world,g0)&&g0.player.lastUnion!==undefined&&s.sim.day-g0.player.lastUnion<YEAR*3)return {accepted:false,text:`Your government is still absorbing the last union; a new one can be negotiated in year ${1+Math.floor((g0.player.lastUnion+YEAR*3)/YEAR)}.`};
 const ap=unionAppraisal(s,to,from);
 if(!ap.ok)return {accepted:false,text:`${s.world.provinces[to].name} refused. ${ap.reasons.join(' ')}`};
 return makePact(s,from,to,ap.enemy);}
export function makePact(s:any,host:number,joiner:number,enemy:string){const w=s.world,g=s.sim.game,hr=sovereign(w,host),jr=sovereign(w,joiner),wr=threatOf(s,jr,hr);if(!wr)return {accepted:false,text:'They are no longer threatened.'};
 const en=realmName(w,g,enemy),jn=realmName(w,g,jr);
 if(!(g.war.wars.some((x:any)=>x.open&&(x.a===hr&&x.b===enemy||x.a===enemy&&x.b===hr)))){try{declareWar(s,hr,enemy,`the defence of ${jn}`,true);}catch(e:any){return {accepted:false,text:`You cannot go to war with ${en}: ${e.message}`};}}
 g.pacts??=[];g.pacts.push({host:hr,joiner:jr,enemy,war:wr.id,day:s.sim.day});addOpinion(g,jr,hr,20);
 return {accepted:true,text:`Pact made: you are at war with ${en} in defence of ${jn}. If ${jn} is not beaten, it will join your country when that war ends.`};}

// ---- Monthly governing: AI choices and the quiet, conditional events ----------------------------------------
function aiPolicy(w:any,sim:any,g:any,i:number){
 const p=w.provinces[i],ld=lead(sim,w,i),months=g.food[i]/Math.max(1,p.population);
 // Same levers the player has: tax rate and two spending shares.
 /* A court with more than three years' income put by, and no war on, has no use for heavier taxes: it lowers them a step
    each month and leaves the coin with its people, and it never raises them while it is that rich. */
 const rt=sovereign(w,i),rich=(()=>{const c=(g._rich??={day:-1,v:{}});if(c.day!==sim.day){c.day=sim.day;c.v={};}if(c.v[rt]===undefined){const R=realm(w,rt);let purse=0,inc=0;for(const j of R){purse+=Math.max(0,g.treasury[j]);inc+=Math.max(0,g.last?.[j]?.income||0);}
  c.v[rt]=inc>0&&purse>inc*36&&!openOf(g.war?.wars).some((x:any)=>x.open&&(x.a===rt||x.b===rt));}return c.v[rt];})();
 const tax0=g.tax[i]; if(g.stab[i]<45&&g.tax[i]>.06)g.tax[i]=Math.max(.05,g.tax[i]-.02);else if(rich){if(g.tax[i]>.06)g.tax[i]=Math.max(.06,g.tax[i]-.01);}else if(g.stab[i]>68&&g.treasury[i]>p.population*.4&&g.tax[i]<.28&&(ld?.tr.includes(0)||ld?.tr.includes(6)))g.tax[i]=Math.min(.3,g.tax[i]+.01);
 if(g.tax[i]!==tax0)note('tax',{i,from:tax0,to:g.tax[i],stab:Math.round(g.stab[i])});
 g.alloc[i]=months<2?{granary:.5,works:.1}:months<4?{granary:.3,works:.2}:{granary:.1,works:.35};}
function aiChoose(s:any,d:any){const w=s.world,sim=s.sim,g=sim.game,i=d.prov,p=w.provinces[i],ld=lead(sim,w,i),bold=ld?.tr.includes(7),cautious=ld?.tr.includes(8),ruthless=ld?.tr.includes(3);
 if(d.kind==='famine'){const h=grainHelp(s,i);return h.shut?'ration':h.canSend&&h.spare>=h.need*.5?'send':h.coin>=h.cost*.6?'buy':'ration';}
 if(d.kind==='raid'){const def=DEFENSE_POWER[sim.charters[p.id].defense]*(g.paid?.[i]===false?.5:1);return def>d.strength*1.15||(bold&&def>d.strength*.9)?'fight':cautious||g.treasury[i]>p.population*.5?'pay':ruthless?'fight':'hide';}
 if(d.kind==='union')return unionAppraisal(s,d.from,i).ok?'accept':'decline';
 if(d.kind==='faction')return 'ignore';
 if(d.kind==='ultimatum')return 'refuse';if(d.kind==='cession')return 'decline';if(d.kind==='landdemand'||d.kind==='agenda')return 'refuse';if(d.kind==='opening')return 'refuse';if(d.kind==='throne')return d.abroad?'away':d.options[d.options.length-1].key;
 if(d.kind==='event')return aiPick(d,{ld,g,i});
 return d.options[0].key;}

function monthlyEvents(s:any,month:number){
 const w=s.world,sim=s.sim,g=sim.game,n=w.provinces.length,r=rng(w.settings.seed+'/game/events/'+month),adj=adjacency(w);
 for(let i=0;i<n;i++){const p=w.provinces[i];
  const cap=capitalOf(w,g,sovereign(w,i))===i;aiPolicyIf(w,sim,g,i,s);
  if(!cap)continue; // decisions belong to a realm's capital; members are governed by its policy
  const have=(k:string)=>g.decisions.some((d:any)=>d.status==='open'&&d.prov===i&&d.kind===k);
  const months=g.food[i]/Math.max(1,p.population);
  if(months<1.2&&!have('famine')){const cost=famineCost(w,g,i);open(g,sim,w,'famine',i,`Stores in ${p.name} hold ${months.toFixed(1)} months of grain and the people are going hungry.`,[
   ...(()=>{const h=grainHelp(s,i);return [...(h.canSend?[{key:'send',label:'Send grain from your other towns',detail:`Your towns with more than three months of grain can spare ${fmt(h.spare)}. Costs nothing.`}]:[]),...(h.shut?[]:[{key:'buy',label:'Buy grain',detail:`About ${fmt(h.cost)} coin from the country's treasuries for ${fmt(h.cost*GRAIN_PER_COIN)} grain (the country holds ${fmt(h.coin)}).`}])];})(),
   {key:'ration',label:'Ration for three months',detail:`Stretches the stores by about 45% of one month's need but costs 8 stability.`},
   {key:'ignore',label:'Do nothing',detail:'Hunger will kill some residents each month until the harvest or the treasury catches up.'}],{},40);}
  if(g.cool[i].raid<=0&&r()<.014){const strength=.4+.8*r();g.cool[i].raid=12;
   const ch=sim.charters[p.id],def=DEFENSE_POWER[ch.defense]*(g.paid?.[i]===false?.5:1);
   open(g,sim,w,'raid',i,`Raiders approach ${p.name}. Scouts judge them ${strength<.6?'few':strength<.9?'a serious band':'numerous and armed'}.`,[
    {key:'pay',label:'Pay them off',detail:`Costs about ${fmt(p.population*.25)} coin. No one dies.`},
    {key:'fight',label:'Stand and fight',detail:`Your ${DEFENSE[ch.defense].toLowerCase()} give a defence of about ${def.toFixed(2)}. Lose and people die and grain is taken.`},
    {key:'hide',label:'Withdraw and hide the stores',detail:'Lose about 15% of the grain and some goodwill.'}],{strength},30);}
  else if(g.cool[i].raid>0)g.cool[i].raid--;
  // A realm being overrun pleads with a neighbour of its own people: save us and we will join you.
  if(g.cool[i].proposal>0)g.cool[i].proposal--;
  else if(capitalOf(w,g,sovereign(w,i))===i&&!(g.player&&!g.player.over&&sovereign(w,i)===playerRoot(w,g))&&threatOf(s,sovereign(w,i))&&r()<.3){const jr=sovereign(w,i);const hosts=[...new Set(realm(w,jr).flatMap(k=>adj[k]).map(j=>sovereign(w,j)))].filter(h=>h!==jr).map(h=>capitalOf(w,g,h)).filter(h=>unionAppraisal(s,i,h).ok);
   if(hosts.length){g.cool[i].proposal=12;const to=hosts.sort((a,b)=>realm(w,sovereign(w,b)).length-realm(w,sovereign(w,a)).length)[0],ap=unionAppraisal(s,i,to),en=realmName(w,g,ap.enemy);
    if(isPlayer(w,g,to))open(g,sim,w,'union',to,`Envoys from ${p.name} beg for your help: ${en} is overrunning them. They are your own people, of your customs and faith. Save them, and they swear to join your country.`,[
     {key:'accept',label:`Go to war with ${en}`,detail:`You declare war on ${en}. If ${p.name} is not beaten, it joins your country when the war ends.`},{key:'decline',label:'Refuse',detail:'They fight on alone, and will remember.'}],{from:i,enemy:ap.enemy},60);
    else{const hr=sovereign(w,to);if(realm(w,hr).length>=realm(w,ap.enemy).length*.8&&r()<.5)makePact(s,to,i,ap.enemy);}}}
 }
}
function aiPolicyIf(w:any,sim:any,g:any,i:number,s:any){if(!isPlayer(w,g,i)&&!(g.player&&sovereign(w,i)===playerRoot(w,g)))aiPolicy(w,sim,g,i);}

function expireAndAuto(s:any){const w=s.world,sim=s.sim,g=sim.game;
 for(const d of g.decisions){if(d.status!=='open')continue;
  const mine=g.player&&!g.player.over&&isPlayer(w,g,d.prov);
  // local matters in your other provinces are settled by their governors, who may never start a war in your name
  if(!mine){let key=aiChoose(s,d);const inMine=g.player&&!g.player.over&&sovereign(w,d.prov)===playerRoot(w,g),opt=d.options.find((o:any)=>o.key===key);if(inMine&&opt?.fx?.act==='war'){const alt=d.options.find((o:any)=>o.fx?.act!=='war');if(alt)key=alt.key;}/* the town may have changed hands since it was asked: only what was offered can be answered */if(!d.options.some((o:any)=>o.key===key))key=(d.options.find((o:any)=>o.key==='ration')||d.options[d.options.length-1]).key;resolve(s,d.id,key);}
  else if(sim.day>=d.deadline){resolve(s,d.id,d.options[d.options.length-1].key,true);}}
 if(g.decisions.length>400)g.decisions=g.decisions.filter((d:any)=>d.status==='open'||sim.day-(d.resolved??0)<YEAR*3);}

// Idle coin does not keep. Beyond two years of income, a treasury loses 3% of the excess each month to graft, court
// luxury and loans that never return, so a great hoard is worth spending. The same rule holds for every realm.
export function hoardLeak(s:any,rt:string){const g=s.sim.game,have=realm(s.world,rt).reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0),keep=have<=500?500:Math.max(500,yearlyIncome(s,rt)*2);return {have,keep,leak:Math.max(0,Math.round((have-keep)*.03))};}
function hoards(s:any){const w=s.world,g=s.sim.game;for(const rt of new Set<string>(w.provinces.map((_:any,i:number)=>sovereign(w,i)))){const {have,leak}=hoardLeak(s,rt);if(!leak)continue;for(const i of realm(w,rt))g.treasury[i]-=Math.floor(Math.max(0,g.treasury[i])*leak/have);}}
function unrest(s:any){let w=s.world;const sim=s.sim,g=sim.game,r=rng(w.settings.seed+'/unrest/'+sim.day);
 officeEffects(w,g,sim).forEach((o:any,i:number)=>{if(o.strain>0)shift(g,i,-(o.strain));});
 for(let i=0;i<w.provinces.length;i++){w=s.world;if(g.stab[i]<20)g.low[i]++;else g.low[i]=0;
  // a province in long unrest that is not the seat of its realm may break away
  const rt=sovereign(w,i);if(g.low[i]>=3&&capitalOf(w,g,rt)!==i&&realm(w,rt).length>1&&sim.day-((g.crackAt??={})[rt]??-1e9)>YEAR*20&&r()<((1-bondOf(w,g,i,sim.day).bond)*1.1-.25+troubleIn(g,i)/160)*(sim.leaders[w.provinces[i].id]?.placed?.35:1)&&!(g.player&&!g.player.over&&g.player.prov===i)){try{g.crackAt[rt]=sim.day;const before=w;s.world=command(w,{type:'split',id:w.provinces[i].id,name:w.provinces[i].name+' Free Assembly'});const nr=sovereign(s.world,i);g.capital[nr]=i;g.low[i]=0;setCalm(g,i,40);const ldr=sim.leaders[w.provinces[i].id];if(ldr?.placed){sim.people[ldr.id-1].x=sim.day;elect(s.world,sim,i,false,'after the governor sent from outside was driven out');}const head=lead(sim,s.world,i);
   const text=`${head?`${head.n} ${head.f} led ${before.provinces[i].name} out of`:`${before.provinces[i].name} broke away from`} ${realmName(before,g,rt)} after months of unrest.`;addEvent(sim,sim.day,'secession',i,head?[head.id]:[],text);if(g.player&&!g.player.over&&rt===playerRoot(before,g))notify(g,sim,'secession',i,text);troublePaid(s,i,text);continue;}catch{}}
  const yours=!!g.player&&!g.player.over&&g.player.prov===i;if(yours&&g.low[i]===1){notify(g,sim,'revolt',i,`The people of ${w.provinces[i].name} have had enough of you. If stability stays below 20 for two more months, they will come to drive you out.`);bigNotice(g);}
  if(yours&&g.low[i]>=3){g.low[i]=uprising(s,true)?0:2;continue;}
  if(g.low[i]>=3){g.low[i]=0;setCalm(g,i,45);const id=w.provinces[i].id,l=sim.leaders[id];if(l){const o=sim.people[l.id-1];o.x=sim.day;addEvent(sim,sim.day,'revolt',i,[o.id],`${o.n} ${o.f} was driven out of ${w.provinces[i].name} by an angry population.`);elect(w,sim,i,false,'after the revolt');troublePaid(s,i,`${o.n} ${o.f} was driven out of ${w.provinces[i].name} by an angry population.`);}}}}

// ---- Stepping time -------------------------------------------------------------------------------------------
// `s` is {world,sim}. The world object is replaced when realms unite, so always read s.world afresh.
// The same days as advanceGame, handed over in small pieces: the screen draws between them, so a month's turn never
// freezes it. Whoever starts it must finish it before anything else moves time.
export function* stepDays(s:any,days:number):Generator<void,void,void>{clearFloor(s.world);
 ensureWar(s.sim.game);ensureFaith(s.sim.game,s.world.provinces.length);ensureRel(s);ensureRoads(s);if(!s.sim.game.structures)updateBuildings(s);
 for(let d=0;d<days;d++){const sim=s.sim,g=sim.game;
  if(sim.day%MONTH===MONTH-1){tally(s,'other');yield* economy(s.world,sim,g,Math.floor(sim.day/MONTH));tallyTowns(s);yield;}
  sim.day++;if(g.rel)g.rel.day=sim.day;warDay(s);dueDay(s);spiesDay(s);if(sim.day%MONTH!==0)collectNotices(s); // news of the day reaches the court the same day
  // a general given command looks at the war every five days, not only when the month turns
  if(g.player?.general&&!g.player.over&&sim.day%5===0&&sim.day%MONTH!==0)aiWar(s,Math.floor(sim.day/MONTH)*1000+sim.day%MONTH,playerRoot(s.world,g));
  if(sim.day%MONTH===0){const w=s.world;
   const before=Object.fromEntries(Object.entries(sim.ledger).map(([k,v]:any)=>[k,v.slice()]));
   nameRealms(s);yield;stepMonth(w,sim);yield;if(sim.day%(MONTH*3)===0){stepQuarter(w,sim);yield;}if(sim.day%YEAR===0){stepYear(w,sim);townsYear(s);learnYear(s);}
   betrothalsMonth(s);marksMonth(s);forgetDead(s.sim);tally(s,'other');yield;growthMonth(s);tally(s,'services');yield;settlersMonth(s);tally(s,'settlers');yield;budgetsMonth(s);tally(s,'services');yield;beginCommerce(s);yield;tradeMonth(s);yield;yield* goodsSteps(s);yield;closeCommerce(s);tally(s,'trade');yield;termsMonth(s);tally(s,'trade');yield;hoards(s);tally(s,'idle');yield;coloniesMonth(s);tally(s,'colonies');yield;bondsMonth(s);tally(s,'other');yield;troubleMonth(s);unrest(s);yield;monthlyEvents(s,Math.floor(sim.day/MONTH));yield;agendasMonth(s);yield;aiWar(s,Math.floor(sim.day/MONTH));yield;quietWars(s);yield;rallyMonth(s);yield;governanceMonth(s);yield;yield* shakeupSteps(s);yield;moodMonth(s);yield;tradeMingle(s);tally(s,'other');yield;eventsMonth(s,Math.floor(sim.day/MONTH));yield;sagasMonth(s,Math.floor(sim.day/MONTH));tally(s,'events');yield;yield* faithSteps(s,Math.floor(sim.day/MONTH));yield;expireAndAuto(s);yield;pactsMonth(s);tally(s,'other');yield;factionsMonth(s);yield;ultimatumMonth(s);yield;rivalsMonth(s);yield;dealsMonth(s);tally(s,'other');yield;spiesMonth(s);tally(s,'ministries');yield;councilMonth(s);tally(s,'ministries');yield;coalitionMonth(s);yield;aiFracture(s);yield;capitalMonth(s);theatreMonth(s);ownersMonth(s);yield;officesMonth(s);yield;aidMonth(s);yield;draftMonth(s);yield;aiCourtsMonth(s);yield;refugeesMonth(s);newcomersMonth(s);guardiansMonth(s);yield;leaguesMonth(s);yield;yield* buildingSteps(s);yield;fillSeats(s);yield;lastHoldouts(s);yield;checkPlayer(s);yield;checkWorld(s);yield;tally(s,'other');goalsMonth(s);tally(s,'events');closeBooks(s);remember(s);nemesisMonth(s);firstsMonth(s);thronesMonth(s);yield;collectNotices(s);
   g.populationMonth=Object.fromEntries(Object.entries(sim.ledger).map(([k,v]:any)=>[k,v.map((n:number,i:number)=>n-before[k][i]+(g.midMonth?.[k]?.[i]||0))]));delete g.midMonth;
   if(g.player?.over)return;}
  else{if(sim.day%7===0)expireAndAuto(s);
   // the slower monthly work is spread over the month, so the screen never stops at the month's turn
   if(sim.day%MONTH===10)roadsMonth(s);else if(sim.day%MONTH===20){tally(s,'other');yield* cityTradeSteps(s);tally(s,'trade');yield;/* people who move in the middle of the month belong to that month's figures too */const was=Object.fromEntries(Object.entries(sim.ledger).map(([k,v]:any)=>[k,v.slice()]));townsMonth(s);g.midMonth=Object.fromEntries(Object.entries(sim.ledger).map(([k,v]:any)=>[k,v.map((n:number,i:number)=>n-was[k][i])]));}}yield;}
}
export function advanceGame(s:any,days:number){nameRealms(s);const it=stepDays(s,days);while(!it.next().done){}}

// ---- The player's campaign -------------------------------------------------------------------------------
export const CHARTERS={lead:['council','chief','dynasty'],succ:['eldest','ability','election'],defense:['militia','levy','guard']};
export function validateCharter(c:any){return CHARTERS.lead.includes(c?.lead)&&CHARTERS.succ.includes(c?.succ)&&CHARTERS.defense.includes(c?.defense);}
export function startCampaign(s:any,prov:number,charter:any){
 const w=s.world,sim=s.sim,g=sim.game;if(g.player)throw Error('A campaign is already under way');if(!validateCharter(charter))throw Error('Invalid charter');
 if(sovereign(w,prov)!==w.provinces[prov].id.replace(/^p/,'g'))throw Error('Choose an independent settlement');
 foundCharter(w,sim,prov,charter);
 const l=lead(sim,w,prov);if(!l)throw Error(`${w.provinces[prov].name} has no adult who can lead under this charter. Choose another charter or town.`);
 g.player={prov,over:false,since:sim.day,charter:{...charter},generation:1,ruler:l.id};g.noticeSeen=(Object.values(sim.stats) as number[]).reduce((a:number,b:number)=>a+b,0);goalsMonth(s);/* three aims from the first day */return g.player;}
export function setPolicy(s:any,prov:number,patch:any){const w=s.world,g=s.sim.game;if(!g.player||!isPlayer(w,g,prov)&&!realm(w,playerRoot(w,g)).includes(prov))throw Error('Not your country');
 if(patch.tax!==undefined){if(!(patch.tax>=0&&patch.tax<=.4))throw Error('Tax must be between 0% and 40%');if(g.mayorTax)delete g.mayorTax[prov];g.tax[prov]=Math.round(patch.tax*100)/100;}
 if(patch.alloc){const a={...g.alloc[prov],...patch.alloc};if(a.granary<0||a.works<0||a.granary+a.works>1.0001)throw Error('Spending shares must be at least 0 and together at most 100%');g.alloc[prov]={granary:a.granary,works:a.works};}}
// The player sets policy for the capital; members follow the same rate unless changed.
// Realm-wide policy reaches every place that has not been given rules of its own.
export const ownRules=(g:any,i:number)=>!!g.localPolicy?.[i];
export function setRealmTax(s:any,tax:number){const w=s.world,g=s.sim.game,cap=capitalOf(w,g,playerRoot(w,g));for(const i of realm(w,playerRoot(w,g)))if(i===cap||!ownRules(g,i))setPolicy(s,i,{tax});}
export function setRealmAlloc(s:any,alloc:any){const w=s.world,g=s.sim.game,cap=capitalOf(w,g,playerRoot(w,g));for(const i of realm(w,playerRoot(w,g)))if(i===cap||!ownRules(g,i))setPolicy(s,i,{alloc});}
// A place given its own tax and spending keeps them when the realm's change; following the realm again copies the capital's.
// What sets a province's calm, as of the last month's end: the level it drifts toward and each reason, largest first.
const CALM=new WeakMap<any,any[]>();
export function calmWhy(g:any,i:number):{target:number;parts:[string,number][];qol:[string,number][]}|null{const c=CALM.get(g)?.[i];const tidy=(L:any[])=>L.filter((x:any)=>Math.abs(x[1])>=.5).map((x:any)=>[x[0],Math.round(x[1])]).sort((a:any,b:any)=>Math.abs(b[1])-Math.abs(a[1]));return c?{target:Math.round(c.target),parts:tidy(c.parts),qol:tidy(c.qol||[])}:null;}
export function setLocalPolicy(s:any,i:number,patch:any){const w=s.world,g=s.sim.game,cap=capitalOf(w,g,playerRoot(w,g));if(i===cap)throw Error('The capital follows the country-wide policy; change it above.');setPolicy(s,i,patch);(g.localPolicy??={})[i]=true;}
export function followRealm(s:any,i:number){const w=s.world,g=s.sim.game,cap=capitalOf(w,g,playerRoot(w,g));if(g.localPolicy)delete g.localPolicy[i];setPolicy(s,i,{tax:g.tax[cap],alloc:{...g.alloc[cap]}});}

export function successionOutlook(s:any){const w=s.world,sim=s.sim,g=sim.game;if(!g.player)return null;const prov=g.player.prov,id=w.provinces[prov].id,ch=sim.charters[id],l=lead(sim,w,prov);if(!l)return {ruler:null,heirs:[],ch};
 const a=age(sim,l),kin=ch.lead==='dynasty'?heirs(sim,l,ch.succ,prov):sim.people.filter((q:any)=>q.d===null&&!q.x&&q.p===prov&&q.id!==l.id&&age(sim,q)>=25&&age(sim,q)<=75).sort((x:any,y:any)=>score(y)-score(x)).slice(0,5);
 return {ruler:l,age:a,heirs:kin.slice(0,6),ch};}

// The administration tools during a campaign: you may reorganise only inside your own realm.
export function campaignCommandCheck(s:any,cmd:any){const w=s.world,g=s.sim.game;if(!g.player||g.player.over)return;const rt=playerRoot(w,g);
 if(cmd.type==='unite')throw Error('During a campaign countries unite only by agreement (union offers) or conquest.');
 if(cmd.type==='split')throw Error('During a campaign towns leave a country only through unrest or war.');
 const ids=[...(cmd.ids||[]),...(cmd.id?[cmd.id]:[]),...(cmd.target?[cmd.target]:[])];const top=(id:string)=>{let n=w.nodes[id];const seen=new Set();while(n&&n.parent&&!seen.has(n.id)){seen.add(n.id);n=w.nodes[n.parent];}return n?.id;};
 for(const id of ids)if(top(id)!==rt)throw Error('During a campaign you can reorganise only your own country.');
 if((cmd.type==='rename'||cmd.type==='dissolve')&&cmd.id===rt&&cmd.type==='dissolve')throw Error('The country itself cannot be dissolved.');}
// A notice the player must see: the game stops and it waits in the middle of the screen until they press OK.
export function bigNotice(g:any){const n=g.notices.at(-1);if(n){n.urgent=true;n.big=true;}}
export function notify(g:any,sim:any,kind:string,prov:number,text:string){g.notices.push({id:g.nextNotice++,day:sim.day,kind,prov,text});if(g.notices.length>120)g.notices.splice(0,g.notices.length-120);}
const ALWAYS=new Set(['epidemic','famine','revolt','election','leaderless','union','decision','charter','gameover']);
// Turns new chronicle records that touch the player's realm or the ruler's own family into floating notices.
function collectNotices(s:any){try{const o0=s.sim.day%7===0||!s.sim.game.player?.heir?successionOutlook(s):null;/* who is heir is looked at weekly, and at once when a death touches the family (below) */if(s.sim.game.player&&o0?.heirs?.[0])s.sim.game.player.heir=o0.heirs[0].id;}catch{}const w=s.world,sim=s.sim,g=sim.game,pl=g.player;const total=(Object.values(sim.stats) as number[]).reduce((a,b)=>a+b,0),fresh=Math.min(total-g.noticeSeen,sim.events.length);g.noticeSeen=total;if(!pl||pl.over||fresh<=0)return;
 const rl=realm(w,playerRoot(w,g)),l=lead(sim,w,pl.prov),kin=new Set<number>(l?[l.id,l.sp,...l.ch,l.fa,l.mo].filter((x:number)=>x>=0):[]);
 const heirNow=pl.heir,dead=(id:number)=>sim.people[id-1];
 for(const e of sim.events.slice(-fresh)){if(e.kind==='death'&&l&&e.people.some((p:number)=>kin.has(p)||p===heirNow)){const q=dead(e.people.find((p:number)=>kin.has(p)||p===heirNow)),rel=q?kinWord(sim,l,q)||'relative':'relative',o=successionOutlook(s),next=o?.heirs?.[0],was=q&&q.id===heirNow;
   const why=was?(next?`They were your heir. The line now passes to ${next.n} ${next.f}${kinWord(sim,l,next)?', your '+kinWord(sim,l,next):''}, aged ${Math.floor(age(sim,next))}.`:'They were your heir, and there is no one left in line: if the ruler dies now, the campaign ends. Marry, or have children, soon.'):rel.match(/wife|husband/)?'Your spouse is gone: you may marry again, and any marriage alliance that came with them weakens.':rel.match(/son|daughter|child/)?(next?`Your heir is still ${next.n} ${next.f}.`:'No heir remains.'):'The government mourns.';
   notify(g,sim,'death',e.province,`${e.text} ${q?q.n+' was your '+rel+'.':''} ${why}`);bigNotice(g);continue;}
  const mine=rl.includes(e.province);if((mine&&ALWAYS.has(e.kind))||e.people.some((p:number)=>kin.has(p))&&['death','birth','marriage','betrothal'].includes(e.kind)||(e.kind==='death'&&(e.province===pl.prov||/fell in battle/.test(e.text)&&mine)))notify(g,sim,e.kind,e.province,e.text);}}
// An empty seat at the head of a realm of several provinces is filled by a real notable from anywhere in it.
function fillSeats(s:any){const w=s.world,sim=s.sim,g=sim.game;if(sim.day%YEAR!==0)return;const taken=new Set((Object.values(sim.leaders) as any[]).map(z=>z?.id));let pool:any[]|null=null;
 for(const rt of new Set<string>(w.provinces.map((_:any,i:number)=>sovereign(w,i)))){const rl=realm(w,rt),cap=capitalOf(w,g,rt),id=w.provinces[cap].id;if(rl.length<2||lead(sim,w,cap)||g.player&&!g.player.over&&g.player.prov===cap)continue;
  pool??=sim.people.filter((p:any)=>p.d===null&&!p.x&&age(sim,p)>=20&&age(sim,p)<=75&&!taken.has(p.id));const here=new Set(rl),q=pool!.filter((p:any)=>here.has(p.p)&&!taken.has(p.id)).sort((a:any,b:any)=>score(b)-score(a)||a.id-b.id)[0];if(!q)continue;const from=w.provinces[q.p].name;q.p=cap;taken.add(q.id);sim.leaders[id]={id:q.id,since:sim.day};addEvent(sim,sim.day,'election',cap,[q.id],`${q.n} ${q.f} was called from ${from} to lead ${w.provinces[cap].name}.`);}}
// When one realm holds almost everything, the last small courts bow rather than fight. The player is asked, never told.
function lastHoldouts(s:any){const w0=s.world,sim=s.sim,g=sim.game,n=w0.provinces.length;if(sim.day%YEAR!==0)return;const count=new Map<string,number>();w0.provinces.forEach((_:any,i:number)=>{const r=sovereign(w0,i);count.set(r,(count.get(r)||0)+1);});const [top,held]=[...count].sort((a,b)=>b[1]-a[1])[0];const late=lateAge(sim.day);if(held<n*(.85-.25*late)||count.size<2)return; // in the last age a clear master of the world is enough
 const pr=g.player&&!g.player.over?playerRoot(w0,g):null,r=rng(w0.settings.seed+'/holdouts/'+sim.day),cap=capitalOf(w0,g,top);
 for(const [rt,k] of count){if(rt===top||rt===pr||k>Math.max(3,n*(.05+.1*late))||r()>.3)continue;const seat=capitalOf(w0,g,rt),name=w0.provinces[seat].name;if(openOf(g.war?.wars).some((x:any)=>x.open&&(x.a===rt||x.b===rt)))continue;
  if(top===pr){if(g.decisions.some((d:any)=>d.status==='open'&&d.kind==='homage'))continue;g.decisions.push({id:g.nextDecision++,kind:'homage',prov:cap,day:sim.day,deadline:sim.day+MONTH*2,status:'open',from:rt,text:`${name} stands almost alone in a world that is yours. Its government offers to join your country rather than be the last to fight you.`,options:[{key:'accept',label:'Receive them',detail:`${k} town${k===1?'':'s'} join your country. No war, no infamy.`},{key:'decline',label:'Not yet',detail:'They stay free for now.'}]});continue;}
  try{joinRealms(s,seat,cap,`${name}, one of the last free countries, bowed to ${w0.provinces[cap].name}`);}catch{}return;}}
// The age ends when one realm rules every province, whether or not it is the player's.
function checkWorld(s:any){const w=s.world,sim=s.sim,g=sim.game;if(g.victor)return;const rt=sovereign(w,0);if(realm(w,rt).length!==w.provinces.length)return;const cap=capitalOf(w,g,rt);g.victor={prov:cap,name:w.provinces[cap].name,day:sim.day,player:!!g.player?.won};addEvent(sim,sim.day,'dominion',cap,[],`${w.provinces[cap].name} rules the whole world: all ${w.provinces.length} towns, in the year ${Math.floor(sim.day/YEAR)+1}.`);}
function checkPlayer(s:any){const w=s.world,sim=s.sim,g=sim.game,pl=g.player;if(!pl||pl.over)return;
 if(sim.day%(MONTH*6)===0){const o=successionOutlook(s);if(o&&o.ruler&&!o.heirs.length)notify(g,sim,'heir',pl.prov,o.ruler.sp<0?'Your ruler has no heir and no spouse. If the line ends, your campaign ends: arrange a marriage (Family tab).':'Your ruler has no heir of age yet. If the ruler dies before one comes of age, your campaign ends.');}
 const prov=pl.prov;
 // a council or chief is chosen from the whole realm: if the capital has no one fit to lead, a real notable is called from another province
 if(!lead(sim,w,prov)&&sim.charters[w.provinces[prov].id].lead!=='dynasty'&&sovereign(w,prov)===playerRoot(w,g)){const rl=realm(w,playerRoot(w,g)),q=sim.people.filter((p:any)=>p.d===null&&!p.x&&rl.includes(p.p)&&age(sim,p)>=20&&age(sim,p)<=80&&!Object.values(sim.leaders).some((z:any)=>z?.id===p.id)).sort((a:any,b:any)=>score(b)-score(a)||a.id-b.id)[0];
  if(q){const from=w.provinces[q.p].name;q.p=prov;sim.leaders[w.provinces[prov].id]={id:q.id,since:sim.day};addEvent(sim,sim.day,'election',prov,[q.id],`${q.n} ${q.f} was called from ${from} to lead ${w.provinces[prov].name}.`);}}
 const l=lead(sim,w,prov),out=successionOutlook(s);
 if(sovereign(w,prov)!==playerRoot(w,g)||capitalOf(w,g,sovereign(w,prov))!==prov){const cn=w.provinces[capitalOf(w,g,sovereign(w,prov))].name;pl.over=true;pl.reason=`${w.provinces[prov].name} was absorbed into the country of ${cn}. The campaign ends here; you may keep watching the world.`;addEvent(sim,sim.day,'gameover',prov,[],pl.reason);return;}
 if(!l){pl.over=true;pl.reason=`${w.provinces[prov].name} has no lawful successor under its charter (${sim.charters[w.provinces[prov].id].lead==='dynasty'?'the ruling line has no eligible heir':'no qualified adult remains'}). The campaign ends here.`;addEvent(sim,sim.day,'gameover',prov,[],pl.reason);return;}
 if(pl.ruler&&pl.ruler!==l.id){const prev=sim.people[pl.ruler-1],rel=prev?kinWord(sim,prev,l)?'their '+kinWord(sim,prev,l):'chosen by the notables':'chosen by the notables',how=prev?(prev.d!==null?`died aged ${Math.floor(age(sim,prev))}`:prev.x?'was driven out':prev.p===prov&&sim.charters[w.provinces[prov].id].lead!=='dynasty'?'lost the election':'left office'):'left office';pl.generation=(pl.generation||1)+1;notify(g,sim,'succession',prov,`${prev?prev.n+' '+prev.f:'The ruler'} ${how}. ${l.n} ${l.f}, ${rel}, now rules ${w.provinces[prov].name}. You go on as ${l.n}, with everything your country had.${(()=>{try{const C=councilView(s).filter((v:any)=>v.q);if(!C.length)return '';const shaky=C.filter((v:any)=>v.loyal<45);
  return ` Your ministers and the new ruler: ${C.map((v:any)=>`${v.def.title} ${v.q.n} ${v.q.f}, loyalty ${Math.round(v.loyal)}`).join('; ')}.${shaky.length?` ${shaky.map((v:any)=>v.q.n).join(', ')} ${shaky.length===1?'is':'are'} unsure of ${l.n}: they may work less well or side with rivals. Consider raising their pay or replacing them.`:' None of them doubts the new ruler for now.'}`;}catch{return '';}})()}`);}
 pl.ruler=l.id;
 if(realm(w,playerRoot(w,g)).length===w.provinces.length){pl.over=true;pl.won=true;pl.reason=`${w.provinces[prov].name} rules the whole world: all ${w.provinces.length} towns answer to ${l.n} ${l.f}, ${pl.generation>1?`ruler of the ${pl.generation}th generation of your line`:"who began it"}, in the year ${Math.floor(sim.day/YEAR)+1}. Victory.`;addEvent(sim,sim.day,"gameover",prov,[],pl.reason);return;}
 const warn:string[]=[];if(age(sim,l)>=62)warn.push(`${l.n} ${l.f} is ${Math.floor(age(sim,l))} years old.`);
 if(out&&sim.charters[w.provinces[prov].id].lead==='dynasty'&&!out.heirs.length)warn.push('There is no eligible heir: if the ruler dies, the campaign ends.');
 pl.warnings=warn;}

// A diplomatic marriage for the ruler: a real unmarried adult is wed to the ruler. Costs coin.
export function arrangeMarriage(s:any){const w=s.world,sim=s.sim,g=sim.game,pl=g.player;if(!pl||pl.over)throw Error('No campaign');const l=lead(sim,w,pl.prov);if(!l)throw Error('No ruler');if(l.sp>=0)throw Error('The ruler is already married');
 const cost=Math.round(w.provinces[pl.prov].population*.05)+10;if(g.treasury[pl.prov]<cost)throw Error(`Needs ${cost} coin`);
 const adj=adjacency(w),places=[pl.prov,...adj[pl.prov]],a=age(sim,l);
 const cands=sim.people.filter((q:any)=>q.d===null&&!q.x&&q.sp<0&&!betrothalOf(g,q.id)&&q.s!==l.s&&places.includes(q.p)&&q.id!==l.id&&q.fa!==l.fa&&q.id!==l.fa&&q.id!==l.mo&&age(sim,q)>=18&&Math.abs(age(sim,q)-a)<=15&&(l.fa<0||q.fa<0||q.fa!==l.fa)).sort((x:any,y:any)=>Math.abs(age(sim,x)-a)-Math.abs(age(sim,y)-a)||x.id-y.id);
 const q=cands[0];if(!q)throw Error('No suitable unmarried partner lives nearby');
 g.treasury[pl.prov]-=cost;l.sp=q.id;q.sp=l.id;if(q.p!==l.p)q.p=l.p; // the spouse comes to the ruler's court
 addEvent(sim,sim.day,'marriage',l.p,[l.id,q.id],`${l.n} ${l.f} married ${q.n} ${q.f}, an alliance arranged for ${fmt(cost)} coin.`);return q;}

export function validateGame(w:any,sim:any){const g=sim.game,errors:string[]=[];
 w.provinces.forEach((p:any,i:number)=>{if(g.treasury[i]<0)errors.push('negative treasury '+p.id);if(g.food[i]<0)errors.push('negative food '+p.id);if(!(g.stab[i]>=0&&g.stab[i]<=100))errors.push('stability range '+p.id);
  const L=g.last[i];if(L.open||L.close){if(Math.abs(L.open+L.income-L.guards-L.granary-L.works-L.remitOut+L.remitIn-L.close)>1e-6*Math.max(1,Math.abs(L.close)))/* sums of fractions differ in the last binary digit */errors.push('coin ledger '+p.id);if(L.foodOpen+L.harvest-L.eaten-L.rotted+L.bought!==L.foodClose)errors.push('food ledger '+p.id);}
  if(g.tax[i]<0||g.tax[i]>.4)errors.push('tax range '+p.id);const a=g.alloc[i];if(a.granary+a.works>1.0001)errors.push('allocation '+p.id);});
 const ids=new Set<number>();for(const d of g.decisions){if(ids.has(d.id))errors.push('duplicate decision');ids.add(d.id);}
 if(g.player&&!g.player.over&&!lead(sim,w,g.player.prov))errors.push('player seat empty while playing');
 errors.push(...validateThrones(w,sim),...validateWar(w,sim),...validateFactions(w,sim),...validateTrade(w,sim),...validateRoads(w,sim.game),...validateOaths(sim.game),...validateOfficials(sim.game),...validateRivals(g),...validateColonies(g),...validateDeals(g),...validateSpies(w,g),...validateCouncil({world:w,sim}),...validateOffices(w,g),...validateGoods(w,g),...validateAgendas(g),...validateLeagues(g));if(Object.values(g.calmDue||{}).some(v=>!Number.isFinite(v)))errors.push('stability on its way is not a number');
 return errors;}

void [children,simAdvance,capacity];
