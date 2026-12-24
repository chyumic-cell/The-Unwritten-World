import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';
import {initGame,startCampaign,sovereign,validateGame} from '../src/game.ts';import {declareWar} from '../src/war.ts';import {adjacency} from '../src/sim.ts';
import {cityTradeMonth,ensureSectors,SECTORS,canTake,reachOf,townTrade,cityTradeView} from '../src/citytrade.ts';
import {ensureTrade,openDeal,dealValue,pactNet,tradeIncome} from '../src/trade.ts';
import {seas} from '../src/sea.ts';
const make=(seed)=>{const s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});return s;};
const months=(s,n)=>{for(let k=0;k<n;k++){s.sim.day+=30;cityTradeMonth(s);}};

test('every town has one of seven sectors; shipping only on a coast; luxuries, iron and fuel are not town trade',()=>{const s=make('tt1'),g=ensureSectors(s),w=s.world;
 assert.equal(SECTORS.length,7);assert.ok(!SECTORS.some(x=>/luxur|iron|fuel/i.test(x)));
 for(let i=0;i<w.provinces.length;i++){const k=g.sector[i];assert.ok(k>=0&&k<7);if(SECTORS[k]==='Shipping')assert.ok(seas(w).of[i].length>0,'shipping town on a coast');if(k>0)assert.ok(canTake(s,i,k)||w.provinces[i].population<2000,'sector fits the town');}
 assert.ok(g.sector.some(k=>k===0)&&g.sector.some(k=>k>0),'some farm, some do more');});

test('trade reaches two districts by land, no further',()=>{const s=make('tt2');months(s,6);const R=reachOf(s.world);
 for(const l of Object.values(s.sim.game.links))assert.ok(R[l.a].has(l.b),'link within two districts: '+l.a+'-'+l.b);});

test('a town under siege neither sells nor buys',()=>{const s=make('tt3'),g=s.sim.game;months(s,6);const i=Object.values(g.links).sort((a,b)=>b.coin-a.coin)[0].a;
 const rt=sovereign(s.world,i),foe=sovereign(s.world,adjacency(s.world)[i].find(j=>sovereign(s.world,j)!==rt));declareWar(s,foe,rt,'test');g.war.armies.push({id:9999,owner:foe,home:i,at:i,str:100,morale:50,cmd:0,path:[],left:0,siege:3,name:'test',kind:'army'});
 months(s,1);assert.equal(g.townEarn[i],0,'no sales under siege');for(const l of Object.values(g.links))if(l.a===i||l.b===i)assert.equal(l.coin,0);g.war.armies.pop();});

test('a trade pact pays nothing by itself but makes the two countries\' towns trade more',()=>{const s=make('tt4'),g=s.sim.game,w=s.world;months(s,6);
 const pair=Object.keys(g.pairTrade).find(k=>g.pairTrade[k]>1);assert.ok(pair,'two countries trade');const [a,b]=pair.split('|');
 const T=ensureTrade(g);T.deals=T.deals.filter(d=>!(d.a===a&&d.b===b||d.a===b&&d.b===a));months(s,3);const before=g.pairTrade[pair];
 openDeal(s,a,b);months(s,3);assert.ok(g.pairTrade[pair]>before*1.2,'trade grows with a pact: '+before+' to '+g.pairTrade[pair]);
 assert.ok(dealValue(s,a,b)>0&&pactNet(s,a,b)>0);});

test('sanctions cut trade between the two sides at once; customs go to the town where goods come in',()=>{const s=make('tt5'),g=s.sim.game,w=s.world;months(s,6);
 const pair=Object.keys(g.pairTrade).find(k=>g.pairTrade[k]>1),[a,b]=pair.split('|');ensureTrade(g).sanctions.push({id:1,by:a,target:b,full:true,since:s.sim.day,followers:[],refusers:[]});months(s,1);
 for(const l of Object.values(g.links)){const x=sovereign(w,l.a),y=sovereign(w,l.b);if(x===a&&y===b||x===b&&y===a)assert.equal(l.coin,0,'no trade across the sanction');}
 assert.ok(g.pairTrade[pair]>0,'what was lost is remembered');ensureTrade(g).sanctions=[];
 const C=Object.values(g.cityCustoms);assert.ok(C.some(c=>c.customs>0),'customs collected');assert.ok(Object.keys(g.cityCustoms).every(rt=>tradeIncome(s,rt)>=0));});

test('two years of town trade leave a valid world and a readable town view',()=>{const s=make('tt6'),g=ensureSectors(s);months(s,24);
 const view=townTrade(s,0);assert.ok(typeof view.sector==='string');assert.ok(Array.isArray(cityTradeView(s,0)));assert.deepEqual(validateGame(s.world,s.sim),[]);});
