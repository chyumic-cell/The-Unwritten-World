// Computer courts use the same tools the player has: they resettle their own people, help friends at war, set customs, send
// gifts, share maps with close friends, invite settlers, reform how they are led and defended, give back towns and stage false flags.
// Each court weighs each tool once a month at a small chance, so the world changes steadily rather than all at once.
import {realm,playerRoot,capitalOf,sovereign,notify,realmName} from './game.ts';
import {note} from './trace.ts';
import {neighboursOfRealm,ensureWar,atWar,declareWar} from './war.ts';
import {opinion,addOpinion,warOnPlayer} from './events.ts';
import {foesOf} from './aid.ts';
import {mixIn} from './offices.ts';
import {rng} from './core.ts';
import {addEvent,YEAR} from './sim.ts';
import {CUSTOMS} from './citytrade.ts';
import {qolOf} from './growth.ts';
import {reformPlan,reform} from './reform.ts';
import {command} from './politics.ts';
import {clamp} from './core.ts';
import {citShare} from './citizens.ts';
const top=(v:number[]|null|undefined)=>v?v.indexOf(Math.max(...v)):-1;
const nm=(w:any,g:any,rt:string)=>realmName(w,g,rt);
export function aiCourtsMonth(s:any){const w=s.world,g=s.sim.game,sim=s.sim,P=w.provinces,pr=g.player&&!g.player.over?playerRoot(w,g):null,r=rng(w.settings.seed+'/aicourts/'+sim.day);
 const roots=[...new Set<string>(P.map((_:any,i:number)=>sovereign(w,i)))].filter(rt=>rt!==pr);
 for(const rt of roots){const R=realm(w,rt);if(!R.length)continue;const cap=capitalOf(w,g,rt),C=P[cap];
  // 1. Resettlement: send the capital's people into a district of another culture, to make it theirs.
  if(R.length>1&&C.population>1500&&r()<.03){const k=top(C.populationShares?.[0]),alien=R.filter((i:number)=>i!==cap&&P[i].population>50&&top(P[i].populationShares?.[0])!==k).sort((a:number,b:number)=>P[a].populationShares[0][k]-P[b].populationShares[0][k])[0];
   if(alien!==undefined){const n=Math.floor(C.population*(.03+r()*.05)),cost=Math.round(n*.4);if((g.treasury[cap]||0)>=cost*2){g.treasury[cap]-=cost;mixIn(w,g,cap,alien,n);C.population-=n;P[alien].population+=n;sim.ledger.moveOut[cap]+=n;sim.ledger.moveIn[alien]+=n;g.stab[cap]=Math.max(0,g.stab[cap]-4);g.stab[alien]=Math.max(0,g.stab[alien]-2);
    addEvent(sim,sim.day,'migration',alien,[],`By order of the government of ${C.name}, ${n.toLocaleString()} people were resettled in ${P[alien].name}.`);}}}
  // 2. Help a friend at war: war funds to a court it likes (opinion 40+) fighting someone it does not.
  if(r()<.05){const friend=roots.concat(pr?[pr]:[]).filter(f=>f!==rt&&opinion(g,rt,f)>=40&&foesOf(g,f).some(o=>o!==rt&&opinion(g,rt,o)<20))[0];
   if(friend){const fc=capitalOf(w,g,friend),sum=Math.floor((g.treasury[cap]||0)*.08);if(sum>=20){g.treasury[cap]-=sum;g.treasury[fc]=(g.treasury[fc]||0)+sum;addOpinion(g,friend,rt,Math.min(15,3+sum/100));for(const o of foesOf(g,friend))addOpinion(g,o,rt,-5);
    if(friend===pr)notify(g,sim,'diplomacy',fc,`${C.name} sent you ${sum.toLocaleString()} coin of war funds to stand with you against ${foesOf(g,friend).map(o=>nm(w,g,o)).join(', ')}.`);else addEvent(sim,sim.day,'diplomacy',fc,[],`${C.name} sent ${sum.toLocaleString()} coin of war funds to ${nm(w,g,friend)}.`);}}}
  const lq=sim.leaders[C.id],q=lq?sim.people[lq.id-1]:null,tr=(k:number)=>!!q?.tr?.includes(k),pop=R.reduce((t:number,i:number)=>t+P[i].population,0),purse=R.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]||0),0);
  // 4. Customs, once a year: a court short of coin or wary of strangers taxes what comes in; one living on trade keeps it low.
  if(sim.day%YEAR<30){const deals=(g.trade?.deals||[]).filter((d:any)=>d.a===rt||d.b===rt).length;let k=2;if(purse<pop*.05)k++;if(tr(8))k++;if(tr(3)&&purse<pop*.1)k++;if(tr(4)&&tr(9))k--;if(deals>=6)k--;if((g.customs?.[rt])!==CUSTOMS[clamp(k,0,4)])note('customs',{rt,to:CUSTOMS[clamp(k,0,4)],deals});(g.customs??={})[rt]=CUSTOMS[clamp(k,0,4)];}
  // 5. Gifts: courting a much bigger neighbour it does not yet like, at most once a year each.
  if(r()<.015){const gift=g.aiGiftAt??={},o=neighboursOfRealm(w,rt).filter(o=>!atWar(g,rt,o)&&realm(w,o).length>=R.length*1.5&&opinion(g,rt,o)>-30&&opinion(g,rt,o)<50&&(gift[rt+'>'+o]??-1e9)<sim.day-YEAR).sort((a,b)=>realm(w,b).length-realm(w,a).length)[0];
   if(o){const cost=Math.max(60,Math.round((g.treasury[cap]||0)*.05)),oc=capitalOf(w,g,o);if((g.treasury[cap]||0)>=cost*3){g.treasury[cap]-=cost;g.treasury[oc]=(g.treasury[oc]||0)+cost;gift[rt+'>'+o]=sim.day;addOpinion(g,rt,o,10);
    if(o===pr)notify(g,sim,'diplomacy',oc,`${C.name} sent you a gift of ${cost.toLocaleString()} coin: they seek your friendship (+10).`);else addEvent(sim,sim.day,'diplomacy',oc,[],`${C.name} sent a gift of ${cost.toLocaleString()} coin to ${nm(w,g,o)}.`);}}}
  // 6. Maps: close friends share live maps with each other; the link ends when the friendship cools or war comes between them.
  if(r()<.02){const L=g.mapLinks??=[],f=roots.find(o=>o!==rt&&opinion(g,rt,o)>=50&&!atWar(g,rt,o)&&!L.some((l:any)=>[l.a,l.b].includes(rt)&&[l.a,l.b].includes(o)));if(f)L.push({a:rt,b:f,since:sim.day});}
  if(g.mapLinks?.length)g.mapLinks=g.mapLinks.filter((l:any)=>!(l.a===rt&&l.b!==pr&&(opinion(g,l.a,l.b)<20||atWar(g,l.a,l.b))));
  // 7. Invitations: a court draws settlers from a neighbour's poorer town into its best-run town, paying their passage.
  if(r()<.02&&R.length){const to=R.slice().sort((a:number,b:number)=>qolOf(s,b).score-qolOf(s,a).score)[0],qt=qolOf(s,to).score,from=neighboursOfRealm(w,rt).filter(o=>o!==pr&&!atWar(g,rt,o)).flatMap(o=>realm(w,o)).filter((i:number)=>P[i].population>800).sort((a:number,b:number)=>qolOf(s,a).score-qolOf(s,b).score)[0];
   if(from!==undefined){const will=clamp(.3+(qt-qolOf(s,from).score)/40,.1,1);if(will>=.5){const n=Math.floor(P[from].population*.02*will),fr=sovereign(w,from);if(n>=20&&(g.treasury[cap]||0)>=n*2){const cs=citShare(w,g,from);g.treasury[cap]-=n;mixIn(w,g,from,to,n);P[from].population-=n;P[to].population+=n;sim.ledger.moveOut[from]+=n;sim.ledger.moveIn[to]+=n;addOpinion(g,rt,fr,-Math.round(1+3*cs)); /* losing its own citizens stings; losing subjects hardly does */
    addEvent(sim,sim.day,'migration',to,[],`${n.toLocaleString()} people of ${P[from].name} accepted ${C.name}'s invitation and settled in ${P[to].name}.`);}}}}
  // 8. Reform: a court at war with coin to spare hires a paid guard; a poor one at peace goes back to a militia; a reformist ruler may hand power to a council.
  if(r()<.004){const ch=sim.charters[C.id];if(ch){const atw=foesOf(g,rt).length>0;let to:any=null;if(atw&&purse>pop*.2&&ch.defense!=='guard')to={...ch,defense:'guard'};else if(!atw&&purse<pop*.03&&ch.defense!=='militia')to={...ch,defense:'militia'};else if(tr(4)&&ch.lead==='dynasty'&&r()<.3)to={...ch,lead:'council'};
   if(to)try{if(!reformPlan(s,rt,to).no)reform(s,rt,to);}catch{}}}
  // 3. False flag: set a neighbour of a court it hates against that court, rarely, and sometimes it is found out.
  if(r()<.004){const near=neighboursOfRealm(w,rt),hated=near.filter(h=>opinion(g,rt,h)<=-30).sort((a,b)=>opinion(g,rt,a)-opinion(g,rt,b))[0];if(!hated)continue;
   const victim=neighboursOfRealm(w,hated).filter(v=>v!==rt&&v!==hated&&!atWar(g,v,hated))[0];if(!victim)continue;
   if(r()<.3){addOpinion(g,victim,rt,-40);addOpinion(g,hated,rt,-20);if(victim===pr||hated===pr)notify(g,sim,'spy',g.player.prov,`Agents of ${C.name} were caught staging an outrage in ${nm(w,g,victim)} to blame it on ${nm(w,g,hated)}.`);continue;}
   addOpinion(g,victim,hated,-35);(g.falseFlags??=[]);
   if(victim===pr)notify(g,sim,'spy',g.player.prov,`An outrage in your country is blamed on ${nm(w,g,hated)}. Your government is furious with them (−35). Whether it was really them, no one can say.`);
   if(opinion(g,victim,hated)<=-30&&r()<.35){try{if(victim!==pr)declareWar(s,victim,hated,'outrage'); /* a real war (the player is told by declareWar) */}catch{}}}}
 // 9. Giving back a town: a court holding a restless town that a much stronger, unfriendly neighbour once owned hands it back
 // to buy peace. Rare, and one town a month at most, done last because it redraws the map.
 if(r()<.25)for(const rt of roots){const R=realm(s.world,rt),cap=capitalOf(s.world,g,rt);let done=false;
  for(const i of R){if(i===cap||g.stab[i]>=45||g.war?.occ?.[i]!==undefined)continue;const o=[...(g.past?.[i]||[])].reverse().map((p:any)=>p.r).find((o:string)=>o!==rt&&o!==pr&&realm(s.world,o).length>=R.length*1.5&&!atWar(g,rt,o)&&opinion(g,rt,o)<10&&opinion(g,rt,o)>-60&&neighboursOfRealm(s.world,rt).includes(o));
   if(!o)continue;const name=P[i].name;s.world=command(s.world,{tidy:true,type:'transfer',id:P[i].id,target:o});addOpinion(g,rt,o,20);g.stab[i]=clamp(g.stab[i]+10,0,100);(g.past[i]??=[]).push({r:rt,ruler:0,until:sim.day,name:nm(s.world,g,rt)});
   addEvent(sim,sim.day,'diplomacy',i,[],`${nm(s.world,g,rt)} gave ${name} back to ${nm(s.world,g,o)} to keep the peace.`);done=true;break;}
  if(done)break;}}
