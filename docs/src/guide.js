// The guide bar: one line at the top that always says what can be done next, with a button that does it.
// It only points at things that exist in the game; it never plays for the player.
import {openOf} from './desk.js';
import {danger} from './capital.js';
import {realm,playerRoot,openDecisions,capitalOf,realmName} from './game.js';
import {councilView,officers,hasWork} from './council.js';
import {household,unready} from './people.js';
import {ensureWar} from './war.js';
                                                                                              
// A line the player has put away stays away: idle-team lines for the whole campaign, the others for a year.
export function putAway(g    ,key       ,day       ,years       ){(g.quiet??={})[key]=years?day+years*360:-1;}
export function nextSteps(s    ,speed       )       {const g=s.sim.game,w=s.world,out       =[];if(!g.player||g.player.over)return out;officers(g);const rt=playerRoot(w,g) ,mine=realm(w,rt),W=ensureWar(g),wars=openOf(W.wars).filter((x    )=>x.open&&(x.a===rt||x.b===rt));
 const asks=openDecisions(g).filter((d    )=>mine.includes(d.prov));if(asks.length)out.push({text:asks.length===1?'Someone is waiting for your answer.':`${asks.length} people are waiting for your answer.`,button:'Answer',go:'tab:decisions',hot:true});
 const taken=W.armies.find((a    )=>a.siege>0&&!a.path.length&&mine.includes(a.at)&&wars.some((q    )=>q.a===a.owner||q.b===a.owner));if(taken)out.push({text:`${w.provinces[taken.at].name} is under siege!${mine.length===1?' If it falls, the game is over.':''}`,button:'Peace terms',go:'tab:war:Wars',hot:true});
 if(wars.length&&!W.armies.some((a    )=>a.owner===rt))out.push({text:'You are at war and have no army.',button:'Raise an army',go:'tab:war:Raise an army',hot:true});
 else if(wars.length){const f=wars[0].a===rt?wars[0].b:wars[0].a;out.push({text:`You are at war with ${realmName(w,g,f)}.`,button:'Armies and peace',go:'tab:war',key:'war:'+f,years:1});}
 const kin=household(s).filter(k=>['You, the ruler','Your child'].includes(k.rel)&&!unready(s,k.q));if(kin.length)out.push({text:kin[0].rel.startsWith('You,')?'You are not married.':`Your child ${kin[0].q.n} is grown and unmarried.`,button:'Find spouse',go:'tab:family',key:'wed:'+kin[0].q.id,years:1});
 const D=mine.length>1?danger(s,rt):'none';if(D!=='none')out.unshift({text:D==='near'?'An enemy army is next to your capital.':'Your capital is in danger of falling.',button:'Move the court',go:'tab:government:Your capital',hot:true});
 const c=councilView(s),hush=(k       )=>{const d=g.quiet?.[k];return d!==undefined&&(d<0||d>s.sim.day);},empty=c.find((v    )=>!v.seat&&!hush('seat:'+v.def.ministry)),idle=c.filter((v    )=>v.seat&&v.used<v.teams&&!hush('idle:'+v.def.ministry)&&hasWork(s,v.key));
 if(empty)out.push({text:`Nobody leads your ${empty.def.ministry}.`,button:'Pick a minister',go:'tab:council:'+empty.key,key:'seat:'+empty.def.ministry,years:1});
 if(idle.length)out.push({text:`Your ${idle[0].def.ministry} has ${idle[0].teams-idle[0].used} team${idle[0].teams-idle[0].used===1?'':'s'} with nothing to do.`,button:'Give orders',go:'tab:council:'+idle[0].key,key:'idle:'+idle[0].def.ministry,years:0});
 const angry=mine.filter((i       )=>g.stab[i]<35);if(angry.length)out.push({text:`People are angry in ${w.provinces[angry[0]].name}${angry.length>1?` and ${angry.length-1} more`:''}.`,button:'Taxes and spending',go:'tab:government:Taxes and spending',key:'angry',years:1});
 if(!speed)out.push({text:'Time is standing still.',button:'Play ▶',go:'run'});
 else if(!out.length)out.push({text:'Nothing is urgent. Look for land, friends or trade around you.',button:'See your neighbours',go:'tab:diplomacy:Courts you know',key:'calm',years:1});
 return out.filter(x=>!x.key||!hush(x.key));}
