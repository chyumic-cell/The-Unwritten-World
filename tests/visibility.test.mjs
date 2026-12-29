import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';
import {initSim,blendIn} from '../src/sim.ts';
import {initGame,startCampaign,playerRoot} from '../src/game.ts';
import * as F from '../src/faith.ts';
import {shareLabel,initFaithUi,townFaithHtml} from '../src/faithui.ts';
import {encode,decode} from '../src/persistence.ts';
const make=()=>{
 const s={world:generate({seed:'law1',count:100}),view:{},camera:{},selected:'p0'};
 s.sim=initSim(s.world,15);
 const g=s.sim.game=initGame(s.world,s.sim);
 startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 F.ensureRel(s);
 const rt=playerRoot(s.world,g),p=s.world.provinces[0];
 const a=F.foundReligion(s,0,'A').id,b=F.foundReligion(s,5,'B').id;
 for(const key of ['shares','populationShares'])for(const d of [0,1,2])p[key][d]=[.6,.4,...Array(18).fill(0)];
 g.rel.f[0]={[a]:.6,[b]:.4};
 return {s,g,p,a,b,rt};
};
test('minorities stay visible even near the endpoints',()=>{
 assert.equal(shareLabel(1),'100%');
 assert.equal(shareLabel(.996),'99.6%');
 assert.notEqual(shareLabel(.99999),'100%');
 assert.notEqual(shareLabel(.00001),'0%');
 const p={populationShares:[[.997,.003],[.997,.003],[.997,.003]]};
 blendIn({provinces:[p]});
 for(const v of p.populationShares){assert.ok(v[1]>.0029);assert.ok(Math.abs(v[0]+v[1]-1)<1e-9);}
});
test('restrictions affect disclosure before private beliefs, repeal is gradual, saves retain both',()=>{
 const {s,g,p,a,b,rt}=make();
 assert.equal(F.hiddenRate(g,0,'faith',b),0);
 F.setStateReligion(s,rt,'exclusive',a);
 F.setStatus(s,rt,b,'illegal');
 for(const d of [0,1])F.setIdentityLaw(s,rt,d,1,'illegal');
 assert.throws(()=>F.setIdentityLaw(s,rt,2,1,'illegal'));
 assert.equal(g.rel.f[0][b],.4);
 for(let m=1;m<=12;m++){s.sim.day=m*30;F.faithMonth(s,m);}
 assert.equal(p.populationShares[2][1],.4);
 const rates=()=>[F.hiddenRate(g,0,'faith',b),F.hiddenRate(g,0,'lang',1),F.hiddenRate(g,0,'cult',1)];
 const before=rates();
 assert.ok(before.every(v=>v>.7&&v<1));
 assert.ok(g.rel.f[0][b]>.3&&g.rel.f[0][b]<.4);
 assert.ok(F.declaredShare(s,rt,'faith',b)<.1);
 const z=decode(encode(s));
 assert.deepEqual(z.sim.game.rel.hiddenPractice,g.rel.hiddenPractice);
 const ui=initFaithUi({state:()=>z,esc:x=>x});
 ui.open('laws');
 assert.match(ui.html(),/private .*public/);
 assert.match(townFaithHtml(z,0,x=>x),/private .*public/);
 F.setStateReligion(s,rt,'none',-1);
 assert.equal(F.statusOf(g,rt,b),'illegal');
 const v=g.rel.f[0][b];
 F.setStatus(s,rt,b,'tolerated');
 for(const d of [0,1])F.setIdentityLaw(s,rt,d,1,'permitted');
 assert.deepEqual(rates(),before);assert.equal(g.rel.f[0][b],v);
 s.sim.day+=30;F.faithMonth(s,13);
 assert.ok(rates().every((x,i)=>x>0&&x<before[i]));
 assert.ok(F.declaredShare(s,rt,'faith',b)>.1);
});
test('a former official faith loses its title after repeal',()=>{
 const {s,g,a,rt}=make();
 F.setStateReligion(s,rt,'official',a);
 F.setStatus(s,rt,a,'official');
 F.setStateReligion(s,rt,'none',-1);
 assert.equal(F.statusOf(g,rt,a),'tolerated');
});
