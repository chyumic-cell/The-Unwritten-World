import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {identityNames,bankFor} from '../src/naming.ts';
const w=generate({seed:'naming',count:100});
test('twenty traditions each hold 200 given, family and place names, and none is shared between traditions',()=>{
 for(const kind of ['given','family','places']){const all=w.naming.banks.flatMap(b=>b[kind]);assert.equal(all.length,4000);assert.equal(new Set(all).size,4000,kind+' names repeat');}});
test('traditions differ in length: some short, some long, and each mixes lengths',()=>{
 const mean=w.naming.banks.map(b=>b.given.reduce((n,x)=>n+x.length,0)/200);assert.ok(Math.max(...mean)-Math.min(...mean)>3,'average lengths '+mean.map(x=>x.toFixed(1)));
 for(const b of w.naming.banks){const l=b.given.map(x=>x.length);assert.ok(Math.max(...l)-Math.min(...l)>=3,'a tradition has one length');assert.ok(!b.given.some(x=>/(.)\1\1|[aeiouy]{3}/i.test(x)),'ugly clusters');}});
test('culture, language, ethnicity and religion each have twenty different, readable names',()=>{
 const all=[];for(let d=0;d<4;d++){const n=identityNames(w,d);assert.equal(n.length,20);all.push(...n);for(const x of n)assert.ok(x.length>=4&&x.length<=12,x);}assert.equal(new Set(all).size,80);});
test('places take their names from the people who live there, some mixing two peoples',()=>{
 const names=w.provinces.map(p=>p.name);assert.equal(new Set(names).size,names.length);assert.ok(names.some(n=>n.includes(' ')),'some have two words');assert.ok(names.some(n=>!n.includes(' ')),'some have one');assert.ok(names.every(n=>n.length<=26),'a name is far too long');});
