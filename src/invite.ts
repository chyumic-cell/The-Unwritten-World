// Inviting people from another court's town: criers, free land and paid passage. How many answer depends on how much better
// life is in your town than in theirs. They bring their culture, language and ethnicity, and take your town's standing
// They arrive as subjects of your realm: its citizenship law or your grant decides when they become citizens.
// Those who are not citizens where they live (subjects, and citizens of other countries) answer more readily, cost less to
// bring and are hardly missed by that ruler; its own citizens are harder to tempt, and their ruler resents losing them.
// Not while you are at war with them.
import {mixIn} from './offices.ts';
import {realm,playerRoot,capitalOf,sovereign} from './game.ts';
import {atWar} from './war.ts';
import {addOpinion} from './events.ts';
import {qolOf} from './growth.ts';
import {met} from './sight.ts';
import {addEvent} from './sim.ts';
import {updateBuildings} from './cities.ts';
import {citShare,setShare} from './citizens.ts';
export const INVITE_SHARES=[.01,.03,.05,.1,.25,.5];
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function willing(s:any,from:number,to:number){return clamp(.3+(qolOf(s,to).score-qolOf(s,from).score)/40,.1,1);}
export function inviteCost(n:number){return Math.round(n*1);}
// How many of those asked would come, citizens and others apart, what it costs and how much their ruler minds.
export function inviteCount(s:any,from:number,to:number,share:number){const w=s.world,g=s.sim.game,P=w.provinces,pop=P[from].population,cs=citShare(w,g,from),k=willing(s,from,to),ko=clamp(k+.3,.1,1);
 const nO=Math.floor(pop*clamp(share,0,1)*(1-cs)*ko),nC=Math.floor(pop*clamp(share,0,1)*cs*k),n=nO+nC;
 return {n,nC,nO,cost:Math.round(nC+nO*.6),anger:Math.round(Math.min(20,(n?1:0)+nC/80+nO/400))};}
export function inviteCheck(s:any,from:number){const w=s.world,g=s.sim.game,pr=playerRoot(w,g),rt=sovereign(w,from);if(!g.player||g.player.over)return 'No campaign.';if(rt===pr)return 'That town is yours already: use Resettle people instead.';
 if(!met(s,rt))return 'You have not met that country.';if(atWar(g,pr,rt))return 'You are at war with them: no one would cross.';if(w.provinces[from].population<100)return 'Too few people live there.';return '';}
export function invite(s:any,from:number,to:number,share:number){const w=s.world,g=s.sim.game,sim=s.sim,P=w.provinces,pr=playerRoot(w,g),rt=sovereign(w,from);const no=inviteCheck(s,from);if(no)throw Error(no);
 if(!realm(w,pr).includes(to))throw Error('Choose one of your own towns for them.');const c=inviteCount(s,from,to,share),n=c.n;if(n<1)throw Error('No one wants to come.');
 const cost=c.cost,purse=[capitalOf(w,g,pr),...realm(w,pr)],have=[...new Set(purse)].reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]||0),0);if(have<cost)throw Error(`Bringing ${n.toLocaleString()} people costs ${cost.toLocaleString()} coin; your country holds ${Math.floor(have).toLocaleString()}.`);
 let due=cost;for(const i of new Set(purse)){const t=Math.min(due,Math.max(0,g.treasury[i]||0));g.treasury[i]-=t;due-=t;if(due<=0)break;}
 const left=Math.max(1,P[from].population-n),cs=citShare(w,g,from);mixIn(w,g,from,to,n);setShare(w,g,from,clamp((cs*P[from].population-c.nC)/left,0,1));P[from].population-=n;P[to].population+=n;sim.ledger.moveOut[from]+=n;sim.ledger.moveIn[to]+=n;const anger=c.anger;addOpinion(g,rt,pr,-anger);updateBuildings(s);
 addEvent(sim,sim.day,'migration',to,[],`${n.toLocaleString()} people of ${P[from].name} answered the call and settled in ${P[to].name}.`);
 return `${n.toLocaleString()} people of ${P[from].name} came to ${P[to].name} (${cost.toLocaleString()} coin): ${c.nC.toLocaleString()} of their citizens and ${c.nO.toLocaleString()} who were not. ${P[capitalOf(w,g,rt)].name} ${anger>=5?'resents losing them':'hardly minds'} (−${anger}).`;}
