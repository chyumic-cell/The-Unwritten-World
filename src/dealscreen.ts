import {shift} from './calm.ts';import {openOf} from './desk.ts';
import {rights,shipment,grant,creditShipment} from './commerce.ts';
import {mapQuotes} from './charts.ts';
import {oathRefusal} from './oaths.ts';
// The deal screen: what you give on the left, what they give on the right, and their answer shown before you send it.
// Everything that can change hands in one go sits here: coin, yearly coin, iron, fuel, passage for armies, a trade pact, a friendship treaty.
import {realm,playerRoot,capitalOf,notify} from './game.ts';
import {ensureWar} from './war.ts';
import {opinion,addOpinion} from './events.ts';
import {stockOf,take,put,PRICE,kindsOf,spare,worth,contractRefusal,openContract} from './goods.ts';
import {signTreaty,statecraftCost} from './factions.ts';
import {proposeDeal,dealRefusal} from './trade.ts';
import {yearlyIncome} from './trade.ts';
import {clamp} from './core.ts';import {jointView,jointWar} from './deals.ts';import {recordKnowledge} from './sight.ts';import {judge as judgeMatch,proposeMatch} from './matchmaking.ts';
import {YEAR} from './sim.ts';import {command} from './politics.ts';
export type Side={carriers:boolean;freeTrade:boolean;coin:number;tribute:number;iron:number;fuel:number;passage:boolean;warpass:boolean;maps:boolean;defend:boolean;lux:string[];land:number[]};
export type Deal={mine:Side;theirs:Side;treaty:boolean;trade:boolean;joint:string|null;marriage:{a:number;b:number}|null};
export const emptySide=():Side=>({carriers:false,freeTrade:false,coin:0,tribute:0,iron:0,fuel:0,passage:false,warpass:false,maps:false,defend:false,lux:[],land:[]});
export const emptyDeal=():Deal=>({mine:emptySide(),theirs:emptySide(),treaty:false,trade:false,joint:null,marriage:null});
const purse=(s:any,rt:string)=>realm(s.world,rt).reduce((t:number,i:number)=>t+Math.max(0,s.sim.game.treasury[i]),0);
// The most each side can put on the table.
export function limits(s:any,rt:string){const pr=playerRoot(s.world,s.sim.game)!,m=(r:string)=>({coin:Math.floor(purse(s,r)),tribute:Math.floor(yearlyIncome(s,r)*.3),iron:Math.floor(stockOf(s,r,'iron')),fuel:Math.floor(stockOf(s,r,'fuel'))});return {mine:m(pr),theirs:m(rt)};}
const TRIBUTE_YEARS=10,LUX_YEARS=5;
// A district is worth its share of its realm's income over fifteen years, and a little for its people. A court parts with its own
// land only for three times that.
export const landWorth=(s:any,owner:string,i:number)=>{const w=s.world,mine=realm(w,owner),pop=mine.reduce((t:number,k:number)=>t+w.provinces[k].population,0);return Math.round(100+yearlyIncome(s,owner)*w.provinces[i].population/Math.max(1,pop)*15+w.provinces[i].population*.05);};
export const giveableLand=(s:any,rt:string)=>{const w=s.world,cap=capitalOf(w,s.sim.game,rt);return realm(w,rt).filter((i:number)=>i!==cap);};
// Luxuries a court can send abroad: ones it has in more than its own need.
export const luxuriesOf=(s:any,rt:string)=>[...kindsOf(s,rt).keys()].filter(g=>spare(s,rt,g)>=1);
const luxWorth=(s:any,to:string,good:string)=>Math.max(60,Math.round(worth(s,to,good,1)*6));
// What a side's items are worth, in coin.
const worthOf=(s:any,from:string,to:string,x:Side,passageValue:number)=>x.coin+(x.carriers?25:0)+(x.freeTrade?35:0)+x.iron*PRICE.iron+x.fuel*PRICE.fuel+x.tribute*TRIBUTE_YEARS*.7+(x.passage?passageValue:0)+(x.warpass?passageValue*.55:0)+(x.maps?mapQuotes(s,from,to).out.coin:0)+(x.defend?passageValue*1.8:0)+x.lux.reduce((t,g)=>t+luxWorth(s,to,g),0)+(x.land||[]).reduce((t:number,i:number)=>t+landWorth(s,from,i),0);
export function immediate(s:any,from:string,to:string,x:Side){
 const value=Math.round(x.iron*PRICE.iron+x.fuel*PRICE.fuel);
 return value?shipment(s,from,to,value,x):null;
}
export type Verdict={ok:boolean;lines:string[];give:number;get:number;empty:boolean};
// Their answer. Reads the world; changes nothing.
export function judgeDeal(s:any,rt:string,d:Deal):Verdict{const g=s.sim.game,pr=playerRoot(s.world,g)!,lines:string[]=[],op=opinion(g,rt,pr),L=limits(s,rt),day=s.sim.day;
 const no=(t:string)=>({ok:false,lines:[...lines,t],give:0,get:0,empty:false});
 if(openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===rt&&x.b===pr||x.a===pr&&x.b===rt)))return no('You are at war with them. Use "Make peace" instead.');
 const empty=!(d.mine.carriers||d.mine.freeTrade||d.theirs.carriers||d.theirs.freeTrade||d.joint||d.theirs.warpass||d.mine.warpass||d.theirs.maps||d.mine.maps||d.theirs.defend||d.mine.defend||d.marriage||d.mine.lux.length||d.theirs.lux.length||d.mine.coin||d.mine.tribute||d.mine.iron||d.mine.fuel||d.mine.passage||d.theirs.coin||d.theirs.tribute||d.theirs.iron||d.theirs.fuel||d.theirs.passage||d.treaty||d.trade||d.mine.land?.length||d.theirs.land?.length);
 if(empty)return {ok:false,lines:['Nothing is on the table yet. Enter an amount or tick a box.'],give:0,get:0,empty:true};
 for(const k of ['coin','tribute','iron','fuel'] as const){if(![d.mine[k],d.theirs[k]].every(n=>Number.isSafeInteger(n)&&n>=0))return no('Use non-negative whole amounts.');
 if(d.mine[k]>L.mine[k])return no(`You do not have that much ${k==='tribute'?'yearly coin to spare':k}.`);if(d.theirs[k]>L.theirs[k])return no(`They do not have that much ${k==='tribute'?'yearly coin to spare':k}.`);}
 for(const g of d.mine.lux){const r=contractRefusal(s,pr,rt,g);if(r)return no(r);if(!luxuriesOf(s,pr).includes(g))return no(`You have no spare ${g} to send.`);}
 for(const g of d.theirs.lux){const r=contractRefusal(s,rt,pr,g);if(r)return no(r);if(!luxuriesOf(s,rt).includes(g))return no(`They have no spare ${g} to send.`);}
 if(d.theirs.defend||d.treaty){const why=oathRefusal(g,pr);if(why)return no(why);}
 if(d.theirs.defend&&op<25)return no(`They will not swear to defend you unless they think better of you (${Math.round(op)}, needs 25).`);
 if((d.theirs.defend||d.mine.defend)&&(g.guards||[]).some((x:any)=>x.until>day&&[x.a,x.b].includes(rt)&&[x.a,x.b].includes(pr)))return no('You already have a defence pact with them.');
 for(const [host,guest,x] of [[pr,rt,d.mine],[rt,pr,d.theirs]] as const){
  const has=rights(s,host,guest);
  if(x.carriers&&has.carriers||x.freeTrade&&has.freeTrade)return no('That commercial right is already in force.');
  const cargo=immediate(s,host,guest,x);
  if(cargo&& !cargo.path.length)return no('No safe route for this shipment.');
  if(cargo&&cargo.total+(guest===pr?d.mine.coin:d.theirs.coin)>purse(s,guest))return no('The buyer cannot cover transport and customs.');
 }
 for(const [who,x,mine] of [[pr,d.mine,true],[rt,d.theirs,false]] as const){const ok=new Set(giveableLand(s,who));for(const i of x.land||[])if(!ok.has(i))return no(`${s.world.provinces[i]?.name||'That district'} is not ${mine?'yours':'theirs'} to give, or it is ${mine?'your':'their'} capital.`);if((x.land||[]).length>=realm(s.world,who).length)return no('A country must keep at least one district.');}
 if(d.theirs.land?.length&&op<0)return no(`They will not part with land to a country they distrust (they think of you at ${Math.round(op)}).`);
 if(d.theirs.maps&&op<0)return no(`They do not trust you enough to show their maps (${Math.round(op)}, needs 0).`);
 if(d.joint){const j=jointView(s,pr,rt,d.joint);if(!j.ok)return no('Joint war: '+j.why);}
 if(d.marriage){const m=judgeMatch(s,d.marriage.a,d.marriage.b);if(!m.ok)return no('Marriage: '+m.why.filter(x=>!/would agree|no one else/.test(x)).join(' '));if(purse(s,pr)-d.mine.coin-(immediate(s,rt,pr,d.theirs)?.total||0)<m.cost)return no(`The wedding costs ${m.cost} coin, on top of the rest.`);}
 if(d.trade){const r=dealRefusal(s,pr,rt);if(r)return no(r);}
 if(d.treaty){const need=25+Math.round((g.player.infamy||0)/2);if((g.treaties?.[rt]||0)>day)return no('You already have a treaty with them.');if(op<need)return no(`They do not trust you enough for a treaty (they think of you at ${Math.round(op)}, it needs ${need}).`);const c=statecraftCost.treaty(s,rt);if(purse(s,pr)-d.mine.coin-(immediate(s,rt,pr,d.theirs)?.total||0)<c)return no(`A treaty costs you ${c} coin to seal, on top of the rest.`);}
 // what each side gets, as they see it: letting foreign armies in costs them; being let into theirs is worth less to us than it costs them
 const get=worthOf(s,pr,rt,d.mine,30)+(d.treaty?40:0)+(d.trade?20:0)+(d.marriage?50:0)+(d.joint?30:0),give=worthOf(s,rt,pr,d.theirs,45)+(d.theirs.land||[]).reduce((t:number,i:number)=>t+2*landWorth(s,rt,i),0);
 if(!get&&!give&&(d.mine.maps||d.theirs.maps))return no("Neither side would learn any new places.");
 const slack=1.08-clamp(op,-50,50)/250,need=give*slack;
 lines.push(`They would receive about ${Math.round(get)} coin of value and give about ${Math.round(give)}.`);
 if(get>=need)lines.push(give?'They would agree.':'They would gladly accept a gift.');else lines.push(op<0?`They do not like you enough to give that much for so little (they think of you at ${Math.round(op)}).`:'They want more in return. Add something to your side, or ask for less.');
 return {ok:get>=need,lines,give,get,empty:false};}
function pay(s:any,rt:string,n:number){let due=n;for(const i of realm(s.world,rt)){const t=Math.min(due,Math.max(0,s.sim.game.treasury[i]));s.sim.game.treasury[i]-=t;due-=t;if(due<=0)break;}}
// Make it so. Throws, changing nothing further, if the answer is no.
export function strikeDeal(s:any,rt:string,d:Deal):string{const v=judgeDeal(s,rt,d);if(!v.ok)throw Error(v.lines[v.lines.length-1]);const g=s.sim.game,pr=playerRoot(s.world,g)!,me=capitalOf(s.world,g,pr),them=capitalOf(s.world,g,rt),said:string[]=[];
 const cargo=[immediate(s,pr,rt,d.mine),immediate(s,rt,pr,d.theirs)];
 for(const [host,guest,x] of [[pr,rt,d.mine],[rt,pr,d.theirs]] as const){
  if(x.carriers||x.freeTrade)grant(s,host,guest,x);
  if(x.carriers)said.push(host===pr?'your borders open to their carriers':'their borders open to your carriers');
  if(x.freeTrade)said.push(host===pr?'you waive customs':'they waive customs');
 }
 const move=(from:string,to:string,x:Side,fc:number,tc:number,mine:boolean)=>{if(x.coin){pay(s,from,x.coin);g.treasury[tc]+=x.coin;said.push(`${mine?'you give':'they give'} ${x.coin} coin`);}
  for(const k of ['iron','fuel'] as const)if(x[k]){put(s,to,k,take(s,from,k,x[k]));said.push(`${mine?'you give':'they give'} ${x[k]} ${k}`);}
  const delivery=cargo[mine?0:1];
  if(delivery){pay(s,to,delivery.total);creditShipment(s,delivery,Math.round(x.iron*PRICE.iron+x.fuel*PRICE.fuel));said.push(`${mine?'they pay':'you pay'} ${delivery.total} in delivery fees`);}
  if(x.tribute){(g.levies??=[]).push({from:fc,to:tc,amount:x.tribute,until:s.sim.day+YEAR*TRIBUTE_YEARS+1});said.push(`${mine?'you give':'they give'} ${x.tribute} coin a year for ten years`);}
  if(x.passage){((g.passage??={})[from]??={})[to]=s.sim.day+YEAR*5;said.push(`${mine?'your':'their'} borders open to ${mine?'their':'your'} armies for five years`);}
  if(x.warpass){const P=((g.passage??={})[from]??={});P[to]=Math.max(P[to]||0,s.sim.day+YEAR);said.push(`${mine?'their':'your'} armies may cross ${mine?'your':'their'} land for a year of war`);}
  if(x.maps){recordKnowledge(s,[from,to]);const A=g.knowledge[to],B=g.knowledge[from];for(const [i,q] of Object.entries(B) as any)if(!A[i]||q.d>A[i].d)A[i]={...q};said.push(mine?'you provide your maps':'they provide their maps');}
  if(x.defend){(g.guards??=[]).push({a:from,b:to,until:s.sim.day+YEAR*10,cover:to});said.push(mine?'you swear to defend them for ten years':'they swear to defend you for ten years');}};
 move(pr,rt,d.mine,me,them,true);move(rt,pr,d.theirs,them,me,false);
 for(const gd of d.mine.lux){openContract(s,pr,rt,gd,1,{price:0,years:LUX_YEARS});said.push(`you send ${gd} for ${LUX_YEARS} years`);}
 for(const gd of d.theirs.lux){openContract(s,rt,pr,gd,1,{price:0,years:LUX_YEARS});said.push(`they send ${gd} for ${LUX_YEARS} years`);}
 if(d.marriage){said.push(proposeMatch(s,d.marriage.a,d.marriage.b).replace(/\.$/,''));}
 if(d.joint){said.push(jointWar(s,pr,rt,d.joint).replace(/\.$/,''));}
 if(d.trade){proposeDeal(s,rt);said.push('a trade pact');}if(d.treaty){signTreaty(s,rt);said.push('a ten-year friendship treaty');}
 for(const [from,to,x,mine] of [[pr,rt,d.mine,true],[rt,pr,d.theirs,false]] as const)for(const i of x.land||[]){const name=s.world.provinces[i].name;s.world=command(s.world,{tidy:true,type:'transfer',id:s.world.provinces[i].id,target:to});said.push(`${mine?'you hand over':'they hand over'} ${name}`);if(mine){const c=capitalOf(s.world,g,pr);shift(g,c,-(3));}}
 addOpinion(g,rt,pr,3);notify(g,s.sim,'trade',them,`Deal struck with ${s.world.provinces[them].name}: ${said.join('; ')}.`);return `Deal struck: ${said.join('; ')}.`;}

// Help deciding what to give or ask: fill in the coin on one side so the deal comes out right.
export function suggest(s:any,rt:string,d:Deal,fill:'mine'|'theirs'):Deal{const g=s.sim.game,pr=playerRoot(s.world,g)!,op=opinion(g,rt,pr),slack=1.08-clamp(op,-50,50)/250,L=limits(s,rt),out:Deal=JSON.parse(JSON.stringify(d));
 const base=(side:'mine'|'theirs')=>{const x={...out[side],coin:0};return worthOf(s,side==='mine'?pr:rt,side==='mine'?rt:pr,x,side==='mine'?30:45)+(side==='mine'?(out.treaty?40:0)+(out.trade?20:0)+(out.marriage?50:0)+(out.joint?30:0):0);};
 if(fill==='mine'){const need=Math.max(0,Math.ceil(worthOf(s,rt,pr,out.theirs,45)*slack-base('mine')));out.mine.coin=Math.min(need,L.mine.coin);}
 else{const room=Math.floor(worthOf(s,pr,rt,out.mine,30)+(out.treaty?40:0)+(out.trade?20:0)+(out.marriage?50:0)+(out.joint?30:0)-0)/slack-worthOf(s,rt,pr,{...out.theirs,coin:0},45);out.theirs.coin=clamp(Math.floor(room),0,L.theirs.coin);}
 return out;}
