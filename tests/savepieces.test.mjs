import test from 'node:test';import assert from 'node:assert/strict';
import '../src/events.ts';import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';import {initGame,advanceGame,stepDays} from '../src/game.ts';
import {encode,decode,fileSteps} from '../src/persistence.ts';import {playerSight,glance} from '../src/sight.ts';import {partnersOf} from '../src/trade.ts';import {facePic} from '../src/face.ts';
const make=()=>{const world=generate({seed:'pieces',count:100}),sim=initSim(world,15);sim.game=initGame(world,sim);return {world,sim,camera:{zoom:1,tilt:35,relief:1,panX:0,panY:0},view:{mode:'Terrain'},selected:'p0',home:null,point:null};};
// the plain way of packing a save, as it was first written
const plain=s=>{const T=Object.getPrototypeOf(Uint8Array.prototype);T.toJSON=function(){return {$typed:this.constructor.name,data:Buffer.from(this.buffer,this.byteOffset,this.byteLength).toString('base64')};};try{return JSON.stringify(s);}finally{delete T.toJSON;}};
test('a save packed in pieces is the same text, first time, again, and as a file',async()=>{const s=make();advanceGame(s,95);s.oddities={gone:undefined,list:[1,undefined,null],deep:{a:{b:{c:{d:{e:new Float32Array([1.5,2])}}}}}};
 const want=plain(s);for(let k=0;k<2;k++){const t=encode(s);assert.equal(t.slice(t.indexOf('"state":')+8,-1),want);}
 const it=fileSteps(s);let x;do x=it.next();while(!x.done);assert.equal(await x.value.text(),encode(s));
 const back=decode(encode(s));assert.equal(encode(back),encode(s));assert.deepEqual(back.world.zones,s.world.zones);assert(back.world.height instanceof Float32Array);assert.equal('toJSON' in Uint8Array.prototype,false);});
test('days taken in small pieces end exactly where whole days end',()=>{const a=make(),b=decode(encode(a));advanceGame(a,400);advanceGame(b,1);for(let d=0;d<399;d++)for(const _ of stepDays(b,1));assert.equal(encode(b),encode(a));});
test('one look serves a whole screen, and trade partners match the month\'s trades',()=>{const s=make();s.sim.game.start=0;advanceGame(s,60);glance(s,()=>assert.equal(playerSight(s),playerSight(s)));assert.notEqual(playerSight(s),playerSight(s));
 const g={pairTrade:{'a|b':1,'b|c':2,'a|d':3}};assert.deepEqual(partnersOf(g,'a'),['b','d']);assert.deepEqual(partnersOf(g,'b'),['a','c']);assert.deepEqual(partnersOf({},'a'),[]);
 const q=s.sim.people[0];assert.match(facePic(q,30),new RegExp(' data-pid="'+q.id+'"'),'a click on the picture must know whose face it is');assert.match(facePic(q,30),/^<img [^>]*src="data:image\/svg\+xml,[^"<>]+">$/);});
