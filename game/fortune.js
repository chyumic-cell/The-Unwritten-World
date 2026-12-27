// Fortune: what happens at the other courts. Only the player is asked to decide things. Every other country is simply handed
// its luck: about as often as a player meets an event, one of its towns gains or loses a little coin, grain, calm, people,
// works, good name or friendship, by as much as a player's events do. No story is written and nobody has to choose.
import {clamp} from './core.js';
// A player has met about ten and a half matters a year (measured over 96 years of play).
export const LUCK_A_YEAR=10.5;
// How often each number is touched by one stroke of luck, and how far it goes, taken from what the player's events did:
// [chance, middle, spread]. The middle sits near nothing: a player's losses come with choices and rewards, so plain luck
// that leaned the same way would only grind every other country down. Coin, grain and people are counted per head of the town.
const TABLE                                =[['coin',.49,0,.055],['stab',.66,0,3],['food',.09,.04,.25],['works',.12,.025,.045],['nat',.09,.3,1.3],['pop',.022,.002,.02],['op',.07,-4,16],['drill',.01,0,0]];
const PEOPLE=['honest','able','strong','just','generous','liked'];
                                                                                                                                                   
/** One stroke of luck for a town of `pop` people. Some up, some down, never the same mix twice. */
export function luck(r           ,pop       ,faithless        )     {const out    ={};
 for(const [k,chance,mid,spread] of TABLE){if(r()>=chance)continue;if(k==='drill'){out.act='drill';continue;}
  const v=mid+(r()+r()-1)*spread*1.4;if(k==='coin'||k==='food'||k==='pop')out[k]=Math.round(v*pop);else if(k==='works')out[k]=Math.round(v*100)/100;else out[k]=Math.round(v);}
 const mood                      ={};for(let n=0;n<2;n++)mood[PEOPLE[Math.floor(r()*6)]]=Math.round((r()+r()-1)*4.2+.05);out.mood=mood;
 /* now and then faith stirs by itself: a new teaching in a town without one, fresh fervour, or a quarrel */
 const f=r();if(f<(faithless?.0008:.0001))out.act='found';else if(!faithless&&f<.006)out.act='fervour';else if(!faithless&&f<.0063)out.act='schism';
 return out;}
export const luckThisMonth=(r           )=>r()<clamp(LUCK_A_YEAR/12,0,1);
