import {installNames} from './naming.ts';
import {W,H,FW,FH,VERSION,COUNTS,gridFor,setGrid,defaults,rng,noise,clamp,lerp,Heap,neighbors,sample,names,type Settings} from './core.ts';
import {FIXTURES,CLIMATE,AGES} from './maps.ts';
import {makeField,weather,biomeAt} from './land.ts';
import {initPolitics,demonstrate,root} from './politics.ts';
export function components(height:Float32Array,land=true){const ids=new Int32Array(W*H).fill(-1),groups:number[][]=[];for(let i=0;i<ids.length;i++){if(ids[i]>=0||(height[i]>0)!==land)continue;const q=[i],id=groups.length;ids[i]=id;for(let j=0;j<q.length;j++)for(const n of neighbors(q[j]))if(ids[n]<0&&(height[n]>0)===land){ids[n]=id;q.push(n);}groups.push(q);}return {ids,groups};}
export function localShares(world:any,x:number,y:number,d:number){const field=world.fields[d];if(!field)return null;const out:number[]=[];let sum=0;for(let k=0;k<20;k++){const v=sample(field.subarray(k*FW*FH,(k+1)*FW*FH),x/4,y/4,FW,FH);out.push(v);sum+=v;}return out.map(v=>v/(sum||1));}
export function overlap(a:number[]|null,b:number[]|null){if(!a||!b)return null;return a.reduce((s,v,k)=>s+Math.min(v,b[k]||0),0);}
export function similarity(a:any,b:any,factor=-1){const scores=a.map((v:any,d:number)=>overlap(v,b[d]));const valid=scores.filter((v:any,d:number)=>v!==null&&(factor<0||factor===d));return {scores,value:valid.length?valid.reduce((s:number,v:number)=>s+v,0)/valid.length:null};}
export function aggregatePopulation(provinces:any[]){const total=provinces.reduce((s,p)=>s+p.population,0);return [0,1,2,3].map(d=>{if(!total||provinces.every(p=>!(p.populationShares||p.shares)[d]))return null;const shares=new Array(20).fill(0);let known=0;for(const p of provinces){const src=(p.populationShares||p.shares)[d];if(!src)continue;known+=p.population;for(let k=0;k<20;k++)shares[k]+=src[k]*p.population;}return shares.map(n=>n/known);});}
export function referencePopulation(w:any,id:string,scope='Settlement'){const p=w.provinces.find((p:any)=>p.id===id)||w.provinces[0];if(scope==='Settlement')return {id:p.id,name:p.name,shares:p.shares,x:p.x,y:p.y};if(scope==='Province')return {id:p.id,name:p.name+' province',shares:p.populationShares,x:p.x,y:p.y};const sovereign=root(w,p.id),provinces=w.provinces.filter((q:any)=>root(w,q.id)===sovereign),population=provinces.reduce((s:number,q:any)=>s+q.population,0);return {id:sovereign,name:w.nodes[sovereign].name,shares:aggregatePopulation(provinces),x:provinces.reduce((s:number,q:any)=>s+q.x*q.population,0)/population,y:provinces.reduce((s:number,q:any)=>s+q.y*q.population,0)/population};}
export function generate(input:Partial<Settings>={}){
 const settings={...defaults,...input};if(!COUNTS.includes(settings.count))throw Error('Supported province counts: '+COUNTS.join(', ')+'.');
 setGrid(...gridFor(settings.count,settings.pattern));
 const t=performance.now(),seed=settings.seed,n=noise(seed+'/geography'),r=rng(seed+'/geography'),h=new Float32Array(W*H),rain=new Float32Array(W*H),biome=new Uint8Array(W*H);
 let shapes=[[.22,.44,.17,.28],[.38,.3,.135,.17],[.34,.7,.085,.16],[.65,.65,.10,.21],[.81,.39,.12,.24],[.86,.80,.05,.07],[.58,.17,.055,.07]];
 if(settings.pattern==='Land bridge')shapes=[[.27,.48,.23,.32],[.72,.5,.22,.31],[.5,.5,.23,.055]];
 if(settings.pattern==='Inland sea')shapes=[[.5,.5,.4,.42]];
 if(settings.pattern==='Isolated continents')shapes=[[.23,.49,.18,.36],[.77,.5,.17,.34]];
 if(settings.pattern==='Island laboratory')shapes=[[.35,.47,.27,.38],[.79,.28,.027,.038],[.79,.68,.044,.061]];
 if(settings.pattern==='Ring world'){shapes=[];for(let k=0;k<12;k++){const t=k/12*Math.PI*2;shapes.push([.5+.3*Math.cos(t),.5+.29*Math.sin(t),.1,.1]);}}
 const own=makeField(settings.pattern,seed,settings,W);
 const fixture=FIXTURES.includes(settings.pattern),sky=CLIMATE[settings.pattern]||{warm:0,wet:0},old=AGES[settings.age]||AGES.mature;
 // The same family of shapes can lie any way round, so no two worlds put their lands in the same corner.
 if(!fixture){const mx=r()<.5,my=r()<.5;shapes=shapes.map(([x,y,a,b])=>[mx?1-x:x,my?1-y:y,a,b]);}
 const continents=shapes.slice();
 if(!fixture){shapes=shapes.map(([x,y,a,b])=>[x+(r()-.5)*.07,y+(r()-.5)*.06,a*(1.25-settings.ocean*.5)*(1.1-settings.fragmentation*.25),b*(1.25-settings.ocean*.5)]);for(let j=0;j<Math.floor(settings.islands*12);j++)shapes.push([.08+r()*.84,.08+r()*.84,.018+r()*.035,.024+r()*.04]);
  // Every world keeps a few islands standing clear of the continents.
  for(let j=0;j<4;j++)for(let t=0;t<300;t++){const x=.08+r()*.84,y=.08+r()*.84,a=.02+r()*.03,b=.026+r()*.04;if(continents.every(([cx,cy,ca,cb])=>((x-cx)/(ca*1.3+a*1.5))**2+((y-cy)/(cb*1.3+b*1.5))**2>1.1)){shapes.push([x,y,a,b]);break;}}}
 // Each world gets its own lakes: none to four, from ponds to an inland sea, set inside the continents.
 const lakes:number[][]=fixture||own?[]:Array.from({length:Math.floor(r()*5)},(_,k)=>{const sh=continents[Math.floor(r()*continents.length)],big=k===0&&r()<.45,ang=r()*6.28,rad=Math.sqrt(r())*.5;return [sh[0]+Math.cos(ang)*rad*sh[2],sh[1]+Math.sin(ang)*rad*sh[3],big?.045+r()*.05:.014+r()*.03,big?.055+r()*.06:.018+r()*.035,r()*3.14,r()*100];});
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=x+y*W,u=x/W,v=y/H,warp=fixture?.003:.037;
  const wx=u+warp*n(u*6,v*6),wy=v+warp*n(u*6+33,v*6+40);
  let d=-10;for(const [a,b,c,e] of shapes)d=Math.max(d,1-((wx-a)/c)**2-((wy-b)/e)**2);
  let land=d*.3+(fixture?.006:.065)*n(u*23,v*19)+.014*n(u*65,v*52);
  land=Math.min(land,(Math.min(u,v,1-u,1-v)-(fixture?.025:.05-.03*n(u*13+5,v*11+7)))*3);
  if(own){land=own.land(u,v);const q=weather(own,settings,u,v,land);h[i]=land<=0?Math.max(-.3,land):q.e;rain[i]=q.rain;biome[i]=biomeAt(q.e,q.temp,q.rain);continue;}
  if(!fixture&&settings.isolation>.65&&Math.abs(u-.53)<(settings.isolation-.65)*.12)land=-.03;
  if(settings.pattern==='Inland sea')land=Math.min(land,(((u-.5)/.125)**2+((v-.5)/.16)**2-1)*.2);
  for(const [lx,ly,la,lb,rot,sd] of lakes){const dx=u-lx,dy=v-ly,c=Math.cos(rot),s=Math.sin(rot),px=(dx*c+dy*s)/la,py=(-dx*s+dy*c)/lb,dd=Math.sqrt(px*px+py*py)*(1+.38*n(u*13+sd,v*13+sd*.7)+.15*n(u*31+sd,v*31));if(dd<1)land=Math.min(land,(dd-1)*.25-.01);}
  const ridge=Math.pow(1-Math.abs(n(u*9+50,v*8+17)),5),e=.014+clamp(land*5)*(.035+settings.mountains*.35*old.peaks*ridge+.10*clamp(land));
  h[i]=land<=0?Math.max(-.3,land):e;
  rain[i]=clamp(.5+.38*n(u*5+71,v*5+39)+.2*(settings.climate-.5)+sky.wet-e*.5);
  // Climate: warmth falls toward the poles and with height. 0 grass 1 forest 2 desert 3 highland 4 ice 5 tundra 6 taiga 7 steppe 8 badlands 9 jungle 10 savanna 11 marsh
  const lat=Math.abs(v-.5)*2,temp=clamp(1.08-Math.pow(lat,1.3)*1.18-e*1.5+.12*(settings.climate-.5)+.5*(settings.warmth-.5)+sky.warm+.24*n(u*3.2+5,v*3.2+9)+.08*n(u*9,v*9)),rr=rain[i];
  biome[i]=biomeAt(e,temp,rr);
 }
 let land=components(h);
 // Remove coastal crumbs, fill puddles, and keep no more islands than the world has districts for.
 if(own){for(const g of components(h,false).groups)if(g.length<14)for(const i of g)h[i]=.016;const most=Math.max(6,Math.floor(settings.count*.22));land.groups.slice().sort((a,b)=>b.length-a.length).forEach((g,k)=>{if(k>=most||g.length<26)for(const i of g)h[i]=-.005;});}
 for(const g of land.groups)if(g.length<12)for(const i of g)h[i]=-.005;
 land=components(h);const order=land.groups.map((g,id)=>({g,id})).sort((a,b)=>b.g.length-a.g.length);
 if(order.length>settings.count)throw Error('Too many islands for province count.');
 const total=order.reduce((s,c)=>s+c.g.length,0),quotas=order.map(c=>Math.max(1,Math.floor(settings.count*c.g.length/total)));
 if(settings.pattern==='Island laboratory'){quotas[1]=2;quotas[2]=1;quotas[0]=settings.count-3;}
 while(quotas.reduce((s,v)=>s+v,0)<settings.count)quotas[0]++;
 while(quotas.reduce((s,v)=>s+v,0)>settings.count){const k=quotas.findIndex(v=>v>1);quotas[k]--;}
 const towns:any[]=[],sr=rng(seed+'/towns'),vn=noise(seed+'/province-size');
 const SUFFIX=['',' Vale',' Reach',' Haven',' Tor',' Fen',' Rest',' Mere',' Rise',' Field',' Gate',' Fall',' Shore',' Crest',' End'],PREFIX=['North','East','Upper','Lower','Old','New','Far','High','Low','Mid'];
 // Local province spacing: broad noise plus fertility. Fertile lowlands pack many small provinces; deserts and highlands hold a few huge ones.
 const spacing=(i:number)=>{const x=i%W,y=i/W|0,v=settings.variety,u=Math.exp(v*1.15*(vn(x/38,y/38)*.8+vn(x/11,y/11)*.35)),fert=1+(1.5-rain[i]*1.25-(h[i]>.2?.3:0)-1)*v;return u*clamp(fert,.5,1.9);};
 for(let c=0;c<order.length;c++){
  const cells=order[c].g,chosen:number[]=[];
  for(let j=0;j<quotas[c];j++){let best=-1,bestScore=-1;for(let a=0;a<60;a++){const i=cells[Math.floor(sr()*cells.length)],x=i%W,y=i/W|0;let near=1e9;for(const q of chosen){const d=(x-q%W)**2+(y-(q/W|0))**2;if(d<near)near=d;}if(chosen.length===0)near=1;else if(near===0)continue;let score=Math.sqrt(near)/spacing(i);if(chosen.length&&near<.36*cells.length/quotas[c])score*=.15; // nobody is squeezed into a scrap of ground
    if(score>bestScore){best=i;bestScore=score;}}if(best<0)best=cells.find(i=>!chosen.includes(i))!;chosen.push(best);const id=towns.length;towns.push({id:`p${id}`,index:id,x:best%W,y:best/W|0,cell:best,name:(id>=300?PREFIX[Math.floor(id/300)-1]+' ':'')+names[id%20]+SUFFIX[Math.floor(id/20)%15],component:order[c].id,population:0,resources:[],development:Math.round(1+settings.variation*sr()*5)});}
 }
 const zones=new Int32Array(W*H).fill(-1),cost=new Float64Array(W*H).fill(Infinity),heap=new Heap();
 const rate=towns.map(()=>.7+.7*sr()),wob=noise(seed+'/borders');
 for(const p of towns){zones[p.cell]=p.index;cost[p.cell]=0;heap.push([0,p.cell,p.index]);}
 while(heap.length){const [d,i,k]=heap.pop();if(d!==cost[i])continue;for(const j of neighbors(i)){if(h[j]<=0)continue;const jx=j%W,jy=j/W|0,step=(.25+.95*(wob(jx/5.5+k*7.31,jy/5.5+k*3.17)+1)+1.0*(wob(jx/14+9+k*5.7,jy/14+k*2.3)+1))*rate[k]+Math.abs(h[j]-h[i])*17+(biome[j]===2?.5:0),nd=d+step;if(nd<cost[j]){cost[j]=nd;zones[j]=k;heap.push([nd,j,k]);}}}
 const edgeMap=new Map(),coast:number[][]=[];
 function edge(a:number,b:number,seg:number[]){if(a===b)return;if(a<0||b<0){coast.push(seg);return;}const key=[Math.min(a,b),Math.max(a,b)].join(':');if(!edgeMap.has(key))edgeMap.set(key,{a:Math.min(a,b),b:Math.max(a,b),segments:[]});edgeMap.get(key).segments.push(seg);}
 for(let y=0;y<H-1;y++)for(let x=0;x<W-1;x++){const i=y*W+x;edge(zones[i],zones[i+1],[x+.5,y-.5,x+.5,y+.5]);edge(zones[i],zones[i+W],[x-.5,y+.5,x+.5,y+.5]);}
 const homelands:number[][]=[],fields:any[]=[],dr=rng(seed+'/demographics');
 for(let d=0;d<(settings.demo?4:3);d++){
  // Each people has one homeland somewhere at random. In most worlds a few of the twenty also live in a second place,
  // far from the first (never more than two), so you may meet your own tongue or customs on the other side of the map.
  const field=new Float32Array(FW*FH*20),spot=()=>towns[Math.floor(dr()*towns.length)],cores=Array.from({length:20},()=>{const p=spot();return [p.x,p.y];}),second:(number[]|null)[]=new Array(20).fill(null);
  for(let q=Math.floor(dr()*4);q>0;q--){const k=Math.floor(dr()*20);for(let t=0;t<40;t++){const p=spot();if(Math.hypot((p.x-cores[k][0])/W,(p.y-cores[k][1])/H)>.45){second[k]=[p.x,p.y];break;}}}
  for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){
   const px=x*4+8*n(x/13+d*28,y/13),py=y*4+8*n(x/13,y/13+d*31);let sum=0;const near=(q:number[])=>Math.exp(-((px-q[0])**2+(py-q[1])**2)/1700),vals=cores.map((q,k)=>.00001+near(q)+(second[k]?near(second[k]!):0));
   sum=vals.reduce((a,b)=>a+b);for(let k=0;k<20;k++)field[k*FW*FH+y*FW+x]=vals[k]/sum;
  }fields.push(field);homelands.push(second.map(q=>q?2:1));
 }
 fields.length=4;fields[3]??=null;
 const world:any={homelands,version:VERSION,grid:[W,H],settings,height:h,rain,biome,zones,fields,provinces:towns,edges:[...edgeMap.values()],coast,day:0,history:[],nodes:{},revision:0,orders:[],events:[],randomState:{seed,streams:'geography/towns/demographics/resources'},rivers:[],trees:[],ruins:[]};
 if(settings.demo&&seed==='connections-832'){
  const home=towns[0],remote=towns.reduce((a,b)=>Math.hypot(b.x-home.x,b.y-home.y)>Math.hypot(a.x-home.x,a.y-home.y)?b:a,home);
  for(const d of [0,1,3]){const src=localShares(world,home.x,home.y,d)!;for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){const strength=.88*Math.exp(-((x*4-remote.x)**2+(y*4-remote.y)**2)/500);for(let k=0;k<20;k++){const i=k*FW*FH+y*FW+x;fields[d][i]=lerp(fields[d][i],src[k],strength);}}}world.distantFixture=remote.id;
 }
 for(const p of towns){p.shares=[0,1,2,3].map(d=>localShares(world,p.x,p.y,d));p.footprint=[];p.membership=[];p.sovereignty=null;p.militaryControl=null;p.occupation=null;p.claims=[];p.allegiance={};}
 for(let i=0;i<zones.length;i++)if(zones[i]>=0)towns[zones[i]].footprint.push(i);
 const pr=rng(seed+'/population');for(const p of towns){let fertile=0;for(const i of p.footprint)fertile+=.3+rain[i];p.population=Math.max(40,Math.round((60+fertile*(9+pr()*5))*(1+settings.variation*(pr()-.5))));}
 // Distributed residents are denser on fertile land. Their provincial distribution
 // is distinct from the settlement's point sample; larger references weight people.
 for(const p of towns){const sums=[0,1,2,3].map(d=>fields[d]?new Array(20).fill(0):null);let weight=0;for(const i of p.footprint){const density=.3+rain[i];weight+=density;for(let d=0;d<4;d++){if(!sums[d])continue;const shares=localShares(world,i%W,i/W|0,d)!;for(let k=0;k<20;k++)sums[d][k]+=shares[k]*density;}}p.populationShares=sums.map(s=>s&&s.map(n=>n/weight));}
 // Drainage follows a priority flood: every channel reaches coast or an explicit lake.
 const drainage=new Int32Array(W*H).fill(-1),seen=new Uint8Array(W*H),flood=new Heap(),sequence:number[]=[];
 for(let i=0;i<h.length;i++)if(h[i]<=0){seen[i]=1;flood.push([0,i]);}
 while(flood.length){const [level,i]=flood.pop();sequence.push(i);for(const j of neighbors(i))if(!seen[j]){seen[j]=1;drainage[j]=i;flood.push([Math.max(level,h[j]),j]);}}
 const flow=new Float32Array(W*H);for(let j=sequence.length-1;j>=0;j--){const i=sequence[j];flow[i]+=h[i]>0?rain[i]:0;if(drainage[i]>=0)flow[drainage[i]]+=flow[i];}
 const used=new Set<number>();for(const i of sequence)if(h[i]>.1&&flow[i]>35&&!used.has(i)){const path:number[]=[];let at=i;while(at>=0&&h[at]>0&&!used.has(at)){used.add(at);path.push(at);at=drainage[at];}if(at>=0)path.push(at);if(path.length>3)world.rivers.push(path);}
 const rr=rng(seed+'/resources');for(const p of towns){p.resources=['Water',[1,6,9].includes(biome[p.cell])?'Timber':[2,8,3].includes(biome[p.cell])?'Minerals':'Grain'];if(rr()<settings.resources*.45)p.resources.push('Iron');if(rr()<settings.resources*.09)p.resources.push('Ancient composite');p.harbor=p.footprint.some((i:number)=>neighbors(i).some(j=>h[j]<=0));}
 for(let y=3;y<H-3;y+=3)for(let x=3;x<W-3;x+=3){const i=y*W+x;if(h[i]>0&&[1,6,9].includes(biome[i])&&rr()<.7&&towns.every(p=>Math.hypot(x-p.x,y-p.y)>3))world.trees.push([x+rr(),y+rr(),rr()]);}
 for(const p of towns.filter((_:any,i:number)=>i%17===0))world.ruins.push([p.x+2,p.y+1]);
 installNames(world);initPolitics(world);if(settings.demo)demonstrate(world);
 const water=components(h,false);world.validation={landComponents:land.groups.map((g,id)=>({id,cells:g.length,provinces:towns.filter(p=>p.component===id).length})),inlandWater:water.groups.filter(g=>g.every(i=>i%W>0&&i%W<W-1&&(i/W|0)>0&&(i/W|0)<H-1)).map(g=>g.length),unassignedLand:Array.from(zones).filter((v,i)=>v<0&&h[i]>0).length};
 world.generationMs=performance.now()-t;return world;
}
