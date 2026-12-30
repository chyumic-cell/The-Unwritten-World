// The guide bar: one line at the top that always says what can be done next, with a button that does it.
// It only points at things that exist in the game; it never plays for the player.
import {orderK} from './calm.js';import {openOf} from './desk.js';
import {danger} from './capital.js';
import {hoardLeak,grainHelp,realm,playerRoot,openDecisions,capitalOf,realmName,sovereign} from './game.js';
import {comingUp} from './opening.js';import {councilView,officers,hasWork} from './council.js';
import {household,unready} from './people.js';
import {ensureWar} from './war.js';import {bestTarget,targets,nearestTown,restWhy,menOf} from './coach.js';
                                                                                              
// A line the player has put away stays away: idle-team lines for the whole campaign, the others for a year.
export function putAway(g    ,key       ,day       ,years       ){(g.quiet??={})[key]=years?day+years*360:-1;}
export function nextSteps(s    ,speed       )       {const g=s.sim.game,w=s.world,out       =[];if(!g.player||g.player.over)return out;officers(g);const rt=playerRoot(w,g) ,mine=realm(w,rt),W=ensureWar(g),wars=openOf(W.wars).filter((x    )=>x.open&&(x.a===rt||x.b===rt));
 const asks=openDecisions(g).filter((d    )=>mine.includes(d.prov));if(asks.length)out.push({text:asks.length===1?'Someone is waiting for your answer.':`${asks.length} people are waiting for your answer.`,button:'Answer',go:'tab:decisions',hot:true});
 const taken=W.armies.find((a    )=>a.siege>0&&!a.path.length&&mine.includes(a.at)&&wars.some((q    )=>q.a===a.owner||q.b===a.owner));if(taken)out.push({text:`${w.provinces[taken.at].name} is under siege!${mine.length===1?' If it falls, the game is over.':''}`,button:'Peace terms',go:'tab:war:Wars',hot:true});
 /* hunger, before it kills: the emptiest store, with the relief that is really there */
 {const low=mine.map((i       )=>({i,m:g.food[i]/Math.max(1,w.provinces[i].population)})).filter((x    )=>x.m<1).sort((x    ,y    )=>x.m-y.m),x=low[0];if(x){const h=grainHelp(s,x.i),days=Math.max(0,Math.round(x.m*30)),more=low.length>1?` ${low.length-1} more town${low.length>2?'s are':' is'} nearly out too.`:'';if(h.canSend||h.canBuy)out.push({text:`${w.provinces[x.i].name} has food for ${days} day${days===1?'':'s'}.${more}${h.canSend?' Your other towns have grain to spare.':` Buying grain costs ${Math.min(h.cost,Math.floor(h.coin)).toLocaleString('en-US')} coin.`}`,button:h.canSend?'Send grain':'Buy grain',go:`grain:${h.canSend?'send':'buy'}:${x.i}`,hot:true});}}
 if(wars.length&&!W.armies.some((a    )=>a.owner===rt))out.push({text:'You are at war and have no soldiers.',button:'Call up soldiers',go:'tab:war:Call up soldiers',hot:true});
 else if(wars.length){const f=wars[0].a===rt?wars[0].b:wars[0].a;
  /* soldiers standing at home during a war: say where to send them, and offer to do it */
  const idle=W.armies.filter((a    )=>a.owner===rt&&(!a.kind||a.kind==='army')&&!a.path.length&&mine.includes(a.at)&&!a.siege).sort((a    ,b    )=>b.str-a.str)[0];
  if(idle&&!g.player.general)for(const q of wars){const foe=q.a===rt?q.b:q.a,i=nearestTown(s,idle,foe);if(i<0)continue;const m=menOf(s,foe);if(m.theirs>m.mine*1.2){out.push({text:`They have about ${m.theirs} soldiers and you have ${m.mine}. Call up more, or make peace.`,button:'Soldiers and peace',go:'tab:war:Call up soldiers',hot:true});break;}out.push({text:`Your army is waiting at home. Send it to attack ${w.provinces[i].name}.`,button:'Attack',go:`attack:${idle.id}:${i}`,hot:true});break;}
  const sits=W.armies.find((a    )=>a.owner===rt&&!a.path.length&&!mine.includes(a.at)&&wars.some((q    )=>q.a===sovereign(w,a.at)||q.b===sovereign(w,a.at)));
  out.push(sits?{text:`Your army is besieging ${w.provinces[sits.at].name}. Leave it there: when the siege is done the town is yours.`,button:'See the siege',go:'army:'+sits.id,key:'siege:'+sits.at,years:1}:{text:`You are at war with ${realmName(w,g,f)}.`,button:'Armies and peace',go:'tab:war',key:'war:'+f,years:1});}
 const chores=out.length;
 const kin=household(s).filter(k=>['You, the ruler','Your child'].includes(k.rel)&&!unready(s,k.q));if(kin.length)out.push({text:kin[0].rel.startsWith('You,')?'You are not married.':`Your child ${kin[0].q.n} is grown and unmarried.`,button:'Find spouse',go:'wed:'+kin[0].q.id,key:'wed:'+kin[0].q.id,years:1});
 const D=mine.length>1?danger(s,rt):'none';if(D!=='none')out.unshift({text:D==='near'?'An enemy army is next to your capital.':'Your capital is in danger of falling.',button:'Move the government',go:'tab:government:Your capital',hot:true});
 const c=councilView(s),hush=(k       )=>{const d=g.quiet?.[k];return d!==undefined&&(d<0||d>s.sim.day);},empty=c.find((v    )=>!v.seat&&!hush('seat:'+v.def.ministry)),idle=c.filter((v    )=>v.seat&&v.used<v.teams&&!hush('idle:'+v.def.ministry)&&hasWork(s,v.key));
 if(empty)out.push({text:`Nobody leads your ${empty.def.ministry}.`,button:'Pick a minister',go:'tab:council:'+empty.key,key:'seat:'+empty.def.ministry,years:1});
 if(idle.length)out.push({text:`Your ${idle[0].def.ministry} has ${idle[0].teams-idle[0].used} team${idle[0].teams-idle[0].used===1?'':'s'} with nothing to do.`,button:'Give orders',go:'tab:council:'+idle[0].key,key:'idle:'+idle[0].def.ministry,years:0});
 {const h=hoardLeak(s,rt),inc=mine.reduce((t       ,i       )=>t+(g.last?.[i]?.income||0),0);if(s.sim.day>360&&h.leak>Math.max(10,inc*.05))out.push({text:`You hold more coin than you can guard. About ${h.leak.toLocaleString('en-US')} a month is stolen or wasted.`,button:'Spend it',go:'tab:treasury/Services',key:'hoard',years:1});}
 const angry=mine.filter((i       )=>g.stab[i]<35);if(angry.length)out.push({text:`People are angry in ${w.provinces[angry[0]].name}${angry.length>1?` and ${angry.length-1} more`:''}. It costs you about ${Math.max(1,Math.round(angry.reduce((t       ,i       )=>t+(g.last?.[i]?.income||0)*(1/orderK(g.stab[i])-1),0))).toLocaleString('en-US')} coin a month.`,button:'Taxes and spending',go:'tab:treasury/Taxes',key:'angry',years:1});
 /* the aim of the game, always in sight: the next neighbour to take. It stands second, so one chore stays above it */
 if(!wars.length&&D==='none'&&restWhy(s)){if(!hush('rest'))out.splice(Math.min(out.length,chores+1),0,{text:restWhy(s),...(/unhappy/.test(restWhy(s))?{button:'Taxes and spending',go:'tab:treasury/Taxes'}:{button:'Make friends',go:'tab:diplomacy:Countries you know'}),key:'rest',years:1});}
 else if(!wars.length&&D==='none'&&!hush('goal')){const t=bestTarget(s),near=t?[]:targets(s);if(t||near.length)out.splice(Math.min(out.length,chores+1),0,{text:t?`To win, take more land. ${t.name} is weaker than you.`:'No neighbour is weaker than you yet. Grow richer and make friends first.',button:t?'Who to attack':'Compare',go:'tab:war:Who should I attack?',key:'goal',years:1});}
 {const c=comingUp(s);if(c&&!out.some(x=>x.go===c.go))out.splice(Math.min(out.length,out.some(x=>x.hot)?2:1),0,{text:c.text,button:c.button,go:c.go,key:'soon:'+c.go,years:1});}
 if(!speed)out.splice(out.filter(x=>x.hot).length,0,{text:'The game is paused.',button:'Play ▶',go:'run'});
 else if(!out.length)out.push({text:'Nothing is urgent. Look for land, friends or trade around you.',button:'See your neighbours',go:'tab:diplomacy:Countries you know',key:'calm',years:1});
 return out.filter(x=>!x.key||!hush(x.key));}
