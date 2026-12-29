// What holds a realm together. Every province is tied to its realm by two things:
//  kinship: how much its people share the capital's culture, language, ethnicity and religion (and organised faith);
//  shared history: years lived under the same capital. It builds quickly at first, then levels off, and it can make
//  even a very different people feel at home.
// The two are combined so that either can carry a province, and the result is bounded: 0 (strangers held by force) to 1.
import {shift} from './calm.ts';import {clamp} from './core.ts';import {YEAR} from './sim.ts';import {root} from './politics.ts';
const capOf=(g:any,rt:string)=>{const c=g.capital[rt];if(c!==undefined)return c;const m=/^g(\d+)$/.exec(rt);return m?Number(m[1]):0;};
const same=(w:any,a:number,b:number,d:number)=>{const x=(w.provinces[a].populationShares||w.provinces[a].shares)[d]||[],y=(w.provinces[b].populationShares||w.provinces[b].shares)[d]||[];if(!x.length||!y.length)return .5;let t=0;for(let k=0;k<x.length;k++)t+=Math.min(x[k],y[k]||0);return t;};
export const HISTORY_YEARS=35,HISTORY_WEIGHT=.7;
export function kinship(w:any,g:any,i:number,cap:number){if(i===cap)return 1;const f=g.faith?.[i]>=0&&g.faith?.[cap]>=0?(g.faith[i]===g.faith[cap]?1:0):same(w,i,cap,3);
 return clamp(.3*same(w,i,cap,0)+.25*same(w,i,cap,1)+.25*same(w,i,cap,2)+.2*f,0,1);}
export function yearsTogether(g:any,i:number,day:number){return Math.max(0,(day-(g.bond?.[i]?.since??0))/YEAR);}
export function bondOf(w:any,g:any,i:number,day:number){const cap=capOf(g,root(w,w.provinces[i].id));if(i===cap)return {bond:1,kin:1,years:0,history:0};
 const kin=kinship(w,g,i,cap),years=yearsTogether(g,i,day),history=1-Math.exp(-years/HISTORY_YEARS);return {bond:1-(1-kin)*(1-HISTORY_WEIGHT*history),kin,years,history};}
// Once a month: notice provinces that changed hands (their history starts again) and let the bond steady or fray them.
export function bondsMonth(s:any){const w=s.world,sim=s.sim,g=sim.game;g.bond??=[];
 for(let i=0;i<w.provinces.length;i++){const cap=capOf(g,root(w,w.provinces[i].id));const b=g.bond[i];// a province that comes back to an old realm finds half of its old ties still there
  if(!b||b.cap!==cap){const back=b&&b.was===cap?b.wasYears/2:0;g.bond[i]={cap,since:sim.day-Math.round(back*YEAR),was:b?.cap,wasYears:b?Math.max(0,(sim.day-b.since)/YEAR):0};}
  if(i===cap)continue;shift(g,i,((bondOf(w,g,i,sim.day).bond-.5)*3));}}
export const bondWord=(b:number)=>b>=.8?'one people':b>=.6?'settled':b>=.4?'uneasy':'held by force';
