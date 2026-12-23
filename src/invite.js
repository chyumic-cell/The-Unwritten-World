// Inviting people from another court's town: criers, free land and paid passage. How many answer depends on how much better
// life is in your town than in theirs. They bring their culture, language and ethnicity, and take your town's standing
// (citizens in a citizens' town). Their ruler resents losing people. Not while you are at war with them.
import {mixIn} from './offices.js';
import {realm,playerRoot,capitalOf,sovereign} from './game.js';
import {atWar} from './war.js';
import {addOpinion} from './events.js';
import {qolOf} from './growth.js';
import {met} from './sight.js';
import {addEvent} from './sim.js';
import {updateBuildings} from './cities.js';
export const INVITE_SHARES=[.01,.03,.05,.1,.25,.5];
const clamp=(v       ,a       ,b       )=>Math.max(a,Math.min(b,v));
export function willing(s    ,from       ,to       ){return clamp(.3+(qolOf(s,to).score-qolOf(s,from).score)/40,.1,1);}
export function inviteCost(n       ){return Math.round(n*1);}
export function inviteCheck(s    ,from       ){const w=s.world,g=s.sim.game,pr=playerRoot(w,g),rt=sovereign(w,from);if(!g.player||g.player.over)return 'No campaign.';if(rt===pr)return 'That town is yours already: use Resettle people instead.';
 if(!met(s,rt))return 'You have not met that court.';if(atWar(g,pr,rt))return 'You are at war with them: no one would cross.';if(w.provinces[from].population<100)return 'Too few people live there.';return '';}
export function invite(s    ,from       ,to       ,share       ){const w=s.world,g=s.sim.game,sim=s.sim,P=w.provinces,pr=playerRoot(w,g),rt=sovereign(w,from);const no=inviteCheck(s,from);if(no)throw Error(no);
 if(!realm(w,pr).includes(to))throw Error('Choose one of your own towns for them.');const n=Math.floor(P[from].population*clamp(share,0,1)*willing(s,from,to));if(n<1)throw Error('No one wants to come.');
 const cost=inviteCost(n),purse=[capitalOf(w,g,pr),...realm(w,pr)],have=[...new Set(purse)].reduce((t       ,i       )=>t+Math.max(0,g.treasury[i]||0),0);if(have<cost)throw Error(`Bringing ${n.toLocaleString()} people costs ${cost.toLocaleString()} coin; your realm holds ${Math.floor(have).toLocaleString()}.`);
 let due=cost;for(const i of new Set(purse)){const t=Math.min(due,Math.max(0,g.treasury[i]||0));g.treasury[i]-=t;due-=t;if(due<=0)break;}
 mixIn(w,g,from,to,n);P[from].population-=n;P[to].population+=n;sim.ledger.moveOut[from]+=n;sim.ledger.moveIn[to]+=n;const anger=Math.round(Math.min(20,2+n/80));addOpinion(g,rt,pr,-anger);updateBuildings(s);
 addEvent(sim,sim.day,'migration',to,[],`${n.toLocaleString()} people of ${P[from].name} answered the call and settled in ${P[to].name}.`);
 return `${n.toLocaleString()} people of ${P[from].name} came to ${P[to].name} (${cost.toLocaleString()} coin). ${P[capitalOf(w,g,rt)].name} resents losing them (−${anger}).`;}
