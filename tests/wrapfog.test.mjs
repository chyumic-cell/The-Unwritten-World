import test from 'node:test';import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import {stripTypeScriptTypes} from 'node:module';
import {W,H,setGrid} from '../src/core.ts';

// The painter notes which map cell every screen pixel shows; the fog is laid by that note. In a world whose edges join
// the map repeats, and each repeat must note the same real cells, or its unexplored land is drawn without fog.
test('every repeat of a joined world notes real map cells, so fog covers all of them alike',async()=>{
 setGrid(360,220);
 const src=stripTypeScriptTypes(await readFile(new URL('../src/renderer.ts',import.meta.url),'utf8')),from=src.indexOf('function paintTerrain('),body=src.slice(from,src.indexOf('\nconst SPRITE_STEPS',from));
 const flat=new Float32Array(W*H).fill(.1),paint=new Function('W','H','ground','lakeMask','lerp','nz','shoreLift','LAKE_DEEP','DEEP','LAKE_SHALLOW','SHALLOW',body+';return paintTerrain;')(W,H,()=>flat,()=>new Uint8Array(W*H),(a,b,t)=>a+(b-a)*t,()=>.5,h=>h,[0,0,0],[0,0,0],[0,0,0],[0,0,0]);
 const width=20,period=H*3,height=period*3,pick=new Int32Array(width*height).fill(-1);
 paint({},new Float32Array(W*H*3),.1,{width,height,ox:0,oy:-90,scale:1,angle:1,up:0,detail:false,wrap:true,wrapY:true,data:new Uint8ClampedArray(width*height*4),pick});
 for(const c of pick)assert.ok(c>=0&&c<W*H,'a real cell, not '+c);
 for(let y=0;y<period;y+=7)for(const k of [1,2])assert.equal(pick[y*width+5],pick[(y+k*period)*width+5],'row '+y+' is the same place in repeat '+k);});
