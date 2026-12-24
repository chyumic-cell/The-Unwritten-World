// Public spending, service by service. Each service is a bar from nothing to a most-a-court-can-spend, in coin a month for
// every 100 people, set for the whole realm and changed for any town on its own. Money does not work at once: what a town has
// (its schools, its watch, its hospitals) builds up toward what it is paid for over months or, for schools, many years, and
// falls away the same way when the money stops. Most services are simply better the more they get, at a price; some have a
// sweet spot beyond which they do harm: a watch that is too strong beats people, courts that are too busy jail them for
// nothing, temples that are too rich grow proud, relief that is too generous keeps men from work.
// What a town has moves its stability, its quality of life (and so who moves in), its tax receipts, how long its people
// live, how learned they are, how corrupt its officials are, and how long its walls hold. Pushing a service past its sweet
// spot also makes some events likely (see BUDGET_EVENTS), and those can cost more than the money.
import {clamp} from './core.js';
import {realm,sovereign,capitalOf,playerRoot} from './game.js';
                                                                                                         
// max: coin a month for every 100 people at the top of the bar; lag: months for what a town has to get most of the way to
// what it is paid for; sweet: share of the bar beyond which more does harm (1 means never)
export const SERVICES          =[
 {key:'schools',label:'Schools',note:'Children learn to read and reckon. Nothing shows for ten years or more; then towns earn more and run better.',max:2,lag:150,sweet:1,over:''},
 {key:'scholars',label:'Libraries and scholars',note:'Higher learning. Even slower than schools, and it builds on them.',max:1.2,lag:200,sweet:1,over:''},
 {key:'health',label:'Healers and hospitals',note:'People live longer and fewer die of sickness. Takes a few years.',max:2,lag:30,sweet:1,over:''},
 {key:'water',label:'Clean water and drains',note:'Wells, sewers and clean streets. Fewer fevers and plagues; longer lives.',max:1.5,lag:40,sweet:1,over:''},
 {key:'police',label:'Town watch',note:'Less crime and calmer streets, quickly. Too strong a watch beats people and is hated.',max:1.5,lag:6,sweet:.55,over:'The watch is too strong: there are beatings and arrests without cause.'},
 {key:'courts',label:'Courts and judges',note:'Fair judgements and honest officials. Too many courts send people to prison for years over nothing.',max:1,lag:12,sweet:.6,over:'The courts are too busy: harsh sentences for small things.'},
 {key:'relief',label:'Poor relief',note:'Bread and shelter for those in need. Too much keeps some men from work.',max:1.5,lag:3,sweet:.7,over:'Relief is so generous that some stop working.'},
 {key:'housing',label:'Housing',note:'New streets and cheap rents keep the cost of living down. People move in.',max:1.6,lag:24,sweet:1,over:''},
 {key:'markets',label:'Markets and fairs',note:'Trade and tax receipts grow, and the town is livelier.',max:1.5,lag:12,sweet:1,over:''},
 {key:'farms',label:'Farming help',note:'Better farms feed more people.',max:.6,lag:24,sweet:1,over:''},
 {key:'industry',label:'Workshops and industry',note:'Jobs, and more tax receipts.',max:.9,lag:24,sweet:1,over:''},
 {key:'settlers',label:'Settler incentives',note:'Free land and tools for newcomers. Works quickly.',max:.75,lag:2,sweet:1,over:''},
 {key:'culture',label:'Festivals and arts',note:'People are happier and like you more. Too lavish and it is seen as waste.',max:1,lag:6,sweet:.7,over:'Feasts and shows are so lavish that people call it waste.'},
 {key:'temples',label:'Temples and clergy',note:'Comfort and calm, and a stronger faith. Too rich a clergy grows proud and meddles.',max:1,lag:12,sweet:.6,over:'The clergy has grown rich and proud, and meddles in your affairs.'},
 {key:'walls',label:'Walls and militia',note:'Sieges take longer and the town is harder to take.',max:1,lag:36,sweet:1,over:''},
 {key:'heralds',label:'Heralds and news',note:'Your word reaches every town: officials stay loyal. Too much and people stop believing you.',max:.6,lag:4,sweet:.6,over:'There is so much official news that people have stopped believing it.'}];
export const SKEYS=SERVICES.map(x=>x.key);
const S_=new Map(SERVICES.map(x=>[x.key,x]));
                                         
export function ensureBudgets(s    ){const g=s.sim.game,n=s.world.provinces.length;const B=(g.budgets??={realm:null,local:{},stock:{},learning:[]});
 for(const k of SKEYS){B.stock[k]??=[];while(B.stock[k].length<n)B.stock[k].push(0);}while(B.learning.length<n)B.learning.push(10);
 if(!B.realm){B.realm={};for(const k of SKEYS)B.realm[k]=0;
  // a realm that ran the old programmes keeps them, at the same share of their bar
  const old=g.growth?.policy||{},map                      ={farm:'farms',industry:'industry',settlers:'settlers',housing:'housing',health:'health',schools:'schools',markets:'markets'};
  for(const [o,k] of Object.entries(map))if(old[o])B.realm[k]=Math.round(S_.get(k) .max*old[o]/3*10)/10;if(old.grand){B.realm.culture=Math.round(old.grand/3*10)/10;B.realm.housing=Math.max(B.realm.housing,Math.round(1.6*old.grand/3*10)/10);}
  for(const k of SKEYS)B.realm[k]=Math.min(S_.get(k) .max,B.realm[k]);
  // what the old programmes had already built is there from the first day
  const me=g.player&&!g.player.over?playerRoot(s.world,g):null;if(me)for(const i of realm(s.world,me))for(const k of SKEYS)B.stock[k][i]=B.realm[k]/S_.get(k) .max;
  if(g.growth?.policy)for(const o of Object.keys(map).concat('grand'))g.growth.policy[o]=0;}
 return B;}
// what one town is paid, per 100 people a month, for each service: its own figure if it has one, else the realm's
export function budgetOf(s    ,i       )       {const B=ensureBudgets(s),own=B.local[i]||{},out       ={};for(const k of SKEYS)out[k]=own[k]??B.realm[k]??0;return out;}
export function setBudget(s    ,where               ,key       ,v       ){const g=s.sim.game,w=s.world,me=playerRoot(w,g);if(!me)throw Error('No realm');const sv=S_.get(key);if(!sv)throw Error('No such service');
 if(!(v>=0&&v<=sv.max+1e-9))throw Error(`Between 0 and ${sv.max} coin per 100 people a month.`);const B=ensureBudgets(s);v=Math.round(v*100)/100;
 if(where==='realm'){B.realm[key]=v;return;}if(!realm(w,me).includes(where))throw Error('Not your town');(B.local[where]??={})[key]=v;}
export function clearLocal(s    ,i       ){delete ensureBudgets(s).local[i];}
// how good a service is for a town, from what it has (0..1 of the bar): rises to 1 at the sweet spot, then falls, below zero at the top
export function benefit(key       ,have       ){const sv=S_.get(key) ;if(have<=sv.sweet)return have/sv.sweet;return 1-(have-sv.sweet)/(1-sv.sweet)*2;}
export const overOf=(key       ,have       )=>{const sv=S_.get(key) ;return sv.sweet<1&&have>sv.sweet+.05?(have-sv.sweet)/(1-sv.sweet):0;};
const have=(s    ,k       ,i       )=>s.sim.game.budgets?.stock?.[k]?.[i]??0;
const b=(s    ,k       ,i       )=>benefit(k,have(s,k,i));
// --- what the services do, read by the rest of the game --------------------------------------------------------------
// learning, 0..100: grows slowly toward what the schools and scholars can give
export const learningOf=(s    ,i       )=>s.sim.game.budgets?.learning?.[i]??10;
// tax receipts: learned people and busy markets earn more; courts keep officials honest; too much relief, less work
export function incomeK(s    ,i       ){if(!s.sim.game.budgets)return 1;return 1+.3*(learningOf(s,i)-10)/90+.12*b(s,'markets',i)+.06*Math.max(0,b(s,'courts',i))-.1*overOf('relief',have(s,'relief',i));}
// deaths: healers and clean water save lives
export function mortalityK(s    ,i       ){if(!s.sim.game.budgets)return 1;return clamp(1-.22*b(s,'health',i)-.16*b(s,'water',i)-.05*learningOf(s,i)/100,.55,1.2);}
export const lifeExpectancy=(s    ,i       )=>Math.round(1/(.024*mortalityK(s,i)));
// sieges: walls and militia make them slower
export const wallsK=(s    ,i       )=>1/(1+.8*Math.max(0,b(s,'walls',i)));
// quality of life (who moves in): lines for the town's list
export function qolParts(s    ,i       ){if(!s.sim.game.budgets)return [];const L                  =[['Housing',10*b(s,'housing',i)],['Markets and fairs',6*b(s,'markets',i)],['Healers and hospitals',5*b(s,'health',i)],['Clean water',4*b(s,'water',i)],
 ['Schools',3*b(s,'schools',i)+2*b(s,'scholars',i)],['Festivals and arts',4*b(s,'culture',i)],['Poor relief',5*Math.min(1,b(s,'relief',i))],['Safe streets',6*b(s,'police',i)],['Settler incentives',12*b(s,'settlers',i)]];
 return L.filter(x=>Math.abs(x[1])>=.5).map(x=>({label:x[0],v:Math.round(x[1])}));}
// stability: lines for the town's list
export function calmParts(s    ,i       )                  {if(!s.sim.game.budgets)return [];return [['Town watch',6*b(s,'police',i)],['Courts',3*b(s,'courts',i)],['Poor relief',4*b(s,'relief',i)],['Festivals and arts',3*b(s,'culture',i)],['Temples and clergy',3*b(s,'temples',i)],['Heralds and news',2*b(s,'heralds',i)]];}
// --- once a month: pay, let what towns have follow the money, grow learning --------------------------------------------
export function budgetsMonth(s    ){const w=s.world,g=s.sim.game,me=g.player&&!g.player.over?playerRoot(w,g):null;if(!me)return;const B=ensureBudgets(s),n=w.provinces.length,mine=new Set        (realm(w,me)),cap=capitalOf(w,g,me);
 for(const k of Object.keys(B.local))if(!mine.has(Number(k)))delete B.local[k];
 let short=false;
 for(let i=0;i<n;i++){const p=w.provinces[i];let paid            =null;
  if(mine.has(i)){const want=budgetOf(s,i),cost=Math.round(p.population/100*SKEYS.reduce((t,k)=>t+want[k],0));
   const payer=g.treasury[i]>=cost?i:g.treasury[cap]>=cost?cap:-1;
   if(cost>0&&payer>=0){g.treasury[payer]-=cost;if(g.last?.[payer]){g.last[payer].works=(g.last[payer].works||0)+cost;g.last[payer].close-=cost;}paid=want;}else if(cost>0)short=true;else paid=want;}
  for(const sv of SERVICES){const A=B.stock[sv.key],target=paid?(paid[sv.key]||0)/sv.max:0;A[i]=clamp(A[i]+(target-A[i])/sv.lag*(target<A[i]?1.5:1),0,1);}
  const L=B.learning,aim=10+55*benefit('schools',B.stock.schools[i])+25*benefit('scholars',B.stock.scholars[i])*Math.min(1,B.stock.schools[i]*2);L[i]=clamp(L[i]+(aim-L[i])/90,0,100);
  p.mortK=mortalityK(s,i);}
 B.short=short;}
// --- the screen ----------------------------------------------------------------------------------------------------------
export function budgetView(s    ,where               ){const w=s.world,g=s.sim.game,me=playerRoot(w,g) ,B=ensureBudgets(s),towns=realm(w,me),at=where==='realm'?towns:[where];
 const pop=at.reduce((t       ,i       )=>t+w.provinces[i].population,0)||1,pick=(i       )=>where==='realm'?(B.local[i]?budgetOf(s,i):B.realm):budgetOf(s,i);
 const val=where==='realm'?B.realm:budgetOf(s,where),own=where!=='realm'&&!!B.local[where];
 const avg=(f                   )=>at.reduce((t       ,i       )=>t+f(i)*w.provinces[i].population,0)/pop;
 const rows=SERVICES.map(sv=>{const hv=avg(i=>have(s,sv.key,i)),aim=(val[sv.key]||0)/sv.max;return {...sv,overText:sv.over,v:val[sv.key]||0,have:hv,aim,over:overOf(sv.key,hv),overAim:overOf(sv.key,aim),years:Math.max(.1,sv.lag*1.6/12)};});
 const cost=Math.round(at.reduce((t       ,i       )=>t+w.provinces[i].population/100*SKEYS.reduce((u,k)=>u+(pick(i)[k]||0),0),0));
 return {rows,cost,own,short:!!B.short,learning:Math.round(avg(i=>learningOf(s,i))),life:Math.round(avg(i=>lifeExpectancy(s,i))),income:Math.round((avg(i=>incomeK(s,i))-1)*100),localCount:Object.keys(B.local).length};}
// --- events that pushing past a sweet spot makes likely (drawn like any other event) ------------------------------------------
const hv=(c    ,k       )=>c.g.budgets?.stock?.[k]?.[c.i]??0;
export const BUDGET_EVENTS      =[
 {id:'b:brutal',cat:'People',w:(c    )=>overOf('police',hv(c,'police'))*3,make:(c    )=>({text:`The watch of ${c.p.name} beat a carter to death over a toll he could not pay. The street is in uproar.`,options:[
  {key:'punish',label:'Hang the guilty watchmen',detail:'Justice is seen to be done; the watch is bitter and lazier for a while.',fx:{stab:3,loyal:-10,mood:{just:3}},tone:'kind'},
  {key:'cover',label:'Say he resisted',detail:'The watch stays loyal; the people know the truth.',fx:{stab:-5,mood:{honest:-3,just:-2}},tone:'harsh'},
  {key:'pay',label:'Pay the family and cut the watch',detail:'Blood money, and a smaller watch.',fx:{coin:-c.pop*.03,stab:1,mood:{generous:2}},tone:'cautious'}]})},
 {id:'b:prisons',cat:'Court',w:(c    )=>overOf('courts',hv(c,'courts'))*3,make:(c    )=>({text:`The prison of ${c.p.name} is full of men sentenced to years for stealing bread. Their families march on the court.`,options:[
  {key:'pardon',label:'Pardon the petty thieves',detail:'Families are grateful; judges grumble that the law means nothing.',fx:{stab:4,graft:1,mood:{generous:2,strong:-2}},tone:'kind'},
  {key:'uphold',label:'The law is the law',detail:'Order is kept; the bitterness lasts.',fx:{stab:-4,mood:{strong:2,just:-3}},tone:'harsh'},
  {key:'labour',label:'Send them to work on the walls',detail:'Free labour; hard to be forgiven.',fx:{works:.02,stab:-2,mood:{just:-1}},tone:'bold'}]})},
 {id:'b:idle',cat:'People',w:(c    )=>overOf('relief',hv(c,'relief'))*2.5,make:(c    )=>({text:`In ${c.p.name} the farmers say they cannot find hands at harvest: men live on relief and drink.`,options:[
  {key:'work',label:'Relief only for those who work',detail:'Harvest saved; the poor are angry.',fx:{food:c.pop*.3,stab:-3,mood:{generous:-2}},tone:'harsh'},
  {key:'keep',label:'Keep it as it is',detail:'The poor are content; the barns are emptier.',fx:{food:-c.pop*.3,stab:2,mood:{generous:2}},tone:'kind'}]})},
 {id:'b:waste',cat:'Court',w:(c    )=>overOf('culture',hv(c,'culture'))*2,make:(c    )=>({text:`Pamphlets in ${c.p.name} count the cost of your feasts against the price of bread.`,options:[
  {key:'cut',label:'Cancel the next festival',detail:'Seen as prudent; the young are disappointed.',fx:{coin:c.pop*.02,stab:-2,mood:{generous:-1,able:2}},tone:'cautious'},
  {key:'bread',label:'Give out bread at the next one',detail:'Costly, and well liked.',fx:{coin:-c.pop*.03,stab:3,mood:{liked:3}},tone:'kind'},
  {key:'jail',label:'Find the printers',detail:'The pamphlets stop.',fx:{stab:-1,mood:{strong:2,just:-3}},tone:'harsh'}]})},
 {id:'b:clergy',cat:'Faith',w:(c    )=>overOf('temples',hv(c,'temples'))*2.5,make:(c    )=>({text:`The rich temples of ${c.p.name} demand a say in who governs the town.`,options:[
  {key:'grant',label:'Give the priests a seat on the council',detail:'The faithful are pleased; your mayor less so.',fx:{stab:3,loyal:-8},tone:'kind'},
  {key:'refuse',label:'Refuse, and trim their purse',detail:'Your power is kept; the pulpits turn against you.',fx:{coin:c.pop*.02,nat:-1,mood:{strong:2}},tone:'harsh'}]})},
 {id:'b:lies',cat:'Court',w:(c    )=>overOf('heralds',hv(c,'heralds'))*2,make:(c    )=>({text:`In ${c.p.name} people laugh at the heralds. A rhyme about your "great victories" is sung in every tavern.`,options:[
  {key:'quiet',label:'Fewer proclamations',detail:'Your word will count for more, in time.',fx:{mood:{honest:3},loyal:-3},tone:'cautious'},
  {key:'ban',label:'Ban the rhyme',detail:'Everyone learns it now.',fx:{stab:-2,mood:{strong:1,liked:-2}},tone:'harsh'}]})},
 {id:'b:scholars',cat:'Learning',w:(c    )=>(c.g.budgets?.learning?.[c.i]??0)>55?.6:0,make:(c    )=>({text:`Scholars of ${c.p.name} ask leave to print books in the common tongue.`,options:[
  {key:'yes',label:'Let them print',detail:'Learning spreads faster; so do new ideas about how to rule.',fx:{works:.02,nat:-1,mood:{generous:2}},tone:'bold'},
  {key:'licence',label:'Only licensed books',detail:'Slower, and safer.',fx:{coin:c.pop*.01,mood:{strong:1}},tone:'cautious'}]})}];
