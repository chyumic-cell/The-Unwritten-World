// Defence pacts that mean something, and a memory of who keeps their word.
// When any realm is attacked, everyone sworn to defend it is called, the player included:
//  - a defender already fighting the attacker has kept the oath;
//  - a defender bound by its own treaty with the attacker, or paid to stand aside, is excused (that was the scope);
//  - an AI defender comes if the two of them together are not hopeless against the attacker, else it breaks its word;
//  - the player, when sworn, is brought into the war at once and asked to honour the pact. Saying nothing honours it;
//    refusing makes peace with the attacker and counts as a broken oath, exactly as it does for a computer court.
// A broken oath is remembered for good: every court reads a realm's record (kept against broken) before it swears a
// pact or a treaty with it, and the abandoned realm hates the oath-breaker for years.
import {openOf} from './desk.js';
import {capitalOf,playerRoot,notify,realmName} from './game.js';
import {ensureWar,declareWar,atWar,muster,neighboursOfRealm} from './war.js';
import {addOpinion} from './events.js';
import {guardsOf,warPower} from './rivals.js';
import {isAside} from './deals.js';

                                                                          
export const ensureOaths=(g    )=>(g.oaths??={})                          ;
const rec=(g    ,rt       )=>ensureOaths(g)[rt]??={kept:0,broke:0,last:-1,story:[]};
// How far a realm's word is believed, 0 to 1. A realm with no record is given the benefit of the doubt (2/3).
export const credibility=(g    ,rt       )=>{const r=ensureOaths(g)[rt];return r?(r.kept+2)/(r.kept+r.broke+3):2/3;};
export const credWord=(c       )=>c>=.8?'keeps its word':c>=.6?'mostly keeps its word':c>=.4?'is known to break its word':'cannot be trusted to keep its word';
const nm=(s    ,rt       )=>realmName(s.world,s.sim.game,rt);
const busy=(g    ,rt       ,except       )=>openOf(ensureWar(g).wars).some((x    )=>x.open&&(x.a===rt||x.b===rt)&&x.a!==except&&x.b!==except);

export function keep(s    ,who       ,victim       ){const g=s.sim.game,r=rec(g,who);r.kept++;r.last=s.sim.day;r.story.push(`kept its oath to ${nm(s,victim)}`);if(r.story.length>6)r.story.shift();addOpinion(g,victim,who,15);}
export function breakOath(s    ,who       ,victim       ,why       ){const g=s.sim.game,r=rec(g,who);r.broke++;r.last=s.sim.day;r.story.push(`abandoned ${nm(s,victim)}${why?' ('+why+')':''}`);if(r.story.length>6)r.story.shift();
 addOpinion(g,victim,who,-45);
 // the pact is void: an abandoned realm does not stay sworn to its betrayer
 g.guards=(g.guards||[]).filter((x    )=>!([x.a,x.b].includes(who)&&[x.a,x.b].includes(victim)));}

// Called once when aRoot attacks bRoot (not when a defender itself joins).
export function honourOaths(s    ,aRoot       ,bRoot       ){const w=s.world,g=s.sim.game,day=s.sim.day,pr=g.player&&!g.player.over?playerRoot(w,g):null;
 const came         =[],excused         =[],broke                  =[];
 for(const o of guardsOf(g,bRoot,day)){if(o===aRoot||o===bRoot)continue;
  if(atWar(g,o,aRoot)){keep(s,o,bRoot);came.push(o);continue;}
  if((g.treaties?.[o]||0)>day&&aRoot===pr||o===pr&&(g.treaties?.[aRoot]||0)>day||isAside(g,o,bRoot,day)||isAside(g,o,aRoot,day)){excused.push(o);continue;}
  if(o===pr){try{declareWar(s,o,aRoot,'defend',true);came.push(o);const cap=capitalOf(w,g,o);
   g.decisions.push({id:g.nextDecision++,kind:'event',cat:'War',evId:'pactCall',prov:cap,place:cap,day,deadline:day+30,other:aRoot,ally:bRoot,status:'open',
    text:`${nm(s,bRoot)} calls on you to honour your defence pact: ${nm(s,aRoot)} has declared war on them. Your country is now at war with ${nm(s,aRoot)}.`,
    options:[{key:'refuse',label:'Refuse',detail:`Make peace with ${nm(s,aRoot)} at once. Your oath is broken: ${nm(s,bRoot)} will hate you (−45), the pact ends, and every country trusts your word less.`,fx:{act:'refusepact'},tone:'cautious'},
     {key:'honour',label:'Honour the pact',detail:`Fight beside ${nm(s,bRoot)}. Your word is worth more to every country (+15 with them).`,fx:{act:'honourpact'},tone:'bold'}]});}catch{excused.push(o);}continue;}
  const joint=(warPower(s,bRoot)+warPower(s,o))/Math.max(1,warPower(s,aRoot));
  if(!busy(g,o,aRoot)&&joint>=.45){try{declareWar(s,o,aRoot,'defend',true);keep(s,o,bRoot);muster(s,o);/* an oath is answered with soldiers, at once */came.push(o);continue;}catch{}}
  const why=busy(g,o,aRoot)?'busy with another war':'afraid of the attacker';breakOath(s,o,bRoot,why);broke.push([o,why]);}
 // the player always hears what their own pact was worth, and who comes to help the country they attack
 if(pr&&(pr===bRoot||pr===aRoot)){const say=(kind       ,text       )=>{notify(g,s.sim,kind,capitalOf(w,g,pr),text);g.notices[g.notices.length-1].urgent=true;};
  if(came.length)say('war',pr===bRoot?`${came.map(x=>nm(s,x)).join(', ')} kept ${came.length===1?'its':'their'} defence pact with you and joined the war on your side.`:`${came.map(x=>nm(s,x)).join(', ')} came to defend ${nm(s,bRoot)} against you.`);
  if(pr===bRoot&&excused.length)say('diplomacy',`${excused.map(x=>nm(s,x)).join(', ')} will not come this time: ${excused.length===1?'it has':'they have'} promised to stay out of a war between you and ${nm(s,aRoot)}. Your defence pact still stands.`);
  if(pr===bRoot)for(const [o,why] of broke)say('diplomacy',`${nm(s,o)} broke its defence pact and will not help you: it is ${why}. The pact is over, and other countries will trust its word less.`);}
 // tell the player about oaths around them
 if(pr&&pr!==bRoot&&(came.length||broke.length)&&[aRoot,bRoot].some(x=>x===pr)===false&&(broke.length||came.length)){const parts=[came.length?`${came.map(x=>x===pr?'you':nm(s,x)).join(', ')} came to defend ${nm(s,bRoot)}`:'',broke.length?`${broke.map(([x])=>nm(s,x)).join(', ')} broke ${broke.length===1?'its':'their'} oath to ${nm(s,bRoot)}`:''].filter(Boolean);
  if(parts.length&&(came.includes(pr)||broke.length))notify(g,s.sim,'rival',capitalOf(w,g,bRoot),parts.join('; ')+'.');}
 return {came,excused,broke};}

/** Before you rely on a pact: would they really come, as things stand today? */
export function pactNote(s    ,guard       ,ward       )         {const w=s.world,g=s.sim.game,day=s.sim.day,out         =[],near=neighboursOfRealm(w,ward).filter(o=>o!==guard),names=(L         )=>L.slice(0,3).map(o=>nm(s,o)).join(', ')+(L.length>3?` and ${L.length-3} more`:''),mine=warPower(s,ward)+warPower(s,guard);
 if(openOf(ensureWar(g).wars).some((x    )=>x.open&&(x.a===guard||x.b===guard)))out.push('They are fighting a war now. Until it ends they would not come.');
 const aside=near.filter(o=>isAside(g,guard,ward,day)||isAside(g,guard,o,day));if(aside.length)out.push(`They promised to stay out if ${names(aside)} attacks.`);
 const strong=near.filter(o=>!aside.includes(o)&&mine/Math.max(1,warPower(s,o))<.45);if(strong.length)out.push(`They would not dare to face ${names(strong)}: even together you are too weak.`);
 return out;}
// What a court asks before swearing to someone: their word must be worth something.
export function oathRefusal(g    ,asker       ){const c=credibility(g,asker),r=ensureOaths(g)[asker];
 if(c<.45&&r)return `Your country ${credWord(c)}: ${r.broke} oath${r.broke===1?'':'s'} broken against ${r.kept} kept. Countries will not swear to you until you have kept your word for a while.`;return null;}

export function validateOaths(g    ){const e         =[];for(const [k,r] of Object.entries(ensureOaths(g)))if(!(r.kept>=0&&r.broke>=0&&Array.isArray(r.story)))e.push('bad oath record '+k);return e;}
