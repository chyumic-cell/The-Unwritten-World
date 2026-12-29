import {openOf} from './desk.js';import {ensureWar} from './war.js';import {playerRoot,realm} from './game.js';
// Which music fits the moment. It only reads the game and never changes it. The files are made by tools/make-music.mjs.
                                            
export const SCORE                      ={war:['wardrums','northern'],hard:['farhorns','northern'],good:['gathering','steppe','music'],calm:['steppe','northern','music']};
export const CALLS=['warcry','triumph','lament'];
export function moodOf(s    )     {const g=s?.sim?.game,w=s?.world;if(!g?.player||g.player.over)return 'calm';const pr=playerRoot(w,g);if(!pr)return 'calm';
 if(openOf(ensureWar(g).wars).some((x    )=>x.open&&(x.a===pr||x.b===pr)))return 'war';
 const day=s.sim.day,own=realm(w,pr);if(g.notices.some((n    )=>n.kind==='famine'&&day-n.day<180&&own.includes(n.prov)))return 'hard';
 let sum=0;for(const i of own)sum+=g.stab?.[i]??50;const mean=own.length?sum/own.length:50;return mean<40?'hard':mean>=62?'good':'calm';}
// The news since the last look, as one short call: war declared, a battle won, a battle or a town or a ruler lost.
                                               
const lastBattle=(g    )=>{const b=g.war?.battles?.at(-1);return b?b.day+'/'+b.prov+'/'+b.winner:'';};
export const markOf=(g    )     =>({notice:g.nextNotice??0,battle:lastBattle(g)});
export function callFor(s    ,from     )            {const g=s.sim.game,w=s.world,pr=playerRoot(w,g);if(!pr)return null;const news=g.notices.filter((n    )=>n.id>=from.notice);
 if(news.some((n    )=>n.kind==='succession'||n.kind==='siege'&&n.big&&/ took your town of |^You have lost /.test(n.text)))return 'lament';
 if(news.some((n    )=>n.kind==='war'&&/ is at war with /.test(n.text)))return 'warcry';
 if(news.some((n    )=>n.kind==='first'||n.kind==='goal'&&n.urgent))return 'triumph';
 if(lastBattle(g)!==from.battle){const b=g.war.battles.at(-1);if(b?.winner===pr)return 'triumph';if(b?.loser===pr)return 'lament';}return null;}
