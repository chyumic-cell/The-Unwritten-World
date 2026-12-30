// Officials as political actors. The leader of each division's seat is its governor: a real person with skills and traits.
// On top of the power (sway) a division builds up, each governor now has:
//  loyalty     to the ruler. It drifts with the ruler's charm, how tightly the realm is held, how much power the governor
//              already has, and how other officials were treated. Disloyal governors gather power faster and hand over less.
//  popularity  how well liked they are where they rule (how calm their land is, and their own charisma). Dismissing a
//              popular governor angers their land.
//  ambition    what they want for themselves; ambitious governors with power and little loyalty plot.
//  corruption  as it truly is (it takes coin: see officeEffects) and as the court believes it to be. The two can differ
//              widely until someone looks into it.
// Dismissal goes through the same recall the realm already has (it can fail), and what follows depends on the case:
// throwing out a man the court believes corrupt pleases people and steadies the others; throwing out a capable one the
// court believes honest frightens every other official; a popular one leaves an angry land; a powerful one keeps working
// against you for years. Every realm, AI included, lives under the same rules.
import {shift} from './calm.ts';import {clamp,rng} from './core.ts';
import {MONTH,YEAR,elect} from './sim.ts';
import {realm,capitalOf,playerRoot,notify,sovereign} from './game.ts';
import {children} from './politics.ts';
import {governors,corruption,gripOf} from './offices.ts';
export type Official={loyal:number;since:number;checked?:boolean;grudge?:number};
export const ensureOfficials=(g:any)=>(g.officials??={}) as Record<number,Official>;
const person=(s:any,i:number)=>{const l=s.sim.leaders[s.world.provinces[i].id];return l?{q:s.sim.people[l.id-1],placed:!!l.placed}:null;};
export function officialOf(s:any,q:any){const O=ensureOfficials(s.sim.game);let o=O[q.id];if(!o)o=O[q.id]={loyal:clamp(55+(q.tr.includes(2)?20:0)-(q.tr.includes(0)?12:0)-(q.tr.includes(3)?6:0)+(q.id*37%11-5),5,95),since:s.sim.day};return o;}
export const loyaltyOf=(g:any,q:any)=>g.officials?.[q?.id]?.loyal??55;
// What the court knows of a plot: only a rumour, or proof. Rumours are sometimes wrong. Proof comes from an able Spymaster or an inspection.
export type Plot={day:number;proof:boolean;real:boolean};
export const plotOf=(g:any,id:number,day:number):Plot|null=>{const p=g.plots?.[id];return p&&day-p.day<YEAR*2?p:null;};
export function actor(s:any,seat:number,provs:number[]){const b=person(s,seat);if(!b?.q)return null;const q=b.q,g=s.sim.game,o=officialOf(s,q);
 const calm=provs.reduce((t,i)=>t+g.stab[i],0)/Math.max(1,provs.length),truth=corruption(q),rumour=clamp(Math.round(truth+(q.id*13%7-3)+(calm<40?1:0)),0,10);
 return {q,who:`${q.n} ${q.f}`,placed:b.placed,competence:clamp((q.sk?.[1]??5)/10,0,1),loyal:Math.round(o.loyal),popular:Math.round(clamp(calm*.7+(q.sk?.[6]??5)*3,0,100)),
  ambition:Math.round(clamp((q.tr.includes(0)?65:25)+(q.sk?.[6]??5)*2+(q.tr.includes(2)?-15:0),0,100)),corrupt:truth,seen:o.checked?truth:rumour,checked:!!o.checked,plot:plotOf(g,q.id,s.sim.day),traitsOf:q.tr};}
// The tree of the realm: every node down to the districts, with its governor where it has one.
export function tree(s:any,rt:string){const w=s.world,g=s.sim.game,gov=new Map(governors(w,g,rt).map((v:any)=>[v.id,v])),idx=new Map(w.provinces.map((p:any,i:number)=>[p.id,i]));
 const walk=(id:string,depth:number):any=>{const kids=children(w,id),i=idx.get(id);if(i!==undefined&&!kids.length)return {id,name:w.provinces[i].name,prov:i,depth,kids:[]};
  const under=(n:any):number[]=>n.prov!==undefined?[n.prov]:n.kids.flatMap(under);const node:any={id,name:w.nodes[id]?.name||id,depth,kids:kids.map((k:any)=>walk(k.id,depth+1))};const provs=under(node);node.provs=provs;
  const v:any=gov.get(id);if(v&&!v.crown){node.seat=v.seat;node.sway=Math.round(v.sway);node.actor=actor(s,v.seat,provs);}return node;};
 return walk(rt,0);}
export const investigateCost=(s:any,seat:number)=>Math.round(s.world.provinces[seat].population*.03);
// Send inspectors: the court learns how corrupt the governor truly is. It costs coin, and the governor resents it a little.
export function investigate(s:any,rt:string,seat:number){const g=s.sim.game,w=s.world,b=person(s,seat);if(!b?.q)throw Error('Nobody holds that office.');const o=officialOf(s,b.q),plot=plotOf(g,b.q.id,s.sim.day);if(o.checked&&(!plot||plot.proof))throw Error('You already know the truth about them.');
 const cost=investigateCost(s,seat),cap=capitalOf(w,g,rt);if(realm(w,rt).reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0)<cost)throw Error(`Inspectors cost ${cost} coin, which your country does not have.`);
 let due=cost;for(const i of [cap,...realm(w,rt)]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}
 o.checked=true;o.loyal=clamp(o.loyal-4,0,100);const a=actor(s,seat,[seat])!;
 let found='';if(plot&&!plot.proof){if(plot.real){plot.proof=true;found=' They also found letters: the plot against you is real, and now you can prove it.';}else{delete g.plots[b.q.id];found=' The rumour of a plot was false.';}}
 return `Inspectors went through the books of ${a.who}. Their corruption is ${a.corrupt} of 10${a.corrupt>=6?': they steal a great deal':a.corrupt<=2?': they are honest':''}.${found}`;}
// How likely a governor is to go when told to, and what would follow. Theft proven by an inspection weighs more than a rumour.
const goChance=(s:any,rt:string,a:any)=>{const g=s.sim.game;return g.decree?.[rt]?1:clamp(.45+((person(s,capitalOf(s.world,g,rt))?.q)?.sk?.[3]??5)*.04+(100-a.popular)/400+(a.seen>=6?(a.checked?.3:.15):0)+(a.plot?.proof?.3:0),0,1);};
export function dismissView(s:any,rt:string,n:any):{chance:number;text:string;wait:number}{const g=s.sim.game,a=n.actor,wait=Math.max(0,MONTH*6-(s.sim.day-(g.dismissedAt?.[rt]??-1e9))),out:string[]=[];
 if(a.plot)out.push(a.plot.proof?'Their plot is proven: the other governors will accept it.':'The plot is only a rumour: without proof, other governors will trust you less.');
 if(a.seen>=6)out.push(a.checked?'The theft is proven, and the people will be glad.':'People think they steal and will be glad.');else if(!a.plot&&a.seen<=3&&a.competence>=.55)out.push('They are thought honest: other governors will trust you less.');
 if(a.popular>=60)out.push('They are well liked there, so stability drops.');if((n.sway||0)>=45)out.push('They have power of their own and will work against you afterwards.');
 return {chance:goChance(s,rt,a),text:out.join(' '),wait};}
// Dismissal. It goes through the realm's recall, which can fail; what follows depends on who they were and what was believed.
export function dismiss(s:any,rt:string,nodeId:string,forced=false){const w=s.world,g=s.sim.game,sim=s.sim,v=governors(w,g,rt).find((x:any)=>x.id===nodeId);if(!v||v.crown)throw Error('That office has no governor of its own.');
 const a=actor(s,v.seat,v.provs);if(!a)throw Error('Nobody holds that office.');const S=g.sway;if(sim.day-(g.dismissedAt?.[rt]??-1e9)<MONTH*6&&!forced)throw Error('You dismissed a governor recently; the government needs time before another.');
 (g.dismissedAt??={})[rt]=sim.day;const ok=forced||rng(w.settings.seed+'/dismiss/'+sim.day+nodeId)()<goChance(s,rt,a);
 const others=governors(w,g,rt).filter((x:any)=>!x.crown&&x.id!==nodeId).map((x:any)=>person(s,x.seat)?.q).filter(Boolean);const loyal=(d:number)=>{for(const q of others){const o=officialOf(s,q);o.loyal=clamp(o.loyal+d,0,100);}};
 if(!ok){for(const i of v.provs)S[i]=clamp((S[i]||0)+15,0,99);officialOf(s,a.q).loyal=clamp(officialOf(s,a.q).loyal-25,0,100);loyal(-3);return `${a.who} refused to go, and ${v.name} stood behind them. They are stronger for it, and they will not forget.`;}
 const out:string[]=[`${a.who} was dismissed from ${v.name}.`];
 if(a.plot){loyal(a.plot.proof?3:-4);out.push(a.plot.proof?'The proof of their plot was read out in public: the other governors stand by you (loyalty +3).':'Nobody ever proved the plot: the other governors fear a rumour is enough (loyalty -4).');delete g.plots[a.q.id];}
 if(a.seen>=6){loyal(2);for(const i of v.provs)shift(g,i,(4));out.push(a.checked?'Everyone saw the proof of what they stole and is glad (+4 stability there); the other officials take note.':'People believed they were stealing and are glad (+4 stability there); the other officials take note.');}
 else if(!a.plot&&a.seen<=3&&a.competence>=.55){loyal(-6);out.push('They were thought honest and able: every other official wonders who is next (loyalty -6).');}
 if(a.popular>=60){const d=Math.round((a.popular-50)/5);for(const i of v.provs)shift(g,i,-(d));out.push(`They were well liked there (-${d} stability).`);}
 if((v.sway||0)>=45){(g.exiles??=[]).push({id:a.q.id,rt,provs:v.provs,until:sim.day+YEAR*(3+Math.round(v.sway/25)),who:a.who,node:nodeId});out.push('They had power of their own and will keep working against you from outside the office for some years.');}
 for(const i of v.provs)S[i]=Math.min(S[i]||0,15);const home=a.q.p;a.q.p=-1;elect(w,sim,v.seat,false,'after the governor was dismissed');a.q.p=home; // the dismissed stand aside while a successor is chosen, then stay on as residents
 const nq=person(s,v.seat)?.q;if(nq)officialOf(s,nq).loyal=clamp(officialOf(s,nq).loyal+10,0,100);
 return out.join(' ');}
// Once a month: loyalty drifts, plots surface, and dismissed men with power keep stirring their old land.
export function governanceMonth(s:any){const w=s.world,sim=s.sim,g=sim.game;for(const k of Object.keys(g.plots||{}))if(sim.day-g.plots[k].day>=YEAR*2)delete g.plots[k];const pr=g.player&&!g.player.over?playerRoot(w,g):null,r=rng(w.settings.seed+'/officials/'+sim.day);
 const roots=[...new Set<string>(w.provinces.map((_:any,i:number)=>sovereign(w,i)))];
 for(const rt of roots){const gov=governors(w,g,rt).filter((v:any)=>!v.crown);if(!gov.length)continue;const ruler=person(s,capitalOf(w,g,rt))?.q,grip=gripOf(g,rt);
  for(const v of gov){const b=person(s,v.seat);if(!b?.q)continue;const o=officialOf(s,b.q);
   const pull=((ruler?.sk?.[6]??5)-5)*.12+(grip==='tight'?-.25:grip==='loose'?.1:0)-(v.sway>60?.3:0)+(b.q.tr.includes(2)?.15:0)-(b.q.tr.includes(0)?.1:0)+(55-o.loyal)*.01;
   o.loyal=clamp(o.loyal+pull,0,100);
   const a=actor(s,v.seat,v.provs)!;
   if(rt===pr&&v.sway>=55&&a.ambition>=55){const real=o.loyal<25,known=plotOf(g,b.q.id,sim.day),spy=g.officers?.spymaster?sim.people[g.officers.spymaster.id-1]:null,eye=spy&&spy.d===null?(spy.sk?.[3]??5)/10:0;
    if(known&&!known.proof&&known.real&&eye&&r()<eye*.15){known.proof=true;notify(g,sim,'faction',v.seat,`${spy.n} ${spy.f}, your Spymaster, has proof: ${a.who}, governor of ${v.name}, is plotting against you. The other governors will accept it if you dismiss them.`);}
    else if(!known&&(real||o.loyal<45&&r()<.006)&&sim.day-((g.plotSeen??={})[b.q.id]??-1e9)>=YEAR*2){g.plotSeen[b.q.id]=sim.day;const proof=real&&r()<eye*.6;(g.plots??={})[b.q.id]={day:sim.day,proof,real};
     notify(g,sim,'faction',v.seat,proof?`${spy.n} ${spy.f}, your Spymaster, has proof: ${a.who}, governor of ${v.name}, is plotting against you. Win them over, take more control, or dismiss them before they move.`:`People say ${a.who}, governor of ${v.name}, is plotting against you. It is only a rumour. An inspection would settle it${eye?', or your Spymaster may find proof':''}.`);}}
   // other rulers clean house the same way the player can
   if(rt!==pr&&sim.day%YEAR===0&&(a.seen>=8&&r()<.5||o.loyal<20&&v.sway>=50&&r()<.4))try{dismiss(s,rt,v.id,false);}catch{}}}
 g.exiles=(g.exiles||[]).filter((x:any)=>x.until>sim.day&&sovereign(w,x.provs[0])===x.rt);
 for(const x of g.exiles){for(const i of x.provs)if(sovereign(w,i)===x.rt)shift(g,i,-(.3));
  if(x.rt===pr&&!x.told){x.told=true;notify(g,sim,'faction',x.provs[0],`${x.who}, the governor you dismissed, is stirring up their old land against you.`);}}}
// The validator: loyalties stay in range.
export function validateOfficials(g:any){return Object.values(g.officials||{}).some((o:any)=>!(o.loyal>=0&&o.loyal<=100))?['official loyalty out of range']:[];}
