// How a realm is run: how many levels of officials it has, and how tightly the ruler holds them.
// Nothing here is free. Rule everyone yourself and work piles up: coin goes uncollected and people grow restless.
// Add a level and that ends, but its officials keep a cut and their governors gather power of their own.
// Hold them loosely and the land is content but governors grow; hold them tightly and coin comes in but people resent it.
import {controlOf,gripFor,mayorsTax,reachOf} from './control.ts';import {setCalm,shift} from './calm.ts';import {openOf} from './desk.ts';
import {subjectHope,townLaw,aiCitLaw,citShare,carryStanding,resetStanding,citizensYear,citLaw,setCitLaw,citDraft,setCitDraft,citPrune} from './citizens.ts';import {loyaltyWhy} from './council.ts';import {farness,minority} from './capital.ts';
import {clamp,rng} from './core.ts';
import {YEAR,MONTH,addEvent,elect,age,TRAITS,adjacency} from './sim.ts';
import {chain,children,childCount,command} from './politics.ts';
import {realm,sovereign,capitalOf,playerRoot,notify,realmName} from './game.ts';
import {levelsFor,mostLevels,LEVEL_NAMES} from './divisions.ts';
import {ensureWar,declareWar,lateAge} from './war.ts';
import {addOpinion} from './events.ts';
import {coloniesOf} from './colonies.ts';import {ensureTrade,blocked} from './trade.ts';
import {bondOf,kinship} from './bonds.ts';import {wishOf,wishText} from './wishes.ts';import {loyaltyOf} from './governance.ts';
export type Grip='loose'|'shared'|'tight';
export const GRIP:Record<Grip,{label:string;text:string;coin:number;calm:number;sway:number;desk:number}>={
 loose:{label:'Let them run themselves',text:'People are calmer (+6 stability). You collect 12% less coin, and governors gain power quickly.',coin:.88,calm:6,sway:.45,desk:8},
 shared:{label:'Share power',text:'No bonus and no penalty. Governors gain power slowly.',coin:1,calm:0,sway:.12,desk:6},
 tight:{label:'Rule from the centre',text:'You collect 12% more coin and governors lose power. People resent it (-6 stability), and you can handle only four people directly instead of six.',coin:1.12,calm:-6,sway:-.5,desk:4}};
export const LEVEL_CUT=.03;
// The ladder between you and the districts, highest first. Two levels (you and the districts) are always there.
export const levelsLabel=(n:number)=>n<=0?'No divisions':`${n+2} levels: country, ${LEVEL_NAMES.slice(1,n+1).reverse().map(x=>x.toLowerCase()).join(', ')}, town`;
export const gripOf=(g:any,rt:string):Grip=>g.grip?.[rt]||'shared';
const sways=(w:any,g:any)=>g.sway??=new Array(w.provinces.length).fill(0);
export const depthOf=(w:any,i:number)=>Math.max(0,chain(w,w.provinces[i].id).length-2);
export const levelsNow=(w:any,rt:string)=>Math.max(0,...realm(w,rt).map((i:number)=>depthOf(w,i)));
// How many more people than one office can handle stand above this district, the ruler's own desk included.
export function overload(w:any,g:any,i:number){const ch=chain(w,w.provinces[i].id);let over=0;for(let k=1;k<ch.length;k++)over+=Math.max(0,childCount(w,ch[k])-(k===ch.length-1?GRIP[gripOf(g,ch[k])].desk:6));return over;}
// The great divisions: whoever answers directly to the ruler and holds more than one district.
export function governors(w:any,g:any,rt:string){const cap=capitalOf(w,g,rt),S=sways(w,g),at=new Map<string,number[]>();for(const i of realm(w,rt)){const ch=chain(w,w.provinces[i].id);if(ch.length<3)continue;const id=ch[ch.length-2],l=at.get(id);if(l)l.push(i);else at.set(id,[i]);}
 return [...at].map(([id,provs])=>{const seat=provs.reduce((a,b)=>w.provinces[b].population>w.provinces[a].population?b:a);return {id,name:w.nodes[id].name as string,provs,seat,crown:provs.includes(cap),sway:provs.reduce((t,i)=>t+S[i],0)/provs.length};});}
// ---- Subjects and citizens
// Subjects pay a fifth more, may be given any leader you like and are no part of your politics. They also hate it, give
// half the soldiers, and the hatred grows with every decade. Citizens are calm and fight for you, but choose their own
// leaders. Given too early, to people who feel nothing for the realm, rights only help them organise against you.
export const SUBJECT_COIN=1.2,READY=.55;
export const subjectOf=(w:any,g:any,i:number)=>{const x=g.subject?.[i];return x&&x.of===sovereign(w,i)?x:null;};
export const resentment=(day:number,x:any)=>6+Math.min(14,Math.max(0,(day-x.since)/YEAR-10)*.4);
export function conquered(s:any,provs:number[],rt:string){const g=s.sim.game;for(const i of provs){(g.subject??={})[i]={of:rt,since:s.sim.day};resetStanding(g,i);}}
// ---- Soldiers in the streets. Subjects stay quiet while enough of your soldiers stand among them; citizens hate the sight.
export const garrisonNeed=(w:any,i:number)=>Math.max(20,Math.round(w.provinces[i].population*.03));
export function garrison(w:any,g:any,i:number){const rt=sovereign(w,i);let n=0;for(const a of g.war?.armies||[])if(a.at===i&&a.owner===rt&&!a.path.length)n+=a.str;return Math.min(1,n/garrisonNeed(w,i));}
// ---- After citizenship: new citizens may live anywhere, and many move to the great towns. Those towns slowly change
// their customs, language, looks and faith. They grow and earn more, and old and new residents quarrel for a generation.
export const strainOfMixing=(g:any,i:number)=>g.mixing?.[i]||0;
// `n` people of district i join district j: its customs shift a little towards theirs, and tension rises if they differ.
export function mixIn(w:any,g:any,i:number,j:number,n:number,calm=false){carryStanding(w,g,i,j,n);const P=w.provinces,f=n/(P[j].population+n),unlike=1-kinship(w,g,i,j);for(const key of ['shares','populationShares']){const from=P[i][key],old=P[j][key],now=new Array(old.length);for(let d=0;d<old.length;d++){const m=old[d],x=from[d];if(!m||!x){now[d]=m;continue;}const l=new Array(m.length);for(let k=0;k<m.length;k++)l[k]=m[k]+(x[k]-m[k])*f;now[d]=l;}P[j][key]=now;}
 if(unlike>.12&&!calm){g.mixing??={};g.mixing[j]=Math.min(100,(g.mixing[j]||0)+f*unlike*900);}}
// Trade carries people too: merchants, sailors and their families settle in each other's capitals, both ways, a few each
// month for every standing trade deal, and with them a little of their descent, tongue and ways.
export function tradeMingle(s:any){const w=s.world,g=s.sim.game,L=s.sim.ledger,P=w.provinces;
 for(const d of ensureTrade(g).deals){if(!realm(w,d.a).length||!realm(w,d.b).length||blocked(g,d.a,d.b))continue;const A=capitalOf(w,g,d.a),B=capitalOf(w,g,d.b);if(A===B)continue;
  for(const [x,y] of [[A,B],[B,A]]){const n=Math.min(P[x].population*.00015,P[y].population*.0002);if(n<.05)continue;mixIn(w,g,x,y,n);const m=Math.floor(n);/* a fraction of a family still carries its ways; only whole people are counted as moving */if(m){P[x].population-=m;P[y].population+=m;L.moveOut[x]+=m;L.moveIn[y]+=m;}}}}
function mingle(s:any,rt:string,mine:number[]){const w=s.world,g=s.sim.game,L=s.sim.ledger,day=s.sim.day,P=w.provinces;
 for(const i of mine)if(strainOfMixing(g,i)>0){g.mixing[i]=Math.max(0,g.mixing[i]*.996-.01);if(!g.mixing[i])delete g.mixing[i];}
 const cap=capitalOf(w,g,rt),shut=day<(g.gates?.[rt]??-1),adj=adjacency(w),own=new Set(mine);
 // Conquered subjects drift too, if far more slowly: servants, traders, soldiers' wives and hostages carry their tongue,
 // looks and faith to the capital. And any newly joined land spills over a little into the districts of the realm next to it.
 const colonial=new Set([...coloniesOf(s,rt).values()].flat());
 if(!shut)for(const i of mine){if(i===cap||P[i].population<50)continue;const sub=subjectOf(w,g,i)||colonial.has(i)&&g.citizenSince?.[i]===undefined,cit=g.citizenSince?.[i]!==undefined;
  // every held place trades people with the capital each month, steadily. The rulers' people (officials, settlers, garrison
  // families, merchants, drawn from the whole home realm, not only the capital town) arrive at 0.19% of the place's size a
  // month while its people are not citizens: about a fifth of a colony after ten years. Citizens and land long joined
  // take 0.12% a month; new citizens move fastest of all, both ways (0.28% in, 0.15% out). The place's own people reach
  // the capital more slowly. A mixed place sends its whole mix.
  /* fractions carry over month to month, so even a small colony gets a settler every few months */const C=(g.flowCarry??={}),move=(x:number,y:number,n:number,body:number)=>{if(n<.05)return;mixIn(w,g,x,y,n,true);const k=x+'>'+y,due=Math.min(n,body)+(C[k]||0),m=Math.floor(due);C[k]=due-m;if(m&&P[x].population>m+50){P[x].population-=m;P[y].population+=m;L.moveOut[x]+=m;L.moveIn[y]+=m;}};
  move(i,cap,Math.min(P[i].population*(sub?.0007:cit?.0015:.0008),P[cap].population*.0012),P[cap].population*.0006);
  move(cap,i,P[i].population*(sub?.0019:cit?.0028:.0012),P[cap].population*.0005);
  for(const j of adj[i]){if(!own.has(j)||j===cap||subjectOf(w,g,j))continue;const n=Math.min(Math.floor(P[i].population*.0003),Math.floor(P[j].population*.0005));if(n<1)continue;mixIn(w,g,i,j,n);P[i].population-=n;P[j].population+=n;L.moveOut[i]+=n;L.moveIn[j]+=n;}}
 if(!g.citizenSince)return;
 for(const i of mine){const at=g.citizenSince[i];if(at===undefined)continue;if(day-at>YEAR*60){delete g.citizenSince[i];continue;}if(shut||i===cap)continue;
  // to the capital and the largest towns, in proportion to their size
  const to=[cap,...mine.filter(k=>k!==i&&k!==cap&&!subjectOf(w,g,k)&&!g.citizenSince[k]).sort((a,b)=>P[b].population-P[a].population).slice(0,2)];
  for(const j of to){const n=Math.min(Math.floor(P[i].population*.0009),Math.floor(P[j].population*.0012));if(n<1||P[i].population<200)continue;mixIn(w,g,i,j,n);P[i].population-=n;P[j].population+=n;L.moveOut[i]+=n;L.moveIn[j]+=n;}}}
function askMixing(s:any,rt:string,i:number){const w=s.world,name=w.provinces[i].name;ask(s,'mixing',`New citizens keep arriving in ${name}. Its older residents complain about strange languages, customs and gods in their streets. Tension there is ${Math.round(strainOfMixing(s.sim.game,i))} out of 100.`,[
  {key:'settle',label:'Spend coin to settle them well',detail:`Costs ${fmt(w.provinces[i].population*.12)} coin. Tension falls by half, and people keep coming.`},
  {key:'shut',label:'Close the gates for ten years',detail:'Nobody new arrives, so the tension fades. Every newly made citizen feels cheated: -8 stability in their homelands.'},
  {key:'leave',label:'Let them sort it out',detail:'The town grows and pays more tax, but it stays restless for as long as people keep coming.'}],{unit:i});}
export function grantView(s:any,rt:string,i:number){const w=s.world,g=s.sim.game,day=s.sim.day,x=subjectOf(w,g,i)!,bond=bondOf(w,g,i,day),ready=bond.bond>=READY,core=realm(w,rt).filter((k:number)=>!subjectOf(w,g,k)).length;return {wish:wishText(wishOf(s,rt,[i])),bond:bond.bond,ready,years:(day-x.since)/YEAR,resent:resentment(day,x),
  anger:Math.round((1-bond.kin)*8*Math.min(1,3/Math.max(1,core)+.35))};}
export function grant(s:any,rt:string,i:number){const w=s.world,g=s.sim.game;if(!subjectOf(w,g,i))throw Error('They are citizens already.');resetStanding(g,i);const v=grantView(s,rt,i),S=sways(w,g),name=w.provinces[i].name;delete g.subject[i];(g.citizenSince??={})[i]=s.sim.day;const l=s.sim.leaders[w.provinces[i].id];if(l&&!isDecree(g,rt))delete l.placed;
 for(const k of realm(w,rt))if(k!==i&&!subjectOf(w,g,k))shift(g,k,-(v.anger));
 if(v.ready){shift(g,i,(14));(g.thanks??={})[i]=s.sim.day;return `${name} received citizenship, and its people are proud of it.`;}
 shift(g,i,(5));for(const v2 of governors(w,g,rt))if(v2.provs.includes(i))for(const k of v2.provs)S[k]=clamp(S[k]+15,0,99);(g.early??={})[i]=s.sim.day;return `${name} received citizenship, but its people do not feel part of your country. They will use their new rights against you.`;}
export function strip(s:any,rt:string,i:number){const w=s.world,g=s.sim.game;if(!isDecree(g,rt))throw Error('Only a dictator can take citizenship away.');if(subjectOf(w,g,i)||i===capitalOf(w,g,rt))throw Error('You cannot do that here.');conquered(s,[i],rt);shift(g,i,-(18));for(const k of realm(w,rt))if(k!==i)shift(g,k,-(2));return `${w.provinces[i].name} lost its citizenship.`;}
function askRights(s:any,rt:string,i:number){const w=s.world,v=grantView(s,rt,i),name=w.provinces[i].name,wi=wishOf(s,rt,[i]),out=wi.want==='free';ask(s,'rights',(out?`The people of ${name} have lived under you for ${Math.floor(v.years)} years without rights. They demand independence, or at the least citizenship.`:`The people of ${name} have been your subjects for ${Math.floor(v.years)} years and ask for citizenship. ${v.ready?'They have come to feel part of your country.':'Few of them feel part of your country yet.'}`)+' '+wishText(wi),[
  {key:'grant',label:'Make them citizens',detail:`${v.ready?'They grow much calmer':'They grow a little calmer, but use their rights to organise against you'}. They give full numbers of soldiers and choose their own leader. You lose the extra fifth of their taxes${v.anger?`, and your old citizens resent it (-${v.anger} stability)`:''}. Many will move to your great towns, which grow, change, and grow tense.`},
  ...(out?[{key:'free',label:'Let them go',detail:`${name} becomes independent, and a grateful friend. You lose its land and taxes, and your other subjects take heart (-4 stability among them).`}]:[]),
  {key:'birth',label:'Citizens by birth',detail:`Their children will be born citizens; they themselves stay subjects. It calms them somewhat (+5 stability there) and quiets their demand. The town's subjects fade over a generation.`},
  {key:'time',label:'Citizens in ten years',detail:`Everyone here becomes a citizen over about ten years, once they pass a citizenship test. Studying for it, they come to feel part of your country sooner (+3 stability there now).`},
  {key:'serve',label:'Earn it by serving',detail:`Citizenship by draft: those of ${name} who serve in your armies become citizens, with their families. Subjects everywhere give nearly full numbers of soldiers. Puts off their demand for five years (+2 stability there).`},
  {key:'promise',label:'Promise it for later',detail:'Buys five quiet years (+4 stability there). If you still have not granted it by then, they are angrier than before (-12).'},
  {key:'refuse',label:'Refuse',detail:`You keep the taxes and the right to choose their leader. They lose ${out?12:6} stability, and their anger keeps growing. Soldiers stationed there keep it down.`}],{unit:i,out});}
// ---- The people who hold the offices
export const isDecree=(g:any,rt:string)=>!!g.decree?.[rt];
// 0 honest to 10 rotten. A fixed part of who someone is.
export const corruption=(q:any)=>q?Math.round(clamp((q.id*7919%11)*.55+(q.tr.includes(0)?2:0)+(q.tr.includes(3)?1.5:0)-(q.tr.includes(2)?2:0)-(q.tr.includes(1)?1:0)-(q.tr.includes(5)?1:0)+(q.cx||0),0,10)):0;
// How much a leader is one of the people they rule: shared customs, language, ethnicity and faith, and years in one realm.
export function fitOf(w:any,g:any,q:any,i:number,day:number){const home=q.home??q.p;if(home===i)return 1;const y=Math.min(bondOf(w,g,home,day).years,bondOf(w,g,i,day).years);return clamp(kinship(w,g,home,i)*.75+.25*(1-Math.exp(-y/60)),0,1);}
const boss=(w:any,sim:any,i:number)=>{const l=sim.leaders[w.provinces[i].id];return l?{q:sim.people[l.id-1],placed:!!l.placed}:null;};
export function removable(s:any,rt:string,i:number){return (isDecree(s.sim.game,rt)||!!subjectOf(s.world,s.sim.game,i)||[...coloniesOf(s,rt).values()].some((l:any)=>l.includes(i)))&&i!==capitalOf(s.world,s.sim.game,rt)&&realm(s.world,rt).includes(i);}
export function appointees(s:any,rt:string,i:number){const w=s.world,sim=s.sim,g=sim.game,mine=new Set(realm(w,rt)),busy=new Set<number>([...(Object.values(sim.leaders) as any[]).filter(Boolean).map(l=>l.id),...Object.values(g.officers||{}).map((x:any)=>x?.id)]);
 const all=sim.people.filter((q:any)=>q.d===null&&!q.x&&mine.has(q.p)&&!busy.has(q.id)&&age(sim,q)>=25&&age(sim,q)<=68).map((q:any)=>({q,fit:fitOf(w,g,q,i,sim.day),corrupt:corruption(q),loyal:q.tr.includes(2),skill:q.sk[1]}));
 // a choice worth making: the best administrators, the most loyal, and people of the place itself
 const score=(f:(x:any)=>number,k:number)=>all.slice().sort((a:any,b:any)=>f(b)-f(a)||a.q.id-b.q.id).slice(0,k);return [...new Set([...score(x=>x.skill-x.corrupt*.4,3),...score(x=>(x.loyal?10:0)-x.corrupt+x.skill*.3,3),...score(x=>x.fit*10+x.skill*.3,3)])];}
export function place(s:any,rt:string,i:number,id:number){const w=s.world,sim=s.sim,g=sim.game;if(!removable(s,rt,i))throw Error('Citizens choose their own leader. You may replace leaders only in conquered land, in colonies, or as a dictator.');
 const c=appointees(s,rt,i).find(x=>x.q.id===id);if(!c)throw Error('That person cannot take the post.');const old=boss(w,sim,i),q=c.q,v=governors(w,g,rt).find(v=>v.seat===i),provs=v&&!v.crown?v.provs:[i],S=sways(w,g);
 q.home??=q.p;q.p=i;sim.leaders[w.provinces[i].id]={id:q.id,since:sim.day,placed:true};for(const k of provs){shift(g,k,-(3+9*(1-c.fit)));S[k]*=.25;}
 const t=`${q.n} ${q.f} was put in charge of ${v&&!v.crown?v.name:w.provinces[i].name} ${isDecree(g,rt)?'by decree':'by the ruler'}${old?.q?`; ${old.q.n} ${old.q.f} was removed`:''}.`;addEvent(sim,sim.day,'election',i,[q.id],t);return t+(c.fit<.5?' The people there see a stranger.':'');}
export function setDecree(s:any,rt:string,on:boolean){const w=s.world,sim=s.sim,g=sim.game,at=(g.decreeAt??={})[rt];if(isDecree(g,rt)===on)throw Error('Nothing would change.');if(at!==undefined&&sim.day-at<YEAR*5)throw Error('You changed this less than five years ago.');
 g.decreeAt[rt]=sim.day;const mine=realm(w,rt);(g.control??={})[rt]=on?10:7;if(on){(g.decree??={})[rt]=lead(s,capitalOf(w,g,rt))?.id||1;for(const i of mine)shift(g,i,-(8));return 'You now rule by decree. Every governor and mayor serves at your pleasure.';}
 delete g.decree[rt];for(const i of mine){shift(g,i,(5));const l=sim.leaders[w.provinces[i].id];if(l&&!subjectOf(w,g,i))delete l.placed;}return 'You gave up rule by decree. Towns choose their own leaders again.';}
// What each district brings in, and how content it is, because of how it is governed. Same rule for every realm.
export function officeEffects(w:any,g:any,_sim?:any){const S=sways(w,g),sim=_sim,memo=new Map<string,{over:number;depth:number;grip:Grip}>(),anger=new Array(w.provinces.length).fill(0),theft=new Array(w.provinces.length).fill(1);
 if(sim){const put=(at:number,provs:number[],weight:number)=>{const b=boss(w,sim,at);if(!b?.q)return;const c=corruption(b.q),a=(b.placed?(1-fitOf(w,g,b.q,at,sim.day))*14:0)+Math.max(0,c-4)*.6;for(const i of provs){anger[i]=Math.max(anger[i],a);theft[i]*=1-.008*c*weight;}};
  for(let i=0;i<w.provinces.length;i++)put(i,[i],1);for(const rt of new Set<string>(w.provinces.map((_:any,i:number)=>sovereign(w,i))))for(const v of governors(w,g,rt))if(!v.crown){put(v.seat,v.provs,1);const b=boss(w,sim,v.seat);if(b?.q){const short=1-.002*Math.max(0,50-loyaltyOf(g,b.q));for(const i of v.provs)theft[i]*=short;}}} // a disloyal governor hands over less
 // a ruler who is a stranger in their own capital
 const odd=new Map<string,any>(),strangers=(i:number)=>{if(!sim)return 0;const rt=sovereign(w,i);if(!odd.has(rt))odd.set(rt,minority({world:w,sim},rt));const m=odd.get(rt);return m?i===m.cap?m.here:m.wide:0;};
 return w.provinces.map((p:any,i:number)=>{const key=w.nodes[p.id].parent;let m=memo.get(key);if(!m){m={over:overload(w,g,i),depth:depthOf(w,i),grip:gripOf(g,sovereign(w,i))};memo.set(key,m);}
  const held=m.depth?.25*Math.max(0,S[i]-40)/60:0;return {strain:m.over*.12,coin:farness(w,g,i,m.depth).coin*GRIP[m.grip].coin*(1-LEVEL_CUT*m.depth)*(1-Math.min(.45,m.over*.02))*(1-held)*theft[i]*(1+(SUBJECT_COIN-1)*(1-citShare(w,g,i)))/* subjects pay a fifth more, in proportion to how many live there */,calm:-farness(w,g,i,m.depth).calm-strangers(i)-anger[i]-(sim&&citShare(w,g,i)<.999?(5+resentment(sim.day,subjectOf(w,g,i)||{since:sim.day}))*(1-citShare(w,g,i))*subjectHope(w,g,i)*(1-.6*garrison(w,g,i)):sim&&g.war?.armies?.length&&i!==capitalOf(w,g,sovereign(w,i))&&!g.war.wars.some((x:any)=>x.open)?3*garrison(w,g,i):0)-Math.min(12,strainOfMixing(g,i)*.14)+(sim&&g.thanks?.[i]!==undefined&&sim.day-g.thanks[i]<YEAR*20?4:0)-(isDecree(g,sovereign(w,i))?5:0)+GRIP[m.grip].calm+(m.depth&&S[i]<40?2:0)};});}
const lead=(s:any,i:number)=>{const l=s.sim.leaders[s.world.provinces[i].id];return l?s.sim.people[l.id-1]:null;};
const purse=(s:any,rt:string)=>realm(s.world,rt).reduce((t:number,i:number)=>t+Math.max(0,s.sim.game.treasury[i]),0);
function spend(s:any,rt:string,cost:number){const g=s.sim.game,cap=capitalOf(s.world,g,rt);let due=cost;for(const i of [cap,...realm(s.world,rt).filter((q:number)=>q!==cap)]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}}
export const divideCost=(w:any,rt:string)=>Math.round(realm(w,rt).reduce((t:number,i:number)=>t+w.provinces[i].population,0)*.04);
export const levelsAdvised=(w:any,rt:string)=>levelsFor(realm(w,rt).length);
export function divide(s:any,rt:string,levels:number){const w=s.world,g=s.sim.game,n=realm(w,rt).length;if(levels>0&&n<4)throw Error('A country needs at least four towns before it can be divided.');if(levels>mostLevels(n))throw Error(`Your country is too small for that many levels. With ${n} towns it can have ${mostLevels(n)+2}.`);if(levels===0&&!levelsNow(w,rt))throw Error('Your country has no divisions.');
 const cost=levels?divideCost(w,rt):0;if(purse(s,rt)<cost)throw Error(`New offices cost ${cost.toLocaleString()} coin and your country does not have it.`);
 s.world=command(w,{type:'organise',ids:[rt],levels});if(cost)spend(s,rt,cost);const S=sways(s.world,g);for(const i of realm(s.world,rt)){shift(g,i,-(3));S[i]*=levels?.7:.3;}
 return levels?`New offices were set up for ${cost.toLocaleString()} coin.`:'The governors were dismissed. Every town now answers to you.';}
export function setGrip(s:any,rt:string,grip:Grip,forced=false){const g=s.sim.game,now=gripOf(g,rt),day=s.sim.day;if(!GRIP[grip])throw Error('Unknown way of ruling.');if(now===grip)throw Error('You already rule that way.');
 const at=(g.gripAt??={})[rt];if(!forced&&at!==undefined&&day-at<YEAR*2)throw Error('You changed this less than two years ago. People need time to get used to it.');
 (g.grip??={})[rt]=grip;g.gripAt[rt]=day;(g.control??={})[rt]=grip==='tight'?7:grip==='loose'?2:5;/* the ten-notch scale (control.ts) follows */if(grip==='tight'){const S=sways(s.world,g);for(const i of realm(s.world,rt)){shift(g,i,-(4));if(S[i]>50)S[i]=clamp(S[i]+5,0,99);}}return `From now on: ${GRIP[grip].label.toLowerCase()}.`;}
const fmt=(n:number)=>Math.round(n).toLocaleString();
function ask(s:any,kind:string,text:string,options:any[],extra:any){const g=s.sim.game,cap=g.player.prov;g.decisions.push({id:g.nextDecision++,kind,prov:cap,day:s.sim.day,deadline:s.sim.day+MONTH*3,text,options,status:'open',...extra});}
function askDesk(s:any,rt:string){const w=s.world,g=s.sim.game,n=children(w,rt).length,desk=GRIP[gripOf(g,rt)].desk,want=levelsAdvised(w,rt),worst=Math.max(...realm(w,rt).map((i:number)=>overload(w,g,i))),o:any[]=[];
 const levels=Math.max(1,want,Math.min(mostLevels(realm(w,rt).length),levelsNow(w,rt)));
 o.push({key:'divide',label:`Set up offices: ${levelsLabel(levels).toLowerCase()} (${fmt(divideCost(w,rt))} coin)`,detail:`The backlog ends. Officials keep ${Math.round(levels*LEVEL_CUT*100)}% of what they collect, and governors will gather power of their own.`});
 if(gripOf(g,rt)!=='loose')o.push({key:'loose',label:'Let the towns run themselves',detail:GRIP.loose.text+' You can then handle eight people directly.'});
 o.push({key:'leave',label:'Keep ruling them yourself',detail:`Nobody else gains power, but you lose about ${Math.round(Math.min(45,worst*2))}% of the coin in the worst places and unrest grows there every month.`});
 ask(s,'desk',n>desk?`${n} people now answer directly to you, and you can deal with ${desk}. Letters go unread and taxes uncollected.`:'Some of your governors have more people under them than they can deal with. Letters go unread and taxes uncollected.',o,{levels});}
export const recallOdds=(s:any,rt:string)=>isDecree(s.sim.game,rt)?1:Math.min(1,.35+(lead(s,capitalOf(s.world,s.sim.game,rt))?.sk?.[3]??5)*.05);
function askGovernor(s:any,rt:string,v:any){const l=lead(s,v.seat),who=l?`${l.n} ${l.f}`:'The governor';
 const o:any[]=[{key:'recall',label:'Recall the governor',detail:`${Math.round(recallOdds(s,rt)*100)}% chance, from your ruler's cunning. If it works their power is broken. If it fails it grows.`}];
 if(v.provs.length>=4)o.push({key:'cut',label:`Cut ${v.name} in two`,detail:'Halves their power. One more person answers to you, and the land there is upset (-6 stability).'});
 if(gripOf(s.sim.game,rt)!=='tight')o.push({key:'tight',label:'Take more control everywhere',detail:GRIP.tight.text});
 o.push({key:'abolish',label:'Abolish the office',detail:`Their power ends. Everyone who answered to them now answers to you, and the land there is upset (-8 stability).`});
 o.push({key:'leave',label:'Leave them be',detail:'They keep back more and more of the taxes. At 100 they take their whole land out of your country.'});
 ask(s,'governor',`${who} of ${v.name} acts like a ruler. Their power is ${Math.round(v.sway)} out of 100, they hold ${v.provs.length} towns, and they keep back part of the taxes.`,o,{unit:v.id});}
export function resolveOffice(s:any,d:any,key:string){const w=s.world,g=s.sim.game,rt=playerRoot(w,g)!;if(d.kind==='mixing'){const i=d.unit,cost=Math.round(w.provinces[i].population*.12);if(key==='settle'){if(purse(s,rt)<cost)return 'Your country did not have the coin, and nothing was done.';spend(s,rt,cost);if(g.mixing?.[i])g.mixing[i]*=.5;return `New homes and markets were built in ${w.provinces[i].name}, and tempers cooled.`;}if(key==='shut'){(g.gates??={})[rt]=s.sim.day+YEAR*10;for(const k of realm(w,rt))if(g.citizenSince?.[k]!==undefined)shift(g,k,-(8));return 'The gates are closed to newcomers for ten years.';}return `${w.provinces[i].name} was left to sort it out.`;}
 if(d.kind==='rights'){const i=d.unit,x=subjectOf(w,g,i);if(!x)return 'They are no longer your subjects.';if(key==='grant')return grant(s,rt,i);if(key==='free'){const old=capitalOf(w,g,rt),name=w.provinces[i].name;s.world=command(w,{type:'split',id:w.provinces[i].id,name:name+' Assembly',tidy:true});const nr=sovereign(s.world,i);g.capital[nr]=i;setCalm(g,i,Math.max(60,g.stab[i]));addOpinion(g,nr,rt,50);for(const k of realm(s.world,rt))if(subjectOf(s.world,g,k))shift(g,k,-(4));addEvent(s.sim,s.sim.day,'secession',i,[],`${w.provinces[old].name} let ${name} go free.`);return `${name} is independent, and remembers who let it go.`;}if(key==='birth'||key==='time'){x.path=key;if(g.citTown)delete g.citTown[i];shift(g,i,((key==='birth'?5:3)));return key==='birth'?`The children of ${w.provinces[i].name} will be born citizens.`:`The people of ${w.provinces[i].name} will become citizens over ten years.`;}if(key==='serve'){setCitDraft(s,rt,true);x.asked=s.sim.day;shift(g,i,(2));return `${w.provinces[i].name} may earn citizenship by serving in your armies.`;}if(key==='promise'){x.promised=s.sim.day;shift(g,i,(4));return `You promised citizenship to ${w.provinces[i].name} within five years.`;}shift(g,i,-((d.out?12:6)));return `${w.provinces[i].name} was refused citizenship.`;}
 if(key==='leave')return d.kind==='desk'?'You kept the work in your own hands.':'The governor was left alone.';
 try{if(key==='divide')return divide(s,rt,d.levels);if(key==='loose'||key==='tight')return setGrip(s,rt,key,true);}catch(e:any){return e.message;}
 const v=governors(w,g,rt).find(q=>q.id===d.unit);if(!v)return 'That office no longer exists.';const S=sways(w,g),hurt=(n:number)=>{for(const i of v.provs)shift(g,i,-(n));};
 if(key==='recall'){const ok=rng(w.settings.seed+'/governor/'+d.id)()<recallOdds(s,rt);for(const i of v.provs)S[i]=ok?15:clamp(S[i]+15,0,99);if(!ok)return `${v.name} refused to give up its governor, who is stronger for it.`;{const old=lead(s,v.seat),home=old?.p;if(old)old.p=-1;elect(w,s.sim,v.seat,false,'after the governor was recalled');if(old)old.p=home;}return `The governor of ${v.name} was recalled and a new one took office.`;}
 if(key==='abolish'){s.world=command(w,{type:'dissolve',id:v.id});for(const i of v.provs)S[i]=0;hurt(8);return `${v.name} was abolished.`;}
 if(key==='cut'){s.world=command(w,{type:'halve',id:v.id});for(const i of v.provs)S[i]*=.5;hurt(6);return `${v.name} was cut in two.`;}
 return 'Nothing changed.';}
// A governor who has gathered everything takes the whole division out, offices and all.
function breakaway(s:any,rt:string,v:any){const w=s.world,sim=s.sim,g=sim.game,b=boss(w,sim,v.seat),who=b?.q?`${b.q.n} ${b.q.f}, governor of ${v.name},`:`The governor of ${v.name}`,old=realmName(w,g,rt),mine=!!g.player&&!g.player.over&&rt===playerRoot(w,g);
 s.world=command(w,{type:'split',id:v.id});const nr=sovereign(s.world,v.seat);g.capital[nr]=v.seat;(g.crackAt??={})[rt]=sim.day;const S=sways(s.world,g);for(const i of v.provs){S[i]=0;setCalm(g,i,Math.max(55,g.stab[i]));g.low[i]=0;}
 ensureWar(g);try{declareWar(s,rt,nr,'the breaking away of '+v.name);}catch{}addOpinion(g,nr,rt,-60);
 const text=`${who} broke with ${old} and took ${v.provs.length} towns out of the country.`;addEvent(sim,sim.day,'secession',v.seat,b?.q?[b.q.id]:[],text);if(mine)notify(g,sim,'secession',v.seat,text);}
export function officesMonth(s:any){const sim=s.sim,g=sim.game;sways(s.world,g);const live=g.player&&!g.player.over,pr=live?playerRoot(s.world,g):null,late=lateAge(sim.day);
 for(const rt of (sim.day%YEAR===0&&citPrune(s),new Set<string>(s.world.provinces.map((_:any,i:number)=>sovereign(s.world,i))))){const w=s.world,S=sways(w,g),mine=realm(w,rt);if(sim.day%YEAR===0)citizensYear(s,rt,sim.day);if(mine.length<2){S[mine[0]]=0;continue;}
  mingle(s,rt,mine);const gov=governors(w,g,rt),grip=gripOf(g,rt),inside=new Set(gov.flatMap(v=>v.crown?[]:v.provs)),ruler=lead(s,capitalOf(w,g,rt));for(const i of mine)if(!inside.has(i))S[i]=Math.max(0,S[i]-1);
  let top:any=null;for(const v of gov){if(v.crown)continue;const bond=v.provs.reduce((t:number,i:number)=>t+bondOf(w,g,i,sim.day).bond,0)/v.provs.length,d=GRIP[grip].sway+v.provs.length/mine.length*.6-bond*.15-((ruler?.sk?.[1]??5)-5)*.02+(()=>{const b=boss(w,sim,v.seat);if(!b?.q)return 0;return (b.q.tr.includes(0)?.12:0)-(b.q.tr.includes(2)?.14:0)-(loyaltyOf(g,b.q)-50)*.004+(corruption(b.q)-3)*.015-(b.placed?.15+.45*(1-fitOf(w,g,b.q,v.seat,sim.day)):0);})()-(isDecree(g,rt)?.1:0);for(const i of v.provs)S[i]=clamp(S[i]+d,0,100);v.sway=clamp(v.sway+d,0,100);if(!top||v.sway>top.sway)top=v;}
  // fear dies with the ruler who inspired it
  if(isDecree(g,rt)&&ruler&&g.decree[rt]!==ruler.id){g.decree[rt]=ruler.id;for(const i of mine){if(inside.has(i))S[i]=clamp(S[i]+12,0,99);shift(g,i,-(6));}if(rt===pr)notify(g,sim,'faction',capitalOf(w,g,rt),'The dictator everyone feared is dead. Governors are testing how strong the new ruler is.');}
  if(top&&top.sway>=99.5){if(sim.day-(g.crackAt?.[rt]??-1e9)<YEAR*20)for(const i of top.provs)S[i]=90;else{try{breakaway(s,rt,top);}catch{for(const i of top.provs)S[i]=80;}continue;}}
  // people given rights before they felt part of the realm gather around their own governor
  for(const i of mine)if(g.early?.[i]!==undefined){if(sim.day-g.early[i]>YEAR*15||subjectOf(w,g,i))delete g.early[i];else S[i]=inside.has(i)?clamp(S[i]+.25,0,100):S[i];}
  if(rt===pr){for(const i of mine){const x=subjectOf(w,g,i);if(x?.promised!==undefined&&sim.day-x.promised>=YEAR*5){delete x.promised;shift(g,i,-(12));notify(g,sim,'unrest',i,`You did not keep your promise of citizenship to ${w.provinces[i].name}. Its people are furious.`);}}
   const open=(k:string)=>g.decisions.some((d:any)=>d.status==='open'&&d.kind===k),A=g.officeAsk??={};
   if(!open('desk')&&mine.length>=4&&sim.day-(A.desk??-1e9)>=YEAR*3&&mine.some((i:number)=>overload(w,g,i)>0)){A.desk=sim.day;askDesk(s,rt);}
   if(!open('mixing')&&sim.day-(A.mixing??-1e9)>=YEAR*6){const j=mine.filter((i:number)=>strainOfMixing(g,i)>=35).sort((a:number,b:number)=>g.mixing[b]-g.mixing[a])[0];if(j!==undefined){A.mixing=sim.day;askMixing(s,rt,j);}}
   if(!g.decisions.some((d:any)=>d.status==='open'&&d.evId==='newSubjects')&&sim.day-(A.newsub??-1e9)>=YEAR*3){const j=mine.find((i:number)=>townLaw(w,g,i)==='grant'&&!subjectOf(w,g,i)&&citShare(w,g,i)<.95&&w.provinces[i].population*(1-citShare(w,g,i))>=50);
    if(j!==undefined){A.newsub=sim.day;const n=Math.round(w.provinces[j].population*(1-citShare(w,g,j))),nm=w.provinces[j].name; /* subjects among citizens: moved there, or immigrants from other countries */
     g.decisions.push({id:g.nextDecision++,kind:'event',cat:'Rights',evId:'newSubjects',prov:j,place:j,day:sim.day,deadline:sim.day+60,status:'open',text:`About ${n.toLocaleString()} people in ${nm} are not citizens: subjects who moved there and immigrants from other countries. They ask for citizenship.`,
      options:[{key:'grant',label:'Grant it',detail:`Everyone in ${nm} becomes a citizen. They pay less and vote.`,fx:{act:'citgrant',stab:4},tone:'kind'},{key:'refuse',label:'Refuse',detail:'They stay subjects and resent it.',fx:{stab:-5},tone:'harsh'}]});}}
   if(!open('rights')&&sim.day-(A.rights??-1e9)>=YEAR*2) /* conquered districts and colonies always need a grant, whatever the law */{const L=mine.filter((i:number)=>{const x=subjectOf(w,g,i);return x&&!x.path&&citShare(w,g,i)<.95&&x.promised===undefined&&sim.day-x.since>=YEAR*5&&sim.day-(x.asked??-1e9)>=YEAR*5&&wishOf(s,rt,[i]).want!=='stay';}) /* a people content as they are does not ask */.sort((a:number,b:number)=>subjectOf(w,g,a).since-subjectOf(w,g,b).since);if(L.length){A.rights=sim.day;subjectOf(w,g,L[0]).asked=sim.day;askRights(s,rt,L[0]);}}
   if(top&&top.sway>=60&&!open('governor')&&sim.day-(A.governor??-1e9)>=YEAR*2){A.governor=sim.day;askGovernor(s,rt,top);}
   if(top&&top.sway>=85&&sim.day-(A.warned??-1e9)>=YEAR){A.warned=sim.day;notify(g,sim,'faction',top.seat,`${top.name} is close to leaving your country. Its governor's power is ${Math.round(top.sway)} out of 100.`);}
   continue;}
  // other rulers face the same choices once a year; their citizenship law follows the ruler's nature
  if(sim.day%YEAR!==0)continue;if(citLaw(g,rt)==='grant')for(const i of mine)if(!subjectOf(w,g,i)&&citShare(w,g,i)<.95&&((sim.day/YEAR+i)%7)/7<((ruler?.tr?.includes(9)||ruler?.tr?.includes(1))?.5:.15))resetStanding(g,i); /* a kind ruler grants it sooner */aiCitLaw(s,rt,ruler); /* each law has its season: grant for coin and calm citizens, birth for restless subjects, time to fill an empty land */
  {const atw=openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===rt||x.b===rt)),subs=mine.reduce((t:number,i:number)=>t+w.provinces[i].population*(1-citShare(w,g,i)),0)/Math.max(1,mine.reduce((t:number,i:number)=>t+w.provinces[i].population,0));const want=atw&&subs>.1&&!!(ruler?.tr?.includes(0)||ruler?.tr?.includes(7)||ruler?.tr?.includes(6));if(want!==citDraft(g,rt))setCitDraft(s,rt,want);} /* citizenship by draft while at war, for a bold or ambitious ruler with many subjects */for(const i of mine){const x=subjectOf(w,g,i);if(x&&(i===capitalOf(w,g,rt)||bondOf(w,g,i,sim.day).bond>=READY||g.stab[i]<35&&sim.day-x.since>YEAR*15||sim.day-x.since>YEAR*6&&wishOf(s,rt,[i]).want==='citizens'))grant(s,rt,i);}const calm=mine.reduce((t:number,i:number)=>t+g.stab[i],0)/mine.length;
  if(mine.length>=7&&mine.some((i:number)=>overload(w,g,i)>0)&&levelsNow(w,rt)<=levelsAdvised(w,rt)&&sim.day-((g.officeAt??={})[rt]??-1e9)>=YEAR*3)try{divide(s,rt,Math.max(1,levelsAdvised(w,rt)));g.officeAt[rt]=sim.day;}catch{}
  if(top&&top.sway>=60&&ruler?.tr.includes(3)&&!isDecree(g,rt))try{setDecree(s,rt,true);}catch{}
  if(top&&top.sway>=60&&removable(s,rt,top.seat)){const c=appointees(s,rt,top.seat).sort((a:any,b:any)=>(b.loyal?2:0)+b.fit*3-(a.loyal?2:0)-a.fit*3)[0];if(c)try{place(s,rt,top.seat,c.q.id);continue;}catch{}}
  const want:Grip=top&&top.sway>=(grip==='tight'?25:60-20*late)?'tight':calm<42?'loose':calm>58||grip==='tight'?'shared':grip;if(want!==grip)try{setGrip(s,rt,want);}catch{}}}
export function leaderView(s:any,i:number){const b=boss(s.world,s.sim,i);return b?.q?{id:b.q.id,thinks:loyaltyWhy(s,b.q),who:`${b.q.n} ${b.q.f}`,placed:b.placed,corrupt:corruption(b.q),fit:b.placed?fitOf(s.world,s.sim.game,b.q,i,s.sim.day):1,traits:[...new Set(b.q.tr.map((t:number)=>TRAITS[t]))].join(', ')}:{who:'Nobody',placed:false,corrupt:0,fit:1,traits:''};}
export function officeView(s:any){const w=s.world,g=s.sim.game,rt=playerRoot(w,g)!,mine=realm(w,rt),fx=officeEffects(w,g,s.sim),avg=(f:(i:number)=>number)=>mine.reduce((t:number,i:number)=>t+f(i),0)/mine.length;
 return {rt,subjects:mine.filter((i:number)=>subjectOf(w,g,i)).map((i:number)=>({i,guard:garrison(w,g,i),need:garrisonNeed(w,i),...grantView(s,rt,i)})),mixing:mine.filter((i:number)=>strainOfMixing(g,i)>=5).map((i:number)=>({i,tension:strainOfMixing(g,i)})),decree:isDecree(g,rt),n:mine.length,direct:children(w,rt).length,desk:GRIP[gripOf(g,rt)].desk,grip:gripOf(g,rt),levels:levelsNow(w,rt),advised:levelsAdvised(w,rt),most:mostLevels(mine.length),cost:divideCost(w,rt),coin:avg(i=>fx[i].coin),strain:avg(i=>fx[i].strain),governors:governors(w,g,rt).map(v=>{return {...v,...leaderView(s,v.seat)};})};}
// Of all who lead your towns and divisions, the few who need a look: too strong, too hostile, too corrupt. The worst first.
export type Watch={i:number;id:number;who:string;why:string[];bad:number};
export function toWatch(s:any,most=5):Watch[]{const w=s.world,g=s.sim.game,rt=playerRoot(w,g)!,cap=capitalOf(w,g,rt),me=s.sim.leaders[w.provinces[cap].id]?.id,by=new Map<number,Watch>();
 const add=(i:number,x:any,why:string,bad:number)=>{if(!x.id||x.id===me)return;const o=by.get(x.id)||{i,id:x.id,who:x.who,why:[],bad:0};o.why.push(why);o.bad+=bad;by.set(x.id,o);};
 for(const v of governors(w,g,rt))if(!v.crown&&v.sway>=40)add(v.seat,leaderView(s,v.seat),v.sway>=80?`about to leave with ${v.provs.length} towns (power ${Math.round(v.sway)} of 100)`:`keeps back taxes (power ${Math.round(v.sway)} of 100)`,v.sway);
 for(const i of realm(w,rt)){if(i===cap)continue;const x:any=leaderView(s,i);if(!x.id||by.get(x.id)?.i!==undefined&&by.get(x.id)!.i!==i)continue;if(x.thinks&&x.thinks.v<30)add(i,x,`hostile to you (${Math.round(x.thinks.v)} of 100)`,60-x.thinks.v);if(x.corrupt>=7)add(i,x,`steals (corruption ${x.corrupt} of 10)`,x.corrupt*4);}
 return [...by.values()].sort((a,b)=>b.bad-a.bad||a.i-b.i).slice(0,most);}
// What a new notch of control would change, before the ruler commits to it. The figures are the ones the rules use.
export function controlPreview(s:any,rt:string,n:number):{t:string;good:boolean|null}[]{const w=s.world,g=s.sim.game,now=controlOf(g,rt),out:{t:string;good:boolean|null}[]=[],d=n-now;if(!d)return out;const a=GRIP[gripOf(g,rt)],b=GRIP[gripFor(n) as Grip],dec=isDecree(g,rt);
 const once=-(d>0?d*1.2:d*.5),stays=b.calm-a.calm-(n===10?5:0)+(dec?5:0),coin=Math.round((b.coin/a.coin-1)*100),sg=(x:number)=>(x>0?'+':'−')+Math.abs(Math.round(x*10)/10);
 if(coin)out.push({t:`${sg(coin)}% coin from every town`,good:coin>0});if(stays)out.push({t:`${sg(stays)} stability in every town for as long as you rule this way`,good:stays>0});out.push({t:`${sg(once)} stability in every town from the change itself`,good:once>0});
 if(d>0)out.push({t:`Every mayor and governor likes you less (−${d*2} loyalty)`,good:false});if(b.sway!==a.sway)out.push(b.sway<a.sway?{t:b.sway<0?'Governors lose power over time':'Governors gain power more slowly',good:true}:{t:b.sway>.2?'Governors gain power quickly':'Governors slowly gain power',good:false});
 if(b.desk!==a.desk)out.push({t:`You can handle ${b.desk} people directly instead of ${a.desk}`,good:b.desk>a.desk});
 if(mayorsTax(n)!==mayorsTax(now))out.push(mayorsTax(n)?{t:'Mayors set their own towns\' taxes and services',good:null}:{t:'You set taxes and services, and mayors only tweak them',good:null});
 if(n===10)out.push({t:'You name every governor and mayor',good:null});else if(dec)out.push({t:'You no longer name governors and mayors',good:null});
 const L=levelsNow(w,rt),r0=reachOf(now,L),r1=reachOf(n,L);if(L&&r0!==r1&&n<10&&now<10)out.push({t:r1>r0?'Your word reaches further down: '+(r1>=L?'to every division':'one level more'):'Your word reaches less far down: '+(r1?'not to the smaller divisions':'only the country as a whole'),good:null});return out;}
export function validateOffices(w:any,g:any){const e:string[]=[];if(g.sway&&(g.sway.length!==w.provinces.length||g.sway.some((x:number)=>!(x>=0&&x<=100))))e.push('governor power out of range');for(const k in g.grip||{})if(!GRIP[g.grip[k] as Grip])e.push('unknown grip '+g.grip[k]);return e;}
