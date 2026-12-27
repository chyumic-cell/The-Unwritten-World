// Who stands where, seen from the player's throne: your own land, friends, enemies, and everybody else. Used by the
// "Friend or foe" colours of the map, which show the same four sides as the armies do.
import {realm,playerRoot,sovereign} from './game.ts';import {atWar,ensureWar} from './war.ts';import {openOf} from './desk.ts';import {lordOf} from './deals.ts';import {rgb} from './core.ts';import {SIDE} from './symbols.ts';
export type Stance='mine'|'friend'|'enemy'|'other';
export function stanceOf(s:any,rt:string):Stance{const g=s.sim?.game,me=g?.player&&!g.player.over?playerRoot(s.world,g):null;if(!me)return 'other';if(rt===me)return 'mine';if(atWar(g,me,rt))return 'enemy';return (g.treaties?.[rt]||0)>s.sim.day||lordOf(g,rt)===me||lordOf(g,me)===rt||openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===me||x.b===me)&&atWar(g,rt,x.a===me?x.b:x.a))?'friend':'other';}
export const STANCE_COLOUR:Record<Stance,number[]>={mine:rgb(SIDE.mine),friend:rgb(SIDE.ally),enemy:rgb(SIDE.enemy),other:[104,120,134]};
export const STANCE_KEY:[Stance,string][]=[['mine','You'],['enemy','At war with you'],['friend','Your friends'],['other','Everyone else']];
/** One letter for every place: a new set of letters means the map must be coloured again. */
export function stances(s:any):Stance[]{const memo=new Map<string,Stance>();return s.world.provinces.map((_:any,i:number)=>{const rt=sovereign(s.world,i);let v=memo.get(rt);if(!v)memo.set(rt,v=stanceOf(s,rt));return v;});}
void realm;
