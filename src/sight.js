import {shipment} from './commerce.js';
import {embassies} from './missions.js';
import {chartMarkets,mapQuotes} from './charts.js';
// What each court can see. One rule for everyone, player and AI alike:
//  - two provinces out from your own land you see clearly;
//  - up to four out you know what is there, but not what is happening (fog of war);
//  - beyond that you know nothing, unless a spy, an army or a protected court is there to see it for you;
//  - while your merchants trade with a court, they see the road there and two provinces around its capital;
//  - a court that trusts you may swap maps: you get what it sees, as it was on the day.
// A sea crossing counts as two provinces. Places the player has once seen are remembered as they were on that day.
// Judging a rival's strength needs a clear view of its capital or a spy inside; otherwise the guess can be a third off.
import {rng,clamp,hash,W} from './core.js';
import {adjacency} from './sim.js';
import {routes,isSea,seaPath} from './sea.js';
import {realm,sovereign,capitalOf,playerRoot,notify,realmName} from './game.js';
import {ensureWar,pathTo,legDays,atWar,neighboursOfRealm} from './war.js';
import {opinion,addOpinion} from './events.js';
import {warPower} from './rivals.js';
import {wardsOf} from './deals.js';
import {dealsOf,blocked} from './trade.js';
export const CLEAR=2,KNOWN=4;
const MONTH=30,YEAR=360,UPKEEP=6;
                                                                                                                    
export const ensureSpies=(g    )=>{g.nextSpy??=1;return (g.spies??=[])         ;};
// Distance from a set of provinces, up to `max`; 99 where it is further.
export function spread(w    ,from         ,max=KNOWN){const d=new Uint8Array(w.provinces.length).fill(99),ring           =Array.from({length:max+1},()=>[]),adj=routes(w);
 for(const i of from){d[i]=0;ring[0].push(i);}
 for(let k=0;k<=max;k++)for(const i of ring[k]){if(d[i]!==k)continue;for(const j of adj[i]){const n=k+(isSea(w,i,j)?2:1);if(n<=max&&n<d[j]){d[j]=n;ring[n].push(j);}}}return d;}
// The same distances as spread, from one place and only as far as max, touching only the places within reach.
export function near(w    ,from       ,max       ){const d=new Map               ([[from,0]]),ring           =Array.from({length:max+1},()=>[]),adj=routes(w);ring[0].push(from);
 for(let k=0;k<=max;k++)for(const i of ring[k]){if(d.get(i)!==k)continue;for(const j of adj[i]){const n=k+(isSea(w,i,j)?2:1);if(n<=max&&n<(d.get(j)??99)){d.set(j,n);ring[n].push(j);}}}return d;}
const far=new WeakMap                            ();
export function reachOf(w    ,rt       ){let m=far.get(w);if(!m)far.set(w,m=new Map());let d=m.get(rt);if(!d)m.set(rt,d=spread(w,realm(w,rt)));return d;}
export const spyIn=(s    ,a       ,b       )=>((s.sim.game.spies||[])         ).some(x=>x.owner===a&&!x.path.length&&sovereign(s.world,x.at)===b);
// Does a clear view of b's court exist for a?
export const insight=(s    ,a       ,b       )=>a===b||embassies(s,a).some((x    )=>x.host===b)||reachOf(s.world,a)[capitalOf(s.world,s.sim.game,b)]<=CLEAR||spyIn(s,a,b)||(s.sim.game.visits?.[b]||0)>s.sim.day&&!!s.sim.game.player&&playerRoot(s.world,s.sim.game)===a;
// Has a ever heard of b? Realms further than four provinces away are only known through spies.
export const knows=(s    ,a       ,b       )=>{if(a===b)return true;const w=s.world,d=reachOf(w,a);if(realm(w,b).some((i       )=>d[i]<=KNOWN)||spyIn(s,a,b))return true;const g=s.sim.game;if(realm(w,b).some((i       )=>g.knowledge?.[a]?.[i]?.o===b))return true;return !!g.player&&!g.player.over&&playerRoot(w,g)===a&&met(s,b);};
// The error in a's guess about b: steady for a year, up to 30% either way.
export const blur=(s    ,a       ,b       )=>insight(s,a,b)?1:.7+.6*hash(`${s.world.settings.seed}/${a}/${b}/${Math.floor(s.sim.day/YEAR)}`)/4294967296;
export const judged=(s    ,a       ,b       )=>warPower(s,b)*blur(s,a,b);
// ---- the player's map -----------------------------------------------------------------------------------------------
                                                                      
                                                                        
// Actor-specific charts are updated by simulation/actions, never by painting a map.
export function directSight(s    ,rt       )            {const w=s.world,g=s.sim.game,n=w.provinces.length,d=reachOf(w,rt),lv=Uint8Array.from(d,x=>x<=CLEAR?2:x<=KNOWN?1:0);
 // what one army, spy or caravan sees: only the few places around it are visited, not the whole map
 const eye=(at       ,ring       )=>{for(const [i,d] of near(w,at,ring+1))lv[i]=Math.max(lv[i],d<=ring?2:1);};
 for(const x of embassies(s,rt)){
  const cap=capitalOf(w,g,x.host);
  lv[cap]=2;lv[x.at]=2;
  for(const i of adjacency(w)[cap])if(sovereign(w,i)===x.host)lv[i]=Math.max(lv[i],1);
 }
 for(const a of g.war?.armies||[])if(a.owner===rt)eye(a.at,1);
 for(const x of g.spies||[])if(x.owner===rt)eye(x.at,x.path.length?0:1);
 for(const o of wardsOf(g,rt))for(const i of realm(w,o))lv[i]=2;
 for(const x of tradeSight(s,rt))eye(x.at,x.ring);
 return lv;
}
export const sharingMaps=(s    ,a       ,b       )=>!!s.sim.game.mapLinks?.some((l    )=>l.a===a&&l.b===b||l.a===b&&l.b===a)&&!atWar(s.sim.game,a,b);
export function sharedSight(s    ,rt       ){const lv=directSight(s,rt);for(const l of s.sim.game.mapLinks||[]){const other=l.a===rt?l.b:l.b===rt?l.a:null;if(!other||!sharingMaps(s,rt,other)||!realm(s.world,other).length)continue;const eye=directSight(s,other);for(let i=0;i<lv.length;i++)lv[i]=Math.max(lv[i],eye[i]);}return lv;}
export const memoryAt=(s    ,i       )       =>{const w=s.world,g=s.sim.game,o=sovereign(w,i);return {o,c:w.nodes[o].color,n:realmName(w,g,o),d:s.sim.day};};
export function recordKnowledge(s    ,only          ){const w=s.world,g=s.sim.game,K=g.knowledge??={},ids=only||[...new Set(w.provinces.map((_    ,i       )=>sovereign(w,i)))]            ;
 if(g.player&&g.seen&&!K[playerRoot(w,g) ])K[playerRoot(w,g) ]=Object.fromEntries(g.seen.map((q    ,i       )=>[i,q]).filter((x    )=>x[1]));
 for(const rt of ids){if(!realm(w,rt).length)continue;const chart=K[rt]??={},lv=sharedSight(s,rt);for(let i=0;i<lv.length;i++)if(lv[i]){chart[i]={...memoryAt(s,i),cost:chart[i]?.cost};if(g.fragments?.[i]&&g.player&&rt===playerRoot(w,g))delete g.fragments[i];}}
 g.mapLinks=(g.mapLinks||[]).filter((l    )=>realm(w,l.a).length&&realm(w,l.b).length&&!atWar(g,l.a,l.b));
}
export function playerSight(s    )            {const w=s.world,g=s.sim.game;if(w.settings.demo||g.player?.over||!g.player&&g.start===undefined)return null;
 const rt=g.player?playerRoot(w,g):null,lv=rt?sharedSight(s,rt):Uint8Array.from(spread(w,[g.start]),d=>d<=CLEAR?2:d<=KNOWN?1:0),stale=new Uint8Array(lv.length),seen                =new Array(lv.length).fill(null),chart=rt?g.knowledge?.[rt]:null;
 for(let i=0;i<lv.length;i++){const old=chart?.[i]||g.seen?.[i]||g.fragments?.[i];if(lv[i])seen[i]=memoryAt(s,i);else if(old){lv[i]=1;stale[i]=1;seen[i]=old;}}
 return {lv,stale,seen};
}
// Where a court's merchants are on the road: every province on the way to each partner they trade with, and the
// partner's capital, which they see two provinces around. Trade cut off by war or sanctions sees nothing.

// Worked out at most once a week for each court: trade roads change slowly, and planning every route every day was slow.
const seenTrade=new WeakMap                                           ();
export function tradeSight(s    ,rt       ){const tr=s.sim.game.trade,mine=(tr?.deals||[]).filter((d    )=>d.a===rt||d.b===rt),key=rt+'@'+Math.floor(s.sim.day/30)+'/'+mine.length+'/'+mine.filter((d    )=>d.end!==undefined&&d.end!==null).length;/* only this court's own deals matter: any deal anywhere used to throw every court's map away *//* a new or ended deal is seen at once */const mo=Math.floor(s.sim.day/30);let M=seenTrade.get(s.sim.game)       ;if(!M||M.month!==mo){M=new Map();M.month=mo;seenTrade.set(s.sim.game,M);}/* forgotten exactly at each month's turn, so a game loaded from a save sees what an unbroken one sees */const hit=M.get(key);if(hit)return hit;const r=tradeSight0(s,rt);M.set(key,r);return r;}
function tradeSight0(s    ,rt       ){const w=s.world,g=s.sim.game,out                          =[];
 for(const d of g.goods?.deals||[])if((d.from===rt||d.to===rt)&&d.delivered!==undefined&&s.sim.day-d.delivered<30){
  for(const i of shipment(s,d.from,d.to,1).path)out.push({at:i,ring:0});
 }
 for(const d of dealsOf(g,rt)){const o=d.a===rt?d.b:d.a;if(blocked(g,rt,o))continue;const cap=capitalOf(w,g,o),p=shipment(s,o,rt,1).path;if(!p.length)continue;
  for(const i of p)out.push({at:i,ring:0});out.push({at:cap,ring:2});}return out;}
// Swapping maps: they must trust you a little, not be at war with you, and not have swapped in the last three years.
export function mapRefusal(s    ,from       ,to       )            {const g=s.sim.game;if(from===to)return 'Choose another court.';if(atWar(g,from,to))return 'You are at war with them.';if(!knows(s,from,to))return 'Your two courts have never met.';
 const last=g.mapSwaps?.[[from,to].sort().join('|')];if(last!==undefined&&s.sim.day-last<YEAR*3)return `You swapped maps with them ${Math.max(1,Math.round((s.sim.day-last)/YEAR))} year${Math.round((s.sim.day-last)/YEAR)===1?'':'s'} ago; they will not again for three years.`;
 const op=opinion(g,to,from);if(op<0)return `They do not trust you enough to show you their maps (opinion ${Math.round(op)}, needs 0).`;return null;}
export function swapMaps(s    ,to       ){const w=s.world,g=s.sim.game,pr=playerRoot(w,g);if(!pr)throw Error('No campaign');const no=mapRefusal(s,pr,to);if(no)throw Error(no);
 const {out,incoming}=mapQuotes(s,pr,to),net=incoming.coin-out.coin;
 if(!incoming.coin&&!out.coin)throw Error("Neither court has new places to exchange.");
 if(net&&!pay(s,net>0?pr:to,Math.abs(net)))throw Error(net>0?'You cannot afford this exchange.':'They cannot afford this exchange.');
 if(net)g.treasury[capitalOf(w,g,net>0?to:pr)]+=Math.abs(net);
 recordKnowledge(s,[pr,to]);const A=g.knowledge[pr],B=g.knowledge[to],a=structuredClone(A),b=structuredClone(B);let fresh=0,returned=0;
 for(const [i,q] of Object.entries(b)                     ){if(!A[i]||q.d>A[i].d){if(!A[i])fresh++;A[i]={...q};}}
 for(const [i,q] of Object.entries(a)                     ){if(!B[i]||q.d>B[i].d){if(!B[i])returned++;B[i]={...q};}}
 (g.mapSwaps??={})[[pr,to].sort().join('|')]=s.sim.day;g.mapSwapN=(g.mapSwapN||0)+1;addOpinion(g,to,pr,3);
 const name=realmName(w,g,to),msg=`Maps swapped with ${name} (balance ${-net} coin): ${fresh} new places on your chart; ${returned} on theirs. Newer reports replace older ones. This is a snapshot, not live sight.`;notify(g,s.sim,'diplomacy',g.player.prov,msg);return msg;}
export function shareMaps(s    ,to       ,enable        ){const g=s.sim.game,pr=playerRoot(s.world,g);if(!pr)throw Error('No campaign');
 if(!enable){recordKnowledge(s,[pr,to]);g.mapLinks=(g.mapLinks||[]).filter((l    )=>!([l.a,l.b].includes(pr)&&[l.a,l.b].includes(to)));return 'Live map sharing ended. Your last reports remain on the chart.';}
 if(pr===to||!realm(s.world,to).length)throw Error('Choose another court.');if(atWar(g,pr,to))throw Error('You are at war.');if(!knows(s,pr,to)||opinion(g,to,pr)<20)throw Error('Live sharing needs a known court with opinion 20 or more.');
 if(!sharingMaps(s,pr,to))(g.mapLinks??=[]).push({a:pr,b:to,since:s.sim.day});recordKnowledge(s,[pr,to]);return 'Live map sharing agreed. Both courts see each other’s current reports until either ends it or war breaks out.';}
export const levelOf=(s    ,i       )=>{const v=playerSight(s);return v?v.lv[i]:2;};
export const met=(s    ,rt       )=>{const v=playerSight(s);return !v||realm(s.world,rt).some((i       )=>v.lv[i]>0&&!v.stale[i]||v.stale[i]&&v.seen[i] .o===rt);};
export function mustKnow(s    ,...list         ){for(const rt of list)if(!met(s,rt))throw Error('You have never met that court. Send diplomats or a spy to establish contact.');}
// ---- spies ----------------------------------------------------------------------------------------------------------
const nm=(s    ,rt       )=>realmName(s.world,s.sim.game,rt);
const wits=(s    ,rt       )=>{const id=s.sim.leaders[s.world.provinces[capitalOf(s.world,s.sim.game,rt)].id]?.id;return s.sim.people[(id??0)-1]?.sk?.[3]??4;};
export const spyLimit=(s    ,rt       )=>2+Math.floor(wits(s,rt)/3);
export const spiesOf=(g    ,rt       )=>ensureSpies(g).filter(x=>x.owner===rt&&!x.who); // a spymaster in the field is not one of the paid spies
const days=(w    ,a       ,b       )=>Math.max(1,Math.round(legDays(w,a,b)*.6));
const trip=(w    ,from       ,path         )=>{let t=0,p=from;for(const q of path){t+=days(w,p,q);p=q;}return t;};
export const purse=(s    ,rt       )=>realm(s.world,rt).reduce((t       ,i       )=>t+Math.max(0,s.sim.game.treasury[i]),0);
export function pay(s    ,rt       ,sum       ){const g=s.sim.game,w=s.world;if(purse(s,rt)<sum)return false;let due=sum;for(const i of [capitalOf(w,g,rt),...realm(w,rt)]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}return true;}
export function spyOffer(s    ,rt       ,to       ,from        ){const w=s.world,at=from??capitalOf(w,s.sim.game,rt),path=pathTo(w,at,to);if(!path)return null;return {path,days:trip(w,at,path),cost:from===undefined?40+path.length*6:0,upkeep:UPKEEP};}
export function sendSpy(s    ,rt       ,to       ){const g=s.sim.game,w=s.world,L=ensureSpies(g);if(!w.provinces[to])throw Error('No such place');if(sovereign(w,to)===rt)throw Error('That is your own land.');
 if(spiesOf(g,rt).length>=spyLimit(s,rt))throw Error(`Your ruler's intelligence allows ${spyLimit(s,rt)} spies. Recall one first.`);const q=spyOffer(s,rt,to);if(!q||!q.path.length)throw Error('There is no way to get there.');if(!pay(s,rt,q.cost))throw Error(`Sending a spy there costs ${q.cost} coin.`);
 const at=capitalOf(w,g,rt),x    ={id:g.nextSpy++,owner:rt,at,path:q.path,left:days(w,at,q.path[0]),target:to,since:s.sim.day};L.push(x);return {spy:x,...q};}
export function moveSpy(s    ,rt       ,id       ,to       ){const g=s.sim.game,w=s.world,x=ensureSpies(g).find(q=>q.id===id&&q.owner===rt);if(!x)throw Error('No such spy');if(x.at===to)throw Error('Your spy is already there.');const q=spyOffer(s,rt,to,x.at);if(!q||!q.path.length)throw Error('There is no way to get there.');x.path=q.path;x.left=days(w,x.at,q.path[0]);x.target=to;return q;}
export function recallSpy(s    ,rt       ,id       ){const L=ensureSpies(s.sim.game),k=L.findIndex(q=>q.id===id&&q.owner===rt);if(k<0)throw Error('No such spy');L.splice(k,1);return 'Your spy slipped away and came home.';}
// Chance each month that a spy is found out: a clever court catches more, a clever master loses fewer.
export function risk(s    ,x    ){const o=sovereign(s.world,x.at);if(o===x.owner||wardsOf(s.sim.game,x.owner).includes(o))return 0;const g=s.sim.game,watch=g.player&&!g.player.over&&playerRoot(s.world,g)===o&&(g.officers?.spymaster?.works||[]).some((q    )=>q.job==='guard')?s.sim.people[g.officers.spymaster.id-1].sk[3]*.012:0;
 return watch+clamp(.03+wits(s,o)*.003-(x.who?s.sim.people[x.who-1].sk[3]*1.5:wits(s,x.owner))*.003+(atWar(s.sim.game,o,x.owner)?.02:0),.008,.08)*(x.path.length?.5:1);}
export function report(s    ,rt       ,i       ){const w=s.world,g=s.sim.game,o=sovereign(w,i),W=ensureWar(g),men=W.armies.filter((a    )=>a.owner===o).reduce((t       ,a    )=>t+a.str,0),foes=W.wars.filter((x    )=>x.open&&(x.a===o||x.b===o)).map((x    )=>x.a===o?x.b:x.a);
 return {root:o,name:nm(s,o),size:realm(w,o).length,soldiers:men,coin:Math.round(purse(s,o)),foes:foes.map((f       )=>met(s,f)?nm(s,f):'a realm you do not know'),opinion:Math.round(opinion(g,o,rt)),plots:(g.coalition?.members||[]).includes(o)};}
// Every court's charts are brought up to date once a month, a thirtieth of the courts each day, so no single day stalls the game.
const slot=(rt       )=>{let h=0;for(let k=0;k<rt.length;k++)h=(h*31+rt.charCodeAt(k))|0;return Math.abs(h)%30;};
// Water the player's people have crossed stays on their map: each fleet's whole voyage, and the sea lanes their trade uses.
// Kept as a list of water cells (every third cell of each route); the renderer clears the fog a little way around them.
export function chartWater(s    ,a       ,b       ){const g=s.sim.game,w=s.world;g.wake??=[];g.wakeOf??={};const key=a<b?a+'/'+b:b+'/'+a;if(g.wakeOf[key])return;const p=seaPath(w,a,b);if(!p)return;g.wakeOf[key]=1;for(const [x,y] of p)g.wake.push(y*W+x);}
function wakeDay(s    ){const g=s.sim.game,w=s.world;if(!g.player||g.player.over)return;const pr=playerRoot(w,g);
 for(const a of g.war?.armies||[])if(a.owner===pr&&a.path.length&&isSea(w,a.at,a.path[0]))chartWater(s,a.at,a.path[0]);
 if(s.sim.day%30===0)for(const d of dealsOf(g,pr)){if(blocked(g,d.a,d.b))continue;const A=capitalOf(w,g,d.a),B=capitalOf(w,g,d.b),r=pathTo(w,A,B);if(r){let at=A;for(const nx of r){if(isSea(w,at,nx))chartWater(s,at,nx);at=nx;}}}}
export function spiesDay(s    ){wakeDay(s);const g=s.sim.game,today=s.sim.day%30,pr0=g.player&&!g.player.over?playerRoot(s.world,g):null;const watchers=[...new Set([...(g.spies||[]).map((x    )=>x.owner).filter((o       )=>(slot(o)+s.sim.day)%(o===pr0?5:15)===0),...(g.war?.armies||[]).filter((x    )=>x.path.length&&(slot(x.owner)+s.sim.day)%(x.owner===pr0?5:15)===0/* marching armies refresh their court's map every fifth day: daily, it froze the game in wartime */).map((x    )=>x.owner),...[...new Set(s.world.provinces.map((_    ,i       )=>sovereign(s.world,i)))].filter((rt    )=>slot(rt)===today)])]            ;if(watchers.length)recordKnowledge(s,watchers);if(!g.spies?.length)return;const w=s.world,pr=g.player&&!g.player.over?playerRoot(w,g):null;
 // eyes on the roads: a watched army that sets out for your land is reported once
 if(pr&&s.sim.day%3===0&&ensureWar(g).armies.some((a    )=>a.owner!==pr&&a.path.length&&sovereign(w,a.path.at(-1))===pr)){const v=playerSight(s);g.told??={};for(const a of ensureWar(g).armies){const to=a.path.at(-1);if(a.owner===pr||to===undefined||sovereign(w,to)!==pr||!atWar(g,a.owner,pr)||v&&v.lv[a.at]<2||g.told[a.id]===to)continue;g.told[a.id]=to;notify(g,s.sim,'spy',a.at,`Seen on the road at ${w.provinces[a.at].name}: about ${(Math.round(a.str/50)*50).toLocaleString('en-US')} soldiers of ${nm(s,a.owner)}, marching for ${w.provinces[to].name}.`);}}
 for(const x of g.spies         ){if(!x.path.length||--x.left>0)continue;x.at=x.path.shift() ;if(x.path.length){x.left=days(w,x.at,x.path[0]);continue;}
  if(x.owner===pr){const o=sovereign(w,x.at);if(o!==pr){const q=report(s,pr ,x.at);notify(g,s.sim,'spy',x.at,`Your spy reached ${w.provinces[x.at].name}, land of ${q.name}: ${q.size} province${q.size===1?'':'s'}, ${q.soldiers?q.soldiers.toLocaleString('en-US')+' soldiers under arms':'no army standing'}, ${q.coin.toLocaleString('en-US')} coin${q.foes.length?', at war with '+q.foes.join(' and '):''}.`);}}}}
export function spiesMonth(s    ){const g=s.sim.game,w=s.world,sim=s.sim,L=ensureSpies(g),r=rng(w.settings.seed+'/spies/'+sim.day),pr=g.player&&!g.player.over?playerRoot(w,g):null;
 for(const x of L.slice()){const drop=()=>{const k=L.indexOf(x);if(k>=0)L.splice(k,1);};if(!realm(w,x.owner).length){drop();continue;}
  if(!x.who&&!pay(s,x.owner,UPKEEP)){drop();if(x.owner===pr)notify(g,sim,'spy',g.player.prov,'A spy came home: there was no coin to pay for the work.');continue;}
  const o=sovereign(w,x.at);if(o===x.owner&&!x.path.length&&x.owner!==pr){drop();continue;}
  if(r()<risk(s,x)){drop();addOpinion(g,o,x.owner,-12);if(x.owner===pr)notify(g,sim,'spy',x.at,`Your spy was caught at ${w.provinces[x.at].name}. ${nm(s,o)} thinks less of you for it (−12).`);else if(o===pr)notify(g,sim,'spy',x.at,`Your guards caught a spy at ${w.provinces[x.at].name}. The spy was sent by ${nm(s,x.owner)}.`);continue;}
  // another court's spy that has watched for five years goes home
  if(x.owner!==pr&&sim.day-x.since>YEAR*5)drop();}
 // Other courts send spies too: at a rival next door whose capital they cannot see, or out into the dark.
 const roots=[...new Set(w.provinces.map((_    ,i       )=>sovereign(w,i)))]            ;
 for(const a of roots){if(a===pr||r()>.02)continue;if(purse(s,a)<250||spiesOf(g,a).length>=Math.min(2,spyLimit(s,a)))continue;
  const near=neighboursOfRealm(w,a).filter(o=>!insight(s,a,o)).sort((x,y)=>realm(w,y).length-realm(w,x).length)[0];let to=near?capitalOf(w,g,near):-1;
  if(to<0){const d=reachOf(w,a),edge=w.provinces.map((_    ,i       )=>i).filter((i       )=>d[i]===KNOWN);if(edge.length)to=edge[Math.floor(r()*edge.length)];}
  if(to>=0)try{sendSpy(s,a,to);}catch{}}
 chartMarkets(s);}
export function validateSpies(w    ,g    ){return ((g.spies||[])         ).filter(x=>!w.provinces[x.at]||!w.provinces[x.target]).map(x=>'spy place '+x.id);}
// ---- where a campaign begins ------------------------------------------------------------------------------------------
// Any independent town with neighbours will do, but never near the places the last few campaigns began. `past` holds
// earlier starts as fractions of the map.
export function pickStart(s    ,roll           ,past           =[]){const w=s.world,[W,H]=w.grid,rt=routes(w),adj=adjacency(w),P=w.provinces,all=P.map((_    ,i       )=>i),ok=(l         )=>l.length?l:null,
 fit=ok(all.filter((i       )=>adj[i].length>=2&&sovereign(w,i)==='g'+i&&s.sim.leaders[P[i].id]))??ok(all.filter((i       )=>rt[i].length&&sovereign(w,i)==='g'+i))??all;
 const gap=(i       )=>past.length?Math.min(...past.map(([x,y])=>Math.hypot(P[i].x/W-x,P[i].y/H-y))):1;const away=fit.filter((i       )=>gap(i)>.22),pool=away.length?away:fit.slice().sort((a       ,b       )=>gap(b)-gap(a)).slice(0,Math.max(1,Math.ceil(fit.length/4)));
 return pool[Math.floor(roll()*pool.length)];}
