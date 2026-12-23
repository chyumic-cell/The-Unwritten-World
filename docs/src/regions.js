// What the people of one region think of another. Not the court's opinion (that is diplomacy) but the street's:
//  kinship      shared customs, language, looks and faith pull people together; a different faith next door pulls apart;
//  one realm    living under the same crown helps, more the longer it has lasted;
//  the capital  subjects and colonists resent the capital that rules them; a capital looks down a little on its subjects;
//  envy         a much richer region is envied, a much poorer one looked down on;
//  newcomers    a town filling with people from that region grows tense about them;
//  war          a region occupied by, or at war with, the other's realm hates it.
// The result runs from -100 (hatred) to +100 (brotherhood) with the reasons that made it.
import {clamp} from './core.js';
import {kinship,yearsTogether} from './bonds.js';
import {sovereign,capitalOf} from './game.js';
import {ensureWar,atWar} from './war.js';
import {adjacency} from './sim.js';
import {isColonial} from './colonies.js';import {opinion} from './events.js';
const wealth=(w    ,g    ,i       )=>((g.works?.[i]||0)+1)*(1+(w.provinces[i].resources?.length||0)*.15);
export function regard(s    ,i       ,j       ){const w=s.world,g=s.sim.game,day=s.sim.day,why                      =[];if(i===j)return {v:100,why};
 const add=(v       ,t       )=>{if(Math.abs(v)>=2)why.push({t,v:Math.round(v)});};
 const kin=kinship(w,g,i,j);add((kin-.35)*60,kin>=.6?'the same people':kin<.3?'strangers to them':'some shared ways');
 const fi=g.faith?.[i],fj=g.faith?.[j];if(fi>=0&&fj>=0&&fi!==fj&&adjacency(w)[i].includes(j))add(-10,'a different faith next door');
 const ri=sovereign(w,i),rj=sovereign(w,j);
 if(ri===rj){add(6+Math.min(14,yearsTogether(g,i,day)/4),'under the same crown');const cap=capitalOf(w,g,ri);
  const held=(k       )=>g.subject?.[k]?.of===ri||g.citizenSince?.[k]===undefined&&isColonial(s,k,cap);
  if(j===cap&&held(i))add(-25,'it rules them without giving them rights');if(i===cap&&held(j))add(-8,'subjects, not citizens');}
 else{if(atWar(g,ri,rj))add(-45,'their realms are at war');else{const o=opinion(g,ri,rj);add(o*.5,o>=0?'their court speaks well of that realm':'their court speaks ill of that realm');}/* people take their lead from their court */const occ=ensureWar(g).occ||{};if(occ[i]===rj)add(-35,'its soldiers occupy them');}
 const wi=wealth(w,g,i),wj=wealth(w,g,j),gapv=Math.log(wj/wi);if(gapv>.4)add(-Math.min(15,gapv*12),'envy of its wealth');else if(gapv<-.4)add(-Math.min(6,-gapv*4),'they look down on it');
 if((g.mixing?.[i]||0)>10&&ri===rj&&kin<.5)add(-Math.min(20,g.mixing[i]/4),'newcomers from such places fill their streets');
 const v=clamp(why.reduce((t,x)=>t+x.v,0),-100,100);why.sort((a,b)=>Math.abs(b.v)-Math.abs(a.v));return {v,why};}
export const regardWord=(v       )=>v>=50?'brothers':v>=20?'friendly':v>-20?'indifferent':v>-50?'distrustful':'hostile';
// The regions it thinks best and worst of, among its own realm and its neighbours.
export function regardSummary(s    ,i       ){const w=s.world,rt=sovereign(w,i),adj=adjacency(w),pool=new Set        ();
 w.provinces.forEach((_    ,k       )=>{if(k!==i&&sovereign(w,k)===rt)pool.add(k);});for(const k of adj[i])pool.add(k);
 const L=[...pool].map(k=>({k,...regard(s,i,k)})).sort((a,b)=>b.v-a.v);return {best:L.slice(0,3).filter(x=>x.v>-20),worst:L.slice(Math.max(3,L.length-3)).reverse().filter(x=>x.v<20)};}
