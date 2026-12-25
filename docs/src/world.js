import {installNames} from './naming.js';
import {W,H,FW,FH,VERSION,COUNTS,gridFor,setGrid,setWrap,WRAP,defaults,rng,noise,clamp,lerp,Heap,neighbors,sample,names,             } from './core.js';
import {FIXTURES,CLIMATE,AGES} from './maps.js';
import {makeField,weather,biomeAt} from './land.js';
import {initPolitics,demonstrate,root} from './politics.js';
export function components(height             ,land=true){const ids=new Int32Array(W*H).fill(-1),groups           =[];for(let i=0;i<ids.length;i++){if(ids[i]>=0||(height[i]>0)!==land)continue;const q=[i],id=groups.length;ids[i]=id;for(let j=0;j<q.length;j++)for(const n of neighbors(q[j]))if(ids[n]<0&&(height[n]>0)===land){ids[n]=id;q.push(n);}groups.push(q);}return {ids,groups};}
// Size and continuous dry land define mainlands. A strait of any width
// separates them. Only satellite islands use proximity to choose a mainland.
function originRegions(order                         ,zones           ,total       ){
 const region         =[],main=order.filter((c,i)=>!i||c.g.length>=total*.05);
 const shore=(cells         )=>cells.filter(i=>neighbors(i).some(j=>zones[j]<0));
 const coasts=main.map(c=>shore(c.g));
 main.forEach((c,i)=>region[c.id]=i);
 for(const {id,g} of order.slice(main.length)){
  let best=Infinity,near=0;
  if(main.length>1)for(const a of shore(g))for(let r=0;r<coasts.length;r++)for(const b of coasts[r]){
   const dist=(a%W-b%W)**2+((a/W|0)-(b/W|0))**2;
   if(dist<best){best=dist;near=r;}
  }
  region[id]=near;
 }
 return region;
}
// Keep the strongest three influences in contact zones. Suppress the
// Gaussian tails so an interior settlement has a single local majority.
function contactShares(values         ){
 let first=0,second=-1,third=-1;
 for(let k=1;k<values.length;k++){
  if(values[k]>values[first]){third=second;second=first;first=k;}
  else if(second<0||values[k]>values[second]){third=second;second=k;}
  else if(third<0||values[k]>values[third])third=k;
 }
 // Peoples keep to their own lands: the heartland of a people is that people alone, and only where two meet nearly
 // evenly do towns hold both. Strengths are sharpened, so a neighbour must be nearly as strong to count at all.
 const out=new Array(20).fill(0),top=values[first]||1,sharp=(v       )=>Math.pow(Math.max(0,v)/top,4);
 out[first]=1;const s2=second>=0?sharp(values[second]):0,s3=third>=0?sharp(values[third]):0;
 if(s2>=.09)out[second]=s2;if(s3>=.25)out[third]=s3;
 const sum=out[first]+out[second]+out[third];
 for(const i of [first,second,third])if(i>=0)out[i]/=sum;
 return out;
}
// Place each new homeland where it saves the most population-weighted
// travel. Only actual neighbours connect over land. A satellite has a
// single historical crossing to its own mainland, never to another pool.
function planCentres(towns      ,edges              ,height             ){
 const links=towns.map(()=>[]                     );
 const gap=(a    ,b    )=>Math.hypot(a.x-b.x,a.y-b.y);
 const connect=(i       ,j       ,cost       )=>{
  links[i].push([j,cost]);links[j].push([i,cost]);
 };
 for(const {a,b,segments} of edges){
  const u=towns[a],v=towns[b];
  let pass=Infinity;
  for(const [x,y,X,Y] of segments){
   const cell=Math.round((x+X)/2)+W*Math.round((y+Y)/2);
   pass=Math.min(pass,height[cell]);
  }
  const climb=Math.max(0,pass-height[u.cell])+Math.max(0,pass-height[v.cell]);
  connect(a,b,gap(u,v)*(1+Math.min(2,climb*3)));
 }
 const islands=new Map                               ();
 for(const a of towns)if(!a.mainland)for(const b of towns)if(b.mainland&&a.origin===b.origin){
  const d=gap(a,b);
  if(d<(islands.get(a.component)?.[2]??Infinity))islands.set(a.component,[a.index,b.index,d]);
 }
 for(const [a,b,d] of islands.values())connect(a,b,1.6*d);
 const times=towns.map(({index})=>{
  const t=new Float64Array(towns.length).fill(Infinity),heap=new Heap();
  t[index]=0;heap.push([0,index]);
  while(heap.length){
   const [cost,i]=heap.pop();if(t[i]!==cost)continue;
   for(const [j,step] of links[i])if(cost+step<t[j]){
    t[j]=cost+step;heap.push([t[j],j]);
   }
  }
  return t;
 });
 const chosen      =[],nearest=new Float64Array(towns.length).fill(Infinity);
 const add=(p    )=>{
  chosen.push(p);
  for(const q of towns)nearest[q.index]=Math.min(nearest[q.index],times[p.index][q.index]);
 };
 // Start each mainland at its population-weighted travel centre.
 for(const r of new Set(towns.map(p=>p.origin))){
  const local=towns.filter(p=>p.origin===r);
  const burden=(p    )=>local.reduce((sum,q)=>sum+q.population*times[p.index][q.index],0);
  add(local.filter(p=>p.mainland).reduce((a,b)=>burden(a)<=burden(b)?a:b));
 }
 // Diminishing returns prevent a cluster of cores around one big city.
 while(chosen.length<20){
  let best=-1,next;
  for(const p of towns){
   if(!nearest[p.index])continue;
   let gain=0;
   for(const q of towns)if(q.origin===p.origin){
    const saved=nearest[q.index]-times[p.index][q.index];
    if(saved>0)gain+=saved*Math.sqrt(q.population);
   }
   if(gain>best){best=gain;next=p;}
  }
  add(next);
 }
 return chosen;
}
// Preserve regional cores. Along a contact line, neighbouring valleys can
// have alternating majorities, while individual trading towns can be mixed.
function borderVillages(w    ){
 const P=w.provinces,roll=rng(w.settings.seed+'/valleys'),core=new Set(w.originCentres);
 const adj           =P.map(()=>[]),rough=P.map((p    )=>{
  let low=Infinity,high=0;
  for(const i of p.footprint){low=Math.min(low,w.height[i]);high=Math.max(high,w.height[i]);}
  return Math.min(1,(high-low)*3+high);
 });
 const top=P.map((p    )=>p.shares.map((s         )=>s&&s.indexOf(Math.max(...s))));
 const borders=[];
 for(const {a,b} of w.edges){
  adj[a].push(b);adj[b].push(a);
  if(top[a][1]!==top[b][1])borders.push({a,b,rank:rough[a]+rough[b]+roll()});
 }
 borders.sort((u,v)=>v.rank-u.rank);
 const used=new Set        ();
 const set=(i       ,j       ,mixed        )=>{
  const p=P[i];p.valley=[];
  for(const d of [1,0,2]){
   const home=top[i][d],other=top[j][d];
   if(home===other||d!==1&&roll()>(d===0?.75:.6))continue;
   const local=mixed?.44+roll()*.12:.05+roll()*.045;
   const shares=new Array(20).fill(0);
   shares[home]=local;shares[other]=1-local;
   p.valley[d]=shares;p.shares[d]=shares;
  }
  used.add(i);
 };
 let pairs=0;
 for(const {a,b} of borders){
  if(pairs>=Math.ceil(P.length*.04))break;
  if([a,b].some(i=>used.has(i)||core.has(i)))continue;
  // A-A-B-B becomes A-B-A-B. Keep the two outside settlements intact.
  const flank=(i       )=>adj[i].find(j=>!used.has(j)&&top[j][1]===top[i][1]);
  const left=flank(a),right=flank(b);
  if(left===undefined||right===undefined)continue;
  used.add(left);used.add(right);set(a,b,false);set(b,a,false);pairs++;
 }
 // Other contact towns retain two substantial communities.
 let mixed=0;
 for(const {a,b} of borders){
  if(mixed>=Math.ceil(P.length*.05))break;
  const i=used.has(a)||core.has(a)?b:a;
  if(used.has(i)||core.has(i))continue;
  set(i,i===a?b:a,true);mixed++;
 }
}
export function localShares(world    ,x       ,y       ,d       ){const field=world.fields[d];if(!field)return null;const out         =[];
 const pools=world.originPools?.[d],town=pools?world.provinces[world.zones[Math.round(y)*W+Math.round(x)]]:undefined,region=town?.origin;
 if(town?.valley?.[d])return town.valley[d];
 // the same reading as sample(), with the place found once for all twenty layers
 const X=clamp(x/4,0,FW-1.001),Y=clamp(y/4,0,FH-1.001),i=Math.floor(X),j=Math.floor(Y),u=X-i,t=Y-j,at=j*FW+i,layer=FW*FH;
 let sum=0;for(let k=0;k<20;k++){const q=k*layer+at,v=region!==undefined&&pools[k]!==region?0:lerp(lerp(field[q],field[q+1],u),lerp(field[q+FW],field[q+FW+1],u),t);out.push(v);sum+=v;}return region!==undefined?contactShares(out):out.map(v=>v/(sum||1));}
export function overlap(a              ,b              ){if(!a||!b)return null;return a.reduce((s,v,k)=>s+Math.min(v,b[k]||0),0);}
export function similarity(a    ,b    ,factor=-1){const scores=a.map((v    ,d       )=>overlap(v,b[d]));const valid=scores.filter((v    ,d       )=>v!==null&&(factor<0||factor===d));return {scores,value:valid.length?valid.reduce((s       ,v       )=>s+v,0)/valid.length:null};}
export function aggregatePopulation(provinces      ){const total=provinces.reduce((s,p)=>s+p.population,0);return [0,1,2,3].map(d=>{if(!total||provinces.every(p=>!(p.populationShares||p.shares)[d]))return null;const shares=new Array(20).fill(0);let known=0;for(const p of provinces){const src=(p.populationShares||p.shares)[d];if(!src)continue;known+=p.population;for(let k=0;k<20;k++)shares[k]+=src[k]*p.population;}return shares.map(n=>n/known);});}
export function referencePopulation(w    ,id       ,scope='Settlement'){const p=w.provinces.find((p    )=>p.id===id)||w.provinces[0];if(scope==='Settlement')return {id:p.id,name:p.name,shares:p.shares,x:p.x,y:p.y};if(scope==='Province')return {id:p.id,name:p.name+' province',shares:p.populationShares,x:p.x,y:p.y};const sovereign=root(w,p.id),provinces=w.provinces.filter((q    )=>root(w,q.id)===sovereign),population=provinces.reduce((s       ,q    )=>s+q.population,0);return {id:sovereign,name:w.nodes[sovereign].name,shares:aggregatePopulation(provinces),x:provinces.reduce((s       ,q    )=>s+q.x*q.population,0)/population,y:provinces.reduce((s       ,q    )=>s+q.y*q.population,0)/population};}
export function generate(input                  ={}){
 const settings={...defaults,...input};if(!COUNTS.includes(settings.count))throw Error('Supported province counts: '+COUNTS.join(', ')+'.');
 setGrid(...gridFor(settings.count,settings.pattern));setWrap(settings.wrap);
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
 const lakes           =fixture||own?[]:Array.from({length:Math.floor(r()*5)},(_,k)=>{const sh=continents[Math.floor(r()*continents.length)],big=k===0&&r()<.45,ang=r()*6.28,rad=Math.sqrt(r())*.5;return [sh[0]+Math.cos(ang)*rad*sh[2],sh[1]+Math.sin(ang)*rad*sh[3],big?.045+r()*.05:.014+r()*.03,big?.055+r()*.06:.018+r()*.035,r()*3.14,r()*100];});
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=x+y*W,u=x/W,v=y/H,warp=fixture?.003:.037;
  const wx=u+warp*n(u*6,v*6),wy=v+warp*n(u*6+33,v*6+40);
  let d=-10;for(const [a,b,c,e] of shapes)d=Math.max(d,1-((wx-a)/c)**2-((wy-b)/e)**2);
  let land=d*.3+(fixture?.006:.065)*n(u*23,v*19)+.014*n(u*65,v*52);
  land=Math.min(land,(Math.min(u,v,1-u,1-v)-(fixture?.025:.05-.03*n(u*13+5,v*11+7)))*3);
  if(own){land=own.land(u,v);if(WRAP.x||WRAP.y)land=Math.min(land,(Math.min(WRAP.x?Math.min(u,1-u):1,WRAP.y?Math.min(v,1-v):1)-.03)*3); // open water along a joined edge
  const q=weather(own,settings,u,v,land);h[i]=land<=0?Math.max(-.3,land):q.e;rain[i]=q.rain;biome[i]=biomeAt(q.e,q.temp,q.rain);continue;}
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
 // A joined edge shows no seam: the water on either side eases toward one shared depth.
 if(WRAP.x||WRAP.y){const B=10,ease=(a       ,b       ,step       )=>{const m=(h[a]+h[b])/2;if(m>0)return;for(let k=0;k<B;k++){const t=1-k/B;for(const i of [a+k*step,b-k*step])if(h[i]<=0)h[i]=lerp(h[i],m,t);}};
  if(WRAP.x)for(let y=0;y<H;y++)ease(y*W,y*W+W-1,1);if(WRAP.y)for(let x=0;x<W;x++)ease(x,(H-1)*W+x,W);}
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
 const towns      =[],sr=rng(seed+'/towns'),vn=noise(seed+'/province-size');
 const SUFFIX=['',' Vale',' Reach',' Haven',' Tor',' Fen',' Rest',' Mere',' Rise',' Field',' Gate',' Fall',' Shore',' Crest',' End'],PREFIX=['North','East','Upper','Lower','Old','New','Far','High','Low','Mid'];
 // Local province spacing: broad noise plus fertility. Fertile lowlands pack many small provinces; deserts and highlands hold a few huge ones.
 const spacing=(i       )=>{const x=i%W,y=i/W|0,v=settings.variety,u=Math.exp(v*1.15*(vn(x/38,y/38)*.8+vn(x/11,y/11)*.35)),fert=1+(1.5-rain[i]*1.25-(h[i]>.2?.3:0)-1)*v;return u*clamp(fert,.5,1.9);};
 for(let c=0;c<order.length;c++){
  const cells=order[c].g,chosen         =[];
  for(let j=0;j<quotas[c];j++){let best=-1,bestScore=-1;for(let a=0;a<60;a++){const i=cells[Math.floor(sr()*cells.length)],x=i%W,y=i/W|0;let near=1e9;for(const q of chosen){const d=(x-q%W)**2+(y-(q/W|0))**2;if(d<near)near=d;}if(chosen.length===0)near=1;else if(near===0)continue;let score=Math.sqrt(near)/spacing(i);if(chosen.length&&near<.36*cells.length/quotas[c])score*=.15; // nobody is squeezed into a scrap of ground
    if(score>bestScore){best=i;bestScore=score;}}if(best<0)best=cells.find(i=>!chosen.includes(i)) ;chosen.push(best);const id=towns.length;towns.push({id:`p${id}`,index:id,x:best%W,y:best/W|0,cell:best,name:(id>=300?PREFIX[Math.floor(id/300)-1]+' ':'')+names[id%20]+SUFFIX[Math.floor(id/20)%15],component:order[c].id,population:0,resources:[],development:Math.round(1+settings.variation*sr()*5)});}
 }
 const zones=new Int32Array(W*H).fill(-1),cost=new Float64Array(W*H).fill(Infinity),heap=new Heap();
 const rate=towns.map(()=>.7+.7*sr()),wob=noise(seed+'/borders');
 for(const p of towns){zones[p.cell]=p.index;cost[p.cell]=0;heap.push([0,p.cell,p.index]);}
 while(heap.length){const [d,i,k]=heap.pop();if(d!==cost[i])continue;for(const j of neighbors(i)){if(h[j]<=0)continue;const jx=j%W,jy=j/W|0,step=(.25+.95*(wob(jx/5.5+k*7.31,jy/5.5+k*3.17)+1)+1.0*(wob(jx/14+9+k*5.7,jy/14+k*2.3)+1))*rate[k]+Math.abs(h[j]-h[i])*17+(biome[j]===2?.5:0),nd=d+step;if(nd<cost[j]){cost[j]=nd;zones[j]=k;heap.push([nd,j,k]);}}}
 const edgeMap=new Map(),coast           =[];
 function edge(a       ,b       ,seg         ){if(a===b)return;if(a<0||b<0){coast.push(seg);return;}const key=[Math.min(a,b),Math.max(a,b)].join(':');if(!edgeMap.has(key))edgeMap.set(key,{a:Math.min(a,b),b:Math.max(a,b),segments:[]});edgeMap.get(key).segments.push(seg);}
 for(let y=0;y<H-1;y++)for(let x=0;x<W-1;x++){const i=y*W+x;edge(zones[i],zones[i+1],[x+.5,y-.5,x+.5,y+.5]);edge(zones[i],zones[i+W],[x-.5,y+.5,x+.5,y+.5]);}
 // across a joined edge, provinces that meet there are neighbours
 if(WRAP.x)for(let y=0;y<H;y++)edge(zones[y*W+W-1],zones[y*W],[W-.5,y-.5,W-.5,y+.5]);
 if(WRAP.y)for(let x=0;x<W;x++)edge(zones[(H-1)*W+x],zones[x],[x-.5,H-.5,x+.5,H-.5]);
 const regions=originRegions(order,zones,total),originPools           =[];
 for(const p of towns){p.origin=regions[p.component];p.mainland=p.component===order[0].id||land.groups[p.component].length>=total*.05;}
 // One set of regional centres, with separate identities and slightly
 // displaced boundaries for language, culture and ethnicity.
 for(const p of towns)p.footprint=[];
 for(let i=0;i<zones.length;i++)if(zones[i]>=0)towns[zones[i]].footprint.push(i);
 const pr=rng(seed+'/population');for(const p of towns){let fertile=0;for(const i of p.footprint)fertile+=.3+rain[i];p.population=Math.max(40,Math.round((60+fertile*(9+pr()*5))*(1+settings.variation*(pr()-.5))));}
 const centres=settings.demo?[]:planCentres(towns,edgeMap.values(),h);
 const homelands           =[],fields      =[],dr=rng(seed+'/demographics');
 for(let d=0;d<(settings.demo?4:3);d++){
  const field=new Float32Array(FW*FH*20),spot=()=>towns[Math.floor(dr()*towns.length)];
  const seeds=Array.from({length:20},spot),second                  =new Array(20).fill(null);
  if(!settings.demo){
   const ranked=centres.slice();
   for(let i=19;i>0;i--){const j=Math.floor(dr()*(i+1));[ranked[i],ranked[j]]=[ranked[j],ranked[i]];}
   seeds.splice(0,20,...ranked);
   originPools[d]=seeds.map(p=>p.origin);
  }
  const cores=seeds.map(p=>{
   if(settings.demo||d===2)return [p.x,p.y];
   // Offset within the same settlement territory, never out to sea.
   const dx=(dr()-.5)*10*W/360,dy=(dr()-.5)*10*W/360;
   for(let scale=1;scale>.01;scale/=2){
    const x=p.x+scale*dx,y=p.y+scale*dy;
    if(x>=0&&x<W-1&&y>=0&&y<H-1&&zones[Math.round(x)+W*Math.round(y)]===p.index)return [x,y];
   }
   return [p.x,p.y];
  });
  if(settings.demo)for(let q=Math.floor(dr()*4);q>0;q--){const k=Math.floor(dr()*20);for(let t=0;t<40;t++){const p=spot();if(Math.hypot((p.x-cores[k][0])/W,(p.y-cores[k][1])/H)>.45){second[k]=[p.x,p.y];break;}}}
  for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){
   const warp=settings.demo?8:3,px=x*4+warp*n(x/13+d*28,y/13),py=y*4+warp*n(x/13,y/13+d*31);let sum=0;const near=(q         )=>Math.exp(-((px-q[0])**2+(py-q[1])**2)/1700),vals=!settings.demo?new Array        (20):cores.map((q,k)=>.00001+near(q)+(second[k]?near(second[k] ):0));
   if(!settings.demo){
    const pool=originPools[d],best=regions.map(()=>Infinity);
    for(let k=0;k<20;k++){
     vals[k]=(px-cores[k][0])**2+(py-cores[k][1])**2;
     best[pool[k]]=Math.min(best[pool[k]],vals[k]);
    }
    // Compare each core only to its own mainland. Scale with map size.
    for(let k=0;k<20;k++)vals[k]=Math.exp((best[pool[k]]-vals[k])/(125*(W/360)**2));
   }
   sum=vals.reduce((a,b)=>a+b);for(let k=0;k<20;k++)field[k*FW*FH+y*FW+x]=vals[k]/sum;
  }fields.push(field);homelands.push(second.map(q=>q?2:1));
 }
 fields.length=4;fields[3]??=null;
 const world    ={originCentres:centres.map(p=>p.index),originPools,homelands,version:VERSION,grid:[W,H],settings,height:h,rain,biome,zones,fields,provinces:towns,edges:[...edgeMap.values()],coast,day:0,history:[],nodes:{},revision:0,orders:[],events:[],randomState:{seed,streams:'geography/towns/demographics/resources'},rivers:[],trees:[],ruins:[]};
 if(settings.demo&&seed==='connections-832'){
  const home=towns[0],remote=towns.reduce((a,b)=>Math.hypot(b.x-home.x,b.y-home.y)>Math.hypot(a.x-home.x,a.y-home.y)?b:a,home);
  for(const d of [0,1,3]){const src=localShares(world,home.x,home.y,d) ;for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){const strength=.88*Math.exp(-((x*4-remote.x)**2+(y*4-remote.y)**2)/500);for(let k=0;k<20;k++){const i=k*FW*FH+y*FW+x;fields[d][i]=lerp(fields[d][i],src[k],strength);}}}world.distantFixture=remote.id;
 }
 for(const p of towns){p.shares=[0,1,2,3].map(d=>localShares(world,p.x,p.y,d));p.membership=[];p.sovereignty=null;p.militaryControl=null;p.occupation=null;p.claims=[];p.allegiance={};}
 if(!settings.demo)borderVillages(world);
 // Distributed residents are denser on fertile land. Their provincial distribution
 // is distinct from the settlement's point sample; larger references weight people.
 for(const p of towns){const sums=[0,1,2,3].map(d=>fields[d]?new Array(20).fill(0):null);let weight=0;for(const i of p.footprint){const density=.3+rain[i];weight+=density;for(let d=0;d<4;d++){if(!sums[d])continue;const shares=localShares(world,i%W,i/W|0,d) ;for(let k=0;k<20;k++)sums[d][k]+=shares[k]*density;}}p.populationShares=sums.map((s,d)=>s&&(originPools[d]?contactShares(s.map((n,k)=>.75*p.shares[d][k]+.25*n/weight)):s.map(n=>n/weight)));}
 // Drainage follows a priority flood: every channel reaches coast or an explicit lake.
 const drainage=new Int32Array(W*H).fill(-1),seen=new Uint8Array(W*H),flood=new Heap(),sequence         =[];
 for(let i=0;i<h.length;i++)if(h[i]<=0){seen[i]=1;flood.push([0,i]);}
 while(flood.length){const [level,i]=flood.pop();sequence.push(i);for(const j of neighbors(i))if(!seen[j]){seen[j]=1;drainage[j]=i;flood.push([Math.max(level,h[j]),j]);}}
 const flow=new Float32Array(W*H);for(let j=sequence.length-1;j>=0;j--){const i=sequence[j];flow[i]+=h[i]>0?rain[i]:0;if(drainage[i]>=0)flow[drainage[i]]+=flow[i];}
 const used=new Set        ();for(const i of sequence)if(h[i]>.1&&flow[i]>35&&!used.has(i)){const path         =[];let at=i;while(at>=0&&h[at]>0&&!used.has(at)){used.add(at);path.push(at);at=drainage[at];}if(at>=0)path.push(at);if(path.length>3)world.rivers.push(path);}
 const rr=rng(seed+'/resources');for(const p of towns){p.resources=['Water',[1,6,9].includes(biome[p.cell])?'Timber':[2,8,3].includes(biome[p.cell])?'Minerals':'Grain'];if(rr()<settings.resources*.45)p.resources.push('Iron');if(rr()<settings.resources*.09)p.resources.push('Ancient composite');p.harbor=p.footprint.some((i       )=>neighbors(i).some(j=>h[j]<=0));}
 for(let y=3;y<H-3;y+=3)for(let x=3;x<W-3;x+=3){const i=y*W+x;if(h[i]>0&&[1,6,9].includes(biome[i])&&rr()<.7&&towns.every(p=>Math.hypot(x-p.x,y-p.y)>3))world.trees.push([x+rr(),y+rr(),rr()]);}
 for(const p of towns.filter((_    ,i       )=>i%17===0))world.ruins.push([p.x+2,p.y+1]);
 installNames(world);initPolitics(world);if(settings.demo)demonstrate(world);
 const water=components(h,false);world.validation={landComponents:land.groups.map((g,id)=>({id,cells:g.length,provinces:towns.filter(p=>p.component===id).length})),inlandWater:water.groups.filter(g=>g.every(i=>i%W>0&&i%W<W-1&&(i/W|0)>0&&(i/W|0)<H-1)).map(g=>g.length),unassignedLand:Array.from(zones).filter((v,i)=>v<0&&h[i]>0).length};
 world.generationMs=performance.now()-t;return world;
}
