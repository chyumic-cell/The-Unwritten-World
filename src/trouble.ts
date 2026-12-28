// Trouble stirred up in another country. Paid agents do not take a little calm away and see it grow back: they build something,
// town by town, that stays while they work and fades in about a year and a half once they stop. The more of it a town has, the
// harder it is kept from calming down, and the more often it breaks out: strikes that empty the treasury, riots, soldiers who
// will not drill, works burned. A town driven far enough throws out its leader or leaves its country (see unrest in game.ts).
import {rng,clamp} from './core.ts';
import {realm,sovereign,playerRoot,notify,realmName} from './game.ts';
import {ensureWar} from './war.ts';
export const troubleIn=(g:any,i:number)=>g.trouble?.[i]||0;
const FADE=6;
// One month of one team at work in town t: most of it there, half as much in the other towns of the same country.
export function stirUp(s:any,t:number,skill:number,share:number){const w=s.world,g=s.sim.game,o=sovereign(w,t),T=(g.trouble??={}),fresh=(g.troubleAt??={});
 for(const i of realm(w,o)){T[i]=clamp((T[i]||0)+(3.5+skill*.7)*share*(i===t?1:.5),0,100);fresh[i]=s.sim.day;}return T[t];}
export function troubleMonth(s:any){const g=s.sim.game,w=s.world;if(!g.trouble||!Object.keys(g.trouble).length)return;const me=g.player&&!g.player.over?playerRoot(w,g):null,r=rng(w.settings.seed+'/trouble/'+s.sim.day),P=w.provinces;
 for(const k of Object.keys(g.trouble)){const i=Number(k),o=sovereign(w,i);if(o===me){delete g.trouble[i];continue;}
  g.trouble[i]-=s.sim.day-(g.troubleAt?.[i]??-1e9)<45?g.trouble[i]*.05:FADE;if(g.trouble[i]<1){delete g.trouble[i];if(g.troubleAt)delete g.troubleAt[i];continue;}
  g.stab[i]=clamp(g.stab[i]-g.trouble[i]*.16,0,100);if(!me||r()>=g.trouble[i]/100*.3||g.trouble[i]<20)continue;
  const nm=P[i].name,c=realmName(w,g,o),kind=Math.floor(r()*4);let text='';
  if(kind===0){const lost=Math.round(Math.max(0,g.treasury[i])*.2);g.treasury[i]-=lost;text=`Workers in ${nm} are on strike. It cost ${c} ${lost.toLocaleString('en-US')} coin.`;}
  else if(kind===1){const lost=Math.round(Math.max(0,g.food[i])*.2);g.food[i]-=lost;g.stab[i]=clamp(g.stab[i]-6,0,100);text=`Riots in ${nm}: food stores were looted and ${c} is losing its grip there.`;}
  else if(kind===2){const L=ensureWar(g).armies.filter((a:any)=>a.owner===o);for(const a of L)a.drill=Math.max(0,(a.drill??10)-12);text=L.length?`Soldiers of ${c} refuse orders. Its armies fight worse until they are drilled again.`:`The police of ${nm} refuse orders, and the streets are out of hand.`;if(!L.length)g.stab[i]=clamp(g.stab[i]-8,0,100);}
  else{g.works[i]=Math.max(0,(g.works[i]||0)-.02);g.stab[i]=clamp(g.stab[i]-4,0,100);text=`Public buildings burned in ${nm}. ${c} will be repairing them for years.`;}
  notify(g,s.sim,'trouble',i,'The trouble you stirred up: '+text);}}
// A town your agents worked on has risen: say so, and let some of the pressure out.
export function troublePaid(s:any,i:number,text:string){const g=s.sim.game;if(troubleIn(g,i)<20)return;g.trouble[i]*=.6;notify(g,s.sim,'trouble',i,'The trouble you stirred up paid off: '+text);}
