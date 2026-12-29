// Rulers of other countries learn from the way the player wins. What the player does is read from the game itself: how often a
// war was prepared with a claim, how long the country rested between wars, how small its victims were, how much coin was in the
// chest, and what the towns were given. A clever ruler takes it up, more of them as the years go by. The lesson of one game is
// kept on this device and handed to the next, so a new world already holds some rulers who fight the way you do.
// It changes only what they decide: they pay for everything and see no more than before.
import {clamp} from './core.js';
import {YEAR,SKILLS} from './sim.js';
import {realm,sovereign,capitalOf,playerRoot,notify} from './game.js';
                                                                                                                             
// what the first student of the game learned: a long campaign played by its author
export const FIRST       ={wars:7,wins:7,claim:.85,rest:3.1,towns:1.3,purse:40,budget:{schools:.55,scholars:.15,health:.35,water:.15,police:.15,courts:.15,housing:.2,settlers:.75,walls:.1}};
const ready=['claim','seat','blood','holy'];
/** What there is to learn from the player so far, or null while nothing has been shown yet. */
export function lessonFrom(s    )            {const g=s.sim.game,w=s.world;if(!g.player)return null;const me=playerRoot(w,g) ,own=(g.war?.wars||[]).filter((x    )=>x.a===me&&!x.open&&!x.quiet&&x.why!=='defend'),wins=own.filter((x    )=>x.annexed>0||x.score>=40);
 if(own.length<3||wins.length<own.length*.65)return null;const t=own.map((x    )=>x.start).sort((a       ,b       )=>a-b),gaps=t.slice(1).map((d       ,k       )=>(d-t[k])/YEAR).sort((a       ,b       )=>a-b),R=realm(w,me),pop=R.reduce((n       ,i       )=>n+w.provinces[i].population,0)||1;
 return {wars:own.length,wins:wins.length,claim:own.filter((x    )=>ready.includes(x.why)).length/own.length,rest:clamp(gaps[gaps.length>>1]??3,.5,12),towns:clamp(wins.reduce((n       ,x    )=>n+(x.held||x.annexed||1),0)/Math.max(1,wins.length),1,8),
  purse:clamp(R.reduce((n       ,i       )=>n+Math.max(0,g.treasury[i]),0)/pop*100,10,45),budget:{...(g.budgets?.realm||{})}};}
/** Once a year: the player's own record when it is good enough, else what was brought from an earlier game. */
export function learnYear(s    ){const g=s.sim.game;if(!g.player||g.player.over)return;const now=lessonFrom(s);if(now)g.lesson=now;
 if(now&&!g.taught&&studentsOf(s).length){g.taught=true;notify(g,s.sim,'council',g.player.prov,'Rulers in other countries have begun to copy the way you make war: papers first, then everything against one small neighbour.');}}
export const lessonOf=(g    )       =>g.lesson||FIRST;
const hash=(t       )=>{let h=2166136261;for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);h^=h>>>15;h=Math.imul(h,2246822519);return ((h^h>>>13)>>>0)/4294967296;};
/** Whether the ruler of this country has taken the lesson up. It belongs to the ruler: an heir learns it anew, or does not. */
export function learned(s    ,rt       )        {const w=s.world,g=s.sim.game;if(!g.player||g.player.over||rt===playerRoot(w,g))return false;const l=s.sim.leaders[w.provinces[capitalOf(w,g,rt)].id],q=l?s.sim.people[l.id-1]:null;if(!q)return false;
 const wit=(q.sk[SKILLS.indexOf('Intelligence')]+q.sk[SKILLS.indexOf('Judgment')])/2,years=s.sim.day/YEAR,share=clamp((wit-3.5)/5,0,1)*clamp(.3+years/60,.3,.9);return hash(w.settings.seed+'/pupil/'+q.id)<share;}
export function studentsOf(s    )         {return [...new Set        (s.world.provinces.map((_    ,i       )=>sovereign(s.world,i)))].filter(rt=>learned(s,rt));}
/** What a pupil puts first when it shares out its coin: a nudge toward what the player pays for. */
export function pupilLean(s    ,rt       ,key       ,max       )       {if(!learned(s,rt))return 1;const v=lessonOf(s.sim.game).budget?.[key]||0;return .85+.5*clamp(v/max,0,1);}
                                        
/** What a pupil does this month about war: nothing, wait for its papers, or strike. `fair` says whether a neighbour may be attacked
    and how much stronger we look (1 is even); `tired` is how worn the country is. */
export function plot(s    ,rt       ,near         ,fair                   ,tired       ,r           )                               {const w=s.world,g=s.sim.game,day=s.sim.day,L=lessonOf(g),P                    =(g.plans??={}),R=realm(w,rt),p=P[rt];
 if(p){if(!near.includes(p.foe)||day>p.at+YEAR*2){delete P[rt];return null;}if(day<p.at)return null;if(fair(p.foe)<1.2||tired>=30)return null;delete P[rt];return {strike:p.foe};}
 const last=Math.max(-1e9,...(g.war?.wars||[]).filter((x    )=>(x.a===rt||x.b===rt)&&x.end!==undefined).map((x    )=>x.end));if(day-last<L.rest*YEAR*.8||tired>=20||R.reduce((t       ,i       )=>t+g.stab[i],0)<R.length*50||R.filter((i       )=>g.stab[i]<35).length>R.length*.2)return undefined;
 const pop=R.reduce((t       ,i       )=>t+w.provinces[i].population,0),coin=R.reduce((t       ,i       )=>t+Math.max(0,g.treasury[i]),0);/* a third of what the player keeps is enough: few countries are ever that rich */if(coin<pop/100*L.purse/3||r()>=.1)return undefined;
 const prey=near.map(o=>({o,n:realm(w,o).length,k:fair(o)})).filter(x=>x.k>=1.35).sort((a,b)=>a.n-b.n||b.k-a.k||(a.o<b.o?-1:1))[0];if(!prey)return undefined;
 /* the papers cost what an envoy's work costs, and take over a year */const cap=capitalOf(w,g,rt),fee=Math.round(Math.min(Math.max(0,g.treasury[cap]),pop*.02));g.treasury[cap]-=fee;P[rt]={foe:prey.o,at:day+Math.round(YEAR*(L.claim>=.5?1.2:.3))};return null;}
