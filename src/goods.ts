import {openOf} from './desk.ts';import {roadOpen} from './sight.ts';
import {shipment,creditShipment,book,canContract,noWay} from './commerce.ts';
// Goods that come out of the ground, and what people and armies do with them.
//   Iron arms soldiers. Raise men without it and they march with clubs and farm tools.
//   Fuel moves vehicles. Out of the old wells and tanks; a column with none stands still while its crews walk.
//   Luxuries are not needed to live, but a great realm's people expect them, and more kinds the greater it is.
// Nothing here is made up as you go: what a district holds is fixed by its land. Goods change hands by contracts, for
// coin each month, and war or sanctions cut a contract at once. The same rules hold for the player and every other realm.
import {rng,noise,clamp,W} from './core.ts';
import {AGES} from './maps.ts';
import {addEvent,MONTH,YEAR} from './sim.ts';
import {realm,sovereign,capitalOf,playerRoot,notify,realmName} from './game.ts';
import {knows} from './sight.ts';
import {blocked,yearlyIncome} from './trade.ts';
import {neighboursOfRealm,ensureWar,atWar} from './war.ts';
import {opinion,addOpinion} from './events.ts';
export type Luxury='Salt'|'Coffee'|'Spices'|'Leather'|'Wine'|'Gems'|'Dyes'|'Silk'|'Amber'|'Incense';
// biome numbers: 0 grass 1 forest 2 desert 3 highland 4 ice 5 tundra 6 taiga 7 steppe 8 badlands 9 jungle 10 savanna 11 marsh
const HOME:Record<Luxury,number[]>={Salt:[2,7,8,11],Coffee:[9,10,3],Spices:[9,11,10],Leather:[5,6,4],Wine:[0,7,10],Gems:[3,8,4],Dyes:[1,11,0],Silk:[0,1],Amber:[6,1,5],Incense:[2,8,10]};
export const LUXURIES=Object.keys(HOME) as Luxury[];
export const COLOURS:Record<string,string>={Iron:'#9fb0bd',Fuel:'#e08a2e',Salt:'#f0ede4',Coffee:'#8a5a34',Spices:'#d8542f',Leather:'#a9835c',Wine:'#9c3a5c',Gems:'#5fc6d8',Dyes:'#6f6ad0',Silk:'#e6b7cf',Amber:'#f0b43a',Incense:'#b7a07a'};
const FUEL_ODDS:Record<number,number>={2:.3,11:.28,5:.24,7:.2,8:.18,10:.12,6:.12,4:.12,0:.07,1:.05,9:.08,3:.02};
export type Deposit={iron:number;fuel:number;lux:Luxury|null;units:number};
const memo=new WeakMap<object,Deposit[]>();
// What each district's land holds: 0 to 6 units of iron and fuel, and perhaps one luxury with units to spare for others.
export function deposits(w:any):Deposit[]{let D=memo.get(w.height);if(D)return D;const r=rng(w.settings.seed+'/goods'),age=AGES[w.settings.age]||AGES.mature,rich=.55+.9*(w.settings.resources??.5),nz=LUXURIES.map((_,k)=>noise(w.settings.seed+'/lux/'+k));
 D=w.provinces.map((p:any)=>{const b=w.biome[Math.round(p.y)*W+Math.round(p.x)],d:Deposit={iron:0,fuel:0,lux:null,units:0},a=r(),q=r(),l=r(),u=r(),v=r();
  if((p.resources||[]).includes('Iron')?a<.8*age.iron:a<(b===3||b===8?.3:.05)*age.iron*rich)d.iron=1+Math.floor(q*4.99);
  if(u<(FUEL_ODDS[b]??.05)*age.fuel*rich*1.3)d.fuel=2+Math.floor(q*4.99);
  // each luxury has its own country: neighbours tend to hold the same kind, and other kinds lie far away
  if(l<.3*rich){let best=-9,k=-1;LUXURIES.forEach((x,i)=>{if(!HOME[x].includes(b))return;const s=nz[i](p.x/70,p.y/70)-HOME[x].indexOf(b)*.12;if(s>best){best=s;k=i;}});if(k>=0){d.lux=LUXURIES[k];d.units=1+Math.floor(v*3.99);}}
  return d;});
 if(!D!.some(d=>d.fuel))D![Math.floor(r()*D!.length)].fuel=5;if(!D!.some(d=>d.iron))D![Math.floor(r()*D!.length)].iron=5;memo.set(w.height,D!);return D!;}
// ---- stocks: held district by district, like coin, so they follow the land when it changes hands ----------------
export const YIELD={iron:6,fuel:9};                       // a unit of deposit gives this much a month
export const ARM=.1,EQUIP_IRON=.2,EQUIP_COIN=.6;          // iron to arm a soldier; iron and coin to put one on wheels
export const BURN_IDLE=.006,BURN_MARCH=.05;               // fuel a month for each soldier on wheels
export const PRICE={iron:1.1,fuel:1.6};
export type Contract={private?:boolean;delivered?:number;id:number;from:string;to:string;good:string;qty:number;price:number;since:number;until:number;short?:number;group?:number;legs?:number};
// What a realm lets in. Strategic goods (iron, fuel) arm whoever holds them; luxuries only please people. A closed door ends the contracts that use it.
export const importPolicy=(g:any)=>(g.imports??={strategic:true,luxury:true}) as {strategic:boolean;luxury:boolean};
export const isStrategic=(good:string)=>good==='Iron'||good==='Fuel';
export const importClosed=(s:any,to:string,good:string)=>{const g=s.sim.game;if(!g.player||g.player.over||to!==playerRoot(s.world,g))return false;const P=importPolicy(g);return isStrategic(good)?!P.strategic:!P.luxury;};
export function ensureGoods(g:any,w:any){if(!g.goods){const D=deposits(w);g.goods={iron:D.map(d=>d.iron*40+6),fuel:D.map((d,i)=>d.fuel*50+Math.round(w.provinces[i].population*.012)),deals:[],next:1};}return g.goods as {iron:number[];fuel:number[];deals:Contract[];next:number;dry?:Record<string,number>};}
export type Kind='iron'|'fuel';
export const stockOf=(s:any,rt:string,k:Kind)=>{const G=ensureGoods(s.sim.game,s.world);return realm(s.world,rt).reduce((t:number,i:number)=>t+G[k][i],0);};
export const yieldOf=(s:any,rt:string,k:Kind)=>{const D=deposits(s.world),occ=s.sim.game.war?.occ||{};return realm(s.world,rt).reduce((t:number,i:number)=>t+(occ[i]===undefined?D[i][k]*YIELD[k]:0),0);};
// Takes up to n from the realm, the capital first; returns what there was.
export function take(s:any,rt:string,k:Kind,n:number){const G=ensureGoods(s.sim.game,s.world);let due=n;for(const i of [capitalOf(s.world,s.sim.game,rt),...realm(s.world,rt)]){if(due<=0)break;const t=Math.min(due,G[k][i]);G[k][i]-=t;due-=t;}return n-Math.max(0,due);}
export const put=(s:any,rt:string,k:Kind,n:number)=>{ensureGoods(s.sim.game,s.world)[k][capitalOf(s.world,s.sim.game,rt)]+=n;};
// ---- armies ------------------------------------------------------------------------------------------------------
export const burnOf=(a:any)=>a.motor?a.str*(a.path.length?BURN_MARCH:BURN_IDLE):0;
export const burnRate=(s:any,rt:string)=>ensureWar(s.sim.game).armies.reduce((t:number,a:any)=>t+(a.owner===rt?burnOf(a):0),0);
// how well an army fights for what it carries, and how fast it goes
export const gearPower=(a:any)=>(.8+.2*(a.arms??1))*(a.motor?a.dry?.92:1.3:1);
export const gearPace=(a:any)=>a.motor?a.dry?1.35:.55:1;
export function armRecruits(s:any,a:any){const need=a.str*ARM;a.arms=need?clamp(take(s,a.owner,'iron',need)/need):1;}
export const motorCost=(a:any)=>({iron:Math.ceil(a.str*EQUIP_IRON),coin:Math.ceil(a.str*EQUIP_COIN),burn:a.str*BURN_MARCH});
export function motorRefusal(s:any,a:any){if(a.motor)return 'They already have vehicles.';const c=motorCost(a),iron=stockOf(s,a.owner,'iron'),coin=realm(s.world,a.owner).reduce((t:number,i:number)=>t+Math.max(0,s.sim.game.treasury[i]),0);
 if(iron<c.iron)return `Vehicles for ${a.str} soldiers take ${c.iron} iron and your country holds ${Math.floor(iron)}.`;if(coin<c.coin)return `Vehicles cost ${c.coin} coin and your country holds ${Math.floor(coin)}.`;return null;}
export function motorise(s:any,a:any){const no=motorRefusal(s,a);if(no)throw Error(no);const c=motorCost(a),g=s.sim.game;take(s,a.owner,'iron',c.iron);let due=c.coin;for(const i of [capitalOf(s.world,g,a.owner),...realm(s.world,a.owner)]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(due<=0)break;}a.motor=true;a.dry=stockOf(s,a.owner,'fuel')<=0;
 return `${a.name} now rides. Vehicles nearly double its pace and make it stronger in a fight, for ${Math.ceil(c.burn)} fuel a month on the march.`;}
// ---- luxuries ----------------------------------------------------------------------------------------------------
const flows=(s:any,d:Contract)=>!blocked(s.sim.game,d.from,d.to)&&roadOpen(s,d,d.from,d.to);
// Which luxuries each country has: worked out once, and again only when borders, wars, contracts or sanctions change, or the day does.
const HELD=new WeakMap<any,{w:any;deals:any;key:string;m:Map<string,Map<string,string>>}>();
export function kindsOf(s:any,rt:string):Map<string,string>{const g=s.sim.game,G=ensureGoods(g,s.world),key=[s.sim.day,G.deals.length,openOf(g.war?.wars).length,g.trade?.sanctions?.length,Object.keys(g.war?.occ||{}).length].join();let h=HELD.get(g);
 if(!h||h.w!==s.world||h.deals!==G.deals||h.key!==key)HELD.set(g,h={w:s.world,deals:G.deals,key,m:new Map()});let v=h.m.get(rt);if(!v)h.m.set(rt,v=findKinds(s,rt));return v;}
function findKinds(s:any,rt:string):Map<string,string>{const G=ensureGoods(s.sim.game,s.world),D=deposits(s.world),occ=s.sim.game.war?.occ||{},out=new Map<string,string>();for(const i of realm(s.world,rt))if(D[i].lux&&occ[i]===undefined)out.set(D[i].lux!,'own land');for(const d of G.deals)if(d.to===rt&&d.good in HOME&&!out.has(d.good)&&flows(s,d))out.set(d.good,d.from);return out;}
export const wanted=(n:number)=>Math.min(6,Math.floor(Math.log2(n+1)));
// Stability from luxuries, for every district of a realm: even when they have what they expect, more is better.
export const luxuryCalm=(s:any,rt:string)=>clamp((kindsOf(s,rt).size-wanted(realm(s.world,rt).length))*1.5,-5,6);
const units=(s:any,rt:string,good:string)=>{const D=deposits(s.world);return realm(s.world,rt).reduce((t:number,i:number)=>t+(D[i].lux===good?D[i].units:0),0);};
const sold=(G:any,rt:string,good:string)=>G.deals.filter((d:Contract)=>d.from===rt&&d.good===good).reduce((t:number,d:Contract)=>t+(good in HOME?1:d.qty),0);
// ---- buying and selling ------------------------------------------------------------------------------------------
const key=(good:string):Kind|null=>good==='Iron'?'iron':good==='Fuel'?'fuel':null;
// How much of a good a realm could sell each month. It keeps a unit of every luxury and its own armies' needs.
export function spare(s:any,rt:string,good:string){const G=ensureGoods(s.sim.game,s.world),k=key(good);if(!k)return Math.max(0,units(s,rt,good)-1-sold(G,rt,good));return Math.max(0,Math.floor(yieldOf(s,rt,k)*.8-sold(G,rt,good)-(k==='fuel'?burnRate(s,rt):0)));}
export const priceOf=(s:any,to:string,good:string,qty:number)=>{const k=key(good);return k?Math.max(1,Math.round(PRICE[k]*qty)):Math.max(3,Math.round(yearlyIncome(s,to)/12*.035));};
export function contractRefusal(s:any,from:string,to:string,good:string):string|null{const g=s.sim.game,w=s.world,G=ensureGoods(g,w);if(from===to)return 'That is your own country.';if(importClosed(s,to,good))return `You have closed your ports to ${isStrategic(good)?'strategic goods':'luxuries'}. Open them in the trade window first.`;if(!knows(s,from,to)||!knows(s,to,from))return 'Your two countries have never met.';if(atWar(g,from,to))return 'You are at war with them.';if(blocked(g,from,to))return 'Sanctions stand between you.';
 if(G.deals.some(d=>d.from===from&&d.to===to&&d.good===good))return 'There is already a contract for that.';if(key(good)?spare(s,from,good)<5:spare(s,from,good)<1)return `There is no ${good.toLowerCase()} to spare.`;
 if(!key(good)&&kindsOf(s,to).has(good))return `There is already ${good.toLowerCase()} enough.`;if(!shipment(s,from,to,1).path.length)return noWay(s,from,to);return null;}
const nm=(s:any,rt:string)=>realmName(s.world,s.sim.game,rt);
// Would this other realm agree? Fuel and iron arm whoever gets them, so those are not sold to people one fears.
function willing(s:any,ai:string,other:string,good:string,selling:boolean){const op=opinion(s.sim.game,ai,other),need=selling&&key(good)?0:-25;return op<need?`They do not trust you enough (opinion ${Math.round(op)}, needs ${need}).`:null;}
// What a shipment is worth to the realm that receives it, in coin a month.
export const worth=(s:any,to:string,good:string,qty:number)=>key(good)?PRICE[key(good)!]*qty:priceOf(s,to,good,1);
export const contractWorth=(s:any,d:Contract)=>worth(s,d.to,d.good,d.qty);
export type Terms={price?:number;years?:number;group?:number;legs?:number};
export function openContract(s:any,from:string,to:string,good:string,qty=0,t:Terms={}){const no=contractRefusal(s,from,to,good);if(no)throw Error(no);const G=ensureGoods(s.sim.game,s.world);qty=key(good)?Math.max(5,Math.min(spare(s,from,good),Math.round(qty||20))):1;
 const years=Math.max(1,Math.min(30,Math.round(t.years??10))),d:Contract={id:G.next++,from,to,good,qty,price:t.price===undefined?priceOf(s,to,good,qty):Math.max(0,Math.round(t.price)),since:s.sim.day,until:s.sim.day+YEAR*years};if(t.group){d.group=t.group;d.legs=t.legs;}G.deals.push(d);addOpinion(s.sim.game,from,to,2);return d;}
// Your own terms: what for what, at what price, for how many years. `give` is a good you hand over in return (barter), instead of or besides coin.
// The other court agrees if what it receives is worth at least 85% of what it hands over; the same sum is used for every realm.
export type Offer={with:string;good:string;qty:number;price:number;years:number;selling:boolean;give?:{good:string;qty:number}};
export function offerCheck(s:any,o:Offer):{ok:boolean;why:string;fair:number}{const g=s.sim.game,pr=playerRoot(s.world,g)!,ai=o.with;
 const from=o.selling?pr:ai,to=o.selling?ai:pr,no=contractRefusal(s,from,to,o.good)||willing(s,ai,pr,o.good,o.selling);if(no)return {ok:false,why:no,fair:0};
 const gv=o.give&&o.give.good!==o.good?o.give:undefined;if(gv){const back=contractRefusal(s,to,from,gv.good)||willing(s,ai,pr,gv.good,!o.selling);if(back)return {ok:false,why:back,fair:0};}
 const qty=key(o.good)?Math.max(5,Math.round(o.qty||20)):1,gq=gv?(key(gv.good)?Math.max(5,Math.round(gv.qty||20)):1):0,price=Math.max(0,Math.round(o.price||0));
 if(o.selling&&!lacks(s,ai,o.good))return {ok:false,why:'They have no need of it.',fair:0};
 if(gv&&!o.selling&&!lacks(s,ai,gv.good))return {ok:false,why:`They have no need of ${gv.good.toLowerCase()}.`,fair:0};
 const goods=worth(s,o.selling?ai:pr,o.good,qty),counter=gv?worth(s,o.selling?pr:ai,gv.good,gq):0;
 // the other court's side of the bargain
 const r=shipment(s,from,to,Math.max(price,Math.round(goods))),back=gv?shipment(s,to,from,Math.round(counter)):null;
 const gets=o.selling?goods:price+counter,gives=(o.selling?price+counter:goods)+(o.selling?r.total:back?.total||0);
 if(o.selling&&price+r.total>yearlyIncome(s,ai)*.3/12)return {ok:false,why:'Delivery makes this too expensive for them.',fair:Math.round(goods)};
 if(gets<gives*.85)return {ok:false,why:o.selling?`They would not pay that. They value what you offer at about ${Math.round(goods)} coin a month in all.`:`They want more for it: about ${Math.round(goods)} coin a month in all, in coin or goods.`,fair:Math.round(goods)};
if(o.selling&&price*12>yearlyIncome(s,ai)*.3)return {ok:false,why:'They could not afford to pay that every month.',fair:Math.round(goods)};
 return {ok:true,why:'',fair:Math.round(goods)};}
export function playerOffer(s:any,o:Offer):string{const v=offerCheck(s,o);if(!v.ok)throw Error(v.why);const G=ensureGoods(s.sim.game,s.world),pr=playerRoot(s.world,s.sim.game)!,ai=o.with,from=o.selling?pr:ai,to=o.selling?ai:pr,gv=o.give&&o.give.good!==o.good?o.give:undefined,group=gv?G.next++:undefined,legs=gv?2:undefined;
 const a=openContract(s,from,to,o.good,o.qty,{price:o.price,years:o.years,group,legs});let b:Contract|undefined;if(gv)b=openContract(s,to,from,gv.good,gv.qty,{price:0,years:o.years,group,legs});
 const say2=(d:Contract)=>key(d.good)?`${d.qty} ${d.good.toLowerCase()} a month`:`${d.good.toLowerCase()}`;
 return `${nm(s,ai)} agrees: ${o.selling?'you send':'they send'} ${say2(a)}${b?`, ${o.selling?'they send':'you send'} ${say2(b)} in return`:''}${a.price?`, ${o.selling?'they pay':'you pay'} ${a.price} coin a month`:''}, for ${Math.max(1,Math.min(30,Math.round(o.years)))} years.`;}
export function buyRefusal(s:any,from:string,good:string){const pr=playerRoot(s.world,s.sim.game)!;return contractRefusal(s,from,pr,good)||willing(s,from,pr,good,true);}
// Another realm buys only what it lacks: a luxury its people miss, iron or fuel when it digs too little.
export function lacks(s:any,rt:string,good:string,held?:Map<string,string>){const k=key(good);if(!k){const have=held||kindsOf(s,rt);return !have.has(good)&&have.size<wanted(realm(s.world,rt).length)+2;}const n=realm(s.world,rt).length;return n>=2&&yieldOf(s,rt,k)<n*3&&stockOf(s,rt,k)<n*(k==='fuel'?120:80);}
export function sellRefusal(s:any,to:string,good:string){const pr=playerRoot(s.world,s.sim.game)!;return contractRefusal(s,pr,to,good)||willing(s,to,pr,good,false)||(lacks(s,to,good)?null:'They have no need of it.');}
const say=(s:any,d:Contract)=>key(d.good)?`${d.qty} ${d.good.toLowerCase()} a month`:d.good.toLowerCase();
export function playerBuy(s:any,from:string,good:string,qty=0){const no=buyRefusal(s,from,good);if(no)throw Error(no);const d=openContract(s,from,playerRoot(s.world,s.sim.game)!,good,qty);return `${nm(s,from)} will send ${say(s,d)} for ${d.price} coin a month, for ten years.`;}
export function playerSell(s:any,to:string,good:string,qty=0){const no=sellRefusal(s,to,good);if(no)throw Error(no);const d=openContract(s,playerRoot(s.world,s.sim.game)!,to,good,qty);return `${nm(s,to)} will pay ${d.price} coin a month for ${say(s,d)}, for ten years.`;}
export function endContract(s:any,id:number){const G=ensureGoods(s.sim.game,s.world),d=G.deals.find(x=>x.id===id);if(!d)throw Error('No such contract.');G.deals.splice(G.deals.indexOf(d),1);if(d.group)G.deals=G.deals.filter(x=>x.group!==d.group);const pr=playerRoot(s.world,s.sim.game),o=d.from===pr?d.to:d.from;if(pr)addOpinion(s.sim.game,o,pr,-8);return `The contract for ${d.good.toLowerCase()} with ${nm(s,o)} is ended. They are not pleased.`;}
function pay(s:any,from:string,to:string,n:number,fees=0){const g=s.sim.game,cap=capitalOf(s.world,g,from),all=[cap,...realm(s.world,from).filter((i:number)=>i!==cap)];if(all.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0)<n+fees)return false;let due=n+fees;for(const i of all){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}g.treasury[capitalOf(s.world,g,to)]+=n;return true;}
// ---- monthly -----------------------------------------------------------------------------------------------------
export function goodsMonth(s:any){{const it=goodsSteps(s);while(!it.next().done);}}
export function* goodsSteps(s:any):Generator<void,void,void>{const w=s.world,sim=s.sim,g=sim.game,G=ensureGoods(g,w),D=deposits(w),occ=g.war?.occ||{},pr=g.player&&!g.player.over?playerRoot(w,g):null,n=w.provinces.length;
 for(let i=0;i<n;i++)for(const k of ['iron','fuel'] as Kind[]){if(occ[i]===undefined)G[k][i]+=D[i][k]*YIELD[k];const keep=300+D[i][k]*YIELD[k]*24;if(G[k][i]>keep)G[k][i]-=(G[k][i]-keep)*.06;} // what cannot be stored under a roof rusts and leaks away
 const alive=new Set<string>();for(let i=0;i<n;i++)alive.add(sovereign(w,i));const tell=(d:Contract,why:string)=>{if(pr&&(d.from===pr||d.to===pr))notify(g,sim,'trade',g.player.prov,`The contract for ${d.good.toLowerCase()} with ${nm(s,d.from===pr?d.to:d.from)} ended: ${why}.`);};
 const stays=(d:Contract):boolean=>{if(!alive.has(d.from)||!alive.has(d.to)||d.from===d.to)return false;if(!flows(s,d)){tell(d,atWar(g,d.from,d.to)?'you are at war':'war or sanctions cut the route');return false;}if(importClosed(s,d.to,d.good)){tell(d,'you closed your ports to it');return false;}if(sim.day>=d.until){tell(d,'its years are over');return false;}
  const k=key(d.good);if(!k&&units(s,d.from,d.good)<1){tell(d,'the seller no longer holds the land it comes from');return false;}
  const got=k?take(s,d.from,k,d.qty):1,price=k?Math.round(d.price*got/d.qty):d.price;if(k&&got<d.qty*.5){d.short=(d.short||0)+1;if(d.short>=6){put(s,d.from,k,got);tell(d,'the seller has run dry');return false;}}else d.short=0;
  const value=got?Math.max(price,Math.round(worth(s,d.to,d.good,got))):0,r=shipment(s,d.from,d.to,value),buyer=book(s,d.to);
  const due=price+r.total;
  if(d.private?buyer.balance<due:!pay(s,d.to,d.from,price,r.total)){
   if(k)put(s,d.from,k,got);tell(d,'the buyer could not pay the delivered cost');return false;
  }
  if(d.private){buyer.balance-=due;book(s,d.from).turnover+=price;}
  if(k)put(s,d.to,k,got);
  if(got){creditShipment(s,r,value);d.delivered=sim.day;if(!k)buyer.lux++;}
  return true;};
 {const kept:Contract[]=[];let turn=0;for(const d of G.deals.slice()){if(++turn%6===0)yield;if(stays(d))kept.push(d);}G.deals=kept;}yield;
 // the two halves of a swap stand or fall together
 for(let again=0;again<2;again++){const left=new Map<number,number>();for(const d of G.deals)if(d.group)left.set(d.group,(left.get(d.group)||0)+1);G.deals=G.deals.filter(d=>!d.group||(left.get(d.group)||0)>=(d.legs||1));}
 // vehicles drink; a column whose realm has run out stands dry
 const dry:Record<string,boolean>={};for(const a of ensureWar(g).armies)if(a.motor){const need=burnOf(a),had=take(s,a.owner,'fuel',need),was=a.dry;a.dry=had<need*.5||had<=0;if(a.dry&&!was)dry[a.owner]=true;}
 if(pr&&dry[pr])notify(g,sim,'fuel',g.player.prov,'Your vehicles have run out of fuel. They slow the army down and add nothing in battle until you find more.');
 if(sim.day%YEAR===0){yield;yield* companySteps(s,alive,pr);yield;yield* market(s,alive,pr);}}
export function companyOrders(s:any,alive:Set<string>,pr:string|null){const it=companySteps(s,alive,pr);while(!it.next().done);}
function* companySteps(s:any,alive:Set<string>,pr:string|null):Generator<void,void,void>{let turn=0;
 const g=s.sim.game,G=ensureGoods(g,s.world);
 for(const buyer of alive){if(++turn%4===0)yield;
  const a=g.business?.[buyer];if(!a||a.balance<10||G.deals.some(d=>d.to===buyer&&d.private))continue;
  // Firms finance their own purchases from willing trade partners.
  const partners=(g.trade?.deals||[]).filter((d:any)=>d.a===buyer||d.b===buyer).map((d:any)=>d.a===buyer?d.b:d.a);
  let best:any;
  for(const seller of partners){
   if(!canContract(s,buyer,seller))continue;
   for(const good of LUXURIES){
    if(!spare(s,seller,good)||contractRefusal(s,seller,buyer,good))continue;
    const price=priceOf(s,buyer,good,1),route=shipment(s,seller,buyer,price),due=price+route.total;
    if(12*due>a.balance||best&&best.due<=due)continue;
    best={seller,good,due,price};
   }
  }
  if(best){
   const d=openContract(s,best.seller,buyer,best.good,1,{price:best.price,years:1});d.private=true;
   if(pr===buyer||pr===d.from)notify(g,s.sim,'trade',g.player.prov,`Private merchants agreed to trade ${d.good} for one year using company funds.`);
  }
 }
}
// Once a year merchants look for what their people lack. The player is asked, never signed up.
function* market(s:any,alive:Set<string>,pr:string|null):Generator<void,void,void>{let turn=0;const w=s.world,sim=s.sim,g=sim.game,r=rng(w.settings.seed+'/market/'+sim.day);let asked=g.decisions.some((d:any)=>d.status==='open'&&d.kind==='goods');
 const left0=new Map<string,number>(),has=(o:string,good:string)=>{const k=o+'|'+good;let v=left0.get(k);if(v===undefined)left0.set(k,v=spare(s,o,good));return v>=(key(good)?5:1);}; // asked once; forgotten when that court sells
 for(const rt of alive){if(++turn%3===0)yield;if(rt===pr)continue;const size=realm(w,rt).length;if(size<2&&r()<.6)continue;const near=neighboursOfRealm(w,rt),known=Object.values(g.knowledge?.[rt]||{}).map((m:any)=>m.o).filter(o=>alive.has(o)),reachable=[...new Set([...near,...near.flatMap((o:string)=>neighboursOfRealm(w,o)),...known.slice(0,12)])].filter(o=>o!==rt&&!atWar(g,o,rt));if(!reachable.length)continue;
  const held=kindsOf(s,rt),want=['Fuel','Iron',...LUXURIES].filter(x=>lacks(s,rt,x,held));let left=2;
  for(const good of want){if(!left)break;const from=reachable.filter(o=>has(o,good)&&opinion(g,rt,o)>=-25&&(o===pr||opinion(g,o,rt)>=(key(good)?0:-25))&&!contractRefusal(s,o,rt,good)).sort((a,b)=>opinion(g,rt,b)-opinion(g,rt,a))[0];if(!from)continue;const qty=key(good)?Math.min(spare(s,from,good),10+size*2):1,price=priceOf(s,rt,good,qty);
   if((price+shipment(s,from,rt,price).total)*12>yearlyIncome(s,rt)*.12)continue;left--;if(from!==pr){openContract(s,from,rt,good,qty);left0.delete(from+'|'+good);continue;}
   if(asked||sim.day-(g.goodsAskAt?.[rt]??-1e9)<YEAR*4)continue;if(price*12<yearlyIncome(s,pr!)*.04)continue;/* not worth stopping the game for */asked=true;(g.goodsAskAt??={})[rt]=sim.day;
   g.decisions.push({id:g.nextDecision++,kind:'goods',prov:g.player.prov,day:sim.day,deadline:sim.day+MONTH*2,status:'open',other:rt,good,qty,text:`${nm(s,rt)} asks to buy ${key(good)?`${qty} ${good.toLowerCase()} a month`:good.toLowerCase()} from you for ten years.`,options:[{key:'accept',label:`Sell for ${price} coin a month`,detail:key(good)?(good==='Fuel'?'Their armies may ride on it one day, perhaps against you.':'It will arm their soldiers.'):'You keep enough for your own people.'},{key:'decline',label:'Decline',detail:'Nothing changes.'}]});}}}
export function resolveGoods(s:any,d:any,k:string){if(k!=='accept')return 'You kept your goods.';const pr=playerRoot(s.world,s.sim.game)!,no=contractRefusal(s,pr,d.other,d.good);if(no)return no;const c=openContract(s,pr,d.other,d.good,d.qty);return `${nm(s,d.other)} pays ${c.price} coin a month for your ${d.good.toLowerCase()}.`;}
// Other realms put their strongest host on wheels when they have the iron, and fuel for a year of marching.
export function aiMotor(s:any,rt:string,mine:any[]){const a=mine.filter(x=>!x.motor&&x.str>=80).sort((x,y)=>y.str-x.str)[0];if(!a||motorRefusal(s,a))return;const fuel=stockOf(s,rt,'fuel')+12*(yieldOf(s,rt,'fuel')-burnRate(s,rt)),c=motorCost(a);if(fuel>c.burn*8)motorise(s,a);}
// ---- what the player sees ----------------------------------------------------------------------------------------
export function goodsView(s:any){const w=s.world,g=s.sim.game,rt=playerRoot(w,g)!,G=ensureGoods(g,w),kinds=kindsOf(s,rt),n=realm(w,rt).length,others=[...new Set<string>(w.provinces.map((_:any,i:number)=>sovereign(w,i)))].filter(o=>o!==rt&&knows(s,rt,o)&&knows(s,o,rt));
 const buy:any[]=[],sell:any[]=[];for(const o of others)for(const good of ['Fuel','Iron',...LUXURIES]){const have=spare(s,o,good);if(key(good)?have>=5:have>=1&&!kinds.has(good)){const qty=key(good)?Math.min(have,30):1;buy.push({root:o,name:nm(s,o),good,qty,price:priceOf(s,rt,good,qty),no:buyRefusal(s,o,good)});}
  const mine=spare(s,rt,good);if((key(good)?mine>=5:mine>=1)&&lacks(s,o,good)){const qty=key(good)?Math.min(mine,30):1;sell.push({root:o,name:nm(s,o),good,qty,price:priceOf(s,o,good,qty),no:sellRefusal(s,o,good)});}}
 return {rt,partners:others.map((o:string)=>({root:o,name:nm(s,o)})),imports:{...importPolicy(g)},goodsList:['Iron','Fuel',...LUXURIES],iron:{stock:stockOf(s,rt,'iron'),dig:yieldOf(s,rt,'iron')},fuel:{stock:stockOf(s,rt,'fuel'),dig:yieldOf(s,rt,'fuel'),burn:burnRate(s,rt)},kinds:[...kinds].map(([k,from])=>({good:k,from:from==='own land'?from:nm(s,from),spare:units(s,rt,k)})),wanted:wanted(n),calm:luxuryCalm(s,rt),buy,sell,deals:G.deals.filter(d=>d.from===rt||d.to===rt).map(d=>({...d,selling:d.from===rt,name:nm(s,d.from===rt?d.to:d.from),years:Math.ceil((d.until-s.sim.day)/YEAR)}))};}
export function validateGoods(w:any,g:any){const e:string[]=[],G=g.goods;if(!G)return e;for(const k of ['iron','fuel'] as Kind[]){if(G[k].length!==w.provinces.length)e.push('goods length');if(G[k].some((v:number)=>!(v>=-1e-6)))e.push('negative '+k);}for(const d of G.deals)if(!(d.qty>0)||!(d.price>=0)||d.from===d.to)e.push('bad contract '+d.id);return e;}
