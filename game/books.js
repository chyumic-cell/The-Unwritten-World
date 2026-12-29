// The player's account book, and the changes a player is trying out in the Treasury.
// Every coin is counted as it moves: the month's work is done step by step, and after each step the difference in the
// country's chests is written down under that step's name. What the book says is therefore what happened, never a guess.
import {playerRoot,realm,capitalOf,ownRules,setRealmTax,setRealmAlloc,setLocalPolicy,hoardLeak,GUARD_COST} from './game.js';
import {flowOf,setBudget,ensureBudgets,taxCoin} from './budgets.js';import {offerOf,FEE} from './settlers.js';import {setCustoms,customsOf} from './citytrade.js';import {tradeIncome} from './trade.js';import {colonyView} from './colonies.js';
                                                                                                                                     
/** In the order they are read. What can be foretold comes first; the last two cannot. */
export const LINES                =[['tax','Taxes'],['trade','Trade'],['colonies','Colonies'],['services','Services'],['army','Armies'],['guards','Guards'],['food','Extra food'],['fields','Better fields'],['settlers','Settlers'],['ministries','Ministries'],['idle','Idle coin lost'],['events','Events and answers'],['other','Everything else']];
                                                                                                               
const chest=(s    ,rt       )=>realm(s.world,rt).reduce((t       ,i       )=>t+(s.sim.game.treasury[i]||0),0);
const open=(s    )                               =>{const g=s.sim.game;if(!g.player||g.player.over)return null;const rt=playerRoot(s.world,g);return rt?{g,rt,B:(g.books??={at:null,run:{},last:null,day:0})}:null;};
const put=(B      ,k     ,n       )=>{if(Math.abs(n)>1e-6)B.run[k]=(B.run[k]||0)+n;};
/** What has moved since the last time it was asked belongs to `k`. */
export function tally(s    ,k     ){const o=open(s);if(!o)return;const now=chest(s,o.rt);if(o.B.at!==null)put(o.B,k,now-o.B.at);o.B.at=now;}
/** The month's taxes, guards, food and fields, as the towns' own ledgers have them. */
export function tallyTowns(s    ){const o=open(s);if(!o)return;const {g,rt,B}=o,now=chest(s,rt);let sum=0;for(const i of realm(s.world,rt)){const L=g.last[i];put(B,'tax',L.income);put(B,'guards',-L.guards);put(B,'food',-L.granary);put(B,'fields',-L.works);sum+=L.income-L.guards-L.granary-L.works;}if(B.at!==null)put(B,'other',now-B.at-sum);B.at=now;}
export function closeBooks(s    ){const o=open(s);if(!o)return;tally(s,'other');o.B.last=o.B.run;o.B.run={};o.B.day=s.sim.day;}
export const lastMonth=(s    )=>open(s)?.B.last||null;

// ---- changes that are being tried out ---------------------------------------------------------------------------------
                                                     
/** Nothing here is in force until it is applied. `all` is the whole country, `town` the places that are given rules of their own. */
                                                                                                                
export const blank=()      =>({all:{},town:{},serve:{}});
const same=(a       ,b       )=>Math.abs(a-b)<.0005;
/** The rules one town lives by, with what is being tried out. Without a town: the whole country's. */
export function rulesOf(s    ,d           ,i=-1)                {const g=s.sim.game,cap=capitalOf(s.world,g,playerRoot(s.world,g)),at=i<0?cap:i,own=at!==cap&&ownRules(g,at),T=at===cap?{}:d?.town[at]||{},A=own?{}:d?.all||{},M=g.mayorTax?.[at];
 return {tax:T.tax??A.tax??M?.set??g.tax[at],food:T.food??A.food??g.alloc[at].granary,fields:T.fields??A.fields??g.alloc[at].works};}
export function serviceAt(s    ,d           ,where       ,k       ,now       ){return d?.serve[where]?.[k]??now;}
/** Is anything different from what is in force? What was put back by hand is no change. */
export function changed(s    ,d      )        {const g=s.sim.game,a=rulesOf(s,null);for(const k of ['tax','food','fields']         )if(d.all[k]!==undefined&&!same(d.all[k] ,a[k]))return true;
 for(const [i,t] of Object.entries(d.town)){const was=rulesOf(s,null,Number(i));for(const k of ['tax','food','fields']         )if(t[k]!==undefined&&!same(t[k] ,was[k]))return true;}
 if(d.duty!==undefined&&!same(d.duty,customsOf(g,playerRoot(s.world,g) )))return true;const B=ensureBudgets(s);
 for(const [w,t] of Object.entries(d.serve))for(const [k,v] of Object.entries(t))if(!same(v,standing(s,B,w,k)))return true;return false;}
const standing=(s    ,B    ,w       ,k       )       =>w==='realm'?B.realm[k]||0:/^\d+$/.test(w)?flowOf(s,Number(w)).set[k]||0:B.node[w]?.[k]??B.realm[k]??0;
/** Puts what was tried out in force. Only what was really changed is written. */
export function applyDraft(s    ,d      ){const g=s.sim.game,B=ensureBudgets(s),a=rulesOf(s,null);
 if(d.all.tax!==undefined&&!same(d.all.tax,a.tax))setRealmTax(s,d.all.tax);if(d.all.food!==undefined&&!same(d.all.food,a.food)||d.all.fields!==undefined&&!same(d.all.fields,a.fields))setRealmAlloc(s,{granary:d.all.food??a.food,works:d.all.fields??a.fields});
 for(const [k,t] of Object.entries(d.town)){const i=Number(k),was=rulesOf(s,null,i),p    ={};if(!realm(s.world,playerRoot(s.world,g) ).includes(i))continue;if(t.tax!==undefined&&!same(t.tax,was.tax))p.tax=t.tax;if(t.food!==undefined&&!same(t.food,was.food)||t.fields!==undefined&&!same(t.fields,was.fields))p.alloc={granary:t.food??was.food,works:t.fields??was.fields};if(Object.keys(p).length)setLocalPolicy(s,i,p);}
 if(d.duty!==undefined&&!same(d.duty,customsOf(g,playerRoot(s.world,g) )))setCustoms(s,d.duty);
 for(const [w,t] of Object.entries(d.serve))for(const [k,v] of Object.entries(t))if(!same(v,standing(s,B,w,k)))setBudget(s,/^\d+$/.test(w)?Number(w):w,k,v);}
/** What the services cost with the changes in place: the same sums the month uses. */
function withServices   (s    ,d           ,f      )  {const g=s.sim.game,B=ensureBudgets(s);if(!d||!Object.keys(d.serve).length)return f();
 const T={...B,realm:{...B.realm,...d.serve.realm},node:{...B.node},local:{...B.local}}       ;for(const [w,t] of Object.entries(d.serve))if(w!=='realm'){const at=/^\d+$/.test(w)?T.local:T.node;at[w]={...at[w],...t};}
 g.budgets=T;try{return f();}finally{g.budgets=B;}}
/** The coming month, line by line, if nothing unforeseen happens. */
export function forecast(s    ,d           =null)                                                {const w=s.world,g=s.sim.game,rt=playerRoot(w,g) ,R=realm(w,rt),was=lastMonth(s),out                             ={};const add=(k     ,n       )=>{out[k]=(out[k]||0)+n;};
 for(const i of R){const q=rulesOf(s,d,i),M=g.mayorTax?.[i],P=w.provinces[i],coin=taxCoin(s,i,Math.max(0,q.tax+(M?M.now-M.set:0)));add('tax',coin);add('food',g.food[i]>P.population*12?0:-coin*q.food);add('fields',g.works[i]>=.5?0:-coin*q.fields);add('guards',-P.population*GUARD_COST[s.sim.charters[P.id].defense]);}
 withServices(s,d,()=>{for(const i of R){const set=flowOf(s,i).set,n=w.provinces[i].population;add('services',-n/100*Object.values(set).reduce((t       ,v    )=>t+(v||0),0));if(set.settlers>0)add('settlers',-n/12*offerOf(s,i,set.settlers/.75).paid*FEE);}});
 out.army=was?was.army||0:-(g.war?.armies||[]).filter((a    )=>a.owner===rt).reduce((t       ,a    )=>t+a.str*.12,0);out.trade=was?was.trade||0:tradeIncome(s,rt);out.colonies=was?was.colonies||0:colonyView(s).reduce((t       ,q    )=>t+q.goods,0);out.ministries=was?.ministries||0;out.idle=-hoardLeak(s,rt).leak;
 let net=0;for(const k of Object.keys(out)          ){out[k]=Math.round(out[k] );net+=out[k] ;}return {lines:out,net};}
