import {generate} from '../src/world.ts';
import {command} from '../src/politics.ts';
import {encode,decode} from '../src/persistence.ts';
import {rasterModel,settlement,trees} from '../src/models.ts';
import os from 'node:os';
import {writeFile,mkdir} from 'node:fs/promises';
const report={date:new Date().toISOString(),node:process.version,platform:process.platform,architecture:process.arch,cpu:os.cpus()[0].model,logicalCores:os.cpus().length,memoryGiB:Math.round(os.totalmem()/2**30),conditions:'Single sequential run per tier; no warmup; Node headless; browser frame times separate.',worlds:[],art:[],unsupported:[750,1500,3000,5000]};
for(const count of [100,300]){const start=performance.now(),w=generate({seed:'benchmark-832',count,demo:true}),generationMs=performance.now()-start;const a=performance.now(),state={world:w,camera:{zoom:1,tilt:35,panX:0,panY:0,relief:1},view:{mode:'Terrain'},selected:'p0'},text=encode(state),saveMs=performance.now()-a,b=performance.now();decode(text);const loadMs=performance.now()-b,c=performance.now();command(w,{type:'split',id:'p0'});report.worlds.push({count,generationMs,saveMs,loadMs,commandMs:performance.now()-c,saveBytes:Buffer.byteLength(text),heapUsedMiB:process.memoryUsage().heapUsed/2**20,landmasses:w.validation.landComponents.length,sharedEdges:w.edges.length});}
for(const tilt of [0,35,60]){const t=performance.now();rasterModel(settlement(),tilt);rasterModel(trees(),tilt);report.art.push({tilt,twoSpritesMs:performance.now()-t});}
await mkdir('reports',{recursive:true});await writeFile('reports/performance.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
