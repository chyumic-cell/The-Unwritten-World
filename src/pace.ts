// Random events come by the time really spent playing, not by the calendar: at the top speed a game year passes in a
// minute, and a calendar would bury the player in questions. The screen feeds the clock (tickPlay); a game run without a
// screen (tests, tools) has no clock and keeps the old monthly rolls.
export const RANDOM_GAP=600;   // seconds of play between one random event and the next new one
export const STORY_GAP=300;    // at least this long before a story under way, or what an earlier answer set in motion, goes on
export const START_GAP=120;    // the first few come sooner, to get a new campaign going
export const OPENERS=3;
type Pace={wait:number;story:number;n:number};
const pace=(g:any):Pace|null=>g.evPace||null;
/** dt seconds have been played. young: the campaign has only just begun. */
export function tickPlay(g:any,dt:number,young:boolean){const p:Pace=g.evPace??=young?{wait:START_GAP,story:START_GAP,n:0}:{wait:RANDOM_GAP,story:STORY_GAP,n:OPENERS};p.wait=Math.max(0,p.wait-dt);p.story=Math.max(0,p.story-dt);}
export const clocked=(g:any)=>!!pace(g);
export const mayNew=(g:any)=>!(pace(g)?.wait!>0);
export const mayGoOn=(g:any)=>!(pace(g)?.story!>0);
/** One has come: wait again. */
export function eventCame(g:any){const p=pace(g);if(!p)return;p.n++;const early=p.n<OPENERS;p.wait=early?START_GAP:RANDOM_GAP;p.story=early?START_GAP:STORY_GAP;}
