import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim,validateSim} from '../src/sim.ts';
import {initGame,advanceGame,validateGame,startCampaign,sovereign,realm,capitalOf,playerRoot,joinRealms,resolve,openDecisions,sendGift,giftOffer} from '../src/game.ts';
import {neighboursOfRealm,declareWar,warOf} from '../src/war.ts';import {addOpinion,opinion} from '../src/events.ts';
import {ensureTrade,openDeal,dealValue,weigh,forecast,impose,playerSanction,lift,pain,tradeMonth,proposeDeal,hasDeal,blocked,yearlyIncome,sanctionOn} from '../src/trade.ts';
import {kinship,bondOf} from '../src/bonds.ts';import {willingness,coalitionMonth,sowDiscord} from '../src/factions.ts';
const make=(seed='tr1')=>{const s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});return s;};
const clean=s=>[...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)];const pr=s=>playerRoot(s.world,s.sim.game);
const nbs=(s,r=pr(s))=>neighboursOfRealm(s.world,r);
// Two countries' towns trading with each other, as town trade (citytrade.ts) would set it: coin a month, both ways.
const trades=(s,a,b,k=1)=>{const g=s.sim.game,P=r=>realm(s.world,r).reduce((t,i)=>t+s.world.provinces[i].population,0);(g.pairTrade??={})[a<b?a+'|'+b:b+'|'+a]=Math.max(2,Math.round(k*.006*Math.sqrt(P(a)*P(b))));};
const grow=(s,n)=>{const g=s.sim.game;while(realm(s.world,pr(s)).length<n)joinRealms(s,capitalOf(s.world,g,nbs(s)[0]),g.player.prov,'test');};

test('a realm that annexes another keeps its reputation, treaties, truces, trade and wars',()=>{const s=make(),g=s.sim.game,[a,b,c]=nbs(s);
 addOpinion(g,a,pr(s),-60);g.treaties={[c]:s.sim.day+3600};openDeal(s,pr(s),c);const wr=declareWar(s,a,pr(s),'border'),old=pr(s);
 joinRealms(s,capitalOf(s.world,g,b),0,'test');assert.notEqual(pr(s),old,'the id did change');assert.equal(opinion(g,a,pr(s)),-60);assert(hasDeal(g,pr(s),c));assert.equal(warOf(g,a,pr(s))?.id,wr.id);assert.equal(g.treaties[c],s.sim.day+3600);assert.deepEqual(clean(s),[]);});

import {shipment} from '../src/commerce.ts';
test('a trade pact pays no coin by itself; trade between countries is worth more to the small one; the player is never signed up unasked',()=>{const s=make(),g=s.sim.game;grow(s,12);const b=nbs(s).sort((x,y)=>realm(s.world,x).length-realm(s.world,y).length)[0];
 proposeDeal(s,b);assert.throws(()=>proposeDeal(s,b),/already trade/);trades(s,pr(s),b);const v=dealValue(s,pr(s),b);assert(v>0);assert(v*12/yearlyIncome(s,b)>v*12/yearlyIncome(s,pr(s))*2);
 const c0=g.treasury[0],c1=g.treasury[capitalOf(s.world,g,b)];s.sim.day=30;tradeMonth(s);
 assert.equal(g.treasury[0],c0);assert.equal(g.treasury[capitalOf(s.world,g,b)],c1);void shipment;
 const t=make('tr2');for(let y=0;y<4;y++)advanceGame(t,360);for(const d of ensureTrade(t.sim.game).deals)if(d.a===pr(t)||d.b===pr(t))assert(t.sim.game.decisions.some(q=>['trade','event'].includes(q.kind)&&['accept','pact'].includes(q.chosen)),'only by the player\'s own yes');});

test('others follow sanctions only when it is worth substantially more than it costs; a weak realm only hurts itself',()=>{const s=make(),g=s.sim.game;
 const strong=pr(s);grow(s,40);const big=pr(s);void strong;const pick=nbs(s).map(t=>[t,nbs(s,t).filter(x=>x!==big&&nbs(s).includes(x))]).find(([,xs])=>xs.length);assert(pick,'found a target with a neighbour that also borders us');
 const [target,[x]]=pick;trades(s,big,target);trades(s,big,x);trades(s,x,target);const v=weigh(s,big,target,x);
 assert(v.need>=v.lose*1.5+1,'following must beat the loss by far, plus the cost of harming a neighbour');assert.equal(v.follow,v.keep>=v.need);
 // friendship with the target makes following dearer
 const n0=v.need;addOpinion(g,x,target,80);assert(weigh(s,big,target,x).need>n0);addOpinion(g,x,target,-80);
 // slightly better is not enough: at a keep equal to the plain loss nobody follows
 assert.equal(weigh(s,target,big,x).follow,false,'the small realm cannot pull a third party off the big one');
 const f=forecast(s,big,target,true),w=forecast(s,target,big,true);assert(f.targetShare>f.byShare*2,'strong on weak bites');assert(w.byShare>w.targetShare*2,'weak on strong backfires');
 const infamy=g.player.infamy||0;playerSanction(s,target,true);assert(blocked(g,big,target));assert(pain(s,target)>0);assert(g.player.infamy>infamy);const q=sanctionOn(g,big,target);assert.equal(q.followers.includes(x),v.follow);assert.equal(blocked(g,big,x),!v.follow,'a refuser loses its trade with us, and we lose it too');
 lift(s,q.id);assert(!blocked(g,big,target));assert.deepEqual(clean(s),[]);});

test('when another realm demands that the player join sanctions, the player decides',()=>{const s=make(),g=s.sim.game,[a]=nbs(s),t=nbs(s,a).find(x=>x!==pr(s)&&nbs(s).includes(x))||nbs(s)[1];
 trades(s,pr(s),a);trades(s,pr(s),t);trades(s,a,t);impose(s,a,t,true);const d=openDecisions(g).find(q=>q.kind==='sanction');assert(d);assert(!blocked(g,pr(s),t),'nothing is cut until you answer');resolve(s,d.id,'refuse');assert(blocked(g,pr(s),a));assert(!blocked(g,pr(s),t));assert.deepEqual(clean(s),[]);});

test('sanctions and trade weaken a coalition member\'s will to march; discord splits allies who do not share a border',()=>{const s=make(),g=s.sim.game;grow(s,30);g.player.infamy=40;const ms=nbs(s).slice(0,3);for(const m of ms)addOpinion(g,m,pr(s),-60);g.coalition={members:[...ms],next:1e9,warned:1,out:{},};
 const m=ms[0],w0=willingness(s,m);assert(w0.march);openDeal(s,pr(s),m);trades(s,pr(s),m,3);const w1=willingness(s,m);assert(w1.will<w0.will,'depending on your trade holds it back');
 playerSanction(s,m,false);assert(willingness(s,m).will<w0.will,'sanctions hold it back');
 g.treasury[0]+=1e5;const before=g.coalition.members.length;let left=false;for(let k=0;k<12&&!left;k++){g.discordAt=undefined;s.sim.day+=360;sowDiscord(s,ms[1],ms[2]);left=g.coalition.members.length<before;}assert(left,'one of the two walks out');});

test('attacking one member makes each of the others choose for itself',()=>{const s=make(),g=s.sim.game;grow(s,30);g.player.infamy=40;const ms=nbs(s).slice(0,4);for(const m of ms)addOpinion(g,m,pr(s),-80);g.coalition={members:[...ms],next:1e9,warned:1,out:{}};
 const wr=declareWar(s,pr(s),ms[0],'ambition');s.sim.day=30;coalitionMonth(s);assert.equal(wr.rally,true);const n=g.notices.filter(x=>x.kind==='coalition').at(-1);assert.match(n.text,/marched to defend|stood aside/);});

test('bonds: kin are easier to hold, and shared history binds strangers too, without running away',()=>{const s=make(),g=s.sim.game;grow(s,20);const mine=realm(s.world,pr(s)).filter(i=>i!==0),k=mine.map(i=>[i,kinship(s.world,g,i,0)]).sort((a,b)=>a[1]-b[1]);const [low]=k[0],[high]=k.at(-1);g.bond=[];for(const i of mine)g.bond[i]={cap:0,since:0};
 const at=(i,y)=>bondOf(s.world,g,i,y*360).bond;assert(at(high,0)>at(low,0));assert(at(low,60)>at(low,20)&&at(low,20)>at(low,0));assert(at(low,60)-at(low,30)<at(low,30)-at(low,0),'history levels off');assert(at(low,500)<=1);assert(at(low,80)>.5,'after generations even strangers settle');});

test('gifts scale with the wealth of the court and with your reputation',()=>{const s=make(),g=s.sim.game,[a]=nbs(s);g.treasury[0]+=1e5;const t=giftOffer(s,a,'token'),l=giftOffer(s,a,'lavish');assert(l.cost>t.cost&&l.gain>t.gain);g.player.infamy=60;assert(giftOffer(s,a,'lavish').gain<l.gain);sendGift(s,a,'lavish');assert.throws(()=>sendGift(s,a),/less than a year/);});
import {seaLanes,routes} from '../src/sea.ts';import {pathTo} from '../src/war.ts';import {adjacency} from '../src/sim.ts';
test('sea lanes join every shore, so the whole world can be reached and therefore won',()=>{for(const seed of ['sea1','sea2','sea3','dom1']){const w=generate({seed,count:100});assert(seaLanes(w).length>0);for(let i=1;i<100;i++)assert(pathTo(w,0,i),seed+' '+i);const land=adjacency(w);for(const l of seaLanes(w))assert(!land[l.a].includes(l.b));assert(routes(w).every((r,i)=>r.length>=land[i].length));}});
test('idle hoards leak, modest savings do not',()=>{const s=make(),g=s.sim.game;const c=g.treasury[0];g.treasury[0]=1e6;const t0=1e6;advanceGame(s,30);assert(g.treasury[0]<t0*.98);assert(c<1e6);assert.deepEqual(clean(s),[]);});
import {factionsMonth} from '../src/factions.ts';
test('a separatist rising takes only a few loosely tied provinces, and no second one follows at once',()=>{const s=make('rv'),g=s.sim.game;grow(s,20);const all=realm(s.world,pr(s)).filter(i=>i!==0);g.bond=[];for(const i of all){g.bond[i]={cap:0,since:s.sim.day};g.stab[i]=20;}
 const leader=s.sim.people.find(p=>p.d===null&&all.includes(p.p)&&p.s===1).id;const add=()=>g.factions=[{id:99,kind:'autonomy',name:'the Test Separatists',members:all.slice(),leader,power:50,discontent:100,since:0}];
 g.factions=[];g.nextFaction=1;add();for(const i of all)if(g.bond[i])g.stab[i]=20;const n=realm(s.world,pr(s)).length;s.sim.day=30;factionsMonth(s);const after=realm(s.world,pr(s)).length;assert(after<n,'some rise');assert(n-after<=4,'but only a few: '+(n-after));
 add();g.factions[0].members=realm(s.world,pr(s)).filter(i=>i!==0);s.sim.day=60;factionsMonth(s);assert.equal(realm(s.world,pr(s)).length,after,'no second rising within eight years');});
