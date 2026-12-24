import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';
import {initSim} from '../src/sim.ts';
import {initGame,startCampaign,playerRoot,sovereign,advanceGame,capitalOf} from '../src/game.ts';
import {shipment,grant,rights,book,creditShipment,closeCommerce,beginCommerce,routeText} from '../src/commerce.ts';
import {deposits,ensureGoods,companyOrders,openContract,goodsMonth} from '../src/goods.ts';
import {addOpinion} from '../src/events.ts';
import {openDeal} from '../src/trade.ts';
import {qolOf} from '../src/growth.ts';
import {mayPass} from '../src/war.ts';
import {recordKnowledge,memoryAt} from '../src/sight.ts';
import {emptyDeal,judgeDeal,strikeDeal} from '../src/dealscreen.ts';
const world=generate({seed:'expedition'}),s={world,sim:initSim(world,15)},g=s.sim.game=initGame(world,s.sim);
startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
const buyer=playerRoot(world,g),other=world.provinces.find(p=>p.index&&shipment(s,sovereign(world,p.index),buyer,100).legs.length>=4),i=other.index,seller=sovereign(world,i);
g.knowledge[buyer][i]=memoryAt(s,i);g.knowledge[seller][0]=memoryAt(s,0);
g.treasury.fill(10000);
const quote=()=>shipment(s,seller,buyer,100);
test('customs and private carrier fees are independent, directional and temporary',()=>{
 const r=quote();assert.ok(r.legs.length>=4);assert.match(routeText(s,r),/transit countries/);
 for(const [carriers,freeTrade,expected] of [[false,false,7],[false,true,3],[true,false,4],[true,true,0]]){
  g.commercial={};grant(s,seller,buyer,{carriers,freeTrade});
  const x=quote().legs[0];assert.equal(x.shipping+x.customs,expected);
  assert.ok(!rights(s,buyer,seller).carriers);assert.equal(mayPass(s,buyer,i),false);
 }
 s.sim.day=1800;assert.equal(quote().total,r.total);s.sim.day=0;g.commercial={};
});
test('a shipment pays every transit treasury and carrier, with real resources delivered',()=>{
 deposits(world)[i].iron=100;ensureGoods(g,world).iron[i]=500;
 const d=openContract(s,seller,buyer,'Iron',20,{price:100});
 const before=g.treasury.slice(),r=quote();s.sim.day=30;goodsMonth(s);
 assert.equal(g.treasury[0],before[0]-100-r.total);assert.equal(d.delivered,30);
 for(const l of r.legs){
  const cap=capitalOf(world,g,l.host);
  assert.equal(g.treasury[cap],before[cap]+4+(l.host===seller?100:0));assert.ok(book(s,l.host).turnover>=3);
 }
 const f=r.legs[1].host;g.trade.sanctions.push({by:f,target:buyer,followers:[],refusers:[]});
 assert.ok(!quote().legs.some(l=>l.host===f));g.trade.sanctions=[];
});
test('commercial concessions in a deal apply to the cargo, never to armies',()=>{
 const d=emptyDeal();d.theirs.carriers=true;d.theirs.freeTrade=true;d.theirs.iron=10;d.mine.coin=180;
 addOpinion(g,seller,buyer,45);assert.ok(judgeDeal(s,seller,d).ok);
 const before=g.treasury[0];strikeDeal(s,seller,d);
 assert.ok(rights(s,seller,buyer).freeTrade);assert.equal(g.treasury[0],before-180-shipment(s,seller,buyer,11).total);
 assert.equal(mayPass(s,buyer,i),false);
});
test('private imports pay from company funds and affect quality of life and taxes',()=>{
 const D=deposits(world);D[i].lux='Silk';D[0].lux=null;
 openDeal(s,seller,buyer);const a=book(s,buyer);a.balance=5000;
 D[i].units=4;
 addOpinion(g,buyer,seller,35);
 companyOrders(s,new Set([buyer,seller]),buyer);
 const deal=g.goods.deals.find(d=>d.private);assert.equal(deal.good,'Silk');
 g.goods.deals=[deal];const cash=g.treasury[0],funds=a.balance;
 const old=qolOf(s,0).parts.find(q=>q.label.includes('Imported')).v;
 goodsMonth(s);assert.equal(g.treasury[0],cash);assert.ok(a.balance<funds);assert.equal(a.lux,1);
 const commercial=quote();creditShipment(s,commercial,250);
 const before=g.treasury[0];closeCommerce(s);
 assert.ok(a.firms>1);assert.ok(a.tax>0);assert.equal(g.treasury[0],before+a.tax);
 const part=()=>qolOf(s,0).parts.find(q=>q.label.includes('Imported')).v;
 assert.ok(part()>old);
});
test('monthly population panel reconciles to the simulation',()=>{
 const before=world.provinces.map(p=>p.population);
 advanceGame(s,30);const m=g.populationMonth;
 world.provinces.forEach((p,i)=>assert.equal(p.population-before[i],m.births[i]-m.deaths[i]+m.moveIn[i]-m.moveOut[i]));
});
import {initRealmUi} from '../src/realmui.ts';
test('Goods and city panels show fee details, route controls and month-end figures',()=>{
 const elements={},node=id=>elements[id]??={setAttribute(){},querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},dataset:{},style:{}};
 s.view={};globalThis.document={addEventListener(){},querySelectorAll:()=>[],body:{classList:{contains:()=>false}}};
 globalThis.addEventListener=()=>{};
 try{
  const panel=initRealmUi({$:node,esc:String,state:()=>s,current:()=>world.provinces[0],icon:()=>''});
  panel.openTab('goods');
  const html=node('realmBody').innerHTML;
  assert.match(html,/Contract routes/);assert.match(html,/Domestic companies/);
  assert.match(html,/births/);assert.match(html,/data-freightmap/);
  assert.match(panel.intel(world.provinces[0]),/arrived/);
 }finally{delete globalThis.document;delete globalThis.addEventListener;}
});
