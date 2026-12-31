// Public spending, service by service. Each service is a bar from nothing to a most-a-court-can-spend, in coin a month for
// every 100 people, set for the whole realm and changed for any town on its own. Money does not work at once: what a town has
// (its schools, its watch, its hospitals) builds up toward what it is paid for over months or, for schools, many years, and
// falls away the same way when the money stops. Most services are simply better the more they get, at a price; some have a
// sweet spot beyond which they do harm: a watch that is too strong beats people, courts that are too busy jail them for
// nothing, temples that are too rich grow proud, relief that is too generous keeps men from work.
// What a town has moves its stability, its quality of life (and so who moves in), its tax receipts, how long its people
// live, how learned they are, how corrupt its officials are, and how long its walls hold. Pushing a service past its sweet
// spot also makes some events likely (see BUDGET_EVENTS), and those can cost more than the money.
import {linkOf,tieOf,ripplesMonth,helpsOf,turnedOut,guess} from './ripples.ts';import {leagueCoin,leagueCalm} from './leagues.ts';import {openOf} from './desk.ts';
import {clamp} from './core.ts';
import {realm,sovereign,capitalOf,playerRoot,followRealm,ownRules} from './game.ts';
import {pupilLean} from './learn.ts';import {FEE,FULL,offerOf} from './settlers.ts';import {capacity,vitalsOf,SKILLS} from './sim.ts';import {corruption} from './offices.ts';
import {mayorFree,mayorsTax,controlOf,reachOf,bossesOf,freedomOf,aiControl} from './control.ts';import {rng} from './core.ts';
export type Service={key:string;label:string;note:string;max:number;lag:number;sweet:number;over:string};
// max: coin a month for every 100 people at the top of the bar; lag: months for what a town has to get most of the way to
// what it is paid for; sweet: share of the bar beyond which more does harm (1 means never)
export const SERVICES:Service[]=[
 {key:'schools',label:'Schools',note:'Children learn to read and reckon. Slow: the first years show little, then towns earn far more.',max:2,lag:60,sweet:1,over:''},
 {key:'scholars',label:'Libraries and scholars',note:'Higher learning. Slow, and it builds on schools.',max:1.2,lag:80,sweet:1,over:''},
 {key:'health',label:'Healers and hospitals',note:'Far fewer people die. Takes a few years.',max:2,lag:30,sweet:1,over:''},
 {key:'water',label:'Clean water and drains',note:'Wells, sewers and clean streets. Fewer fevers and plagues; longer lives.',max:1.5,lag:40,sweet:1,over:''},
 {key:'police',label:'Town watch',note:'Less crime and calmer streets, quickly. Too strong a watch beats people and is hated.',max:1.5,lag:6,sweet:.55,over:'The watch is too strong: there are beatings and arrests without cause.'},
 {key:'courts',label:'Courts and judges',note:'Fair judgements and honest officials. Too many courts send people to prison for years over nothing.',max:1,lag:12,sweet:.6,over:'The courts are too busy: harsh sentences for small things.'},
 {key:'relief',label:'Poor relief',note:'Bread and shelter for those in need. Too much keeps some men from work.',max:1.5,lag:3,sweet:.7,over:'Relief is so generous that some stop working.'},
 {key:'housing',label:'Housing',note:'New homes and cheap rents: bigger families, and people move in.',max:1.6,lag:24,sweet:1,over:''},
 {key:'markets',label:'Markets and fairs',note:'Trade and tax receipts grow, and the town is livelier.',max:1.5,lag:12,sweet:1,over:''},
 {key:'farms',label:'Farming help',note:'Bigger harvests, and farmers with more to tax.',max:.6,lag:24,sweet:1,over:''},
 {key:'industry',label:'Workshops and industry',note:'Jobs, and more tax receipts.',max:.9,lag:24,sweet:1,over:''},
 {key:'settlers',label:'Settler incentives',note:'Free land and tools bring families from other countries. You also pay 2 coin for each one who comes.',max:.75,lag:2,sweet:1,over:''},
 {key:'culture',label:'Festivals and arts',note:'People are happier and like you more. Too lavish and it is seen as waste.',max:1,lag:6,sweet:.7,over:'Feasts and shows are so lavish that people call it waste.'},
 {key:'temples',label:'Temples and clergy',note:'Comfort and calm, and a stronger faith. Too rich a clergy grows proud and meddles.',max:1,lag:12,sweet:.6,over:'The clergy has grown rich and proud, and meddles in your affairs.'},
 {key:'walls',label:'Walls and militia',note:'Sieges take longer and the town is harder to take.',max:1,lag:36,sweet:1,over:''},
 {key:'heralds',label:'Radio and news',note:'Your word reaches every town: mayors and governors grow loyal. Too much and people stop believing you.',max:.6,lag:4,sweet:.6,over:'There is so much official news that people have stopped believing it.'}];
export const SKEYS=SERVICES.map(x=>x.key);
const S_=new Map(SERVICES.map(x=>[x.key,x]));
export type Budget=Record<string,number>;
export function ensureBudgets(s:any){const g=s.sim.game,n=s.world.provinces.length;const B=(g.budgets??={realm:null,local:{},stock:{},learning:[]});B.node??={};B.ai??={};B.kept??={};
 for(const k of SKEYS){B.stock[k]??=[];while(B.stock[k].length<n)B.stock[k].push(0);}while(B.learning.length<n)B.learning.push(10);
 if(!B.realm){B.realm={};for(const k of SKEYS)B.realm[k]=0;
  // a realm that ran the old programmes keeps them, at the same share of their bar
  const old=g.growth?.policy||{},map:Record<string,string>={farm:'farms',industry:'industry',settlers:'settlers',housing:'housing',health:'health',schools:'schools',markets:'markets'};
  for(const [o,k] of Object.entries(map))if(old[o])B.realm[k]=Math.round(S_.get(k)!.max*old[o]/3*10)/10;if(old.grand){B.realm.culture=Math.round(old.grand/3*10)/10;B.realm.housing=Math.max(B.realm.housing,Math.round(1.6*old.grand/3*10)/10);}
  for(const k of SKEYS)B.realm[k]=Math.min(S_.get(k)!.max,B.realm[k]);
  // what the old programmes had already built is there from the first day
  const me=g.player&&!g.player.over?playerRoot(s.world,g):null;if(me)for(const i of realm(s.world,me))for(const k of SKEYS)B.stock[k][i]=B.realm[k]/S_.get(k)!.max;
 if(g.growth?.policy)for(const o of Object.keys(map).concat('grand'))g.growth.policy[o]=0;}/* a game saved before the years were counted: what stands has stood for a while */if(!B.deep){B.deep={};for(const k of SKEYS)B.deep[k]=B.stock[k].map((x:number)=>x*.5);B.turn=0;}
 return B;}
// --- who decides what a town gets ----------------------------------------------------------------------------------------
// The crown sets the realm's spending, and, as far down the ladder as its control reaches, the spending of provinces,
// divisions. Single towns can always be given their own; unless he is a dictator their governor adjusts it a little. Below that reach every governor on the way down takes what comes from above and
// divides it his own way (reshape). The town pays for what the crown ordered; what arrives is what the governors let through.
const sk=(q:any,name:string)=>q?.sk?.[SKILLS.indexOf(name)]??5;
const tr=(q:any,k:number)=>!!q?.tr?.includes(k);/* 0 Ambitious 1 Compassionate 2 Loyal 3 Ruthless 4 Reformist 5 Devout 6 Pragmatic 7 Bold 8 Cautious 9 Generous */
// what a person would rather spend on, by skill and nature: a soldier likes walls and a watch, a priest temples, a scholar schools
export function leanOf(q:any):Record<string,number>{const m:Record<string,number>={};for(const k of SKEYS)m[k]=1;if(!q)return m;const up=(ks:string[],f:number)=>{for(const k of ks)m[k]*=f;};
 if(sk(q,'Military')>=7)up(['police','walls'],1.45);if(sk(q,'Charisma')>=7)up(['culture','heralds'],1.4);if(sk(q,'Scholarship')>=7)up(['schools','scholars'],1.5);if(sk(q,'Economics')>=7)up(['markets','industry','farms'],1.3);
 if(tr(q,5))up(['temples'],1.8);if(tr(q,1))up(['relief','health'],1.4);if(tr(q,3)){up(['police','courts'],1.4);up(['relief'],.6);}if(tr(q,9))up(['culture','relief'],1.3);if(tr(q,4))up(['schools','water','health'],1.3);if(tr(q,8))up(['walls','farms'],1.2);if(tr(q,7))up(['industry','markets'],1.2);
 const c=corruption(q);if(c>=6){up(['culture','walls','heralds'],1+c*.06);up(['schools','relief','health'],1-c*.05);}/* a corrupt man buys show and safety for himself */
 return m;}
// a governor divides `v` among the services of town i, with `free` (0..1) as how far he may stray from it
function reshape(s:any,v:Budget,q:any,i:number,free:number,seat:boolean):Budget{if(!q||free<=0)return v;const total=SKEYS.reduce((t,k)=>t+v[k],0);if(!total)return v;
 const c=corruption(q),able=clamp((sk(q,'Administration')+sk(q,'Organization'))/20,0,1),wise=clamp((sk(q,'Intelligence')+sk(q,'Judgment'))/20,0,1),lean=leanOf(q),r=rng('gov/'+q.id+'/'+i+'/'+Math.floor(s.sim.day/360));
 const skim=c/10*free*.45*(1-.7*clamp(benefitOf(s,'courts',i),0,1)),T=total*(1-skim)*(seat&&c>=5?1+c/10*free*.6:1);/* what he keeps; and a corrupt man spends some of it on his own seat */
 const want:Record<string,number>={};let sum=0;for(const sv of SERVICES){const k=sv.key,need=needOf(s,k,i)*sv.max,mine=v[k];let x=(wise*need+(1-wise)*mine+.02)*lean[k]*(1+(1-able)*.7*(r()*2-1));x=Math.max(0,x);want[k]=x;sum+=x;}
 const out:Budget={};for(const sv of SERVICES){const k=sv.key;out[k]=clamp((1-free)*v[k]*(1-skim)+free*T*want[k]/Math.max(1e-9,sum),0,sv.max);}return out;}
const leaderAt=(s:any,i:number)=>{if(!(i>=0))return null;const l=s.sim.leaders[s.world.provinces[i].id];return l?s.sim.people[l.id-1]:null;};
// the seat of a division: its biggest town, whose leader is the governor
const SEATS=new WeakMap<any,{day:number;m:Map<string,number>}>();
/* worked out once a day, and again whenever the realm's divisions were redrawn that day */
export function seatOfNode(s:any,node:string){let c=SEATS.get(s.sim.game);const j0=c?.m.get(node);if(!c||c.day!==s.sim.day||j0===undefined||(j0>=0&&!bossesOf(s.world,j0).includes(node))){c={day:s.sim.day,m:new Map()};SEATS.set(s.sim.game,c);const w=s.world;for(let i=0;i<w.provinces.length;i++){for(const b of bossesOf(w,i)){const j=c.m.get(b);if(j===undefined||w.provinces[i].population>w.provinces[j].population)c.m.set(b,i);}}}if(!c.m.has(node))c.m.set(node,-1);return c.m.get(node)!;}
// for town i: what the crown orders (and pays) and what actually arrives
export function flowOf(s:any,i:number):{set:Budget;got:Budget;kept:number;by:string[]}{const w=s.world,g=s.sim.game,B=ensureBudgets(s),rt=sovereign(w,i),me=g.player&&!g.player.over?playerRoot(w,g):null;
 const bosses=bossesOf(w,i),n=controlOf(g,rt),reach=reachOf(n,bosses.length),free=freedomOf(n);
 let v:Budget={...(rt===me?B.realm:B.ai[rt]||{})};for(const k of SKEYS)v[k]??=0;const by:string[]=[];
 const set0={...v};let set=set0;
 bosses.forEach((node,d)=>{const q=leaderAt(s,seatOfNode(s,node)),mine=rt===me&&d<reach&&B.node[node];
  if(mine){v={...v,...B.node[node]};set={...set,...B.node[node]};}
  else{const f=d<reach?free*.35:free;/* inside the crown's reach a governor only adjusts; beyond it he decides */const before=SKEYS.reduce((t,k)=>t+v[k],0);v=reshape(s,v,q,i,f,seatOfNode(s,node)===i);if(q&&f>.1)by.push(node);void before;}});
 // an order for this one town: for a dictator it arrives as written; otherwise the mayor has his say (mayorFree)
 if(rt===me&&B.local[i]){set={...set,...B.local[i]};v={...v,...B.local[i]};}
 if(rt===me&&i!==capitalOf(w,g,rt)&&(B.local[i]||!bosses.length)){const f=mayorFree(n,!!B.local[i]),q=leaderAt(s,i);if(q&&f>0){v=reshape(s,v,q,i,f,true);by.push('t:'+i);}}
 const kept=Math.max(0,SKEYS.reduce((t,k)=>t+set[k],0)-SKEYS.reduce((t,k)=>t+v[k],0));return {set,got:v,kept,by};}
// what one town receives for each service (after governors)
export function budgetOf(s:any,i:number):Budget{return flowOf(s,i).got;}
// where the crown may set spending: the realm, each division its control reaches, and every town
export function placesFor(s:any){const w=s.world,g=s.sim.game,me=playerRoot(w,g)!,n=controlOf(g,me),nodes=new Map<string,number>(),towns=realm(w,me).length>0;
 for(const i of realm(w,me)){const b=bossesOf(w,i),r=reachOf(n,b.length);b.forEach((node,d)=>{if(d<r)nodes.set(node,d);});}
 return {nodes:[...nodes].map(([id,d])=>({id,depth:d,name:w.nodes[id]?.name||id,seat:seatOfNode(s,id)})),towns,control:n};}
export function setBudget(s:any,where:number|string|'realm',key:string,v:number){const g=s.sim.game,w=s.world,me=playerRoot(w,g);if(!me)throw Error('No country');const sv=S_.get(key);if(!sv)throw Error('No such service');
 if(!(v>=0&&v<=sv.max+1e-9))throw Error(`Between 0 and ${sv.max} coin per 100 people a month.`);const B=ensureBudgets(s);v=Math.round(v*100)/100;
 if(where==='realm'){B.realm[key]=v;return;}const P=placesFor(s);
 if(typeof where==='string'){if(!P.nodes.some(x=>x.id===where))throw Error('Your word does not reach that far down. Take more control first.');(B.node[where]??={})[key]=v;return;}
 if(!realm(w,me).includes(where))throw Error('Not your town');(B.local[where]??={})[key]=v;}
export function clearPlace(s:any,where:number|string){const B=ensureBudgets(s);if(typeof where==='string')delete B.node[where];else delete B.local[where];}

// How much of each service a town needs is not fixed: it moves with the town. A hamlet needs a constable; a city of a
// hundred thousand needs a great watch, or crime takes the streets and the watch itself goes bad. Crowded towns need healers
// and drains; poor and hungry towns need relief; rich towns expect festivals; devout towns, temples; a far-flung realm,
// heralds. Every number here is read fresh each month, so the right amount drifts as the town grows, prospers or suffers.
// The court never sees the exact figure: only a rough reading (see budgetView), and the events that follow.
const HARMS=new Set(['police','courts','relief','culture','temples','heralds']);
const sizeOf=(p:any)=>clamp(Math.log10(Math.max(10,p.population)/300)/2.6,0,1);/* 0 for a hamlet, 1 at about 120,000 */
/* worked out once a day per town and service: needs change slowly, and many parts of the month ask */
const SAT=new Map<string,number>(SKEYS.map((k,i)=>[k,i]));
const NEEDS=new WeakMap<any,{day:number;rows:Float64Array[]}>();
export function needOf(s:any,k:string,i:number){let c=NEEDS.get(s.sim.game);const now=s.sim.day%30===0?s.sim.day-1:s.sim.day;/* the last day's reckoning and the new month's work are one sitting: asked once */if(!c||c.day!==now){c={day:now,rows:[]};NEEDS.set(s.sim.game,c);}const at=SAT.get(k);return at===undefined?.5:(c.rows[i]??=needRow(s,i))[at];}
/* everything one town needs, worked out together and handed over as one packet */
function needRow(s:any,i:number):Float64Array{const w=s.world,g=s.sim.game,p=w.provinces[i],size=sizeOf(p),crowd=clamp(p.population/Math.max(1,capacity(p)),0,1.5),
  poor=1-econOf(s,i)/100,hungry=g.food[i]/Math.max(1,p.population)<2?1:0,calm=(g.stab[i]??50)/100,me=sovereign(w,i),n=realm(w,me).length,
  war=openOf(g.war?.wars).some((x:any)=>x.open&&(x.a===me||x.b===me)),graft=(()=>{const l=s.sim.leaders[p.id];return l?corruption(s.sim.people[l.id-1])/10:.3;})();
 const v:Record<string,number>={police:.08+.6*size+.15*(1-calm)+.1*poor,courts:.1+.35*size+.3*graft,relief:.05+.55*poor+.25*hungry,culture:.1+.6*(1-poor)+.1*size,
  temples:.1+.6*(g.devout?.[i]??.3),heralds:.1+.45*Math.min(1,n/40)+.2*(1-calm),health:.25+.55*crowd*(.5+.5*size),water:.15+.65*crowd*(.4+.6*size),housing:.15+.6*crowd,
  markets:.25+.45*(1-poor)+.2*size,farms:.3+.5*hungry,industry:.35+.4*size,settlers:.4,walls:.2+.5*(war?1:0),schools:.7,scholars:.6};
 return Float64Array.from(SKEYS,k=>clamp(v[k]??.5,.06,.95));}
// what a service gives, from what the town has against what it needs: up to 1 when it has enough; services that can do harm
// turn sour well past the need; the others only give a little more for a lot more money
export const benefitOf=(s:any,k:string,i:number)=>benefitAt(s,k,i,have(s,k,i));
export function benefitAt(s:any,k:string,i:number,h:number){const r=h/needOf(s,k,i)+(k==='police'?.5:0);if(r<=1)return r;if(HARMS.has(k))return r<=1.2?1:Math.max(-1,1-(r-1.2)*2);return 1+.15*Math.min(1,r-1);}
export const overOf=(s:any,k:string,i:number)=>{if(!HARMS.has(k))return 0;const r=have(s,k,i)/needOf(s,k,i)+(k==='police'?.5:0);return r>1.2?Math.min(1,(r-1.2)/.8):0;};
// crime: a big town with too small a watch. Grows with the town and with how short the watch falls
export const crimeOf=(s:any,i:number)=>{if(!s.sim.game.budgets)return 0;const r=have(s,'police',i)/needOf(s,'police',i)+.5/* the guards every charter already pays keep half the order a town needs */;return Math.min(1,sizeOf(s.world.provinces[i])*Math.max(0,1-r)*.9+fledCrime(s,i)*(1.3-.6*Math.min(1,r)));};
const have=(s:any,k:string,i:number)=>s.sim.game.budgets?.stock?.[k]?.[i]??0;
/* what it really does here: with what stands behind it and how it turned out over the years (ripples.ts); harm is harm */
const tied=(s:any,k:string,i:number,x:number)=>x>0?x*tieOf(s,k,i):x;
const b=(s:any,k:string,i:number)=>tied(s,k,i,benefitOf(s,k,i)),b1=(s:any,k:string,i:number)=>tied(s,k,i,Math.min(1,benefitOf(s,k,i)));
// How strongly each service is felt when a town has enough of it. One table for the month's work and for what the bars promise.
export const CALM:Record<string,number>={police:14,courts:7,relief:9,culture:10,temples:8,heralds:5};export const CRIME=20;
export const LIFE:Record<string,number>={housing:14,markets:8,health:9,water:7,schools:4,scholars:3,culture:7,relief:7,police:9};
// what a town pays with nothing done for it: everything above is earned by schools, markets, courts, farms and workshops
const PLAIN=.72;
export const GAIN={markets:.65,courts:.15,learning:.55,farms:.2,industry:.5};export const SAVES={health:.36,water:.24};export const BIRTHS={housing:.3,relief:.1};
// --- levels of a town ---------------------------------------------------------------------------------------------------
// learning, 0..100: grows slowly toward what the schools and scholars can give
export const learningOf=(s:any,i:number)=>s.sim.game.budgets?.learning?.[i]??10;
// know-how: what learning becomes when there are scholars and workshops to use it
export const techOf=(s:any,i:number)=>Math.round(clamp(learningOf(s,i)*(.45+.35*have(s,'scholars',i)+.2*(s.sim.game.growth?.industry?.[i]||0))*1.3,0,100));
export const industryOf=(s:any,i:number)=>Math.round((s.sim.game.growth?.industry?.[i]||0)*100);
// the strength of a town's economy: what an ordinary person there makes, 0..100
export function econOf(s:any,i:number){const g=s.sim.game,G=g.growth;return Math.round(clamp(18+28*(G?.industry?.[i]||0)+14*(G?.farmland?.[i]||0)+.3*learningOf(s,i)+.15*(g.budgets?techOf(s,i):0)+8*have(s,'markets',i)+Math.min(10,(g.tradeSum?.[i]||0)*2)-(g.food[i]/Math.max(1,s.world.provinces[i].population)<2?12:0)-(g.war?.occ?.[i]!==undefined?25:0),0,100));}
// --- what the services do, read by the rest of the game --------------------------------------------------------------
// tax receipts: learned people and busy markets earn more; courts keep officials honest; too much relief, less work; crime steals
export function incomeK(s:any,i:number){if(!s.sim.game.budgets)return 1;return Math.max(.35,coinMark(s,i)-fledCost(s,i)+leagueCoin(s,i)+PLAIN+GAIN.learning*(learningOf(s,i)-10)/90+GAIN.markets*b(s,'markets',i)+GAIN.courts*Math.max(0,b(s,'courts',i))+GAIN.farms*(s.sim.game.growth?.farmland?.[i]||0)*tieOf(s,'farms',i)-.3*overOf(s,'relief',i)-.35*crimeOf(s,i));}
// deaths: healers and clean water save lives
export function mortalityK(s:any,i:number){if(!s.sim.game.budgets)return 1;return clamp(1.04-SAVES.health*b1(s,'health',i)-SAVES.water*b1(s,'water',i)-.05*learningOf(s,i)/100,.4,1.2);}
export const lifeExpectancy=(s:any,i:number)=>Math.round(1/(.024*mortalityK(s,i)));
// sieges: walls and militia make them slower
// families: a home of their own, and bread in a bad year, and people have more children
export function birthK(s:any,i:number){if(!s.sim.game.budgets)return 1;return .97+BIRTHS.housing*b1(s,'housing',i)+BIRTHS.relief*Math.max(0,b1(s,'relief',i));}
export const wallsK=(s:any,i:number)=>1/(1+2*Math.max(0,b(s,'walls',i)));
// quality of life (who moves in): lines for the town's list
export function qolParts(s:any,i:number){if(!s.sim.game.budgets)return [];const L:[string,number][]=[['Housing',LIFE.housing*b(s,'housing',i)],['Markets and fairs',LIFE.markets*b(s,'markets',i)],['Healers and hospitals',LIFE.health*b(s,'health',i)],['Clean water',LIFE.water*b(s,'water',i)],
 ['Schools',LIFE.schools*b(s,'schools',i)+LIFE.scholars*b(s,'scholars',i)],['Festivals and arts',LIFE.culture*b(s,'culture',i)],['Poor relief',LIFE.relief*b1(s,'relief',i)],['Safe streets',LIFE.police*(b(s,'police',i)-.5)-14*crimeOf(s,i)]];
 return L.filter(x=>Math.abs(x[1])>=.5).map(x=>({label:x[0],v:Math.round(x[1])}));}
// Services are felt more, so people also take a decent government for granted: without this, any spending at all would make
// a town content. Set so that the world as a whole is about as calm as before.
export const EXPECT=6;
// stability: lines for the town's list
import {coinMark,calmMark} from './marks.ts';import {fledCrime,fledCalm,fledCost} from './newcomers.ts';
export function calmParts(s:any,i:number):[string,number][]{if(!s.sim.game.budgets)return [];return [['What people expect of a government',-EXPECT],['Town watch',CALM.police*(b(s,'police',i)-.5)],['Crime',-CRIME*crimeOf(s,i)],['Courts',CALM.courts*b(s,'courts',i)],['Poor relief',CALM.relief*b(s,'relief',i)],['Festivals and arts',CALM.culture*b(s,'culture',i)],['Temples and clergy',CALM.temples*b(s,'temples',i)],['Radio and news',CALM.heralds*b(s,'heralds',i)],['What your decisions left here',calmMark(s,i)],['Refugees without homes or work',fledCalm(s,i)],['Your leagues',leagueCalm(s,i)]];}
// a rough reading of whether a town has enough of something, as the court hears it: never exact
export function readingOf(s:any,k:string,i:number,aim:boolean|number=false){const sv=S_.get(k)!,h=typeof aim==='number'?aim/sv.max:aim?(budgetOf(s,i)[k]||0)/sv.max:have(s,k,i),r=(h/needOf(s,k,i)+(k==='police'?.5:0))*(1+.18*Math.sin(i*12.9898+k.length*78.233+Math.floor(s.sim.day/360)*3.7));
 return r<.45?'far too little':r<.85?'too little':r<=1.25?'about right':HARMS.has(k)?(r<1.7?'probably too much':'far too much'):'more than they need';}
// --- once a month: pay, let what towns have follow the money, grow learning --------------------------------------------
// Other courts spend the same way. Each year a court decides how much it can afford (what it would have put into the old
// programmes: a share of its purse and of what comes in) and divides it by what its towns need, as its ruler leans.
export function aiBudget(s:any,rt:string):Budget{const w=s.world,g=s.sim.game,R=realm(w,rt),pop=R.reduce((t:number,i:number)=>t+w.provinces[i].population,0)||1,purse=R.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0),income=R.reduce((t:number,i:number)=>t+Math.max(0,g.last?.[i]?.income||0),0);
 const per100=(purse/30+income/3)/pop*100,ruler=leaderAt(s,capitalOf(w,g,rt)),lean=leanOf(ruler),want:Budget={};let sum=0;
 for(const sv of SERVICES){const need=R.reduce((t:number,i:number)=>t+needOf(s,sv.key,i)*w.provinces[i].population,0)/pop;want[sv.key]=need*sv.max*lean[sv.key]*pupilLean(s,rt,sv.key,sv.max);sum+=want[sv.key]*(sv.key==='settlers'?1+FULL*100/12*FEE/sv.max:1);/* and the land and tools for those who come */}
 const out:Budget={},k=Math.min(1,per100/Math.max(1e-9,sum));for(const sv of SERVICES)out[sv.key]=Math.round(clamp(want[sv.key]*k,0,sv.max)*100)/100;
 /* A court keeps a war chest of fifteen months' income for what it cannot see coming, and spends what lies beyond it: every
    service is raised toward full funding, never past the point where it starts to do harm. A court that is not spending its
    coin is only feeding the officials who skim it. */
 const reserve=Math.max(500,income*15),spare=purse-reserve;
 if(spare>0){const q=clamp(spare/Math.max(1,income*18),0,1);for(const sv of SERVICES){const need=R.reduce((t:number,i:number)=>t+needOf(s,sv.key,i)*w.provinces[i].population,0)/pop,safe=clamp(need*sv.max*Math.min(1,sv.sweet),0,sv.max);if(safe>out[sv.key])out[sv.key]=Math.round((out[sv.key]+(safe-out[sv.key])*q)*100)/100;}}
 return out;}
// Mayors set their town's tax too when the ruler holds the country loosely enough: starting from what the ruler asked for, up if they
// are greedy, down if they are kind or the town is angry. mayorTax keeps what was asked (set) beside what is taken (now).
export function mayorTaxes(s:any){const w=s.world,g=s.sim.game,me=g.player&&!g.player.over?playerRoot(w,g):null,M=(g.mayorTax??={});if(!me)return;const n=controlOf(g,me),mine=new Set(realm(w,me)),cap=capitalOf(w,g,me);
 for(const k of Object.keys(M))if(!mine.has(Number(k))||Number(k)===cap)delete M[k];
 for(const i of mine){if(i===cap)continue;const was=M[i];if(!mayorsTax(n)){if(was){if(g.tax[i]===was.now)g.tax[i]=was.set;delete M[i];}continue;}
  const q=leaderAt(s,i);if(!q)continue;const set=was&&g.tax[i]===was.now?was.set:g.tax[i],want=clamp(set-.02+corruption(q)*.01+(tr(q,0)?.02:0)-(tr(q,9)?.03:0)-(tr(q,1)?.03:0)-(g.stab[i]<45?.05:0),.01,.35);
  const now=Math.round((set+(want-set)*mayorFree(n,!!g.localPolicy?.[i]))*100)/100;g.tax[i]=now;M[i]={set,now,who:q.id};}}
// A town that has just become yours takes on the rules of your country: the tax and spending of its old ruler end. One that is
// lost forgets the rules you gave it alone.
export function adoptNew(s:any){const w=s.world,g=s.sim.game,me=g.player&&!g.player.over?playerRoot(w,g):null;if(!me)return;const now=realm(w,me),had=g.ownTowns?new Set<number>(g.ownTowns):null,cap=capitalOf(w,g,me),mine=new Set<number>(now);
 for(const k of Object.keys(g.localPolicy||{}))if(!mine.has(Number(k)))delete g.localPolicy[k];
 if(had)for(const i of now)if(!had.has(i)&&i!==cap&&!ownRules(g,i))followRealm(s,i);g.ownTowns=now.slice();}
/* what the schools and the scholars of a town can bring its learning to */
const taught=(s:any,i:number)=>({schools:55*Math.min(1.15,benefitOf(s,'schools',i))*tieOf(s,'schools',i),scholars:25*Math.min(1.15,benefitOf(s,'scholars',i))*tieOf(s,'scholars',i)*Math.min(1,have(s,'schools',i)*2)});
const A_=(B:any,k:string,i:number)=>B.stock[k]?.[i]||0;
export function budgetsMonth(s:any){adoptNew(s);mayorTaxes(s);const w=s.world,g=s.sim.game,me=g.player&&!g.player.over?playerRoot(w,g):null;const B=ensureBudgets(s),n=w.provinces.length;
 const roots=new Set<string>(w.provinces.map((_:any,i:number)=>sovereign(w,i)));
 if(s.sim.day%360===0||!Object.keys(B.ai).length)for(const rt of roots)if(rt!==me)B.ai[rt]=aiBudget(s,rt);
 if(s.sim.day%1800<30)for(const rt of roots)if(rt!==me)aiControl(s,rt);
 for(const k of Object.keys(B.ai))if(!roots.has(k))delete B.ai[k];
 if(me){const mine=new Set<number>(realm(w,me));for(const k of Object.keys(B.local))if(!mine.has(Number(k)))delete B.local[k];}
 let short=false;const kept:Record<string,number>={};
 for(let i=0;i<n;i++){const p=w.provinces[i],rt=sovereign(w,i),cap=capitalOf(w,g,rt),f=flowOf(s,i);let got:Budget|null=null;
  const cost=Math.round(p.population/100*SKEYS.reduce((t,k)=>t+(f.set[k]||0),0));
  const payer=g.treasury[i]>=cost?i:g.treasury[cap]>=cost?cap:-1;
  if(cost>0&&payer>=0){g.treasury[payer]-=cost;if(g.last?.[payer]){g.last[payer].works=(g.last[payer].works||0)+cost;g.last[payer].close-=cost;}got=f.got;if(f.kept>0)kept[rt]=(kept[rt]||0)+f.kept*p.population/100;}
  else if(cost>0){if(rt===me)short=true;}else got=f.got;
  for(const sv of SERVICES){const A=B.stock[sv.key],target=got?(got[sv.key]||0)/sv.max:0;A[i]=clamp(A[i]+(target-A[i])/sv.lag*(target<A[i]?1.5:1),0,1);}
  const L=B.learning;const T=taught(s,i);let aim=Math.min(100,10+T.schools+T.scholars);{/* suburbs: people who came out of a learned city bring their schooling, and the city's schools are a walk away */const sb=s.world.provinces[i].suburbs;if(sb){const pop=Math.max(1,s.world.provinces[i].population);let lift=0;for(const [c,n] of Object.entries<number>(sb)){const share=Math.min(1,n/pop),Lc=L[Number(c)]??10;if(Lc>aim)lift+=(Lc-aim)*share*.6;}aim=Math.min(100,aim+lift);}}L[i]=clamp(L[i]+(aim-L[i])/45,0,100);
  p.mortK=mortalityK(s,i);p.birthK=birthK(s,i);
  // the radio wins over whoever runs the town; a clergy that is paid for keeps the faith alive
  {const l=s.sim.leaders[p.id],o=l?g.officials?.[l.id]:null,h=b(s,'heralds',i);if(o&&Math.abs(h)>.1)o.loyal=clamp(o.loyal+h*.6,0,100);if(g.devout&&g.faith?.[i]>=0&&A_(B,'temples',i)>.05)g.devout[i]=clamp(g.devout[i]+Math.max(0,Math.min(1,b(s,'temples',i)))*.01,0,1);}}
 B.short=short;B.kept=kept;ripplesMonth(s);}
// How far a service has come on the money it gets: what it has built is `have`, what the money can keep up is `aim`.
export function progressOf(have:number,aim:number,lag:number):{done:number;years:number;way:'none'|'full'|'up'|'down'}{if(aim<.005&&have<.02)return {done:0,years:0,way:'none'};
 if(have>aim+.03)return {done:Math.round(have*100),years:lag/1.5*Math.log((have-aim)/.03)/12,way:'down'};if(have>=aim*.9)return {done:100,years:0,way:'full'};return {done:Math.round(have/aim*100),years:lag*Math.log((aim-have)/(aim*.1))/12,way:'up'};}
export function progressText(have:number,aim:number,lag:number){const p=progressOf(have,aim,lag),t=p.years<1?'within a year':`in about ${Math.round(p.years)} year${Math.round(p.years)===1?'':'s'}`;return p.way==='none'?'':p.way==='full'?'Built up fully for what you pay.':p.way==='up'?`Built ${p.done}% so far, nearly all of it ${t}.`:`Falling apart: too little is paid to keep what was built. Down to what you pay for ${t}.`;}
// --- the screen ----------------------------------------------------------------------------------------------------------
export function budgetView(s:any,where:number|string|'realm'){const w=s.world,g=s.sim.game,me=playerRoot(w,g)!,B=ensureBudgets(s),towns=realm(w,me);
 const at=where==='realm'?towns:typeof where==='string'?towns.filter((i:number)=>bossesOf(w,i).includes(where)):[where];
 const pop=at.reduce((t:number,i:number)=>t+w.provinces[i].population,0)||1;
 const val:Budget=where==='realm'?B.realm:typeof where==='string'?{...B.realm,...(B.node[where]||{})}:flowOf(s,where).set,own=where==='realm'?false:typeof where==='string'?!!B.node[where]:!!B.local[where];
 const avg=(f:(i:number)=>number)=>at.reduce((t:number,i:number)=>t+f(i)*w.provinces[i].population,0)/pop;
 const word=(k:string,aim:boolean)=>{const c:Record<string,number>={};for(const i of at){const x=readingOf(s,k,i,aim);c[x]=(c[x]||0)+w.provinces[i].population;}return Object.entries(c).sort((x,y)=>y[1]-x[1])[0]?.[0]||'about right';};
 const rows=SERVICES.map(sv=>{const hv=avg(i=>have(s,sv.key,i)),aim=(val[sv.key]||0)/sv.max;return {...sv,overText:sv.over,v:val[sv.key]||0,have:hv,aim,now:word(sv.key,false),then:word(sv.key,true),over:avg(i=>overOf(s,sv.key,i)),years:Math.max(.1,sv.lag*1.6/12)};});
 const flows=at.map((i:number)=>({i,f:flowOf(s,i)})),cost=Math.round(flows.reduce((t:number,x:any)=>t+w.provinces[x.i].population/100*SKEYS.reduce((u,k)=>u+(x.f.set[k]||0),0),0));
 const kept=Math.round(flows.reduce((t:number,x:any)=>t+w.provinces[x.i].population/100*x.f.kept,0)*(1+.25*Math.sin(s.sim.day/97)));/* a rumour, not an account */
 const govs=[...new Set(flows.flatMap((x:any)=>x.f.by))].map((id:any)=>({id,name:id.startsWith('t:')?w.provinces[Number(id.slice(2))].name:w.nodes[id]?.name||id,who:(()=>{const q=leaderAt(s,id.startsWith('t:')?Number(id.slice(2)):seatOfNode(s,id));return q?q.n+' '+q.f:'nobody';})()}));
 return {rows,cost,own,kept,govs,short:!!B.short,tech:Math.round(avg(i=>techOf(s,i))),industry:Math.round(avg(i=>industryOf(s,i))),econ:Math.round(avg(i=>econOf(s,i))),crime:Math.round(avg(i=>crimeOf(s,i))*100),learning:Math.round(avg(i=>learningOf(s,i))),life:Math.round(avg(i=>lifeExpectancy(s,i))),income:Math.round((avg(i=>incomeK(s,i))-1)*100),localCount:Object.keys(B.local).length+Object.keys(B.node).length};}
// --- events that pushing past a sweet spot makes likely (drawn like any other event) ------------------------------------------
const ov=(c:any,k:string)=>c.g.budgets?overOf(c.s,k,c.i):0;
export const BUDGET_EVENTS:any[]=[
 {id:'b:crime',cat:'People',w:(c:any)=>c.g.budgets?crimeOf(c.s,c.i)*3:0,make:(c:any)=>({text:`Gangs run the lower town of ${c.p.name}. The few watchmen there take their coin and look away.`,options:[
  {key:'purge',label:'Purge the watch and hire new men',detail:'Costly, and the streets are safer.',fx:{coin:-c.pop*.04,stab:3,mood:{able:2}},tone:'kind'},
  {key:'deal',label:'Make a quiet deal with the gang bosses',detail:'Calm returns, bought and paid for.',fx:{coin:-c.pop*.01,graft:1,stab:2,mood:{honest:-3}},tone:'cautious'},
  {key:'army',label:'Send soldiers into the streets',detail:'Order by force.',fx:{stab:-2,morale:-4,mood:{strong:3,just:-2}},tone:'harsh'}]})},
 {id:'b:brutal',cat:'People',w:(c:any)=>ov(c,'police')*3,make:(c:any)=>({text:`The watch of ${c.p.name} beat a carter to death over a toll he could not pay. The street is in uproar.`,options:[
  {key:'punish',label:'Hang the guilty watchmen',detail:'Justice is seen to be done; the watch is bitter and lazier for a while.',fx:{stab:3,loyal:-10,mood:{just:3}},tone:'kind'},
  {key:'cover',label:'Say he resisted',detail:'The watch stays loyal; the people know the truth.',fx:{stab:-5,mood:{honest:-3,just:-2}},tone:'harsh'},
  {key:'pay',label:'Pay the family and cut the watch',detail:'Blood money, and a smaller watch.',fx:{coin:-c.pop*.03,stab:1,mood:{generous:2}},tone:'cautious'}]})},
 {id:'b:prisons',cat:'Court',w:(c:any)=>ov(c,'courts')*3,make:(c:any)=>({text:`The prison of ${c.p.name} is full of men sentenced to years for stealing bread. Their families march on the government.`,options:[
  {key:'pardon',label:'Pardon the petty thieves',detail:'Families are grateful; judges grumble that the law means nothing.',fx:{stab:4,graft:1,mood:{generous:2,strong:-2}},tone:'kind'},
  {key:'uphold',label:'The law is the law',detail:'Order is kept; the bitterness lasts.',fx:{stab:-4,mood:{strong:2,just:-3}},tone:'harsh'},
  {key:'labour',label:'Send them to work on the walls',detail:'Free labour; hard to be forgiven.',fx:{works:.02,stab:-2,mood:{just:-1}},tone:'bold'}]})},
 {id:'b:idle',cat:'People',w:(c:any)=>ov(c,'relief')*2.5,make:(c:any)=>({text:`In ${c.p.name} the farmers say they cannot find hands at harvest: men live on relief and drink.`,options:[
  {key:'work',label:'Relief only for those who work',detail:'Harvest saved; the poor are angry.',fx:{food:c.pop*.3,stab:-3,mood:{generous:-2}},tone:'harsh'},
  {key:'keep',label:'Keep it as it is',detail:'The poor are content; the barns are emptier.',fx:{food:-c.pop*.3,stab:2,mood:{generous:2}},tone:'kind'}]})},
 {id:'b:waste',cat:'Court',w:(c:any)=>ov(c,'culture')*2,make:(c:any)=>({text:`Pamphlets in ${c.p.name} count the cost of your feasts against the price of bread.`,options:[
  {key:'cut',label:'Cancel the next festival',detail:'Seen as prudent; the young are disappointed.',fx:{coin:c.pop*.02,stab:-2,mood:{generous:-1,able:2}},tone:'cautious'},
  {key:'bread',label:'Give out bread at the next one',detail:'Costly, and well liked.',fx:{coin:-c.pop*.03,stab:3,mood:{liked:3}},tone:'kind'},
  {key:'jail',label:'Find the printers',detail:'The pamphlets stop.',fx:{stab:-1,mood:{strong:2,just:-3}},tone:'harsh'}]})},
 {id:'b:clergy',cat:'Faith',w:(c:any)=>ov(c,'temples')*2.5,make:(c:any)=>({text:`The rich temples of ${c.p.name} demand a say in who governs the town.`,options:[
  {key:'grant',label:'Give the priests a seat on the council',detail:'The faithful are pleased; your mayor less so.',fx:{stab:3,loyal:-8},tone:'kind'},
  {key:'refuse',label:'Refuse, and trim their purse',detail:'Your power is kept; the pulpits turn against you.',fx:{coin:c.pop*.02,nat:-1,mood:{strong:2}},tone:'harsh'}]})},
 {id:'b:lies',cat:'Court',w:(c:any)=>ov(c,'heralds')*2,make:(c:any)=>({text:`In ${c.p.name} people laugh at the radio news. A rhyme about your "great victories" is sung in every bar.`,options:[
  {key:'quiet',label:'Fewer proclamations',detail:'Your word will count for more, in time.',fx:{mood:{honest:3},loyal:-3},tone:'cautious'},
  {key:'ban',label:'Ban the rhyme',detail:'Everyone learns it now.',fx:{stab:-2,mood:{strong:1,liked:-2}},tone:'harsh'}]})},
 {id:'b:scholars',cat:'Learning',w:(c:any)=>(c.g.budgets?.learning?.[c.i]??0)>55?.6:0,make:(c:any)=>({text:`Scholars of ${c.p.name} ask leave to print books in the common tongue.`,options:[
  {key:'yes',label:'Let them print',detail:'Learning spreads faster; so do new ideas about how to rule.',fx:{works:.02,nat:-1,mood:{generous:2}},tone:'bold'},
  {key:'licence',label:'Only licensed books',detail:'Slower, and safer.',fx:{coin:c.pop*.01,mood:{strong:1}},tone:'cautious'}]})}];
// --- what a bar will do ---------------------------------------------------------------------------------------------------
// What paying for one service at a given level does to these towns once it is built up, against paying nothing: the same sums
// the month uses, so the screen can promise only what will happen. Rounded, because the court hears it from officials.
/** What a town pays at the basic rate, with none of the services counted: last month's receipts over what lifted them then. */
const plainPay=(s:any,i:number)=>{const g=s.sim.game,L=g.last?.[i];return L?.rate>.005?L.income/Math.max(.35,L.k||incomeK(s,i)):taxCoin(s,i,g.tax[i])/Math.max(.35,incomeK(s,i));/* the first month: nothing has been paid yet */};
/** Of every new coin of tax, what stays in the chest after the share for extra food and better fields. */
const keepOf=(s:any,i:number)=>{const g=s.sim.game,a=g.alloc?.[i];return a?1-(g.food[i]>s.world.provinces[i].population*12?0:a.granary)-(g.works[i]>=.5?0:a.works):1;};
const softCrime=(s:any,i:number,h:number)=>sizeOf(s.world.provinces[i])*Math.max(0,.5-h/needOf(s,'police',i))*.9;
/** The tax one service brings from one town: as planned at level `h` once it is built, or, without a level, what it brings now. */
function coinFrom(s:any,i:number,key:string,h?:number):number{const g=s.sim.game,now=h===undefined,at=now?have(s,key,i):h!,k=now?tieOf(s,key,i):linkOf(s,key,i),base=plainPay(s,i),lift=(x:number)=>x>0?x*k:x,up=benefitAt(s,key,i,at);
 switch(key){
  case 'police':return .35*(softCrime(s,i,0)-softCrime(s,i,at))*base;
  case 'markets':return GAIN.markets*lift(up)*base;
  case 'courts':return GAIN.courts*lift(Math.max(0,up))*base;
  case 'relief':{const r=at/needOf(s,key,i);return -.3*(r>1.2?Math.min(1,(r-1.2)/.8):0)*base;}
  case 'farms':return GAIN.farms*(now?g.growth?.farmland?.[i]||0:at)*k*base;
  case 'industry':{const own=Math.min(.5,(g.tradeSum?.[i]||0)*.06),is=g.growth?.industry?.[i]||0;return GAIN.industry*Math.max(0,(now?is:at)-own)*k*base;}
  case 'schools':case 'scholars':{if(now){const T=taught(s,i),all=T.schools+T.scholars,L=learningOf(s,i)-10;return all>0&&L>0?GAIN.learning*L*(T as any)[key]/all/90*base:0;}return GAIN.learning*learnAt(s,i,key,up)*k/90*base;}}
 return 0;}
const learnAt=(s:any,i:number,key:string,up:number)=>key==='schools'?55*Math.min(1.15,up):25*Math.min(1.15,up)*Math.min(1,have(s,'schools',i)*2);
const placesAt=(s:any,where:number|string|'realm')=>{const w=s.world,R=realm(w,playerRoot(w,s.sim.game)!);return where==='realm'?R:typeof where==='string'?R.filter((i:number)=>bossesOf(w,i).includes(where)):[where];};
/* months that pass after a service is built before it shows: children grow up, workshops and fields are laid out */
const AFTER:Record<string,number>={schools:45,scholars:45,farms:14,industry:14};
/** What a service does to the monthly balance: what it costs, what it brings in today, and what it should bring once built. */
export function moneyOf(s:any,where:number|string|'realm',key:string,v:number):{cost:number;now:number;later:number;years:number}{const sv=S_.get(key)!,h=v/sv.max,at=placesAt(s,where);let now=0,later=0,hv=0,n=0;
 for(const i of at){const k=keepOf(s,i),p=s.world.provinces[i].population;now+=coinFrom(s,i,key)*k;later+=coinFrom(s,i,key,h)*k;hv+=have(s,key,i)*p;n+=p;}
 return {cost:effectOf(s,where,key,v).cost,now,later,years:h>0?Math.max(progressOf(hv/Math.max(1,n),h,sv.lag+(AFTER[key]||0)*.6).years,AFTER[key]&&Math.abs(later-now)>.2*Math.abs(later)?2:0):0};}
/** That, in one line a player can read at a glance. */
export function moneyText(s:any,where:number|string|'realm',key:string,v:number):{text:string;now:number;later:number;today:string;then:string}{const m=moneyOf(s,where,key,v),sg=(x:number)=>(x>0?'+':x<0?'−':'')+Math.abs(Math.round(x)).toLocaleString('en-US'),a=Math.round(m.now-m.cost)||0,z=Math.round(m.later-m.cost)||0,y=Math.max(1,Math.round(m.years));
 const today=`${sg(a)} coin a month now`,then=Math.abs(z-a)<Math.max(1,Math.abs(a)*.08)?'':`about ${sg(z)} in ${y} year${y===1?'':'s'}`;return {now:a,later:z,today,then,text:today+(then?', '+then:'')};}
/** What it leads to over the years, in words. */
export function yearsText(s:any,where:number|string|'realm',key:string):{turned:string;helps:string}{const t=turnedOut(s,key,placesAt(s,where)),H=helpsOf(key),nm=(k:string)=>S_.get(k)!.label.toLowerCase(),list=(L:string[])=>L.map(nm).join(', ');
 return {turned:t==='better'?'It turned out better than planned.':t==='worse'?'It turned out worse than planned.':'',helps:`Over the years it also helps: ${list(H.up)}.${H.down.length?` It makes this harder: ${list(H.down)}.`:''} How much, nobody can tell: plans can turn out up to 40% better or worse.`};}
export function effectOf(s:any,where:number|string|'realm',key:string,v:number):{cost:number;coin:number;good:string[];bad:string[]}{const w=s.world,g=s.sim.game,sv=S_.get(key)!,at=placesAt(s,where);
 const h=v/sv.max,P=w.provinces,pop=at.reduce((t:number,i:number)=>t+P[i].population,0)||1,T={calm:0,life:0,coin:0,live:0,born:0,come:0,learn:0,crop:0,hold:0};
 for(const i of at){const n=P[i].population,k=linkOf(s,key,i),lift=(x:number)=>x>0?x*k:x,up=lift(benefitAt(s,key,i,h)),lo=lift(benefitAt(s,key,i,0)),d=up-lo,capd=lift(Math.min(1,benefitAt(s,key,i,h)))-lift(Math.min(1,benefitAt(s,key,i,0)));let life=(LIFE[key]||0)*(key==='relief'?capd:d),calm=(CALM[key]||0)*d;
  if(key==='police'){const c=softCrime(s,i,0)-softCrime(s,i,h);calm+=CRIME*c;life+=14*c;}
  if(key==='industry')life+=16*Math.max(0,h-Math.min(.5,(g.tradeSum?.[i]||0)*.06));if(key==='farms'){life+=4*h;T.crop+=60*h*k*n;}
  if(key==='schools'||key==='scholars')T.learn+=learnAt(s,i,key,benefitAt(s,key,i,h))*k*n;if(key==='walls')T.hold+=1+2*Math.max(0,up);
  if(key==='health'||key==='water')T.live+=n*.024*SAVES[key]*capd;if(key==='housing')T.born+=n*.038*BIRTHS.housing*capd;if(key==='relief')T.born+=n*.038*BIRTHS.relief*Math.max(0,capd);
  if(key==='settlers')T.come+=n*offerOf(s,i,h).paid;if(key==='housing')T.come+=n*.02*h*k;
  T.calm+=(calm+life*.3)*n;T.life+=life*n;T.coin+=coinFrom(s,i,key,h);}
 /* people are counted by officials, who are never quite right: every figure here may be a tenth off (guess) */
 const good:string[]=[],bad:string[]=[],put=(x:number,min:number,word:string)=>{const a=Math.abs(guess(s,x,where+'/'+key+'/'+word));if(Math.abs(x)<min||a<1)return;(x>0?good:bad).push(`${a>=10?'about ':''}${x>0?'+':'−'}${a.toLocaleString('en-US')} ${word}`);};
 put(T.come,1,'settlers a year');put(T.live,1,'lives saved a year');put(T.born,1,'babies a year');put(T.calm/pop,1,'calm');put(T.life/pop,2,'quality of life');put(T.learn/pop,1,'learning');
 if(h>0){if(key==='farms')good.unshift(`about +${Math.abs(guess(s,T.crop/pop,where+'/crop'))}% harvest`);if(key==='walls')good.push(`sieges take about ${(T.hold/Math.max(1,at.length)).toFixed(1)} times as long`);if(key==='heralds'&&!bad.length)good.push('mayors grow loyal');if(key==='temples'&&!bad.length)good.push('faith grows');if(key==='courts'&&!bad.length)good.push('officials steal less');}
 if(key==='settlers'&&v>0&&T.come<1){const i=at[0];bad.push('nobody comes: '+(g.war?.occ?.[i]!==undefined?'the enemy holds the town':(g.stab[i]??50)<30?'the town is too unhappy (it needs 30 calm)':P[i].population>=capacity(P[i])?'there is no room left':'the town has nothing to offer'));}
 return {cost:Math.round(pop/100*v+(key==='settlers'?Math.max(0,T.come)/12*FEE:0)),coin:T.coin,good,bad};}
/** What a town would pay at a rate, from what it paid last month. */
export function taxCoin(s:any,i:number,rate:number):number{const g=s.sim.game,L=g.last?.[i];return L?.rate>.005?L.income/L.rate*rate*(L.k?incomeK(s,i)/L.k:1)/* what it earns now, not what it earned then */:s.world.provinces[i].population*.2*rate*incomeK(s,i)*(1+GAIN.industry*(g.growth?.industry?.[i]||0))*.85;}
// What a tax rate does to these towns, against the ordinary 15%.
export function effectOfTax(s:any,where:number|'realm',tax:number):{good:string[];bad:string[]}{const w=s.world,g=s.sim.game,R=where==='realm'?realm(w,playerRoot(w,g)!):[where],P=w.provinces,pop=R.reduce((t:number,i:number)=>t+P[i].population,0)||1;
 const life=-(tax-.15)*220*.35,calm=-(tax-.15)*(tax>.15?170:140)+life*.3-(tax-.15)*(90+40)*.2;let coin=0,come=0;for(const i of R){coin+=taxCoin(s,i,tax);come+=P[i].population*(offerOf(s,i,0,tax).free-offerOf(s,i,0,.15).free);}
 const good=[`${Math.round(coin).toLocaleString('en-US')} coin of tax a month`],bad:string[]=[],sg=(x:number)=>(x>0?'+':'−')+Math.abs(Math.round(x)).toLocaleString('en-US');void pop;
 if(Math.abs(calm)>=1)(calm>0?good:bad).push(`${sg(calm)} calm`);if(Math.abs(life)>=2)(life>0?good:bad).push(`${sg(life)} quality of life`);if(come>=5)good.push(`about ${sg(guess(s,come,where+'/tax'))} settlers a year`);if(life<=-4)bad.push('people move away');return {good,bad};}
// How many a year a citizenship rule brings from other countries, against citizenship by grant only.
export const settlersByLaw=(s:any,R:number[],law:string)=>Math.round(R.reduce((t,i)=>t+s.world.provinces[i].population*(offerOf(s,i,0,undefined,law).free-offerOf(s,i,0,undefined,'grant').free),0)/10)*10;
/** What the court hears about paying `v` for a service: enough, too little or too much, for most of the people there. */
export function readingAt(s:any,where:number|string|'realm',key:string,v:number):string{const c:Record<string,number>={};for(const i of placesAt(s,where)){const x=readingOf(s,key,i,v);c[x]=(c[x]||0)+s.world.provinces[i].population;}return Object.entries(c).sort((x,y)=>y[1]-x[1])[0]?.[0]||'about right';}
/** The coming year for the people of the country, as officials expect it. */
export function peopleAhead(s:any):{born:number;die:number;come:number}{const w=s.world,P=w.provinces;let born=0,die=0,come=0;for(const i of realm(w,playerRoot(w,s.sim.game)!)){const v=vitalsOf(P[i]),o=offerOf(s,i);born+=v.born;die+=v.die;come+=P[i].population*(o.paid+o.free);}return {born:guess(s,born,'born'),die:guess(s,die,'die'),come:guess(s,come,'come')};}
