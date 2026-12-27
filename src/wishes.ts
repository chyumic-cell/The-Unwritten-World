// What a people held by another realm actually want, weighed from where they stand. Each choice is worth something to them:
//  citizenship   worth it when they have come to feel part of the realm, when the realm is doing well, and when subject
//                taxes and leaders sent from afar weigh on them;
//  independence  worth it when they are many beside the realm, far from its heart, angry, lightly watched, and have no
//                strong neighbour to fear on their own;
//  as they are   worth it when the realm shields them from stronger neighbours, treats them lightly, and they are too few
//                to stand alone.
// The same weighing decides whether a subject people asks for rights at all, what a colony asks for, and what the AI grants.
import {clamp} from './core.ts';
import {realm,sovereign,capitalOf} from './game.ts';
import {bondOf} from './bonds.ts';
import {ensureWar} from './war.ts';
import {adjacency} from './sim.ts';
export type Want='citizens'|'free'|'stay';
export const WANT_WORDS:Record<Want,string>={citizens:'want citizenship',free:'want independence',stay:'are content as they are'};
export function wishOf(s:any,rt:string,provs:number[],o:{colony?:boolean;policy?:string;since?:number}={}){
 const w=s.world,g=s.sim.game,day=s.sim.day,P=w.provinces,mine=realm(w,rt),pop=(l:number[])=>l.reduce((t,i)=>t+P[i].population,0),theirs=Math.max(1,pop(provs));
 const bond=provs.reduce((t,i)=>t+bondOf(w,g,i,day).bond,0)/provs.length,share=theirs/Math.max(1,pop(mine)),calm=mine.reduce((t:number,i:number)=>t+g.stab[i],0)/mine.length/100;
 const troops=ensureWar(g).armies.filter((a:any)=>a.owner===rt&&provs.includes(a.at)).reduce((t:number,a:any)=>t+a.str,0),watch=clamp(troops/(theirs*.04),0,1);
 const years=o.since!==undefined?(day-o.since)/360:(()=>{const xs=provs.map(i=>g.subject?.[i]?.since).filter((v:any)=>v!==undefined);return xs.length?(day-Math.min(...xs))/360:0;})();
 // the strongest foreign realm next door, against them alone: the larger it is, the more being part of a realm protects them
 const adj=adjacency(w),own=new Set(mine),near=new Set<string>();for(const i of provs)for(const j of adj[i])if(!own.has(j))near.add(sovereign(w,j));
 const fear=Math.max(0,...[...near].map(r=>pop(realm(w,r))/theirs)),shield=clamp(Math.log10(1+fear)/1.5,0,1)*clamp(pop(mine)/Math.max(1,...[...near].map(r=>pop(realm(w,r)))),0,1.5);
 const burden=o.policy==='extract'?.35:o.policy==='selfrule'?-.15:o.colony?.05:.12; // subjects pay a fifth more
 const citizens=bond*1.3+calm*.35+Math.max(0,burden)*.6+(years>10?.1:0);
 const free=share*2.4+(o.colony?.25:0)+Math.max(0,burden)+Math.min(.4,years/60)+(1-watch)*.25-bond*.9-shield*.5;
 const stay=.35+shield*.6+calm*.25+(o.policy==='selfrule'?.3:0)-Math.max(0,burden)*.5;
 const sc:Record<Want,number>={citizens,free,stay};const want=(Object.keys(sc) as Want[]).reduce((a,b)=>sc[b]>sc[a]?b:a);
 const why:string[]=[];if(bond>=.55)why.push('they feel part of your country');else if(bond<.35)why.push('they feel little for your country');
 if(share>=.2)why.push('they are many beside the rest of your country');if(o.colony)why.push('they live across the sea');
 if(burden>=.3)why.push('your colony takes most of their goods');else if(burden>0&&!o.colony)why.push('subjects pay a fifth more and take the leaders you send');
 if(shield>=.5)why.push('a much stronger neighbour would swallow them on their own');if(watch>=.8)why.push('your soldiers stand among them');
 if(calm<.4)why.push('your country is unsettled');else if(calm>.65)why.push('your country is doing well');
 return {want,score:sc,why,bond,share,shield,watch};}
export const wishText=(v:ReturnType<typeof wishOf>)=>`They ${WANT_WORDS[v.want as Want]}${v.why.length?': '+v.why.slice(0,3).join(', ')+'.':'.'}`;
