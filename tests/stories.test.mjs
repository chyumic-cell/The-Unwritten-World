import test from 'node:test';import assert from 'node:assert/strict';
import {KITS,STORY_COUNT,DECK_SIZE} from '../src/events.ts';import {makeStory,variantsOf,fill,leadOf} from '../src/stories.ts';
const ctx={pop:1000,p:{name:'Testford'},neigh:[],w:{provinces:[]}};
test('there are thousands of distinct story scenes and many more follow-ups, none with an unfilled slot',()=>{
 assert.ok(STORY_COUNT>=3000,'scenes '+STORY_COUNT);const scenes=new Set(),follow=new Set();let bad=[];
 for(const k of KITS){assert.equal(k.o.length,3);assert.equal(k.f.length,3);for(let v=0;v<variantsOf(k);v++){const s=makeStory(k,ctx,null,()=>v);scenes.add(s.text);if(/[{}]|undefined|NaN/.test(s.text))bad.push(s.text);
  for(let o=0;o<3;o++){const f=makeStory(k,ctx,{data:{k:k.id,v,o}},()=>0);follow.add(f.text);if(/[{}]|undefined|NaN/.test(f.text))bad.push(f.text);assert.equal(f.options.length,3);}
  for(const op of s.options){assert.ok(op.fx.next.data.k===k.id);for(const q of Object.values(op.fx))if(typeof q==='number')assert.ok(Number.isFinite(q));}}}
 assert.deepEqual(bad.slice(0,3),[]);assert.ok(scenes.size>=3000,'distinct scenes '+scenes.size);assert.ok(follow.size>=5000,'distinct follow-ups '+follow.size);assert.ok(DECK_SIZE>=KITS.length+25);});
