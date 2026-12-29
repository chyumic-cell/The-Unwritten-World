// How tightly a ruler holds the realm, on a scale of ten notches. It takes the place of the old choice between letting the
// districts run themselves, sharing power and ruling from the centre, and of rule by decree at the very top.
//   The further up the scale, the further down the ladder of the realm the ruler's own word reaches: at the bottom only the
// realm as a whole, then the great provinces, then the divisions inside them, and at ten every town by name (a dictator, who
// also names every governor and mayor). Below the reach of the ruler's word, governors decide: they take the money they are
// sent and divide it as they see fit, well or badly, honestly or not (see budgets.ts).
//   Holding tighter brings in more coin and leaves governors less to steal or squander, but people and governors resent it;
// letting go calms people and costs coin, and governors grow powerful.
import {shift} from './calm.ts';import {clamp} from './core.ts';
import {note} from './trace.ts';
import {YEAR} from './sim.ts';
import {realm,capitalOf} from './game.ts';
import {chain} from './politics.ts';
export const NOTCHES=10;
export function controlOf(g:any,rt:string):number{const c=g.control?.[rt];if(c!==undefined)return c;if(g.decree?.[rt])return 10;const gr=g.grip?.[rt];return gr==='tight'?7:gr==='loose'?2:5;}
export const gripFor=(n:number)=>n<=3?'loose':n>=7?'tight':'shared';
// what a notch means, in words
export function controlWords(n:number){return n===10?'Dictator: you decide for every town and name every governor and mayor. People resent it.':n>=7?'Rule from the centre: you decide for every town, and mayors only tweak it; more coin, less theft, more resentment.':n>=4?'Share power: you set the country and its provinces; mayors and governors run their towns, taxes included. Set a town yourself and they follow you in part.':'Let them run themselves: mayors and governors set their own taxes and services, and take what you ask of a town as advice. Calmer, and less coin.';}
// how many levels of the ladder below the crown the ruler's own word reaches, for a realm with `levels` division levels;
// levels+1 means every town
export function reachOf(n:number,levels:number){if(n>=10)return levels+1;return Math.min(levels,Math.floor(n/10*(levels+1)));}
// the division nodes over a town, highest first (the crown and the town itself left out)
export function bossesOf(w:any,i:number):string[]{const c=chain(w,w.provinces[i].id);return c.slice(1,-1).reverse();}
// how freely governors under this ruler spend: from almost entirely their own way at 0 to not at all at 10
export const freedomOf=(n:number)=>clamp(.9-n*.085,.05,.9);
// How far the mayor of a single town goes his own way, by the notch: at ten not at all; from seven he only tweaks; from four he
// runs the town, and gives way partly where the ruler has set it himself; below four the ruler's wishes are little more than advice.
export const mayorFree=(n:number,ordered:boolean)=>n>=10?0:freedomOf(n)*(n>=7?.35:ordered?(n>=4?.5:.8):1);
export const mayorsTax=(n:number)=>n<=6;
export function setControl(s:any,rt:string,n:number,forced=false){const w=s.world,sim=s.sim,g=sim.game;n=Math.round(n);if(!(n>=0&&n<=NOTCHES))throw Error('Choose a notch from 0 to 10.');
 const now=controlOf(g,rt);if(n===now)throw Error('You already rule that way.');const at=(g.controlAt??={})[rt];if(!forced&&at!==undefined&&sim.day-at<YEAR/2)throw Error('You changed this less than half a year ago. People need time to get used to it.');
 g.controlAt[rt]=sim.day;(g.control??={})[rt]=n;g.grip??={};g.grip[rt]=gripFor(n);const mine=realm(w,rt),d=n-now;
 // tightening angers governors and towns, loosening calms them
 for(const i of mine)shift(g,i,-((d>0?d*1.2:d*.5)));
 if(d>0)for(const i of mine){const l=sim.leaders[w.provinces[i].id],o=l?g.officials?.[l.id]:null;if(o)o.loyal=clamp(o.loyal-d*2,0,100);}/* this realm's officials only */
 if(n===10&&!g.decree?.[rt]){(g.decree??={})[rt]=sim.leaders[w.provinces[capitalOf(w,g,rt)].id]?.id||1;(g.decreeAt??={})[rt]=sim.day;}
 if(n<10&&g.decree?.[rt]){delete g.decree[rt];for(const i of mine){const l=sim.leaders[w.provinces[i].id];if(l&&!g.subject?.[i])delete l.placed;}}
 return `From now on: ${controlWords(n)}`;}
// How a court the player does not run chooses its grip, every five years: a ruthless or ambitious ruler holds tight, a
// compassionate or reformist one lets go; a great realm cannot be run from one desk, and unrest makes a hard ruler harder and a
// soft one softer. Only a ruthless and ambitious ruler of a small realm goes all the way to dictator.
export function aiControl(s:any,rt:string){const w=s.world,sim=s.sim,g=sim.game,R=realm(w,rt);if(!R.length)return;const l=sim.leaders[w.provinces[capitalOf(w,g,rt)].id],q=l?sim.people[l.id-1]:null,tr=(k:number)=>!!q?.tr?.includes(k);
 const calm=R.reduce((t:number,i:number)=>t+g.stab[i],0)/R.length;let n=5+(tr(3)?2:0)+(tr(0)?1:0)+(tr(8)?1:0)-(tr(1)?1:0)-(tr(4)?1:0)-(R.length>30?2:R.length>12?1:0);
 if(calm<45)n+=tr(3)?1:-1;n=clamp(n,1,tr(3)&&tr(0)&&R.length<=12?10:9);const now=controlOf(g,rt);if(n===now||(g.control?.[rt]!==undefined&&Math.abs(n-now)<2))return;note('control',{rt,from:now,to:n,calm:Math.round(calm),towns:R.length});try{setControl(s,rt,n,true);}catch{}}
