// The deal screen: what you give on the left, what they give on the right, and their answer shown before you send it.
// Everything that can change hands in one go sits here: coin, yearly coin, iron, fuel, passage for armies, a trade pact, a friendship treaty.
import {realm,playerRoot,capitalOf,notify} from './game.ts';
import {ensureWar} from './war.ts';
import {opinion,addOpinion} from './events.ts';
import {stockOf,take,put,PRICE,kindsOf,spare,worth,contractRefusal,openContract} from './goods.ts';
import {signTreaty,statecraftCost} from './factions.ts';
import {proposeDeal,dealRefusal} from './trade.ts';
import {yearlyIncome} from './trade.ts';
import {clamp} from './core.ts';
import {YEAR} from './sim.ts';
export type Side={coin:number;tribute:number;iron:number;fuel:number;passage:boolean;lux:string[]};
export type Deal={mine:Side;theirs:Side;treaty:boolean;trade:boolean};
export const emptySide=():Side=>({coin:0,tribute:0,iron:0,fuel:0,passage:false,lux:[]});
export const emptyDeal=():Deal=>({mine:emptySide(),theirs:emptySide(),treaty:false,trade:false});
const purse=(s:any,rt:string)=>realm(s.world,rt).reduce((t:number,i:number)=>t+Math.max(0,s.sim.game.treasury[i]),0);
// The most each side can put on the table.
export function limits(s:any,rt:string){const pr=playerRoot(s.world,s.sim.game)!,m=(r:string)=>({coin:Math.floor(purse(s,r)),tribute:Math.floor(yearlyIncome(s,r)*.3),iron:Math.floor(stockOf(s,r,'iron')),fuel:Math.floor(stockOf(s,r,'fuel'))});return {mine:m(pr),theirs:m(rt)};}
const TRIBUTE_YEARS=10,LUX_YEARS=5;
// Luxuries a court can send abroad: ones it has in more than its own need.
export const luxuriesOf=(s:any,rt:string)=>[...kindsOf(s,rt).keys()].filter(g=>spare(s,rt,g)>=1);
const luxWorth=(s:any,to:string,good:string)=>Math.max(60,Math.round(worth(s,to,good,1)*6));
// What a side's items are worth, in coin.
const worthOf=(s:any,to:string,x:Side,passageValue:number)=>x.coin+x.iron*PRICE.iron+x.fuel*PRICE.fuel+x.tribute*TRIBUTE_YEARS*.7+(x.passage?passageValue:0)+x.lux.reduce((t,g)=>t+luxWorth(s,to,g),0);
export type Verdict={ok:boolean;lines:string[];give:number;get:number;empty:boolean};
// Their answer. Reads the world; changes nothing.
export function judgeDeal(s:any,rt:string,d:Deal):Verdict{const g=s.sim.game,pr=playerRoot(s.world,g)!,lines:string[]=[],op=opinion(g,rt,pr),L=limits(s,rt),day=s.sim.day;
 const no=(t:string)=>({ok:false,lines:[...lines,t],give:0,get:0,empty:false});
 if(ensureWar(g).wars.some((x:any)=>x.open&&(x.a===rt&&x.b===pr||x.a===pr&&x.b===rt)))return no('You are at war with them. Use "Make peace" instead.');
 const empty=!(d.mine.lux.length||d.theirs.lux.length||d.mine.coin||d.mine.tribute||d.mine.iron||d.mine.fuel||d.mine.passage||d.theirs.coin||d.theirs.tribute||d.theirs.iron||d.theirs.fuel||d.theirs.passage||d.treaty||d.trade);
 if(empty)return {ok:false,lines:['Nothing is on the table yet. Move a slider or tick a box.'],give:0,get:0,empty:true};
 for(const k of ['coin','tribute','iron','fuel'] as const){if(d.mine[k]>L.mine[k])return no(`You do not have that much ${k==='tribute'?'yearly coin to spare':k}.`);if(d.theirs[k]>L.theirs[k])return no(`They do not have that much ${k==='tribute'?'yearly coin to spare':k}.`);}
 for(const g of d.mine.lux){const r=contractRefusal(s,pr,rt,g);if(r)return no(r);if(!luxuriesOf(s,pr).includes(g))return no(`You have no spare ${g} to send.`);}
 for(const g of d.theirs.lux){const r=contractRefusal(s,rt,pr,g);if(r)return no(r);if(!luxuriesOf(s,rt).includes(g))return no(`They have no spare ${g} to send.`);}
 if(d.trade){const r=dealRefusal(s,pr,rt);if(r)return no(r);}
 if(d.treaty){const need=25+Math.round((g.player.infamy||0)/2);if((g.treaties?.[rt]||0)>day)return no('You already have a treaty with them.');if(op<need)return no(`They do not trust you enough for a treaty (they think of you at ${Math.round(op)}, it needs ${need}).`);const c=statecraftCost.treaty(s,rt);if(purse(s,pr)-d.mine.coin<c)return no(`A treaty costs you ${c} coin to seal, on top of the rest.`);}
 // what each side gets, as they see it: letting foreign armies in costs them; being let into theirs is worth less to us than it costs them
 const get=worthOf(s,rt,d.mine,30)+(d.treaty?40:0)+(d.trade?20:0),give=worthOf(s,pr,d.theirs,45);
 const slack=1.08-clamp(op,-50,50)/250,need=give*slack;
 lines.push(`They would receive about ${Math.round(get)} coin of value and give about ${Math.round(give)}.`);
 if(get>=need)lines.push(give?'They would agree.':'They would gladly accept a gift.');else lines.push(op<0?`They do not like you enough to give that much for so little (they think of you at ${Math.round(op)}).`:'They want more in return. Add something to your side, or ask for less.');
 return {ok:get>=need,lines,give,get,empty:false};}
function pay(s:any,rt:string,n:number){let due=n;for(const i of realm(s.world,rt)){const t=Math.min(due,Math.max(0,s.sim.game.treasury[i]));s.sim.game.treasury[i]-=t;due-=t;if(due<=0)break;}}
// Make it so. Throws, changing nothing further, if the answer is no.
export function strikeDeal(s:any,rt:string,d:Deal):string{const v=judgeDeal(s,rt,d);if(!v.ok)throw Error(v.lines[v.lines.length-1]);const g=s.sim.game,pr=playerRoot(s.world,g)!,me=capitalOf(s.world,g,pr),them=capitalOf(s.world,g,rt),said:string[]=[];
 const move=(from:string,to:string,x:Side,fc:number,tc:number,mine:boolean)=>{if(x.coin){pay(s,from,x.coin);g.treasury[tc]+=x.coin;said.push(`${mine?'you give':'they give'} ${x.coin} coin`);}
  for(const k of ['iron','fuel'] as const)if(x[k]){put(s,to,k,take(s,from,k,x[k]));said.push(`${mine?'you give':'they give'} ${x[k]} ${k}`);}
  if(x.tribute){(g.levies??=[]).push({from:fc,to:tc,amount:x.tribute,until:s.sim.day+YEAR*TRIBUTE_YEARS+1});said.push(`${mine?'you give':'they give'} ${x.tribute} coin a year for ten years`);}
  if(x.passage){((g.passage??={})[from]??={})[to]=s.sim.day+YEAR*2;said.push(`${mine?'your':'their'} land opens to ${mine?'their':'your'} armies for two years`);}};
 move(pr,rt,d.mine,me,them,true);move(rt,pr,d.theirs,them,me,false);
 for(const gd of d.mine.lux){openContract(s,pr,rt,gd,1,{price:0,years:LUX_YEARS});said.push(`you send ${gd} for ${LUX_YEARS} years`);}
 for(const gd of d.theirs.lux){openContract(s,rt,pr,gd,1,{price:0,years:LUX_YEARS});said.push(`they send ${gd} for ${LUX_YEARS} years`);}
 if(d.trade){proposeDeal(s,rt);said.push('a trade pact');}if(d.treaty){signTreaty(s,rt);said.push('a ten-year friendship treaty');}
 addOpinion(g,rt,pr,3);notify(g,s.sim,'trade',them,`Deal struck with ${s.world.provinces[them].name}: ${said.join('; ')}.`);return `Deal struck: ${said.join('; ')}.`;}

// Help deciding what to give or ask: fill in the coin on one side so the deal comes out right.
export function suggest(s:any,rt:string,d:Deal,fill:'mine'|'theirs'):Deal{const g=s.sim.game,pr=playerRoot(s.world,g)!,op=opinion(g,rt,pr),slack=1.08-clamp(op,-50,50)/250,L=limits(s,rt),out:Deal=JSON.parse(JSON.stringify(d));
 const base=(side:'mine'|'theirs')=>{const x={...out[side],coin:0};return worthOf(s,side==='mine'?rt:pr,x,side==='mine'?30:45)+(side==='mine'?(out.treaty?40:0)+(out.trade?20:0):0);};
 if(fill==='mine'){const need=Math.max(0,Math.ceil(worthOf(s,pr,out.theirs,45)*slack-base('mine')));out.mine.coin=Math.min(need,L.mine.coin);}
 else{const room=Math.floor(worthOf(s,rt,out.mine,30)+(out.treaty?40:0)+(out.trade?20:0)-0)/slack-worthOf(s,pr,{...out.theirs,coin:0},45);out.theirs.coin=clamp(Math.floor(room),0,L.theirs.coin);}
 return out;}
