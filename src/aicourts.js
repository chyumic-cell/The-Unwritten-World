// Computer courts use the same tools the player has: they resettle their own people, help friends at war and stage false flags.
// Each court weighs each tool once a month at a small chance, so the world changes steadily rather than all at once.
import {realm,playerRoot,capitalOf,sovereign,notify} from './game.js';
import {neighboursOfRealm,ensureWar,atWar,declareWar} from './war.js';
import {opinion,addOpinion,warOnPlayer} from './events.js';
import {foesOf} from './aid.js';
import {mixIn} from './offices.js';
import {rng} from './core.js';
import {addEvent,YEAR} from './sim.js';
const top=(v                        )=>v?v.indexOf(Math.max(...v)):-1;
const nm=(w    ,g    ,rt       )=>w.provinces[capitalOf(w,g,rt)].name;
export function aiCourtsMonth(s    ){const w=s.world,g=s.sim.game,sim=s.sim,P=w.provinces,pr=g.player&&!g.player.over?playerRoot(w,g):null,r=rng(w.settings.seed+'/aicourts/'+sim.day);
 const roots=[...new Set        (P.map((_    ,i       )=>sovereign(w,i)))].filter(rt=>rt!==pr);
 for(const rt of roots){const R=realm(w,rt);if(!R.length)continue;const cap=capitalOf(w,g,rt),C=P[cap];
  // 1. Resettlement: send the capital's people into a district of another culture, to make it theirs.
  if(R.length>1&&C.population>1500&&r()<.03){const k=top(C.populationShares?.[0]),alien=R.filter((i       )=>i!==cap&&P[i].population>50&&top(P[i].populationShares?.[0])!==k).sort((a       ,b       )=>P[a].populationShares[0][k]-P[b].populationShares[0][k])[0];
   if(alien!==undefined){const n=Math.floor(C.population*(.03+r()*.05)),cost=Math.round(n*.4);if((g.treasury[cap]||0)>=cost*2){g.treasury[cap]-=cost;mixIn(w,g,cap,alien,n);C.population-=n;P[alien].population+=n;sim.ledger.moveOut[cap]+=n;sim.ledger.moveIn[alien]+=n;g.stab[cap]=Math.max(0,g.stab[cap]-4);g.stab[alien]=Math.max(0,g.stab[alien]-2);
    addEvent(sim,sim.day,'migration',alien,[],`By order of the court of ${C.name}, ${n.toLocaleString()} people were resettled in ${P[alien].name}.`);}}}
  // 2. Help a friend at war: war funds to a court it likes (opinion 40+) fighting someone it does not.
  if(r()<.05){const friend=roots.concat(pr?[pr]:[]).filter(f=>f!==rt&&opinion(g,rt,f)>=40&&foesOf(g,f).some(o=>o!==rt&&opinion(g,rt,o)<20))[0];
   if(friend){const fc=capitalOf(w,g,friend),sum=Math.floor((g.treasury[cap]||0)*.08);if(sum>=20){g.treasury[cap]-=sum;g.treasury[fc]=(g.treasury[fc]||0)+sum;addOpinion(g,friend,rt,Math.min(15,3+sum/100));for(const o of foesOf(g,friend))addOpinion(g,o,rt,-5);
    if(friend===pr)notify(g,sim,'diplomacy',fc,`${C.name} sent you ${sum.toLocaleString()} coin of war funds to stand with you against ${foesOf(g,friend).map(o=>nm(w,g,o)).join(', ')}.`);else addEvent(sim,sim.day,'diplomacy',fc,[],`${C.name} sent ${sum.toLocaleString()} coin of war funds to ${nm(w,g,friend)}.`);}}}
  // 3. False flag: set a neighbour of a court it hates against that court, rarely, and sometimes it is found out.
  if(r()<.004){const near=neighboursOfRealm(w,rt),hated=near.filter(h=>opinion(g,rt,h)<=-30).sort((a,b)=>opinion(g,rt,a)-opinion(g,rt,b))[0];if(!hated)continue;
   const victim=neighboursOfRealm(w,hated).filter(v=>v!==rt&&v!==hated&&!atWar(g,v,hated))[0];if(!victim)continue;
   if(r()<.3){addOpinion(g,victim,rt,-40);addOpinion(g,hated,rt,-20);if(victim===pr||hated===pr)notify(g,sim,'spy',g.player.prov,`Agents of ${C.name} were caught staging an outrage in ${nm(w,g,victim)} to blame it on ${nm(w,g,hated)}.`);continue;}
   addOpinion(g,victim,hated,-35);(g.falseFlags??=[]);
   if(victim===pr)notify(g,sim,'spy',g.player.prov,`An outrage in your realm is blamed on ${nm(w,g,hated)}. Your court is furious with them (−35). Whether it was really them, no one can say.`);
   if(opinion(g,victim,hated)<=-30&&r()<.35){try{if(hated===pr)warOnPlayer(s,victim,'framed');else if(victim!==pr)declareWar(s,victim,hated,'outrage');}catch{}}}}}
