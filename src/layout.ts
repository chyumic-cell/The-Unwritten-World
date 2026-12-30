// Where roads and streets run on the map. For the picture only: nothing here is saved, and no rule of the game reads it.
//   Roads: every way between two towns is laid over the ground once, going round water and steep land and joining a road
//   that is already there rather than running beside it. What comes out is one network of stretches that meet at junctions.
//   Towns: homes stand along a small grid of streets round the middle of town, with a block here and there for what the
//   town lives from, for shops and for a park. Fields lie outside. A town by the sea has a pier, a shipping town a port.
import {W,H,WRAP,clamp,sample,Heap} from './core.ts';
import {ground} from './ground.ts';
import {plotsOf,cityBuildings,townMix,siteOf} from './cities.ts';import {learningOf} from './budgets.ts';
import {seas} from './sea.ts';
import {roadList} from './roads.ts';

export type Node={x:number;y:number;town:number};
export type Stretch={a:number;b:number;users:number[];pts:number[][]};
export type Net={nodes:Node[];segs:Stretch[];ways:number;shores:(Shore|null)[]};
export type Shore={x:number;y:number;dx:number;dy:number;far:number;/** a sea or a great lake, where big ships can turn; a pond gets a fishing pier at most */wide:boolean};
export type Way={level:number;peak:number;pts:number[][];a:number;b:number};
export type Roads={ways:Way[];nodes:Node[]};
// Half the ground a road of each kind takes, in map units, seen close up.
export const HALF=[0,.12,.23,.28,.32,.46,.7,.92];

/** Is the water at this cell part of a body of at least `most` cells? */
export function wideWater(h:ArrayLike<number>,c:number,most=400):boolean{const q=[c],seen=new Set(q);for(let t=0;t<q.length;t++){if(q.length>=most)return true;const u=q[t],x=u%W;for(const v of [x?u-1:-1,x<W-1?u+1:-1,u-W,u+W])if(v>=0&&v<W*H&&h[v]<=0&&!seen.has(v)){seen.add(v);q.push(v);}}return q.length>=most;}
// The nearest open shore of a district to its town, and the way out to sea from there.
function shoreOf(w:any,i:number,site:{x:number;y:number}):Shore|null{if(!seas(w).of[i]?.length)return null;const h=w.height,gr=ground(w);let best:Shore|null=null,score=1e9,at=0;
 for(const c of w.provinces[i].footprint){const x=c%W,y=c/W|0;if(x<4||y<4||x>W-5||y>H-5)continue;if(h[c-1]>0&&h[c+1]>0&&h[c-W]>0&&h[c+W]>0)continue;const far=Math.hypot(x-site.x,y-site.y);if(best&&far>=score)continue;
  let dx=0,dy=0;for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++)if(h[c+a+b*W]<=0){dx+=a;dy+=b;}const L=Math.hypot(dx,dy);if(L<8)continue;dx/=L;dy/=L;
  let open=true;for(let k=2;k<=6;k++){const X=Math.round(x+dx*k),Y=Math.round(y+dy*k);if(X<0||Y<0||X>=W||Y>=H||h[Y*W+X]>0){open=false;break;}}if(!open)continue;
  // a straight piece of coast is worth a longer road: sea in front of the whole quay, land behind it
  let bad=0;for(const a of [-3,-1.5,1.5,3])for(const d of [-2.5,2.5]){const X=clamp(Math.round(x+dx*d-dy*a),0,W-1),Y=clamp(Math.round(y+dy*d+dx*a),0,H-1);if((h[Y*W+X]>0)!==(d<0))bad++;}if(far+bad*1.6>=score)continue;score=far+bad*1.6;
  let k=-1.5;while(k<3&&sample(gr,x+dx*k,y+dy*k)>0)k+=.1;best={x:x+dx*k,y:y+dy*k,dx,dy,far,wide:true};at=Math.round(y+dy*3)*W+Math.round(x+dx*3);}
 if(best)best.wide=wideWater(h,at);
 return best;}

const nets=new WeakMap<object,Net>();
export function net(w:any):Net{const it=netSteps(w);let r=it.next();while(!r.done)r=it.next();return r.value;}
export function* netSteps(w:any):Generator<void,Net,void>{const had=nets.get(w.height);if(had)return had;
 const n=W*H,h=w.height as Float32Array,gr=ground(w),zones=w.zones,L=plotsOf(w),site=L.site,shores=w.provinces.map((_:any,i:number)=>shoreOf(w,i,site[i])) as (Shore|null)[];yield;
 const river=new Uint8Array(n);for(const r of w.rivers)for(const c of r)river[c]=1;
 const cell=(p:{x:number;y:number})=>Math.round(p.y)*W+Math.round(p.x),link=new Map<number,number[]>()/* two neighbouring cells: the ways that run between them */,lk=(a:number,b:number)=>a<b?a*n+b:b*n+a;
 const road=new Uint8Array(n),near=new Uint8Array(n),town=new Uint8Array(n);for(const s of site)for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const x=Math.round(s.x)+a,y=Math.round(s.y)+b;if(x>=0&&y>=0&&x<W&&y<H)town[y*W+x]=1;}
 const jobs:{from:number;to:number;za:number;zb:number;id:number;d:number}[]=w.edges.map((e:any,id:number)=>({from:cell(site[e.a]),to:cell(site[e.b]),za:e.a,zb:e.b,id,d:Math.hypot(site[e.a].x-site[e.b].x,site[e.a].y-site[e.b].y)}));
 shores.forEach((q,i)=>{if(q&&q.far>1.5){let c=cell({x:q.x-q.dx*.9,y:q.y-q.dy*.9});if(h[c]<=.012)c=cell({x:q.x-q.dx*1.8,y:q.y-q.dy*1.8});jobs.push({from:cell(site[i]),to:c,za:i,zb:i,id:w.edges.length+i,d:q.far});}});
 jobs.sort((a,b)=>a.d-b.d||a.id-b.id);
 const cost=new Float32Array(n),mark=new Int32Array(n).fill(-1),from=new Int32Array(n),D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];let turn=0;
 for(const j of jobs){if(++turn%12===0)yield;if(j.d>Math.min(W,H)*.45||j.from===j.to)continue;const tx=j.to%W,ty=j.to/W|0,fx=j.from%W,fy=j.from/W|0,m=6+j.d*.35,x0=Math.max(1,Math.min(tx,fx)-m),x1=Math.min(W-2,Math.max(tx,fx)+m),y0=Math.max(1,Math.min(ty,fy)-m),y1=Math.min(H-2,Math.max(ty,fy)+m),most=j.d*3+8;
  const heap=new Heap();mark[j.from]=j.id;cost[j.from]=0;from[j.from]=-1;heap.push([0,j.from]);let ok=false;
  while(heap.items.length){const [f,u]=heap.pop(),cu=cost[u],ux=u%W,uy=u/W|0;if(u===j.to){ok=true;break;}if(f>cu+Math.hypot(tx-ux,ty-uy)*.45+1e-4)continue;if(f>most)break;
   for(const [ax,ay,len] of D){const vx=ux+ax,vy=uy+ay;if(vx<x0||vx>x1||vy<y0||vy>y1)continue;const v=vy*W+vx;if(h[v]<=.012&&v!==j.to)continue;
    let k:number;if(road[v]&&link.has(lk(u,v)))k=.45;else{if(ax&&ay&&link.has(lk(uy*W+vx,vy*W+ux)))continue;/* never across another road without meeting it */
     k=1+Math.min(3,Math.abs(gr[v]-gr[u])*22)+(river[v]?1.8:0)+(near[v]&&!town[v]?1.9:0)+(road[v]&&road[u]?1:0);}
    if(zones[v]!==j.za&&zones[v]!==j.zb)k+=1.6;const c=cu+k*len;if(mark[v]===j.id&&cost[v]<=c)continue;mark[v]=j.id;cost[v]=c;from[v]=u;heap.push([c+Math.hypot(tx-vx,ty-vy)*.45,v]);}}
  if(!ok)continue;for(let u=j.to;from[u]>=0;u=from[u]){const k=lk(u,from[u]),l=link.get(k);if(l)l.push(j.id);else link.set(k,[j.id]);}
  for(let u=j.to;u>=0;u=from[u]){road[u]=1;const x=u%W,y=u/W|0;for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++){const X=x+a,Y=y+b;if(X>=0&&Y>=0&&X<W&&Y<H&&a*a+b*b<=10)near[Y*W+X]=1;}}}
 yield;
 // cut the tangle of cells into stretches between junctions
 const next=new Map<number,number[]>();for(const k of link.keys()){const a=Math.floor(k/n),b=k%n;(next.get(a)||next.set(a,[]).get(a)!).push(b);(next.get(b)||next.set(b,[]).get(b)!).push(a);}
 const nodes:Node[]=[],at=new Map<number,number>(),node=(c:number,t=-1)=>{let k=at.get(c);if(k===undefined){k=nodes.length;at.set(c,k);nodes.push({x:c%W,y:c/W|0,town:t});}else if(t>=0)nodes[k].town=t;return k;};
 site.forEach((s,i)=>{const c=cell(s);if(next.has(c)){const k=node(c,i);nodes[k].x=s.x;nodes[k].y=s.y;}});for(const [c,l] of next)if(l.length!==2)node(c);
 let segs:Stretch[]=[];const seen=new Set<number>();for(const [c,k] of [...at])for(const first of next.get(c)||[]){if(seen.has(lk(c,first)))continue;const cells=[c],users=new Set<number>();let a=c,b=first;for(;;){seen.add(lk(a,b));for(const u of link.get(lk(a,b))!)users.add(u);cells.push(b);if(at.has(b))break;const l=next.get(b)!,q=l[0]===a?l[1]:l[0];a=b;b=q;}
  segs.push({a:k,b:at.get(b)!,users:[...users],pts:cells.map(q=>[q%W,q/W|0])});}
 yield;
 // junctions almost on top of each other become one; two stretches between the same two junctions become one
 const long=(s:Stretch)=>{let t=0;for(let i=1;i<s.pts.length;i++)t+=Math.hypot(s.pts[i][0]-s.pts[i-1][0],s.pts[i][1]-s.pts[i-1][1]);return t;};
 for(let go=true;go;){go=false;let best=-1,bl=3.2;segs.forEach((s,i)=>{if(s.a===s.b||nodes[s.a].town>=0&&nodes[s.b].town>=0)return;const l=long(s);if(l<bl){bl=l;best=i;}});
  if(best>=0){const s=segs[best];let [k,d]=[s.a,s.b];if(nodes[d].town>=0)[k,d]=[d,k];if(nodes[k].town<0){nodes[k].x=(nodes[k].x+nodes[d].x)/2;nodes[k].y=(nodes[k].y+nodes[d].y)/2;}segs.splice(best,1);for(const q of segs){if(q.a===d)q.a=k;if(q.b===d)q.b=k;}go=true;}
  const by=new Map<string,Stretch>();segs=segs.filter(s=>{if(s.a===s.b)return false;const k=Math.min(s.a,s.b)+'-'+Math.max(s.a,s.b),o=by.get(k);if(!o){by.set(k,s);return true;}o.users=[...new Set([...o.users,...s.users])];if(long(s)<long(o)){o.pts=s.pts;o.a=s.a;o.b=s.b;}go=true;return false;});}
 yield;
 // pull everything taut: stretches and junctions drift to the middle of their neighbours, towns stay put, nothing leaves the land
 const arms:[Stretch,boolean][][]=nodes.map(()=>[]);for(const s of segs){arms[s.a].push([s,true]);arms[s.b].push([s,false]);}
 const end=(q:[Stretch,boolean],k:number)=>{const p=q[0].pts;return q[1]?p[Math.min(k,p.length-1)]:p[Math.max(0,p.length-1-k)];},fix=()=>{for(const s of segs){s.pts[0]=[nodes[s.a].x,nodes[s.a].y];s.pts[s.pts.length-1]=[nodes[s.b].x,nodes[s.b].y];}},dry=(x:number,y:number)=>h[Math.round(y)*W+Math.round(x)]>.012&&gr[Math.round(y)*W+Math.round(x)]>.004;fix();
 const through=arms.map((l,i)=>{if(nodes[i].town>=0||l.length<2)return null;let best:any=null,bc=2;for(let a=0;a<l.length;a++)for(let b=a+1;b<l.length;b++){const p=end(l[a],4),q=end(l[b],4),u=[p[0]-nodes[i].x,p[1]-nodes[i].y],v=[q[0]-nodes[i].x,q[1]-nodes[i].y],c=(u[0]*v[0]+u[1]*v[1])/((Math.hypot(...u)||1)*(Math.hypot(...v)||1));if(c<bc){bc=c;best=[l[a],l[b]];}}return best;});
 for(let r=0;r<48;r++){if(r%6===5)yield;for(const s of segs){const p=s.pts,o=p.map(q=>q.slice());for(let i=1;i<p.length-1;i++){const x=o[i][0]*.4+(o[i-1][0]+o[i+1][0])*.3,y=o[i][1]*.4+(o[i-1][1]+o[i+1][1])*.3;if(dry(x,y))p[i]=[x,y];}}
  nodes.forEach((q,i)=>{const t=through[i];if(!t)return;const a=end(t[0],1),b=end(t[1],1),x=q.x*.5+(a[0]+b[0])*.25,y=q.y*.5+(a[1]+b[1])*.25;if(dry(x,y)){q.x=x;q.y=y;}});fix();}
 for(const s of segs){let p=s.pts;for(let r=0;r<2;r++){const o=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];o.push([.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]],[.25*a[0]+.75*b[0],.25*a[1]+.75*b[1]]);}o.push(p[p.length-1]);p=o;}s.pts=p;}
 const out:Net={nodes,segs,ways:w.edges.length,shores};nets.set(w.height,out);return out;}

const K=(a:number,b:number)=>a<b?a+'-'+b:b+'-'+a;
// The roads that stand today: a stretch several ways share is as good as the best of them.
export function roadsNow(s:any,N:Net):Roads{const w=s.world,g=s.sim?.game,L=new Int8Array(w.edges.length+w.provinces.length),B=new Int8Array(L.length);
 if(g){const id=new Map<string,number>(w.edges.map((e:any,i:number)=>[K(e.a,e.b),i]));for(const r of roadList(s)){const i=id.get(K(r.a,r.b));if(i!==undefined){L[i]=r.level;B[i]=r.peak;}}
  w.provinces.forEach((_:any,i:number)=>{const q=N.shores[i];if(q){const big=g.sector?.[i]===3&&q.wide;if(big||q.far<=PIER_REACH)L[w.edges.length+i]=B[w.edges.length+i]=big?4:2;}});}
 else w.edges.forEach((e:any,i:number)=>{if((e.a+e.b)%4===0)L[i]=B[i]=1;});
 const ways:Way[]=[];for(const q of N.segs){let l=0,b=0;for(const u of q.users){if(L[u]>l)l=L[u];if(B[u]>b)b=B[u];}if(b)ways.push({level:l,peak:b,pts:q.pts,a:q.a,b:q.b});}return {ways,nodes:N.nodes};}

// ---- Towns --------------------------------------------------------------------------------------------------------
// A town grows the way real ones do: along the roads that lead into it, then down side streets that bend with the land and
// now and then meet again. Homes face the street they stand on. The whole street plan of a town is worked out once; only
// the part its people have reached is drawn, so a town spreads from its middle as it grows.
export const PIER_REACH=9;
export type Street={pts:number[][];parent:number;at:number;len:number;main:boolean;hub:number};
export type Spot={x:number;y:number;turn:number;street:number;d:number;rank:number;fx:number;fy:number};
export type Thing={x:number;y:number;kind:string;size:number;prov:number;rank:number;spot?:Spot};
export type Park={x:number;y:number;r:number;v:number;rank:number;spot:Spot};
export type Town={streets:Street[];things:Thing[];parks:Park[];shore:Thing[]};
export type Plan={size:number;street:number;place:Map<number,Spot>;towns:Town[];ports:({big:boolean;q:Shore}|null)[]};
const hash=(a:number,b=0,c=0)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,2147483647)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
const WORK=[['barn','silo'],['factory','tanks'],['site','yard'],['depot','stacks'],['hospital','clinic'],['bank','office'],['lab','dish']];
const turnOf=(fx:number,fy:number)=>((Math.round(Math.atan2(-fx,fy)/(Math.PI/8))%16)+16)%16;
const plans=new WeakMap<object,{key:string;plan:Plan}>();
export function plan(s:any,N:Net,R:Roads):Plan{const it=planSteps(s,N,R);let r=it.next();while(!r.done)r=it.next();return r.value;}
export function* planSteps(s:any,N:Net,R:Roads):Generator<void,Plan,void>{const w=s.world,g=s.sim?.game,sector:number[]=g?.sector||[],key=R.ways.map(q=>q.peak).join('')+'|'+sector.join(''),had=plans.get(w.height);if(had&&had.key===key)return had.plan;
 const L=plotsOf(w),size=L.size,street=size*.36,h=w.height as Float32Array,gr=ground(w),zones=w.zones,river=new Uint8Array(W*H);for(const r of w.rivers)for(const c of r)river[c]=1;
 const by=new Map<number,number[][]>();for(const r of R.ways){const half=HALF[r.peak];for(const [x,y] of r.pts){const c=Math.round(y)*W+Math.round(x),l=by.get(c);if(l)l.push([x,y,half]);else by.set(c,[[x,y,half]]);}}
 const ends=new Map<number,number[][][]>();for(const r of R.ways)for(const [k,p] of [[r.a,r.pts],[r.b,r.pts.slice().reverse()]] as [number,number[][]][]){const t=N.nodes[k].town;if(t>=0){const l=ends.get(t);if(l)l.push(p);else ends.set(t,[p]);}}
 const out:Plan={size,street,place:new Map(),towns:[],ports:[]};
 for(let i=0;i<w.provinces.length;i++){if(i%8===7)yield;const plots=L.own[i],q=N.shores[i],big=sector[i]===3&&!!q?.wide,port=q&&(big||q.far<=PIER_REACH)?{big,q}:null,town:Town={streets:[],things:[],parks:[],shore:[]},S=town.streets;out.towns.push(town);out.ports.push(port);
  let seed=i*7919;const rnd=()=>hash(seed++,i,5);
  const land=(x:number,y:number,r:number)=>{for(const [a,b] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){const X=Math.round(x+a),Y=Math.round(y+b);if(X<2||Y<2||X>=W-2||Y>=H-2)return false;const c=Y*W+X;if(h[c]<=.012||zones[c]!==i||river[c])return false;}return sample(gr,x+r,y+r)>.004&&sample(gr,x-r,y+r)>.004;};
  const roadNear=(x:number,y:number,r:number)=>{const X=Math.round(x),Y=Math.round(y);for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)for(const p of by.get((Y+b)*W+X+a)||[])if((p[0]-x)**2+(p[1]-y)**2<(p[2]+r)**2)return true;return false;};
  const clearOfPort=(x:number,y:number)=>!port||Math.hypot(x-q!.x,y-q!.y)>(big?3.7:1.1)*size;
  const cells=new Map<number,number[][]>(),bucket=(x:number,y:number)=>Math.floor(y/size)*4096+Math.floor(x/size),note=(x:number,y:number,k:number,d:number)=>{const c=bucket(x,y),l=cells.get(c);if(l)l.push([x,y,k,d]);else cells.set(c,[[x,y,k,d]]);};
  const nearest=(x:number,y:number,skip:(p:number[])=>boolean)=>{let best:number[]|null=null,bd=9*size*size;const c=bucket(x,y);for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)for(const p of cells.get(c+b*4096+a)||[]){if(skip(p))continue;const d=(p[0]-x)**2+(p[1]-y)**2;if(d<bd){bd=d;best=p;}}return best?{p:best,d:Math.sqrt(bd)}:null;};
  const add=(pts:number[][],parent:number,at:number,main:boolean,hub:number)=>{const k=S.length;let d=0;pts.forEach((p,n)=>{if(n)d+=Math.hypot(p[0]-pts[n-1][0],p[1]-pts[n-1][1]);note(p[0],p[1],k,d);});S.push({pts,parent,at,len:d,main,hub});return k;};
  // a line of points as evenly spaced steps, no further from its start than `far`
  const even=(p:number[][],far:number)=>{const o=[p[0]],step=size*.5;let left=step;for(let n=1;n<p.length;n++){let [x,y]=p[n-1];const [X,Y]=p[n];let l=Math.hypot(X-x,Y-y);while(l>=left){const f=left/l;x+=(X-x)*f;y+=(Y-y)*f;l-=left;left=step;o.push([x,y]);if(Math.hypot(x-p[0][0],y-p[0][1])>far||zones[Math.round(y)*W+Math.round(x)]!==i)return o;}left-=l;}return o;};
  L.hubs[i].forEach((hub,hi)=>{const mine=plots.filter(p=>(p.hub||0)===hi);if(!mine.length)return;const O=hi?hub:L.site[i],need=mine.length*(hi?1.1:1.55)+(hi?0:9),far=size*(3+Math.sqrt(need)*1.5),todo:{x:number;y:number;a:number;from:number;d:number;p:number}[]=[];
   const branch=(k:number)=>{const st=S[k];let d=size*(1.1+rnd()*1.5);while(d<st.len-size*.4){const n=Math.min(st.pts.length-2,Math.floor(d/(size*.5))),a=st.pts[n],b=st.pts[n+1]||a,t=Math.atan2(b[1]-a[1],b[0]-a[0]);for(const side of [-1,1])if(rnd()<(st.main?.86:.68))todo.push({x:a[0],y:a[1],a:t+side*(Math.PI/2+(rnd()-.5)*.75),from:k,d:n*size*.5,p:Math.hypot(a[0]-O.x,a[1]-O.y)+rnd()*2.5*size});d+=size*(2.3+rnd()*1.5);}};
   const grow=(x:number,y:number,a:number,from:number,long:number)=>{const step=size*.5,pts=[[x,y]];let bend=(rnd()-.5)*.16,joined=false;for(let n=1;n*step<=long;n++){bend=bend*.86+(rnd()-.5)*.09;a+=bend;const X=x+Math.cos(a)*step,Y=y+Math.sin(a)*step;if(!land(X,Y,size*.3)||!clearOfPort(X,Y))break;const free=n*step>size*1.3,hit=nearest(X,Y,p=>p[2]===from&&!free);
      if(n>2&&roadNear(X,Y,street*.6)&&!(from>=0&&S[from].main&&n*step<size*2))break;
      if(free&&hit&&hit.d<size*.95&&hit.p[2]!==from){pts.push([hit.p[0],hit.p[1]]);joined=true;break;}
      if(hit&&hit.p[2]!==from&&hit.d<size*1.75&&n<=4)return null;if(hit&&hit.p[2]===from&&hit.d<size*1.15&&n*step>size*2.4)break;pts.push([X,Y]);x=X;y=Y;}
     return pts.length*step>=size*(joined?1.8:2.2)?pts:null;};
   if(!hi)for(const p of ends.get(i)||[])branch(add(even(p,far),-1,0,true,0));
   if(!S.some(q=>q.hub===hi)){const a=rnd()*6.283;for(const t of [a,a+Math.PI+(rnd()-.5)*.5]){const p=grow(O.x,O.y,t,-1,Math.min(far,size*(hi?2.5+mine.length*.5:9)));if(p)branch(add(p,-1,0,false,hi));}
    if(hi){/* a track from the hamlet to the nearest road */let to:number[]|null=null,bd=9;for(let b=-8;b<=8;b++)for(let c=-8;c<=8;c++)for(const p of by.get((Math.round(O.y)+b)*W+Math.round(O.x)+c)||[]){const d=Math.hypot(p[0]-O.x,p[1]-O.y);if(d<bd){bd=d;to=p;}}if(to&&bd>size){const n=Math.ceil(bd/(size*.5)),bow=(rnd()-.5)*bd*.3,pts:number[][]=[];for(let k=0;k<=n;k++){const f=k/n,b=Math.sin(f*Math.PI)*bow;pts.push([O.x+(to[0]-O.x)*f-(to[1]-O.y)/bd*b,O.y+(to[1]-O.y)*f+(to[0]-O.x)/bd*b]);}if(pts.every(p=>sample(gr,p[0],p[1])>.003)){const k=add(pts,-1,0,false,hi);S[k].at=-1;}}}}
   // side streets, nearest the middle first, until there is room for everybody
   let spots:Spot[]=[];const lots=()=>{const o:Spot[]=[],put=new Map<number,Spot[]>();S.forEach((st,k)=>{if(st.hub!==hi)return;for(const side of [-1,1]){let d=size*(st.parent<0?.75:.95)+hash(k,side,i)*size*.3;while(d<=st.len+size*.1){const n=Math.min(st.pts.length-2,Math.max(0,Math.floor(d/(size*.5)))),a=st.pts[n],b=st.pts[n+1];if(!b)break;const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l,f=Math.min(1,(d-n*size*.5)/(size*.5)),nx=-uy*side,ny=ux*side,back=(st.main?0:street*.5)+size*(.56+hash(k,n,side)*.2);let x=a[0]+(b[0]-a[0])*f+nx*back,y=a[1]+(b[1]-a[1])*f+ny*back;
        if(st.main){let m=0;for(;m<8&&roadNear(x,y,size*.46);m++){x+=nx*size*.13;y+=ny*size*.13;}}
        const gapTo=nearest(x,y,()=>false),c=bucket(x,y);let ok=land(x,y,size*.4)&&clearOfPort(x,y)&&!roadNear(x,y,size*.42)&&!(gapTo&&gapTo.d<street*.5+size*.36);if(ok)for(let v=-1;v<=1&&ok;v++)for(let u=-1;u<=1;u++)if((put.get(c+v*4096+u)||[]).some(z=>(z.x-x)**2+(z.y-y)**2<(size*.93)**2)){ok=false;break;}
        if(ok){const z:Spot={x,y,turn:turnOf(-nx,-ny),street:k,d,rank:0,fx:-nx,fy:-ny};o.push(z);const l2=put.get(c);if(l2)l2.push(z);else put.set(c,[z]);d+=size*(1+hash(n,k,i+side)*.34);}else d+=size*.3;}}});return o;};
   for(let round=0,cap=260;cap>0;round++){let more=Math.max(3,Math.round(need/10));while(more>0&&todo.length&&cap-->0){let b=0;for(let k=1;k<todo.length;k++)if(todo[k].p<todo[b].p)b=k;const c=todo.splice(b,1)[0];if(c.p>far*1.5)continue;const p=grow(c.x,c.y,c.a,c.from,size*(3.4+rnd()*6.5));if(p){branch(add(p,c.from,c.d,false,hi));more--;}}spots=lots();if(spots.length>=need||!todo.length)break;}
   const order=new Map(spots.map(z=>[z,Math.hypot(z.x-O.x,z.y-O.y)*(S[z.street].main?1.55:1)+hash(Math.round(z.x*9),Math.round(z.y*9))*size*1.1]));spots.sort((a,b)=>order.get(a)!-order.get(b)!);
   // what stands where: mostly homes; now and then a shop on a street, a workplace with a yard, a park, a school
   const gone=new Set<Spot>();let rank=0,k=0,extra=0,shops=0;const cul=(z:Spot)=>Math.floor(hash(Math.round(z.x*7),Math.round(z.y*7),3)*1000);
   const roomy=(z:Spot,r:number,push:number)=>{const x=z.x-z.fx*push,y=z.y-z.fy*push;if(!land(x,y,r*.8)||roadNear(x,y,r*.8)||!clearOfPort(x,y))return null;const s0=nearest(x,y,()=>false);if(s0&&s0.d<r*.8)return null;const hit=spots.filter(o=>o!==z&&!gone.has(o)&&Math.hypot(o.x-x,o.y-y)<r+size*.42);if(hit.some(o=>o.rank>0)||hit.length>5||[...town.parks,...town.things].some(o=>Math.hypot(o.x-x,o.y-y)<r*1.9))return null;return {x,y,hit};};
   // the big plots are set aside first: workplaces, parks and a school, each where there is room behind a street
   if(!hi)for(const [from,what] of [[5,'work'],[9,'park'],[30,'school'],[40,'work'],[52,'park'],[80,'work'],[100,'park'],[150,'work']] as [number,string][]){if(spots.length-gone.size-mine.length<3)break;const park=what==='park';for(let n=from;n<Math.min(spots.length,from+14);n++){const z=spots[n];if(z.rank||gone.has(z))continue;const r=roomy(z,size*(park?1.05:.98),size*(park?.62:.52));if(!r||spots.length-gone.size-mine.length-r.hit.length<1)continue;r.hit.forEach(o=>gone.add(o));z.rank=n+1;const v=cul(z);extra++;if(park)town.parks.push({x:r.x,y:r.y,r:size*1.1,v,rank:n+1,spot:z});else{const W0=WORK[sector[i]??0]||WORK[0];town.things.push({x:r.x,y:r.y,kind:'x'+(what==='school'?'school':W0[extra%2])+'.'+z.turn+'.'+v%3,size,prov:i,rank:n+1,spot:z});}break;}}
   for(let n=0;n<spots.length&&k<mine.length;n++){const z=spots[n];if(z.rank||gone.has(z))continue;rank++;const v=cul(z),turn=rank%23;
    if(!hi&&(turn===2||turn===6||turn===10||turn===11||turn===17||rank===13)&&spots.length-n-gone.size-1>=mine.length-k){z.rank=n+1;if(rank===13){town.things.push({x:z.x,y:z.y,kind:'xhall.'+z.turn+'.'+v%3,size:size*.62,prov:i,rank:n+1,spot:z});continue;}
     /* no two shops alike in a town until every trade is there */const trade=shops++;town.things.push({x:z.x,y:z.y,kind:(trade%13===5?'xfuel.'+z.turn+'.0':'xshop.'+z.turn+'.'+((trade*5+i*7)%12+12*(v%3))),size,prov:i,rank:n+1,spot:z});continue;}
    z.rank=n+1;out.place.set(mine[k++].id,z);}
   // whoever is left finds a free piece of ground near their old plot, away from the street
   const held:{x:number;y:number}[]=[...spots.filter(z=>z.rank&&!gone.has(z)),...town.parks,...town.things];for(;k<mine.length;k++){const o=mine[k];let spot:Spot|null=null;for(let a=0;a<90&&!spot;a++){const r=Math.sqrt(a)*size*.62,x=o.x+Math.cos(a*2.4)*r,y=o.y+Math.sin(a*2.4)*r;if(!land(x,y,size*.35)||roadNear(x,y,size*.42)||!clearOfPort(x,y)||held.some(z=>Math.hypot(z.x-x,z.y-y)<size*.95))continue;const s0=nearest(x,y,()=>false);if(s0&&s0.d<street*.5+size*.36)continue;const t=Math.floor(hash(o.id,3)*16);spot={x,y,turn:t,street:-1,d:0,rank:spots.length+k,fx:-Math.sin(t*Math.PI/8),fy:Math.cos(t*Math.PI/8)};}if(spot){held.push(spot);out.place.set(o.id,spot);}}});
  if(port){const t=[-q!.dy,q!.dx],put=(kind:string,a:number,d:number,sz=1)=>town.shore.push({x:q!.x+t[0]*a*size+q!.dx*d*size,y:q!.y+t[1]*a*size+q!.dy*d*size,kind,size:size*sz,rank:0,prov:i}),ang=Math.round(Math.atan2(t[1],t[0])/(Math.PI/8)+16)%16,inland=turnOf(q!.dx,q!.dy);
   const wet=(a0:number,a1:number,d:number,r:number)=>{for(let a=a0;a<=a1;a+=.4)for(const e of [-r,0,r]){const x=q!.x+t[0]*a*size+q!.dx*(d+e)*size,y=q!.y+t[1]*a*size+q!.dy*(d+e)*size;if(x<1||y<1||x>W-2||y>H-2||sample(gr,x,y)>-.002)return false;}return true;};
   if(big){for(const a of [-1.9,0,1.9])put('xcrane.'+ang,a,.3,1);for(const [a,d] of [[-2.2,-.75],[-.8,-.8],[.8,-.75],[2.2,-.8]])put('xstack.'+ang+'.'+Math.floor(hash(i,a*10,d*10)*4),a,d,1);put('xdepot.'+inland+'.1',-1.3,-1.9,.9);put('xdepot.'+inland+'.2',1.3,-1.9,.9);
    if(wet(-2.3,2.3,1.75,.4))put('xship.'+ang+'.'+i%3,0,1.75,1);else if(wet(-1,1,1.5,.3))put('xboat.'+ang+'.1',0,1.5,1.2);if(wet(-4.2,-2.6,3.2,.3))put('xship.'+(ang+8)%16+'.'+(i+1)%3,-3.4,3.4,.8);}
   else{for(const [a,d] of [[-.5,1.1],[.5,1.6],[-.5,2.1]])if(wet(a-.1,a+.1,d,.3))put('xboat.'+(ang+4)%16+'.'+Math.floor(hash(i,d*10)*3),a,d,.8);put('xhut.'+inland+'.'+i%3,.75,-.35,.7);}}
 }
 plans.set(w.height,{key,plan:out});return out;}

export type Field={pts:number[][];tone:number;rows:number};
export type City={plan:Plan;homes:any[];things:any[];parks:(Park&{rich:number})[];streets:{pts:number[][];main:boolean;paved:boolean;track:boolean}[];lanes:number[][];fields:Field[];yards:{x:number;y:number;r:number;v:number}[];ports:number[];rich:number[]};
// How well off each town is against the others today: 0 poor, 1 middling, 2 rich.
function wealth(s:any):number[]{const P=s.world.provinces;if(!s.sim?.game)return P.map(()=>1);const g=s.sim.game,v=P.map((_:any,i:number)=>learningOf(s,i)+40*(g.growth?.industry?.[i]||0)+Math.min(20,(g.tradeSum?.[i]||0)*3)),o=v.slice().sort((a:number,b:number)=>a-b),lo=o[Math.floor(o.length*.35)],hi=o[Math.floor(o.length*.72)];return v.map((x:number)=>x>hi&&x>lo?2:x<=lo&&lo<hi?0:1);}
// What stands in every town today. Homes keep their own records (see cities.ts); only the spot they are drawn on is new.
export function city(s:any,N:Net,R:Roads):City{const w=s.world,p=plan(s,N,R),g=s.sim?.game,rich=wealth(s),size=p.size,gr=ground(w),C:City={plan:p,homes:[],things:[],parks:[],streets:[],lanes:[],fields:[],yards:[],ports:[],rich},per:any[][]=w.provinces.map(()=>[]);
 for(const o of cityBuildings(w,g)){const z=p.place.get(o.id),[c,f,k,worn]=o.kind.slice(1).split('.').map(Number),q:any=z?{...o,x:z.x,y:z.y,spot:z,kind:`h${c}.${f}.${k}.${worn||0}.${z.turn}`}:{...o,loose:true};C.homes.push(q);per[o.prov].push(q);}
 const roads=new Set<number>();for(const r of R.ways)for(const [x,y] of r.pts)roads.add(Math.round(y)*W+Math.round(x));
 p.towns.forEach((T,i)=>{const l=per[i],n=l.length;if(!n)return;const reach=T.streets.map(()=>0);let last=0;const use=(z:Spot)=>{if(z.street>=0)reach[z.street]=Math.max(reach[z.street],z.d+size*.45);};for(const o of l)if(o.spot){use(o.spot);if(T.streets[o.spot.street]?.hub===0)last=Math.max(last,o.spot.rank);}
  const mix=townMix(w.provinces[i]),here=n>=3?(z:{rank:number})=>z.rank<=last+1:()=>false;
  for(const t of T.things)if(here(t)){use(t.spot!);const c=mix[Math.floor(hash(t.rank,i)*mix.length)];C.things.push({...t,kind:t.kind+'.'+c+'.'+rich[i]});if(!/^x(shop|hall)/.test(t.kind))C.yards.push({x:t.x,y:t.y,r:size*(t.kind.startsWith('xfuel')?.6:1.05),v:t.rank});}
  for(const k of T.parks)if(here(k)){use(k.spot);C.parks.push({...k,rich:rich[i]});const many=[3,6,8][rich[i]];for(let q=0;q<many;q++){const a=q*2.4+k.v,r=k.r*(.55+hash(k.v,q)*.4);C.things.push({x:k.x+Math.cos(a)*r,y:k.y+Math.sin(a)*r,kind:'xtree.0.'+Math.floor(hash(k.v,q,2)*4),size:size*(.55+hash(k.v,q,4)*.25),prov:i,rank:k.rank});}}
  if(rich[i]===2)for(const o of l)if(o.spot&&hash(o.id,9)<.3){const z=o.spot,x=z.x-z.fx*size*.62+z.fy*size*.3,y=z.y-z.fy*size*.62-z.fx*size*.3;if(sample(gr,x,y)>.006)C.things.push({x,y,kind:'xtree.0.'+(o.id%4+4)%4,size:size*.45,prov:i,rank:0});}
  for(let k=T.streets.length-1;k>=0;k--){const q=T.streets[k];if(!reach[k]&&!(q.at<0&&l.some(o=>o.spot&&T.streets[o.spot.street]?.hub===q.hub)))continue;if(q.parent>=0)reach[q.parent]=Math.max(reach[q.parent],q.at);const len=q.at<0||reach[k]>q.len*.72&&!q.main?q.len:reach[k],pts=q.pts.slice(0,Math.max(2,Math.ceil(len/(size*.5))+1));C.streets.push({pts,main:q.main,paved:q.hub===0&&n>=12&&rich[i]>0||q.hub===0&&n>30,track:q.hub>0});}
  if(n>=2&&T.shore.length){C.ports.push(i);C.things.push(...T.shore.map(t=>({...t,kind:/^x(depot|hut)/.test(t.kind)?t.kind+'.'+mix[0]+'.'+rich[i]:t.kind})));}
  // the little lanes people wear between their houses: from each to the nearest one built before it, never over a highway
  for(let k=1;k<n;k++){const o=l[k];let best:any=null,bd=(size*3)**2;for(let j=0;j<k;j++){const d=(l[j].x-o.x)**2+(l[j].y-o.y)**2;if(d<bd){bd=d;best=l[j];}}if(best&&!roads.has(Math.round((o.y+best.y)/2)*W+Math.round((o.x+best.x)/2)))C.lanes.push([o.x,o.y,best.x,best.y]);}
  // fields in patches beyond the last houses, joined side by side, no two the same shape
  const O=p.place.size?siteOf(w,w.provinces[i]):w.provinces[i],farm=(g?.sector?.[i]??0)===0,want=farm?2+Math.min(3,Math.floor(n/12)):n>5?1:0;let R0=0;for(const o of l)if(o.spot&&T.streets[o.spot.street]?.hub===0)R0=Math.max(R0,Math.hypot(o.x-O.x,o.y-O.y));
  for(let k=0;k<want;k++){const a=hash(i,k,11)*6.283,d=R0+size*(2.6+hash(i,k,12)*2.6),cx=O.x+Math.cos(a)*d,cy=O.y+Math.sin(a)*d,t=hash(i,k,13)*3.14,nx=2+Math.floor(hash(i,k,14)*3),ny=2+Math.floor(hash(i,k,15)*2),V=(u:number,v:number)=>{const x=(u-nx/2+(hash(u+k*9,v,i)-.5)*.5)*size*1.5,y=(v-ny/2+(hash(v,u+k*9,i+1)-.5)*.45)*size*1.25;return [cx+x*Math.cos(t)-y*Math.sin(t),cy+x*Math.sin(t)+y*Math.cos(t)];};
   for(let u=0;u<nx;u++)for(let v=0;v<ny;v++){if(hash(u,v,i*31+k)<.14)continue;const pts=[V(u,v),V(u+1,v),V(u+1,v+1),V(u,v+1)],mx=(pts[0][0]+pts[2][0])/2,my=(pts[0][1]+pts[2][1])/2;if([...pts,[mx,my]].some(([x,y])=>{const X=Math.round(x),Y=Math.round(y);if(X<2||Y<2||X>W-3||Y>H-3)return true;const q=Y*W+X;return w.height[q]<=.012||w.height[q]>.24||w.biome[q]===3||w.zones[q]!==i||roads.has(q)||sample(gr,x,y)<.006;}))continue;if(l.some(o=>Math.hypot(o.x-mx,o.y-my)<size*1.45)||C.things.some(o=>o.prov===i&&Math.hypot(o.x-mx,o.y-my)<size*1.6))continue;C.fields.push({pts,tone:Math.floor(hash(u+k,v,i+5)*7),rows:hash(v,u,i+6)<.65?4+Math.floor(hash(u,v,i+8)*4):0});}}});
 return C;}
void WRAP;
