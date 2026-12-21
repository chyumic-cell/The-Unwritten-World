// War-weariness of the land itself. Every district remembers what war has cost it, from 0 (fresh) to 100 (spent), and
// needs about twenty years of peace to forget. A spent district sends fewer soldiers and is harder to keep content, so
// two empires that bleed each other for a generation lie open to a third that stayed out, or to a people of their own
// frontier who rise while both are exhausted. No land changes hands because of this number: somebody has to come and take it.
import {clamp} from './core.js';
import {realm,capitalOf} from './game.js';
export const wornAt=(g    ,i       )       =>g.worn?.[i]||0;
export function wear(g    ,i       ,by       ){(g.worn??=[])[i]=clamp((g.worn[i]||0)+by,0,100);}
export const vigour=(g    ,i       )=>1-.6*wornAt(g,i)/100;                 // share of its soldiers a district can still send
export function wornOf(s    ,rt       )       {const l=realm(s.world,rt),P=s.world.provinces;let a=0,b=0;for(const i of l){a+=P[i].population*wornAt(s.sim.game,i);b+=P[i].population;}return b?a/b:0;}
export const wornWord=(n       )=>n<10?'fresh':n<30?'a little tired':n<50?'tired of war':n<70?'worn down by war':'exhausted by war';
// A people that has just risen on the frontier fights for its own cause for a generation.
export const risen=(s    ,rt       )=>(s.sim.game.risen?.[capitalOf(s.world,s.sim.game,rt)]||0)>s.sim.day;
