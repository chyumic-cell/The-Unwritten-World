import test from 'node:test';import assert from 'node:assert/strict';import {faceSvg} from '../src/face.ts';import {BOLD_MEN,BOLD_WOMEN,HIGH,boldFashion} from '../src/hairstyles.ts';
const man=(id,s)=>({id,s,c:[id%20,id%20],sk:[5,5,5,5,5],tr:[]}),style=v=>/data-style="(\w+)"/.exec(v)[1],bold=new Set([...BOLD_MEN,...BOLD_WOMEN]);
test('the bolder cuts are all worn, by a minority, drawn cleanly and the same every time',()=>{const seen=new Set();let n=0,b=0;
 for(let id=1;id<1300;id++)for(const s of [0,1]){const v=faceSvg(man(id,s),30),x=style(v);n++;if(!bold.has(x))continue;b++;seen.add(s+x);assert(!/NaN|undefined/.test(v),x+' '+id);assert((s?BOLD_MEN:BOLD_WOMEN).includes(x));}
 for(const x of BOLD_MEN)assert(seen.has('1'+x),'no man wears '+x);for(const x of BOLD_WOMEN)assert(seen.has('0'+x),'no woman wears '+x);assert(b/n>.12&&b/n<.45,'share '+b/n);
 assert.deepEqual(boldFashion(4),boldFashion(4));});
test('children keep plain hair and bare faces, nothing tall stands under a crown',()=>{for(let id=1;id<500;id++)for(const s of [0,1]){assert(!bold.has(style(faceSvg(man(id,s),10))));assert(!HIGH.includes(style(faceSvg(man(id,s),35,{crown:true}))));}});
