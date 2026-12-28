// Towns remember who held them, and rulers remember who gave land back. Every month the owner of each town is compared with
// last month's; a change is written into the town's past, with the realm that lost it and the ruler of that realm then.
// A town handed back to a realm that once held it earns that realm's lasting gratitude, more while the same ruler lives; a town
// retaken by its old masters welcomes them more readily than a stranger. Land given to someone else is resented by the old owner.
import {realm,sovereign,capitalOf,playerRoot,realmName} from './game.ts';
import {command} from './politics.ts';
import {addOpinion,opinion} from './events.ts';
import {breakFree} from './colonies.ts';
import {routes} from './sea.ts';
import {clamp} from './core.ts';
import {YEAR} from './sim.ts';
export type Past={r:string;ruler:number;until:number;name:string};
export type Deed={by:string;to:string;prov:number;day:number;ruler:number;back:boolean};
const rulerOf=(s:any,rt:string)=>{const w=s.world,g=s.sim.game,cap=capitalOf(w,g,rt);return cap===undefined||cap<0?0:s.sim.leaders[w.provinces[cap].id]?.id??0;};
const alive=(s:any,rt:string)=>realm(s.world,rt).length>0;
const year=(d:number)=>Math.floor(d/YEAR)+1;
export function ownersMonth(s:any){const w=s.world,sim=s.sim,g=sim.game;g.held??={};g.past??={};g.deeds??=[];
 for(let i=0;i<w.provinces.length;i++){const now=sovereign(w,i),was=g.held[i];if(was===undefined){g.held[i]=now;continue;}if(was===now)continue;
  const L:Past[]=g.past[i]??=[];
  // a town taken back by a realm that held it before: the old masters are known, and welcomed more easily than strangers
  if(L.some(x=>x.r===now))g.stab[i]=clamp(g.stab[i]+8,0,100);
  L.push({r:was,ruler:rulerOf(s,was),until:sim.day,name:realmName(w,g,was)});if(L.length>8)L.splice(0,L.length-8);g.held[i]=now;}
 // gratitude lasts as long as the ruler who received the land: a little warmth each year while they live
 if(sim.day%YEAR===0){g.deeds=g.deeds.filter((d:Deed)=>alive(s,d.to)&&alive(s,d.by)&&sim.day-d.day<YEAR*60);
  for(const d of g.deeds as Deed[])if(d.back&&rulerOf(s,d.to)===d.ruler&&opinion(g,d.to,d.by)<60)addOpinion(g,d.to,d.by,3);}}
// Who could be given this town, best first: those who held it before, those who fought beside you, its neighbours; and freedom.
export function recipients(s:any,prov:number){const w=s.world,g=s.sim.game,me=playerRoot(w,g)!,R=routes(w),out:any[]=[],seen=new Set<string>([me]);
 const past:Past[]=(g.past?.[prov]||[]).slice().reverse();
 for(const p of past){if(seen.has(p.r)||!alive(s,p.r))continue;seen.add(p.r);const same=rulerOf(s,p.r)===p.ruler&&p.ruler>0,who=s.sim.people[rulerOf(s,p.r)-1];
  out.push({to:p.r,back:true,label:`${realmName(w,g,p.r)} (theirs until year ${year(p.until)})`,why:`They held it until year ${year(p.until)}. ${same?`${who?who.n+' '+who.f:'Their ruler'} lost it and still rules: they will be deeply grateful, and stay so while they live`:'Their ruler then has gone, but the country remembers'}. The town is glad to return.`}); }
 const fought=new Set<string>();for(const wr of (g.war?.wars||[]))if(wr.ally&&(wr.a===me||wr.b===me))fought.add(wr.ally);
 for(const rt of new Set<string>([...R[prov].map((j:number)=>sovereign(w,j))])){if(seen.has(rt))continue;seen.add(rt);out.push({to:rt,back:false,label:realmName(w,g,rt),why:`A neighbour of the town. They are pleased with the gift${past.some(p=>alive(s,p.r)&&p.r!==rt)?', but those who held it before will resent it':''}.`});}
 out.push({to:'free',back:false,label:`Set ${w.provinces[prov].name} free`,why:'It becomes its own country, a friend of yours with a twenty-year treaty. Your name is cleaner abroad.'});
 void fought;return out;}
export function giveTown(s:any,prov:number,to:string){const w=s.world,sim=s.sim,g=sim.game,me=playerRoot(w,g)!;g.past??={};g.deeds??=[];
 if(sovereign(w,prov)!==me)throw Error('That town is not yours to give.');if(prov===capitalOf(w,g,me))throw Error('You cannot give away your capital.');
 if(g.war?.occ?.[prov]!==undefined)throw Error('An enemy army holds it: it is not yours to give until it is freed.');
 const name=w.provinces[prov].name,opts=recipients(s,prov),o=opts.find(x=>x.to===to);if(!o)throw Error('They cannot take it.');
 const past:Past[]=g.past[prov]||[],olds=[...new Set(past.map(p=>p.r))].filter(r=>r!==to&&r!==me&&alive(s,r));
 let text='';
 if(to==='free'){const nr=breakFree(s,me,[prov],false);text=`${name} is free, and parts from you as a friend${realmName(s.world,g,nr)===name?'':` (${realmName(s.world,g,nr)})`}.`;}
 else{s.world=command(w,{tidy:true,type:'transfer',id:w.provinces[prov].id,target:to});
  const same=o.back&&past.some(p=>p.r===to&&p.ruler===rulerOf(s,to)&&p.ruler>0),gain=o.back?(same?35:22):12;addOpinion(g,to,me,gain);
  g.player.infamy=Math.max(0,(g.player.infamy||0)-(o.back?8:3));if(o.back)g.stab[prov]=clamp(g.stab[prov]+10,0,100);
  g.deeds.push({by:me,to,prov,day:sim.day,ruler:rulerOf(s,to),back:!!o.back} as Deed);
  text=o.back?`${name} is returned to ${realmName(s.world,g,to)}. ${same?'Their ruler, who lost it, will not forget this':'They will remember it'} (+${gain}).`:`${name} is given to ${realmName(s.world,g,to)} (+${gain}).`;}
 for(const r of olds){addOpinion(g,r,me,-12);text+=` ${realmName(s.world,g,r)}, who held it before, resents it (−12).`;}
 g.held??={};g.held[prov]=sovereign(s.world,prov);(g.past[prov]??=[]).push({r:me,ruler:rulerOf(s,me),until:sim.day,name:realmName(s.world,g,me)});
 return text;}
// Lines for a court's page: what it remembers of you.
export function memoriesOf(s:any,rt:string){const w=s.world,g=s.sim.game,me=playerRoot(w,g);return (g.deeds||[]).filter((d:Deed)=>d.to===rt&&d.by===me).map((d:Deed)=>`You ${d.back?'gave back':'gave'} ${w.provinces[d.prov].name} in year ${year(d.day)}${d.back&&rulerOf(s,rt)===d.ruler?'; the same ruler still remembers it':''}.`);}
