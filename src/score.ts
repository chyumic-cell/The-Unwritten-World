import {openOf} from './desk.ts';import {ensureWar} from './war.ts';import {playerRoot,realm} from './game.ts';
// Which music fits the moment. It only reads the game and never changes it. The files are made by tools/make-music.mjs.
export type Mood='war'|'hard'|'good'|'calm';
export const SCORE:Record<Mood,string[]>={war:['wardrums','northern'],hard:['farhorns','northern'],good:['gathering','steppe','music'],calm:['steppe','northern','music']};
export const CALLS=['warcry','triumph','lament'];
export function moodOf(s:any):Mood{const g=s?.sim?.game,w=s?.world;if(!g?.player||g.player.over)return 'calm';const pr=playerRoot(w,g);if(!pr)return 'calm';
 if(openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===pr||x.b===pr)))return 'war';
 const day=s.sim.day,own=realm(w,pr);if(g.notices.some((n:any)=>n.kind==='famine'&&day-n.day<180&&own.includes(n.prov)))return 'hard';
 let sum=0;for(const i of own)sum+=g.stab?.[i]??50;const mean=own.length?sum/own.length:50;return mean<40?'hard':mean>=62?'good':'calm';}
// The news since the last look, as one short call: war declared, a battle won, a battle or a town or a ruler lost.
export type Mark={notice:number,battle:string};
const lastBattle=(g:any)=>{const b=g.war?.battles?.at(-1);return b?b.day+'/'+b.prov+'/'+b.winner:'';};
export const markOf=(g:any):Mark=>({notice:g.nextNotice??0,battle:lastBattle(g)});
export function callFor(s:any,from:Mark):string|null{const g=s.sim.game,w=s.world,pr=playerRoot(w,g);if(!pr)return null;const news=g.notices.filter((n:any)=>n.id>=from.notice);
 if(news.some((n:any)=>n.kind==='succession'||n.kind==='siege'&&n.big&&/ took your town of |^You have lost /.test(n.text)))return 'lament';
 if(news.some((n:any)=>n.kind==='war'&&/ is at war with /.test(n.text)))return 'warcry';
 if(news.some((n:any)=>n.kind==='first'||n.kind==='goal'&&n.urgent))return 'triumph';
 if(lastBattle(g)!==from.battle){const b=g.war.battles.at(-1);if(b?.winner===pr)return 'triumph';if(b?.loser===pr)return 'lament';}return null;}
