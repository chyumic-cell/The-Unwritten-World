// Land for peace. A court that is losing a war weighs it every season: what it stands to lose if it fights on, against
// what it must sign away to stop now. It cedes land only when that is the lesser evil, and only if the enemy judges the
// offer worth more than going on. It keeps its army, regroups, and may come back for what it gave up.
import {shift} from './calm.ts';import {openOf} from './desk.ts';
import {realm,sovereign,capitalOf,playerRoot} from './game.ts';
import {ensureWar,makePeace} from './war.ts';
import {warPower} from './rivals.ts';
import {wornOf} from './worn.ts';
import {yearlyIncome} from './trade.ts';
import {stockOf,take,put,PRICE} from './goods.ts';
import {notify} from './game.ts';
import {routes} from './sea.ts';
import {clamp} from './core.ts';
import {MONTH,YEAR} from './sim.ts';
export type Terms={loser:string;winner:string;risk:number;fightOn:number;hope:number;offer:number[];cost:number;agreed:boolean};
// What the war means to each side if it goes on, counted in provinces: what `loser` risks, and what the other side still hopes for.
export function stakes(s:any,wr:any,loser:string){const w=s.world,g=s.sim.game,occ=ensureWar(g).occ,winner=loser===wr.a?wr.b:wr.a,mine=realm(w,loser),size=mine.length,cap=capitalOf(w,g,loser);
 const lead=(wr.a===winner?1:-1)*wr.score,x=warPower(s,winner)/Math.max(1,warPower(s,loser)),risk=clamp(x*x/(1+x*x)+lead/400,.05,.97);
 const held=mine.filter((i:number)=>i!==cap&&occ[i]===winner),lost=occ[cap]===winner?size:Math.max(held.length*1.3,size*.25);
 const years=(s.sim.day-wr.start)/YEAR;const fightOn=risk*lost+size*.0016*wornOf(s,loser)+.25,hope=risk*lost*clamp(.15+lead/60,0,1)-realm(w,winner).length*.0016*wornOf(s,winner)-.25-Math.min(1,years*.15); // both sides also pay for every further year
 return {winner,mine,size,cap,held,risk,fightOn,hope,lead};}
export function weighTerms(s:any,wr:any):Terms|null{const w=s.world,occ=ensureWar(s.sim.game).occ;if(Math.abs(wr.score)<20)return null;const loser=wr.score>0?wr.b:wr.a,{winner,mine,size,cap,held,risk,fightOn,hope}=stakes(s,wr,loser);if(size<2)return null;
 const adj=routes(w),border=mine.filter((i:number)=>i!==cap&&occ[i]!==winner&&adj[i].some((j:number)=>sovereign(w,j)===winner)).sort((a:number,b:number)=>w.provinces[a].population-w.provinces[b].population);
 const most=Math.max(2,Math.ceil(size*.25)),all=[...held,...border].slice(0,Math.min(most,size-1));
 // shame costs a court something too; land already in enemy hands is half lost
 let offer:number[]=[],cost=0,agreed=false;for(let k=Math.max(1,Math.min(all.length,held.length));k<=all.length;k++){offer=all.slice(0,k);cost=.4+offer.reduce((t,i)=>t+(occ[i]===winner?.6:1),0);if(cost>=fightOn)break;if(k>=hope){agreed=true;break;}}
 return {loser,winner,risk,fightOn,hope,offer,cost,agreed};}
export function cede(s:any,wr:any,t:Terms){const g=s.sim.game,W=ensureWar(g),from=capitalOf(s.world,g,t.loser);wr.score=(wr.a===t.winner?1:-1)*Math.max(1,Math.abs(wr.score));for(const i of t.offer)W.occ[i]=t.winner;
 for(const [p,o] of Object.entries(W.occ))if(o===t.winner&&!t.offer.includes(Number(p))&&sovereign(s.world,Number(p))===t.loser)delete W.occ[p];
 const text=makePeace(s,wr.id,'ceded');(g.revenge??={})[from]={to:t.offer[0],until:s.sim.day+YEAR*40};if(!t.offer.length)delete g.revenge[from];return text;}
export function termsMonth(s:any){const g=s.sim.game,W=ensureWar(g),day=s.sim.day,pr=g.player&&!g.player.over?playerRoot(s.world,g):null;if(day%YEAR===0&&g.levies?.length)collect(s,pr);if(day%(MONTH*3)!==0)return;
 for(const wr of [...W.wars]){if(!wr.open||day-wr.start<MONTH*6)continue;const t=weighTerms(s,wr);if(!t)continue;if(t.loser===pr){demandLand(s,wr);continue;}
  if(t.winner!==pr){if(t.agreed)cede(s,wr,t);continue;}
  // the player hears the offer and decides
  if(!t.offer.length||t.cost>=t.fightOn||g.decisions.some((d:any)=>d.status==='open'&&d.kind==='cession')||day-(wr.asked??-1e9)<YEAR)continue;wr.asked=day;const nm=(i:number)=>s.world.provinces[i].name,who=nm(capitalOf(s.world,g,t.loser));
  g.decisions.push({id:g.nextDecision++,kind:'cession',prov:g.player.prov,day,deadline:day+MONTH*2,status:'open',war:wr.id,offer:t.offer,text:`${who} would rather lose a limb than its life. It offers ${t.offer.map(nm).join(' and ')} if you end the war now.`,options:[{key:'accept',label:'Take the land and make peace',detail:'They keep their army, and may come back for it when they are strong again.'},{key:'decline',label:'Fight on',detail:'You may win more, or wear yourself out trying.'}]});}}
// A court that is winning against the player names its price: the land it already holds, then border districts, until it has what
// it hopes for. Once a year at most, and not while another of its demands is open.
export function landDemand(s:any,wr:any){const w=s.world,g=s.sim.game,me=playerRoot(w,g);if(!me)return null;const foe=wr.a===me?wr.b:wr.a,lead=(wr.a===foe?1:-1)*wr.score;if(lead<20)return null;
 const {mine,size,cap,held,hope}=stakes(s,wr,me);if(size<2)return null;const occ=ensureWar(g).occ,adj=routes(w);
 const border=mine.filter((i:number)=>i!==cap&&occ[i]!==foe&&adj[i].some((j:number)=>sovereign(w,j)===foe)).sort((a:number,b:number)=>w.provinces[a].population-w.provinces[b].population);
 const all=[...held,...border].slice(0,size-1),k=clamp(Math.max(held.length,Math.ceil(hope)),1,Math.max(1,Math.min(all.length,Math.ceil(size*.4))));return all.length?all.slice(0,k):null;}
function demandLand(s:any,wr:any){const w=s.world,g=s.sim.game,day=s.sim.day;if(day-(wr.demanded??-1e9)<YEAR||g.decisions.some((d:any)=>d.status==='open'&&d.kind==='landdemand'))return;const want=landDemand(s,wr);if(!want)return;
 wr.demanded=day;const me=playerRoot(w,g)!,foe=wr.a===me?wr.b:wr.a,nm=(i:number)=>w.provinces[i].name,who=nm(capitalOf(w,g,foe));
 g.decisions.push({id:g.nextDecision++,kind:'landdemand',prov:g.player.prov,day,deadline:day+MONTH*2,status:'open',war:wr.id,offer:want,urgent:true,
  text:`${who} is winning the war and names its price for peace: ${want.map(nm).join(', ')}. You can also open Peace terms in Diplomacy and offer something else instead.`,
  options:[{key:'yield',label:`Hand over ${want.length===1?nm(want[0]):want.length+' districts'} and make peace`,detail:'The war ends now. Your people think less of you (−6 stability in the capital), and you may want it back one day.'},{key:'refuse',label:'Refuse and fight on',detail:'They will ask again in a year, probably for more if they keep winning.'}]});
 notify(g,s.sim,'war',g.player.prov,`${who} demands ${want.map(nm).join(', ')} for peace.`);}
export function resolveLandDemand(s:any,d:any,key:string){const g=s.sim.game,wr=ensureWar(g).wars.find((x:any)=>x.id===d.war);if(!wr||!wr.open)return 'That war is already over.';if(key!=='yield')return 'You refused, and the war goes on.';
 const me=playerRoot(s.world,g)!,foe=wr.a===me?wr.b:wr.a,offer=d.offer.filter((i:number)=>sovereign(s.world,i)===me);if(!offer.length)return 'Those districts are no longer yours to give.';
 const cap=capitalOf(s.world,g,me);shift(g,cap,-(6));return cede(s,wr,{loser:me,winner:foe,risk:0,fightOn:0,hope:0,offer,cost:0,agreed:true});}
export function resolveCession(s:any,d:any,key:string){const wr=ensureWar(s.sim.game).wars.find((x:any)=>x.id===d.war);if(!wr||!wr.open)return 'That war is already over.';if(key!=='accept')return 'You fight on.';const me=playerRoot(s.world,s.sim.game)!,foe=wr.a===me?wr.b:wr.a,offer=d.offer.filter((i:number)=>sovereign(s.world,i)===foe);if(!offer.length)return 'They no longer hold what they offered.';return cede(s,wr,{loser:foe,winner:me,risk:0,fightOn:0,hope:0,offer,cost:0,agreed:true});}

// ---- the player's peace table ---------------------------------------------------------------------------------------
// One side pays, the other stops. Anything may be put on the table: provinces, coin, iron, fuel, and coin every year.
export type Deal={land:number[];coin:number;iron:number;fuel:number;tribute:number};
export const nothing=():Deal=>({land:[],coin:0,iron:0,fuel:0,tribute:0});
const purseOf=(s:any,rt:string)=>realm(s.world,rt).reduce((t:number,i:number)=>t+Math.max(0,s.sim.game.treasury[i]),0);
const TRIBUTE_YEARS=10;
// A deal's worth in provinces: a province is worth what it yields in eight years.
export function worth(s:any,wr:any,payer:string,d:Deal){const occ=ensureWar(s.sim.game).occ,other=payer===wr.a?wr.b:wr.a,per=Math.max(20,yearlyIncome(s,payer)/realm(s.world,payer).length*8);
 return d.land.reduce((t,i)=>t+(occ[i]===other?.6:1),0)+(d.coin+d.iron*PRICE.iron+d.fuel*PRICE.fuel+d.tribute*TRIBUTE_YEARS*.7)/per;}
// Land that can be asked for: what the taker already holds, and what borders the taker. A capital only if it has fallen.
export function askable(s:any,wr:any,payer:string){const w=s.world,g=s.sim.game,occ=ensureWar(g).occ,other=payer===wr.a?wr.b:wr.a,cap=capitalOf(w,g,payer),adj=routes(w);return realm(w,payer).filter((i:number)=>i!==cap&&(occ[i]===other||adj[i].some((j:number)=>sovereign(w,j)===other))).sort((a:number,b:number)=>(occ[b]===other?1:0)-(occ[a]===other?1:0)||w.provinces[b].population-w.provinces[a].population);}
export const limits=(s:any,payer:string)=>({coin:Math.floor(purseOf(s,payer)),iron:Math.floor(stockOf(s,payer,'iron')),fuel:Math.floor(stockOf(s,payer,'fuel')),tribute:Math.floor(yearlyIncome(s,payer)*.3)});
// What the enemy says to it, and how far off it is. `payer` is whoever gives.
export function answerTo(s:any,wr:any,payer:string,d:Deal):{ok:boolean;why:string;value:number;limit:number}{const me=playerRoot(s.world,s.sim.game)!,foe=wr.a===me?wr.b:wr.a,max=limits(s,payer),can=askable(s,wr,payer),v=worth(s,wr,payer,d);
 for(const k of ['coin','iron','fuel','tribute'] as const)if(!(d[k]>=0)||d[k]>max[k])return {ok:false,why:payer===me?`You do not have that much ${k}.`:`They do not have that much ${k}.`,value:v,limit:0};
 if(d.land.some(i=>!can.includes(i))||d.land.length>=realm(s.world,payer).length)return {ok:false,why:'That land cannot be handed over.',value:v,limit:0};
 if(payer===foe){const k=stakes(s,wr,foe),limit=k.fightOn-.4;if(!v)return answerTo(s,wr,me,d);return v<=limit?{ok:true,why:'They will sign: fighting on would cost them more.',value:v,limit}:{ok:false,why:k.lead>20?'Too much. They would rather fight on than give all that.':'They do not feel beaten enough to give that.',value:v,limit};}
 const k=stakes(s,wr,me),limit=Math.max(0,k.hope);return v>=limit?{ok:true,why:v?'They will take it and go home.':'They are ready to stop.',value:v,limit}:{ok:false,why:v?'Not enough. They hope to win more than that by fighting.':'They think they can still win something, and will not stop for nothing.',value:v,limit};}
export function settle(s:any,wr:any,payer:string,d:Deal):string{const no=answerTo(s,wr,payer,d);if(!no.ok)throw Error(no.why);const g=s.sim.game,taker=payer===wr.a?wr.b:wr.a,pc=capitalOf(s.world,g,payer),tc=capitalOf(s.world,g,taker),said:string[]=[];
 let due=d.coin;for(const i of [pc,...realm(s.world,payer)]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(due<=0)break;}g.treasury[tc]+=d.coin-Math.max(0,due);if(d.coin)said.push(`${d.coin} coin`);
 for(const k of ['iron','fuel'] as const)if(d[k]){put(s,taker,k,take(s,payer,k,d[k]));said.push(`${d[k]} ${k}`);}
 if(d.tribute){(g.levies??=[]).push({from:pc,to:tc,amount:d.tribute,until:s.sim.day+YEAR*TRIBUTE_YEARS+1});said.push(`${d.tribute} coin a year for ten years`);}
 const n=(i:number)=>s.world.provinces[i].name;if(d.land.length)said.unshift(d.land.map(n).join(' and '));cede(s,wr,{loser:payer,winner:taker,risk:0,fightOn:0,hope:0,offer:d.land,cost:0,agreed:true});
 return said.length?`Peace. ${n(pc)} gives ${said.join(', ')}.`:'Peace. Both armies go home.';}
// What the map and the books look like once this is signed, in a few plain words for the player.
export function afterDeal(s:any,wr:any,payer:string,d:Deal){const g=s.sim.game,w=s.world,me=playerRoot(w,g)!,foe=wr.a===me?wr.b:wr.a,gain=payer===foe,occ=ensureWar(g).occ,mine=realm(w,me).length,all=realm(w,payer),name=(i:number)=>w.provinces[i].name;
 const folk=d.land.reduce((t:number,i:number)=>t+w.provinces[i].population,0),back=realm(w,foe).filter((i:number)=>occ[i]===me&&!(gain&&d.land.includes(i))).map(name),home=realm(w,me).filter((i:number)=>occ[i]===foe&&!(!gain&&d.land.includes(i))).map(name);
 return {towns:gain?mine+d.land.length:mine-d.land.length,theirs:realm(w,foe).length+(gain?-1:1)*d.land.length,folk,back,home,infamy:gain?Math.round(6*d.land.length*(wr.joint?.5:1)):0,coin:(gain?1:-1)*d.coin,yearly:(gain?1:-1)*d.tribute,all:d.land.length>=all.length};}
// The least the enemy would take from the player to stop: coin first, then yearly coin, then land.
export function leastOffer(s:any,wr:any):Deal|null{const me=playerRoot(s.world,s.sim.game)!,m=limits(s,me),d=nothing();if(answerTo(s,wr,me,d).ok)return d;for(let k=1;k<=6;k++){d.coin=Math.floor(m.coin*k/10);if(answerTo(s,wr,me,d).ok)return d;}for(let k=1;k<=5;k++){d.tribute=Math.floor(m.tribute*k/5);if(answerTo(s,wr,me,d).ok)return d;}for(const i of askable(s,wr,me)){d.land.push(i);const a=answerTo(s,wr,me,d);if(a.ok)return d;if(d.land.length>=realm(s.world,me).length-1)break;}return null;}
// The most the enemy would give: held land first, then coin, then more land along the border.
export function mostDemand(s:any,wr:any):Deal|null{const me=playerRoot(s.world,s.sim.game)!,foe=wr.a===me?wr.b:wr.a,occ=ensureWar(s.sim.game).occ,m=limits(s,foe),d=nothing(),ok=()=>answerTo(s,wr,foe,d).ok;const land=askable(s,wr,foe);for(const i of land.filter((q:number)=>occ[q]===me)){d.land.push(i);if(!ok())d.land.pop();}
 for(const i of land.filter((q:number)=>occ[q]!==me)){d.land.push(i);if(!ok())d.land.pop();}for(let k=8;k>0;k--){d.coin=Math.floor(m.coin*k/10);if(ok())break;d.coin=0;}return d.land.length||d.coin?d:null;}
// Peace as things stand. A beaten enemy always takes it; one that is winning may not.
export function peaceAsItStands(s:any,wr:any):{ok:boolean;why:string}{const g=s.sim.game,me=playerRoot(s.world,g)!,lead=wr.a===me?wr.score:-wr.score;if(lead>20)return {ok:true,why:'You keep the provinces you hold.'};const occ=ensureWar(g).occ,cap=capitalOf(s.world,g,me),foe=wr.a===me?wr.b:wr.a;return answerTo(s,wr,me,{...nothing(),land:realm(s.world,me).filter((i:number)=>i!==cap&&occ[i]===foe)});}
function collect(s:any,pr:string|null){const g=s.sim.game,day=s.sim.day;g.levies=g.levies.filter((v:any)=>{const from=sovereign(s.world,v.from),to=sovereign(s.world,v.to);if(day>v.until||from===to)return false;const mine=from===pr||to===pr,nm=(i:number)=>s.world.provinces[i].name;
  if(openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===from&&x.b===to||x.a===to&&x.b===from))){if(mine)notify(g,s.sim,'tribute',v.from,`War has ended the yearly payments between ${nm(v.from)} and ${nm(v.to)}.`);return false;}
  if(purseOf(s,from)<v.amount){if(mine)notify(g,s.sim,'tribute',v.from,`${nm(v.from)} cannot pay the ${v.amount} coin it owes this year.`);return true;}let due=v.amount;for(const i of realm(s.world,from)){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}g.treasury[capitalOf(s.world,g,to)]+=v.amount;if(mine)notify(g,s.sim,'tribute',v.from,`${nm(v.from)} paid ${v.amount} coin of its war debt to ${nm(v.to)}.`);return true;});}
