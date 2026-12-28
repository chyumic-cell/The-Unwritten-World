import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
// The rough picture (land only, no trees or houses) may stand in for a missing picture, never replace a finished one.
const src=readFileSync(new URL('../src/renderer.ts',import.meta.url),'utf8'),body=src.match(/\n refine\(\)\{([\s\S]*?)\n heightOf/)[1].replace(/\}\s*$/,'');
const refine=new Function(body),fake=(show,urgent,sameWorld=true)=>{const h={};return {state:{world:{height:h}},heightOf:sameWorld?h:{},rendered:{show},urgent,view(){},viewKey:()=>'',viewNow:()=>({}),steps:d=>d};};
test('a click never swaps the finished map for one without trees and houses',()=>{const r=fake({},true);refine.call(r);assert.equal(r.job.draft,false);assert.equal(r.job.it,false);assert.equal(r.hurry,true);assert.ok(r.rendered.show);});
test('a new world still gets its rough picture at once',()=>{const r=fake({},false,false);refine.call(r);assert.equal(r.job.draft,true);assert.equal(r.rendered.show,null);});
