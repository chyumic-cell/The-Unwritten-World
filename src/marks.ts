// What a decision leaves behind. An answer is not over when it is given: for years afterwards the town earns, harvests or
// trusts its government more or less because of it. While a trouble waits for an answer it is really there, too. Everything
// is kept in g.marks, counted in the monthly books, and listed on the town's own page.
import {clamp,rng} from './core.ts';
const YEAR=360;
/** coin and food are parts of the town's income and harvest (.1 = a tenth more); calm is points of the calm it settles at. */
export type Mark={coin?:number;food?:number;calm?:number;years:number};
export type Kept=Mark&{at:number;name:string;from:number;until:number;dec?:number};
const list=(g:any)=>(g.marks??=[]) as Kept[];
const sum=(s:any,i:number,k:'coin'|'food'|'calm')=>{const L=s.sim.game.marks;if(!L?.length)return 0;const V:number[]=[];for(const m of L)if(m.at===i&&m.until>s.sim.day&&m[k])V.push(m[k] as number);
 /* the strongest counts in full, the next of its kind half, the next a quarter: a town does not grow angrier without end */let t=0;for(const side of [1,-1]){let w=1;for(const v of V.filter(v=>v*side>0).sort((a,b)=>(b-a)*side)){t+=v*w;w/=2;}}return t;};
export const coinMark=(s:any,i:number)=>clamp(sum(s,i,'coin'),-.4,.4),foodMark=(s:any,i:number)=>clamp(sum(s,i,'food'),-.4,.4),calmMark=(s:any,i:number)=>clamp(sum(s,i,'calm'),-10,10);
export const marksAt=(s:any,i:number)=>((s.sim.game.marks||[]) as Kept[]).filter(m=>m.at===i&&m.until>s.sim.day);
/** What an answer leaves is planned, but turns out up to 40% stronger or weaker, and lasts longer or shorter. A trouble that waits (dec) is as it was told. */
export function leaveMark(s:any,at:number,name:string,m:Mark,dec?:number){const day=s.sim.day;if(!dec){const r=rng(`${s.world?.settings?.seed}/mark/${day}/${at}/${name}`),k=.6+.8*r(),y=.6+.8*r(),c=(v?:number)=>v?Math.round(v*k*100)/100:v;m={coin:c(m.coin),food:c(m.food),calm:m.calm?Math.sign(m.calm)*Math.max(1,Math.round(Math.abs(m.calm)*k)):m.calm,years:Math.max(1,Math.round(m.years*y*2)/2)};}list(s.sim.game).push({at,name,coin:m.coin,food:m.food,calm:m.calm,years:m.years,from:day,until:day+Math.round(m.years*YEAR),...(dec?{dec}:{})});}
export function endTrouble(g:any,dec:number){if(g.marks)g.marks=g.marks.filter((m:Kept)=>m.dec!==dec);}
export function marksMonth(s:any){const g=s.sim.game;if(g.marks?.length)g.marks=g.marks.filter((m:Kept)=>m.until>s.sim.day);}
const sg=(v:number)=>v>0?'+':'−';
export const markWords=(m:Mark)=>[m.food?`${sg(m.food)}${Math.round(Math.abs(m.food)*100)}% harvest`:'',m.coin?`${sg(m.coin)}${Math.round(Math.abs(m.coin)*100)}% income`:'',m.calm?`${sg(m.calm)}${Math.abs(m.calm)} calm`:''].filter(Boolean).join(', ');
// ---- what an answer leaves ------------------------------------------------------------------------------------------
const GOOD:Record<string,Omit<Mark,'years'>>={Land:{food:.1},Trade:{coin:.1},Court:{calm:4},People:{calm:4},Faith:{calm:4},War:{calm:3,coin:.03},Diplomacy:{coin:.06}};
const AWAY=/^(refuse|leave|ignore|wait|do nothing|forget|let (it|them|the|this)\b|send (him|them|it) away|decline|accept the loss|boil and wait|say little|keep digging|tell them|bury|dismiss it|stay out)/i;
const scale=(m:Omit<Mark,'years'>,k:number)=>{const o:any={};for(const x of ['coin','food','calm'] as const)if(m[x])o[x]=x==='calm'?Math.round((m[x] as number)*k):Math.round((m[x] as number)*k*100)/100;return o;};
export const looksAway=(o:{label:string;tone?:string;settles?:boolean})=>!o.settles&&(o.tone==='neutral'||AWAY.test(o.label));/* a calm town settles its own affairs: see makeStory */
/** Money spent mends the thing itself; force and quick coin bring income and bad blood; looking away leaves the trouble there. */
export function markFor(o:{label:string;tone?:string;settles?:boolean;fx:any},cat:string,trouble?:Mark|null):Mark{const good=GOOD[cat]||GOOD.People,c=o.fx.coin||0;
 if(looksAway(o))return trouble?{...scale(trouble,.6),years:3}:{calm:-1,years:3};
 if(c<0&&o.tone!=='harsh')return {...good,years:5};
 if(o.tone==='harsh')return {coin:.08,calm:-4,years:4};if(c>0)return {coin:.06,calm:-2,years:4};
 return {...scale(good,.5),years:4};}
// ---- troubles that are really there until they are answered ------------------------------------------------------------
const FOOD=/granary|badfood|cattlefever|wellwater|drought|ratcatcher|locust|flood|grainprice|poorbread|famine|woodtheft|forest|beastnear|wolves|irrigation|blight|harvestfail/i;
const COIN=/tollgate|ledgerfire|strike|lostroad|smuggl|debase|^s:mine|miners|lostship|pira|shipwreck|harbour|bandit|raidersfort|guildwar|rivalguild|taxrevolt|coinage|weavers|whalers|mountainpass|roadtoll|^s:road|tradefraud|rivalcity|gifts|governorcorrupt|fire2|earthquake|storm/i;
const CALM=/feud|fever|pestilence|plague|quarter|heresy|witchhunt|twofaiths|mutiny|deserters|nightwatch|beggar|refugee|prison|scandal|spyring|courtpoison|borderraid|borderdispute|border2|oath|governorrival|tithewar|quarrel|riot|unrest|drain/i;
export const troubleOf=(id:string):Mark|null=>FOOD.test(id)?{food:-.25,years:1}:COIN.test(id)?{coin:-.2,years:1}:CALM.test(id)?{calm:-6,years:1}:null;
// ---- people who remember -------------------------------------------------------------------------------------------------
/** The person a decision was about keeps it: a grudge can become a claim to the ruler's seat, a friend keeps a town loyal. */
export function keepMemory(g:any,id:number,v:number,t:string,day:number){(g.memories??={})[id]={v,t,day};}
export const memoryOf=(g:any,id:number)=>g.memories?.[id] as {v:number;t:string;day:number}|undefined;
export function forgetDead(sim:any){const M=sim.game.memories;if(M)for(const k of Object.keys(M))if(sim.people[Number(k)-1]?.d!==null)delete M[k];}
