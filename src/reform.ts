// Changing how a realm is led after it has been founded. The people and the great families each have a view on who should
// rule, so a new way of choosing rulers unsettles the realm for a while. The way it is defended is only a matter of coin.
import {shift} from './calm.ts';import {clamp} from './core.ts';
import {YEAR,LEADERSHIP,SUCCESSION,DEFENSE,addEvent,heirs} from './sim.ts';
import {realm,capitalOf,validateCharter,playerRoot} from './game.ts';
export const REFORM_YEARS=5,CALM_NEEDED=30;
const SHOCK:Record<string,[number,number]>={council:[4,2],chief:[6,3],dynasty:[10,6]};
const ANGER:Record<string,[string,number,string]>={council:['nobles',25,'The old families'],chief:['nobles',10,'The old families'],dynasty:['commons',25,'The common people']};
const COST:Record<string,number>={militia:0,levy:.02,guard:.05};
export function reformPlan(s:any,rt:string,to:any){const w=s.world,sim=s.sim,g=sim.game,cap=capitalOf(w,g,rt),id=w.provinces[cap].id,now=sim.charters[id],l=realm(w,rt),next={lead:to.lead,succ:to.lead==='dynasty'?(to.succ==='election'&&now.lead!=='dynasty'?'eldest':to.succ):'election',defense:to.defense};
 const lead=next.lead!==now.lead,succ=next.lead==='dynasty'&&!lead&&next.succ!==now.succ,defense=next.defense!==now.defense,pop=l.reduce((t:number,i:number)=>t+w.provinces[i].population,0),coin=defense?Math.round(pop*COST[next.defense]):0,have=l.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0),last=g.reformedAt?.[rt],wait=last===undefined?0:REFORM_YEARS-(sim.day-last)/YEAR;
 const shock=lead?SHOCK[next.lead]:succ?[3,1]:[0,0],anger=lead?ANGER[next.lead]:null,seat=sim.leaders[id],q=seat?sim.people[seat.id-1]:null,kin=next.lead==='dynasty'&&q?heirs(sim,q,next.succ,cap):[];
 let no:string|null=null;if(!validateCharter(next))no='That is not a way to rule.';else if(!lead&&!succ&&!defense)no='This is how you rule already.';else if((lead||succ)&&wait>0)no=`You changed this recently. Wait ${wait<1?'less than a year':Math.ceil(wait)+' more years'}.`;else if((lead||succ)&&g.stab[cap]<CALM_NEEDED)no=`Your capital is too restless for this. It needs ${CALM_NEEDED}% stability and has ${Math.round(g.stab[cap])}%.`;else if(have<coin)no=`It costs ${coin.toLocaleString()} coin and you have ${Math.floor(have).toLocaleString()}.`;
 return {no,now,next,lead,succ,defense,coin,here:shock[0],wide:shock[1],anger,heir:kin[0]??null};}
export function reform(s:any,rt:string,to:any){const v=reformPlan(s,rt,to);if(v.no)throw Error(v.no);const w=s.world,sim=s.sim,g=sim.game,cap=capitalOf(w,g,rt),id=w.provinces[cap].id,l=realm(w,rt);
 let due=v.coin;for(const i of [cap,...l.filter((i:number)=>i!==cap)]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(due<=0)break;}
 for(const i of l)shift(g,i,-((i===cap?v.here:v.wide)));
 if(v.anger&&g.player&&rt===playerRoot(w,g))for(const f of g.factions||[]) /* the factions are the player's own */if(f.kind===v.anger[0])f.discontent=clamp(f.discontent+v.anger[1],0,95);
 sim.charters[id]={...v.next};if(g.player&&g.player.prov===cap)g.player.charter={...v.next};
 // the ruler stays; a council's first term starts now
 if(v.lead&&sim.leaders[id])sim.leaders[id].since=v.next.lead==='council'?sim.day:sim.leaders[id].since;
 if(v.lead||v.succ)(g.reformedAt??={})[rt]=sim.day;
 const did=[v.lead?`is now led by ${v.next.lead==='council'?'an elected council':v.next.lead==='chief'?'a chief elected for life':'a ruling family'}`:v.succ?`now passes to the ${v.next.succ==='eldest'?'eldest kin':v.next.succ==='ability'?'ablest kin':'kin the notables choose'}`:'',v.defense?`is defended by a ${DEFENSE[v.next.defense].toLowerCase()}`:''].filter(Boolean).join(' and '),text=`${w.provinces[cap].name} ${did}.`;addEvent(sim,sim.day,'charter',cap,sim.leaders[id]?[sim.leaders[id].id]:[],text);return text;}
void LEADERSHIP;void SUCCESSION;
