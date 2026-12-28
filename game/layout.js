// Where roads and streets run on the map. For the picture only: nothing here is saved, and no rule of the game reads it.
//   Roads: every way between two towns is laid over the ground once, going round water and steep land and joining a road
//   that is already there rather than running beside it. What comes out is one network of stretches that meet at junctions.
//   Towns: homes stand along a small grid of streets round the middle of town, with a block here and there for what the
//   town lives from, for shops and for a park. Fields lie outside. A town by the sea has a pier, a shipping town a port.
import {W,H,WRAP,clamp,sample,Heap} from './core.js';
import {ground} from './ground.js';
import {plotsOf,cityBuildings} from './cities.js';
import {seas} from './sea.js';
import {roadList} from './roads.js';

                                                 
                                                                      
                                                                                
                                                                     
                                                                            
                                            
// Half the ground a road of each kind takes, in map units, seen close up.
export const HALF=[0,.12,.23,.28,.32,.46,.7,.92];

// The nearest open shore of a district to its town, and the way out to sea from there.
function shoreOf(w    ,i       ,site                    )           {if(!seas(w).of[i]?.length)return null;const h=w.height,gr=ground(w);let best           =null,score=1e9;
 for(const c of w.provinces[i].footprint){const x=c%W,y=c/W|0;if(x<4||y<4||x>W-5||y>H-5)continue;if(h[c-1]>0&&h[c+1]>0&&h[c-W]>0&&h[c+W]>0)continue;const far=Math.hypot(x-site.x,y-site.y);if(best&&far>=score)continue;
  let dx=0,dy=0;for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++)if(h[c+a+b*W]<=0){dx+=a;dy+=b;}const L=Math.hypot(dx,dy);if(L<8)continue;dx/=L;dy/=L;
  let open=true;for(let k=2;k<=6;k++){const X=Math.round(x+dx*k),Y=Math.round(y+dy*k);if(X<0||Y<0||X>=W||Y>=H||h[Y*W+X]>0){open=false;break;}}if(!open)continue;
  // a straight piece of coast is worth a longer road: sea in front of the whole quay, land behind it
  let bad=0;for(const a of [-3,-1.5,1.5,3])for(const d of [-2.5,2.5]){const X=clamp(Math.round(x+dx*d-dy*a),0,W-1),Y=clamp(Math.round(y+dy*d+dx*a),0,H-1);if((h[Y*W+X]>0)!==(d<0))bad++;}if(far+bad*1.6>=score)continue;score=far+bad*1.6;
  let k=-1.5;while(k<3&&sample(gr,x+dx*k,y+dy*k)>0)k+=.1;best={x:x+dx*k,y:y+dy*k,dx,dy,far};}
 return best;}

const nets=new WeakMap            ();
export function net(w    )    {const it=netSteps(w);let r=it.next();while(!r.done)r=it.next();return r.value;}
export function* netSteps(w    )                         {const had=nets.get(w.height);if(had)return had;
 const n=W*H,h=w.height                ,gr=ground(w),zones=w.zones,L=plotsOf(w),site=L.site,shores=w.provinces.map((_    ,i       )=>shoreOf(w,i,site[i]))                  ;yield;
 const river=new Uint8Array(n);for(const r of w.rivers)for(const c of r)river[c]=1;
 const cell=(p                    )=>Math.round(p.y)*W+Math.round(p.x),link=new Map                 ()/* two neighbouring cells: the ways that run between them */,lk=(a       ,b       )=>a<b?a*n+b:b*n+a;
 const road=new Uint8Array(n),near=new Uint8Array(n),town=new Uint8Array(n);for(const s of site)for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const x=Math.round(s.x)+a,y=Math.round(s.y)+b;if(x>=0&&y>=0&&x<W&&y<H)town[y*W+x]=1;}
 const jobs                                                                 =w.edges.map((e    ,id       )=>({from:cell(site[e.a]),to:cell(site[e.b]),za:e.a,zb:e.b,id,d:Math.hypot(site[e.a].x-site[e.b].x,site[e.a].y-site[e.b].y)}));
 shores.forEach((q,i)=>{if(q&&q.far>1.5){let c=cell({x:q.x-q.dx*.9,y:q.y-q.dy*.9});if(h[c]<=.012)c=cell({x:q.x-q.dx*1.8,y:q.y-q.dy*1.8});jobs.push({from:cell(site[i]),to:c,za:i,zb:i,id:w.edges.length+i,d:q.far});}});
 jobs.sort((a,b)=>a.d-b.d||a.id-b.id);
 const cost=new Float32Array(n),mark=new Int32Array(n).fill(-1),from=new Int32Array(n),D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];let turn=0;
 for(const j of jobs){if(++turn%12===0)yield;if(j.d>Math.min(W,H)*.45||j.from===j.to)continue;const tx=j.to%W,ty=j.to/W|0,fx=j.from%W,fy=j.from/W|0,m=6+j.d*.35,x0=Math.max(1,Math.min(tx,fx)-m),x1=Math.min(W-2,Math.max(tx,fx)+m),y0=Math.max(1,Math.min(ty,fy)-m),y1=Math.min(H-2,Math.max(ty,fy)+m),most=j.d*3+8;
  const heap=new Heap();mark[j.from]=j.id;cost[j.from]=0;from[j.from]=-1;heap.push([0,j.from]);let ok=false;
  while(heap.items.length){const [f,u]=heap.pop(),cu=cost[u],ux=u%W,uy=u/W|0;if(u===j.to){ok=true;break;}if(f>cu+Math.hypot(tx-ux,ty-uy)*.45+1e-4)continue;if(f>most)break;
   for(const [ax,ay,len] of D){const vx=ux+ax,vy=uy+ay;if(vx<x0||vx>x1||vy<y0||vy>y1)continue;const v=vy*W+vx;if(h[v]<=.012&&v!==j.to)continue;
    let k       ;if(road[v]&&link.has(lk(u,v)))k=.45;else{if(ax&&ay&&link.has(lk(uy*W+vx,vy*W+ux)))continue;/* never across another road without meeting it */
     k=1+Math.min(3,Math.abs(gr[v]-gr[u])*22)+(river[v]?1.8:0)+(near[v]&&!town[v]?1.9:0)+(road[v]&&road[u]?1:0);}
    if(zones[v]!==j.za&&zones[v]!==j.zb)k+=1.6;const c=cu+k*len;if(mark[v]===j.id&&cost[v]<=c)continue;mark[v]=j.id;cost[v]=c;from[v]=u;heap.push([c+Math.hypot(tx-vx,ty-vy)*.45,v]);}}
  if(!ok)continue;for(let u=j.to;from[u]>=0;u=from[u]){const k=lk(u,from[u]),l=link.get(k);if(l)l.push(j.id);else link.set(k,[j.id]);}
  for(let u=j.to;u>=0;u=from[u]){road[u]=1;const x=u%W,y=u/W|0;for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++){const X=x+a,Y=y+b;if(X>=0&&Y>=0&&X<W&&Y<H&&a*a+b*b<=10)near[Y*W+X]=1;}}}
 yield;
 // cut the tangle of cells into stretches between junctions
 const next=new Map                 ();for(const k of link.keys()){const a=Math.floor(k/n),b=k%n;(next.get(a)||next.set(a,[]).get(a) ).push(b);(next.get(b)||next.set(b,[]).get(b) ).push(a);}
 const nodes       =[],at=new Map               (),node=(c       ,t=-1)=>{let k=at.get(c);if(k===undefined){k=nodes.length;at.set(c,k);nodes.push({x:c%W,y:c/W|0,town:t});}else if(t>=0)nodes[k].town=t;return k;};
 site.forEach((s,i)=>{const c=cell(s);if(next.has(c)){const k=node(c,i);nodes[k].x=s.x;nodes[k].y=s.y;}});for(const [c,l] of next)if(l.length!==2)node(c);
 let segs          =[];const seen=new Set        ();for(const [c,k] of [...at])for(const first of next.get(c)||[]){if(seen.has(lk(c,first)))continue;const cells=[c],users=new Set        ();let a=c,b=first;for(;;){seen.add(lk(a,b));for(const u of link.get(lk(a,b)) )users.add(u);cells.push(b);if(at.has(b))break;const l=next.get(b) ,q=l[0]===a?l[1]:l[0];a=b;b=q;}
  segs.push({a:k,b:at.get(b) ,users:[...users],pts:cells.map(q=>[q%W,q/W|0])});}
 yield;
 // junctions almost on top of each other become one; two stretches between the same two junctions become one
 const long=(s        )=>{let t=0;for(let i=1;i<s.pts.length;i++)t+=Math.hypot(s.pts[i][0]-s.pts[i-1][0],s.pts[i][1]-s.pts[i-1][1]);return t;};
 for(let go=true;go;){go=false;let best=-1,bl=3.2;segs.forEach((s,i)=>{if(s.a===s.b||nodes[s.a].town>=0&&nodes[s.b].town>=0)return;const l=long(s);if(l<bl){bl=l;best=i;}});
  if(best>=0){const s=segs[best];let [k,d]=[s.a,s.b];if(nodes[d].town>=0)[k,d]=[d,k];if(nodes[k].town<0){nodes[k].x=(nodes[k].x+nodes[d].x)/2;nodes[k].y=(nodes[k].y+nodes[d].y)/2;}segs.splice(best,1);for(const q of segs){if(q.a===d)q.a=k;if(q.b===d)q.b=k;}go=true;}
  const by=new Map                ();segs=segs.filter(s=>{if(s.a===s.b)return false;const k=Math.min(s.a,s.b)+'-'+Math.max(s.a,s.b),o=by.get(k);if(!o){by.set(k,s);return true;}o.users=[...new Set([...o.users,...s.users])];if(long(s)<long(o)){o.pts=s.pts;o.a=s.a;o.b=s.b;}go=true;return false;});}
 yield;
 // pull everything taut: stretches and junctions drift to the middle of their neighbours, towns stay put, nothing leaves the land
 const arms                      =nodes.map(()=>[]);for(const s of segs){arms[s.a].push([s,true]);arms[s.b].push([s,false]);}
 const end=(q                  ,k       )=>{const p=q[0].pts;return q[1]?p[Math.min(k,p.length-1)]:p[Math.max(0,p.length-1-k)];},fix=()=>{for(const s of segs){s.pts[0]=[nodes[s.a].x,nodes[s.a].y];s.pts[s.pts.length-1]=[nodes[s.b].x,nodes[s.b].y];}},dry=(x       ,y       )=>h[Math.round(y)*W+Math.round(x)]>.012&&gr[Math.round(y)*W+Math.round(x)]>.004;fix();
 const through=arms.map((l,i)=>{if(nodes[i].town>=0||l.length<2)return null;let best    =null,bc=2;for(let a=0;a<l.length;a++)for(let b=a+1;b<l.length;b++){const p=end(l[a],4),q=end(l[b],4),u=[p[0]-nodes[i].x,p[1]-nodes[i].y],v=[q[0]-nodes[i].x,q[1]-nodes[i].y],c=(u[0]*v[0]+u[1]*v[1])/((Math.hypot(...u)||1)*(Math.hypot(...v)||1));if(c<bc){bc=c;best=[l[a],l[b]];}}return best;});
 for(let r=0;r<48;r++){if(r%6===5)yield;for(const s of segs){const p=s.pts,o=p.map(q=>q.slice());for(let i=1;i<p.length-1;i++){const x=o[i][0]*.4+(o[i-1][0]+o[i+1][0])*.3,y=o[i][1]*.4+(o[i-1][1]+o[i+1][1])*.3;if(dry(x,y))p[i]=[x,y];}}
  nodes.forEach((q,i)=>{const t=through[i];if(!t)return;const a=end(t[0],1),b=end(t[1],1),x=q.x*.5+(a[0]+b[0])*.25,y=q.y*.5+(a[1]+b[1])*.25;if(dry(x,y)){q.x=x;q.y=y;}});fix();}
 for(const s of segs){let p=s.pts;for(let r=0;r<2;r++){const o=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];o.push([.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]],[.25*a[0]+.75*b[0],.25*a[1]+.75*b[1]]);}o.push(p[p.length-1]);p=o;}s.pts=p;}
 const out    ={nodes,segs,ways:w.edges.length,shores};nets.set(w.height,out);return out;}

const K=(a       ,b       )=>a<b?a+'-'+b:b+'-'+a;
// The roads that stand today: a stretch several ways share is as good as the best of them.
export function roadsNow(s    ,N    )      {const w=s.world,g=s.sim?.game,L=new Int8Array(w.edges.length+w.provinces.length),B=new Int8Array(L.length);
 if(g){const id=new Map               (w.edges.map((e    ,i       )=>[K(e.a,e.b),i]));for(const r of roadList(s)){const i=id.get(K(r.a,r.b));if(i!==undefined){L[i]=r.level;B[i]=r.peak;}}
  w.provinces.forEach((_    ,i       )=>{const q=N.shores[i];if(q){const big=g.sector?.[i]===3;if(big||q.far<=PIER_REACH)L[w.edges.length+i]=B[w.edges.length+i]=big?4:2;}});}
 else w.edges.forEach((e    ,i       )=>{if((e.a+e.b)%4===0)L[i]=B[i]=1;});
 const ways      =[];for(const q of N.segs){let l=0,b=0;for(const u of q.users){if(L[u]>l)l=L[u];if(B[u]>b)b=B[u];}if(b)ways.push({level:l,peak:b,pts:q.pts,a:q.a,b:q.b});}return {ways,nodes:N.nodes};}

// ---- Towns --------------------------------------------------------------------------------------------------------
export const PIER_REACH=9;
                                                                                                                                                                         
                                                                                                                                                                                                                                                        
// The streets run along these two directions, the way the houses face.
export const ALONG=[Math.cos(.62),-Math.sin(.62)],DOWN=[Math.sin(.62),Math.cos(.62)];
const PATTERN=['homes','work','homes','shops','homes','park','homes','homes','work','homes','hall','homes','homes','shops','homes','work','homes','park','homes','homes']         ;
const WORK=[['xbarn','xsilo'],['xfactory','xtanks'],['xsite','xyard'],['xdepot','xstacks'],['xhospital','xclinic'],['xbank','xoffice'],['xlab','xdish']];
const hash=(a       ,b=0,c=0)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,2147483647)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
const plans=new WeakMap                               ();
export const wide=(p     )=>[p.lot*4+p.street,p.lot*2+p.street];
// A point of a block: u along it and v down it, both from 0 to 1 over its lots, on the map.
export function inBlock(p     ,b      ,u       ,v       ,out=0)         {const a=(u-.5)*(p.lot*4+out*2),c=(v-.5)*(p.lot*2+out*2);return [b.x+a*ALONG[0]+c*DOWN[0],b.y+a*ALONG[1]+c*DOWN[1]];}
export function plan(s    ,N    ,R      )     {const it=planSteps(s,N,R);let r=it.next();while(!r.done)r=it.next();return r.value;}
export function* planSteps(s    ,N    ,R      )                          {const w=s.world,g=s.sim?.game,sector         =g?.sector||[],key=R.ways.map(q=>q.peak).join('')+'|'+sector.join(''),had=plans.get(w.height);if(had&&had.key===key)return had.plan;
 const L=plotsOf(w),size=L.size,lot=size*1.02,street=size*.66,h=w.height                ,zones=w.zones,bu=lot*4+street,bv=lot*2+street,river=new Uint8Array(W*H);for(const r of w.rivers)for(const c of r)river[c]=1;
 const by=new Map                   ();for(const r of R.ways){const half=HALF[r.peak];r.pts.forEach(([x,y])=>{const c=Math.round(y)*W+Math.round(x),l=by.get(c);if(l)l.push([x,y,half]);else by.set(c,[[x,y,half]]);});}
 const out     ={size,lot,street,place:new Map(),blocks:[],things:[],ports:[]};
 for(let i=0;i<w.provinces.length;i++){if(i%12===11)yield;const O=L.site[i],plots=L.own[i],blocks        =[],things                  =[],taken=new Set        (),q=N.shores[i],big=sector[i]===3,port=q&&(big||q.far<=PIER_REACH)?{big,q}:null;out.blocks.push(blocks);out.things.push(things);out.ports.push(port);
  const xy=(U       ,V       )=>[O.x+U*ALONG[0]+V*DOWN[0],O.y+U*ALONG[1]+V*DOWN[1]];
  const land=(x       ,y       ,r       )=>{for(const [a,b] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){const X=Math.round(x+a),Y=Math.round(y+b);if(X<1||Y<1||X>=W-1||Y>=H-1)return false;const c=Y*W+X;if(h[c]<=.012||zones[c]!==i||river[c])return false;}return true;};
  const free=(x       ,y       ,r       )=>{if(!land(x,y,r+.35))return false;if(port){const d=Math.hypot(x-q .x,y-q .y);if(d<(big?3.7:1.2)*size)return false;}const X=Math.round(x),Y=Math.round(y);for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)for(const p of by.get((Y+b)*W+X+a)||[])if((p[0]-x)**2+(p[1]-y)**2<(p[2]+r)**2)return false;return true;};
  L.hubs[i].forEach((hub,hi)=>{const mine=plots.filter(p=>(p.hub||0)===hi);if(!mine.length)return;const rx=hub.x-O.x,ry=hub.y-O.y,hu=Math.round((rx*ALONG[0]+ry*ALONG[1])/bu),hv=Math.round((rx*DOWN[0]+ry*DOWN[1])/bv),reach=Math.ceil(Math.sqrt(mine.length/4))+4,near           =[];
   for(let b=-reach*2;b<reach*2;b++)for(let a=-reach;a<reach;a++){const U=(a+.5)*bu,V=(b+.5)*bv;near.push([Math.hypot(U,V)+hash(a+hu,b+hv,i)*.5*size,hu+a,hv+b]);}near.sort((a,b)=>a[0]-b[0]);
   let k=0,n=0,rest=0;for(const [,a,b] of near){if(rest>14)break;const id=a+','+b;if(taken.has(id))continue;const [x,y]=xy((a+.5)*bu,(b+.5)*bv);if(!land(x,y,.2))continue;
    /* no street hangs over the water: where a corner of the block does not stand on land, there are only houses with yards */let rough=false;{const T={x,y}       ;if([[0,0],[1,0],[0,1],[1,1],[.5,0],[.5,1]].some(([u,v])=>{const p=inBlock(out,T,u,v,street);return sample(ground(w),p[0],p[1])<=.003;}))rough=true;}
    const B      ={prov:i,at:n,x,y,use:'homes',homes:0,hub:hi,lots:0,rough,v:Math.floor(hash(a,b,i+7)*1000)},spots           =[];for(let c=0;c<2;c++)for(let d=0;d<4;d++)spots.push(inBlock(out,B,(d+.5)/4,(c+.5)/2));const good=spots.map(p=>free(p[0],p[1],size*.42)),half=(d       )=>good[d]&&good[d+1]&&good[d+4]&&good[d+5];
    if(k>=mine.length){/* the last house stands: from here on, fields */if(hi)break;rest++;if(!rough&&good.every(Boolean)&&h[Math.round(y)*W+Math.round(x)]<.22){taken.add(id);B.use='field';B.at=n++;blocks.push(B);}continue;}
    const want=hi||rough?'homes':PATTERN[n%PATTERN.length],set=(kind       ,d       )=>{const p=inBlock(out,B,(d+1)/4,.5);things.push({x:p[0],y:p[1],kind,size,at:n,prov:i});};
    if(want==='work'&&(half(0)||half(2))){const W0=WORK[sector[i]??0]||WORK[0],v=B.v%3;if(half(0))set(W0[0]+'.'+v,0);if(half(2))set(W0[half(0)?1:0]+'.'+v,2);B.use='work';}
    else if(want==='hall'&&(half(0)||half(2))){if(half(0))set('xhall.'+B.v%3,0);if(half(2))set('xschool.'+B.v%3,2);B.use='hall';}
    else if(want==='shops'&&good[0]&&good[1]&&good[2]&&good[3]){for(let d=0;d<4;d++)things.push({x:spots[d][0],y:spots[d][1],kind:(d===3&&B.v%2?'xfuel.':'xshop.')+(B.v+d*3)%5,size,at:n,prov:i});B.use='shops';}
    else if(want==='park'&&good.filter(Boolean).length>=7){B.use='park';for(const [u,v] of [[.06,.1],[.3,.06],[.55,.1],[.8,.06],[.95,.3],[.94,.88],[.7,.95],[.42,.92],[.16,.9],[.05,.55]])things.push({x:inBlock(out,B,u,v)[0],y:inBlock(out,B,u,v)[1],kind:'xtree.'+Math.floor(hash(B.v,u*100)*4),size:size*.8,at:n,prov:i});}
    else{let any=false;for(let d=0;d<8&&k<mine.length;d++)if(good[d]){out.place.set(mine[k++].id,{x:spots[d][0],y:spots[d][1],block:B,lot:d});any=true;}if(!any)continue;}
    taken.add(id);blocks.push(B);n++;}});
  if(port){const t=[-q .dy,q .dx],put=(kind       ,a       ,d       ,sz=1)=>things.push({x:q .x+t[0]*a*size+q .dx*d*size,y:q .y+t[1]*a*size+q .dy*d*size,kind,size:size*sz,at:-1,prov:i}),ang=Math.round(Math.atan2(t[1],t[0])/(Math.PI/8)+16)%16;
   const wet=(a0       ,a1       ,d       ,r       )=>{for(let a=a0;a<=a1;a+=.4)for(const e of [-r,0,r]){const x=q .x+t[0]*a*size+q .dx*(d+e)*size,y=q .y+t[1]*a*size+q .dy*(d+e)*size;if(x<1||y<1||x>W-2||y>H-2||sample(ground(w),x,y)>-.002)return false;}return true;};
   if(big){for(const a of [-1.9,0,1.9])put('xcrane.'+ang,a,.3,1);for(const [a,d] of [[-2.2,-.75],[-.8,-.8],[.8,-.75],[2.2,-.8]])put('xstack.'+ang+'.'+Math.floor(hash(i,a*10,d*10)*4),a,d,1);put('xdepot.1',-1.3,-1.9,.9);put('xdepot.2',1.3,-1.9,.9);
    if(wet(-2.3,2.3,1.75,.4))put('xship.'+ang+'.'+i%3,0,1.75,1);else if(wet(-1,1,1.5,.3))put('xboat.'+ang+'.1',0,1.5,1.2);if(wet(-4.2,-2.6,3.2,.3))put('xship.'+(ang+8)%16+'.'+(i+1)%3,-3.4,3.4,.8);}
   else{for(const [a,d] of [[-.5,1.1],[.5,1.6],[-.5,2.1]])if(wet(a-.1,a+.1,d,.3))put('xboat.'+(ang+4)%16+'.'+Math.floor(hash(i,d*10)*3),a,d,.8);put('xhut.'+i%3,.75,-.35,.7);}}
 }
 plans.set(w.height,{key,plan:out});return out;}

                                                                     
// What stands in every town today. Homes keep their own records (see cities.ts); only the spot they are drawn on is new.
export function city(s    ,N    ,R      )     {const w=s.world,p=plan(s,N,R),homes      =[],things      =[],blocks        =[],edge=new Map               (),count=new Map               ();for(const l of p.blocks)for(const b of l)b.homes=b.lots=0;
 for(const o of cityBuildings(w,s.sim?.game)){const q=p.place.get(o.id);count.set(o.prov,(count.get(o.prov)||0)+1);if(!q){homes.push({...o,loose:true});continue;}q.block.homes++;q.block.lots|=1<<q.lot;homes.push({...o,x:q.x,y:q.y});const k=o.prov+':'+q.block.hub;edge.set(k,Math.max(edge.get(k)??0,q.block.at));}
 p.blocks.forEach((l,i)=>{const last=edge.get(i+':0')??-1,n=count.get(i)||0,farm=(s.sim?.game?.sector?.[i]??0)===0;let fields=(farm?4+Math.min(10,Math.floor(n/3)):1+i%3);const built=new Set        ();
  for(const b of l){if(b.use==='homes'){if(b.homes)blocks.push(b);}else if(b.use==='field'){if(fields-->0)blocks.push(b);}else if(n>=3&&b.at<=last+1){blocks.push(b);built.add(b.at);}}
  for(const t of p.things[i])if(t.at<0?n>=2:built.has(t.at))things.push(t);});
 return {plan:p,homes,things,blocks};}
void WRAP;void clamp;
