// How each kind of road looks on the map, at the standard of the buildings: real surfaces (worn earth, gravel,
// asphalt with grain), a raised bed that casts a shadow away from the sun, kerbs, lane markings, a barrier down the
// middle of the biggest highways, and lit 3D lamp posts along highways. A road that has fallen out of use is drawn
// at the best it was built to, broken into slabs and grown over, with what traffic remains running over it.
import {mesh,box,rasterModel} from './models.ts';

type Way={level:number;peak:number;pts:number[][]};
// Small textures, made once: grain is what makes a surface read as earth, stone or tar rather than flat paint.
const tex=new Map<string,CanvasPattern|string>();
function surface(g:CanvasRenderingContext2D,name:string,base:number[],spread:number,spots:number[]|null=null):CanvasPattern|string{
 let t=tex.get(name);if(t)return t;const N=40,cv=document.createElement('canvas');cv.width=cv.height=N;const x=cv.getContext('2d')!,im=x.createImageData(N,N);let h=7;
 const rnd=()=>{h=(Math.imul(h,1103515245)+12345)>>>0;return (h>>>8)/16777216;};
 for(let i=0;i<N*N;i++){const k=1+(rnd()-.5)*spread,sp=spots&&rnd()<.07;for(let j=0;j<3;j++)im.data[i*4+j]=Math.max(0,Math.min(255,(sp?spots![j]:base[j])*k));im.data[i*4+3]=255;}
 x.putImageData(im,0,0);t=g.createPattern(cv,'repeat')||`rgb(${base})`;tex.set(name,t);return t;}

// A lamp post seen from the map's usual angle, with its shadow; one picture per size.
const lamps=new Map<string,{cv:HTMLCanvasElement;ax:number;ay:number}>();
function lamp(px:number,tilt:number){px=Math.max(4,Math.round(px));const key=px+":"+tilt;let L=lamps.get(key);if(L)return L;const m=mesh(),c=[70,72,76];
 box(m,-.04,-.04,0,.08,.08,.1,[120,118,112]);box(m,-.025,-.025,.1,.05,.05,1.1,c);box(m,-.025,-.025,1.18,.42,.05,.04,c);box(m,.3,-.06,1.1,.16,.12,.07,[60,60,62]);box(m,.32,-.045,1.09,.12,.09,.02,[255,236,170]);
 const size=Math.ceil(px*3.4),r=rasterModel(m,tilt,px,size,{outline:.45}),cv=document.createElement('canvas');cv.width=cv.height=size;cv.getContext('2d')!.putImageData(new ImageData(r.rgba as any,size,size),0,0);
 L={cv,ax:r.anchor[0],ay:r.anchor[1]};lamps.set(key,L);if(lamps.size>40)lamps.delete(lamps.keys().next().value!);return L;}

const SHOW=[9,1.4,1.2,1.1,1,.9,.8,.7]; // how far in (map pixels per unit) each kind starts to show
// How wide each kind is drawn, in road units (a road unit is roadUnit(c) pixels): trees keep off that much.
export const ROAD_WIDE=[0,1.2,2.3,2.8,3.2,4.6,7,9.2];
export const roadUnit=(c:number)=>Math.max(.45,Math.min(3.2,c/5));
const BROKEN=[6,3.5,2.5,5,9,2.5,3.5,7,4,4];

type Arm={r:any;p:number[][];k:number;ok:boolean;ang:number;len:number};
const HALF_W=[0,.6,1.15,1.4,1.6,2.35,3.4,4.5]; // half the drawn width of each kind, in road units
// Where a line of points is after `d` pixels, and the way it is heading.
function along(p:number[][],d:number){for(let i=1;i<p.length;i++){const dx=p[i][0]-p[i-1][0],dy=p[i][1]-p[i-1][1],l=Math.hypot(dx,dy);if(!l)continue;if(d<=l||i===p.length-1){const f=Math.min(1,d/l);return {x:p[i-1][0]+dx*f,y:p[i-1][1]+dy*f,ux:dx/l,uy:dy/l};}d-=l;}return {x:p[0][0],y:p[0][1],ux:1,uy:0};}
const lengthOf=(p:number[][])=>{let t=0;for(let i=1;i<p.length;i++)t+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return t;};

export function* drawRoads(g:CanvasRenderingContext2D,R:{ways:any[];nodes:{x:number;y:number;town:number}[]},P:(x:number,y:number)=>number[],c:number,tilt=35,on:(x:number,y:number,m?:number)=>boolean=()=>true):Generator<void,void,void>{
 const u=roadUnit(c),seen=R.ways.filter(r=>c>SHOW[r.peak]).map(r=>({...r,p:r.pts.map(([x,y]:number[])=>P(x,y))})).filter(r=>{let a=1e9,b=1e9,d=-1e9,e=-1e9;for(const [x,y] of r.p){a=Math.min(a,x);b=Math.min(b,y);d=Math.max(d,x);e=Math.max(e,y);}return on(d,e,1e7)&&on(a,b,1e7)&&boxOn(a,b,d,e,on);});if(!seen.length)return;yield;
 const line=(pts:number[][],off:number)=>{g.beginPath();pts.forEach(([x,y],i)=>{let sx=x,sy=y;if(off){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;sx+=-dy/L*off;sy+=dx/L*off;}i?g.lineTo(sx,sy):g.moveTo(sx,sy);});g.stroke();};
 const stroke=(p:number[][],w:number,col:any,off=0,dash:number[]|null=null,alpha=1)=>{g.globalAlpha=alpha;g.setLineDash(dash?dash.map(d=>d*u):[]);g.lineWidth=Math.max(w*u,u>.6?.5:.9);g.strokeStyle=col;line(p,off*u);g.globalAlpha=1;g.setLineDash([]);};
 const dirt=surface(g,'dirt',[172,138,94],.22,[120,96,66]),gravel=surface(g,'gravel',[168,162,148],.32,[110,104,96]),tar=surface(g,'tar',[78,79,82],.2,[96,96,98]),walk=surface(g,'walk',[188,182,170],.12,null),
  green='rgba(84,112,58,.8)';
 g.lineCap='round';g.lineJoin='round';
 // One road at a kind: `half` draws one carriageway only, off to one side (one lane kept open on a broken highway).
 const draw=(p:number[][],k:number,bad=false,side=0)=>{const a=bad?.55:1,d=bad?BROKEN:null,o=side;
  switch(k){
   case 1:stroke(p,.32,'rgba(112,88,56,.6)',o-.42,bad?BROKEN:null,a);stroke(p,.32,'rgba(112,88,56,.6)',o+.42,bad?BROKEN:null,a);break; // two ruts through the grass
   case 2:stroke(p,2.3,'rgba(96,74,46,.55)',o,d,a);stroke(p,1.9,dirt,o,d,a);stroke(p,.26,'rgba(110,84,52,.55)',o-.45,d,a);stroke(p,.26,'rgba(110,84,52,.55)',o+.45,d,a);break;
   case 3:stroke(p,2.8,'rgba(90,84,74,.6)',o,d,a);stroke(p,2.35,gravel,o,d,a);break;
   case 4:if(!bad)stroke(p,3.1,'rgba(0,0,0,.22)',o+.5,null);stroke(p,3.1,'#8c877c',o,d,a);stroke(p,2.6,tar,o,d,a);if(!bad)stroke(p,.16,'rgba(244,244,236,.9)',o,[1.4,1.6]);break;
   case 5:if(!bad)stroke(p,4.6,'rgba(0,0,0,.24)',o+.6,null);stroke(p,4.5,walk,o,d,a);stroke(p,3.7,'#6a6660',o,d,a);stroke(p,3.4,tar,o,d,a);
    if(!bad){stroke(p,.14,'#e8c84a',o-.1);stroke(p,.14,'#e8c84a',o+.1);stroke(p,.12,'rgba(244,244,236,.85)',o-1.5);stroke(p,.12,'rgba(244,244,236,.85)',o+1.5);}break;
   default:{const big=k>=7,W=big?8.4:6.2;if(!bad)stroke(p,W+.6,'rgba(0,0,0,.28)',o+.8,null);stroke(p,W+.5,'rgba(120,112,92,.9)',o,d,a);stroke(p,W,'#9a968c',o,d,a);stroke(p,W-.9,tar,o,d,a);
    if(bad)break;
    if(big){stroke(p,.6,'rgba(0,0,0,.3)',o+.25);stroke(p,.5,'#c9c5ba',o);for(const s of [-1,1]){stroke(p,.12,'rgba(244,244,236,.85)',o+s*1.45,[1.5,1.7]);stroke(p,.12,'rgba(244,244,236,.85)',o+s*2.6,[1.5,1.7]);stroke(p,.12,'#e8c84a',o+s*.45);stroke(p,.12,'rgba(244,244,236,.9)',o+s*3.6);}}
    else{stroke(p,.13,'#e8c84a',o-.12);stroke(p,.13,'#e8c84a',o+.12);for(const s of [-1,1]){stroke(p,.12,'rgba(244,244,236,.85)',o+s*1.4,[1.5,1.7]);stroke(p,.12,'rgba(244,244,236,.9)',o+s*2.6);}}}}};
 // The junctions in sight: which roads leave each, and in what direction.
 const ends=new Map<number,Arm[]>();for(const r of seen)for(const out of [true,false]){const p=out?r.p:r.p.slice().reverse(),id=out?r.a:r.b,len=lengthOf(p),q=along(p,Math.min(len*.5,5*u));let l=ends.get(id);if(!l)ends.set(id,l=[]);l.push({r,p,k:r.peak,ok:r.level===r.peak,ang:Math.atan2(q.y-p[0][1],q.x-p[0][0]),len});}
 const turnOf=(a:Arm,b:Arm)=>{let d=b.ang-a.ang;while(d<0)d+=Math.PI*2;return d;},junctions:{x:number;y:number;arms:Arm[];main:Arm[]|null;over:boolean;town:boolean;reach:number}[]=[];
 for(const [id,l] of ends){if(l.length<2)continue;const [x,y]=l[0].p[0];if(!on(x,y,40*u))continue;l.sort((a,b)=>a.ang-b.ang);const top=Math.max(...l.filter(a=>a.ok).map(a=>a.k),0);let main:Arm[]|null=null,best=2.1;for(const a of l)for(const b of l){if(a===b||!a.ok||!b.ok||Math.min(a.k,b.k)<Math.min(6,top))continue;const d=turnOf(a,b),s=Math.min(d,Math.PI*2-d);if(s>best){best=s;main=[a,b];}}
  const town=R.nodes[id]?.town>=0,big=!!main&&main.every(a=>a.k>=6),cross=l.filter(a=>!main?.includes(a)&&a.k>=2).length,short=main?Math.min(...main.map(a=>a.len)):0;
  junctions.push({x,y,arms:l,main,town,over:big&&u>1&&cross>=(town?1:2)&&short>13*u,reach:0});}
 yield;
 // Slip roads and rounded corners, under the roads they join: between each pair of roads that lie side by side at a junction.
 if(u>.55)for(const J of junctions){const n=J.arms.length;if(n<3)continue;for(let i=0;i<n;i++){const a=J.arms[i],b=J.arms[(i+1)%n],d=turnOf(a,b);if(!a.ok||!b.ok||a.k<3||b.k<3||d<.5||d>2.75)continue;const ha=HALF_W[a.k]*u,hb=HALF_W[b.k]*u,fast=Math.max(a.k,b.k)>=6,R0=Math.min((fast?8.5:2.6)*u+Math.max(ha,hb)*(d<1.2?1.7:1),a.len*.42,b.len*.42);if(R0<Math.max(ha,hb)*1.25)continue;J.reach=Math.max(J.reach,R0);
   const A=along(a.p,R0),B=along(b.p,R0),la=fast?ha-1.1*u:ha,lb=fast?hb-1.1*u:hb,sx=A.x-A.uy*la,sy=A.y+A.ux*la,ex=B.x+B.uy*lb,ey=B.y-B.ux*lb;
   // the slip road bends where the two inner edges meet
   const den=A.ux*B.uy-A.uy*B.ux,t=Math.abs(den)<.08?0:((ex-sx)*B.uy-(ey-sy)*B.ux)/den,cx=Math.abs(den)<.08?(sx+ex)/2:sx+A.ux*Math.max(-R0,Math.min(0,t)),cy=Math.abs(den)<.08?(sy+ey)/2:sy+A.uy*Math.max(-R0,Math.min(0,t));
   if(fast){for(const [w,col,dy] of [[3.1,'rgba(0,0,0,.2)',.5],[2.7,'rgba(120,112,92,.9)',0],[2.35,'#9a968c',0],[1.75,tar,0]] as [number,any,number][]){g.lineWidth=w*u;g.strokeStyle=col;g.beginPath();g.moveTo(sx,sy+dy*u);g.quadraticCurveTo(cx,cy+dy*u,ex,ey+dy*u);g.stroke();}
    if(u>1.2){g.lineWidth=.12*u;g.strokeStyle='rgba(244,244,236,.8)';g.beginPath();g.moveTo(sx,sy);g.quadraticCurveTo(cx,cy,ex,ey);g.setLineDash([1.2*u,1.4*u]);g.stroke();g.setLineDash([]);}}
   else for(const [grow,col] of [[.28,Math.max(a.k,b.k)>=5?walk:'#8c877c'],[0,Math.min(a.k,b.k)>=4?tar:gravel]] as [number,any][]){g.fillStyle=g.strokeStyle=col;g.lineWidth=grow*2*u;g.beginPath();g.moveTo(sx,sy);g.quadraticCurveTo(cx,cy,ex,ey);g.lineTo(J.x,J.y);g.closePath();g.fill();if(grow)g.stroke();}}}
 yield;
 // beds and surfaces from the smallest kind up, so a crossing is laid by the bigger road
 let turn=0;for(let k=1;k<=7;k++){g.lineCap=k>=4?'butt':'round';for(const r of seen)if(r.peak===k){if(++turn%60===0)yield;const bad=r.peak>r.level;draw(r.p,k,bad);
  if(bad&&k>=2){stroke(r.p,.35,green,-(k>=6?2:.8),[2,5,1,7],.8);stroke(r.p,.35,green,k>=6?1.6:.6,[1,6,2,4],.8);}}} // weeds in the cracks
 // what still runs over a broken road: a track across it, or one carriageway kept open on a broken highway
 for(const r of seen)if(r.peak>r.level&&r.level)draw(r.p,r.level,false,r.peak>=6&&r.level>=4?-1.5:0);
 yield;g.setLineDash([]);
 // The middle of a junction: one clean surface with no lines running through each other, and a taper where a road narrows.
 for(const J of junctions){const work=J.arms.filter(a=>a.ok&&a.k>=3);if(work.length<2)continue;const ks=work.map(a=>a.k).sort((a,b)=>b-a);
  if(work.length===2&&J.arms.length===2){if(ks[0]===ks[1]){if(ks[0]>=4){g.beginPath();g.arc(J.x,J.y,HALF_W[ks[0]]*u*.9,0,7);g.save();g.clip();const [a,b]=work;draw([...a.p.slice(0,14).reverse(),...b.p.slice(1,14)],ks[0]);g.restore();}continue;}
   if(ks[1]>=4){const s=work.find(a=>a.k===ks[1])!,L=Math.min(7*u,s.len*.4),q=along(s.p,L),o=along(s.p,.01),h0=(HALF_W[ks[0]]-.45)*u,h1=(HALF_W[ks[1]]-.3)*u;for(const [w,col] of [[.45*u,'#9a968c'],[0,tar]] as [number,any][]){g.fillStyle=col;g.beginPath();g.moveTo(o.x-o.uy*(h0+w),o.y+o.ux*(h0+w));g.lineTo(q.x-q.uy*(h1+w),q.y+q.ux*(h1+w));g.lineTo(q.x+q.uy*(h1+w),q.y-q.ux*(h1+w));g.lineTo(o.x+o.uy*(h0+w),o.y-o.ux*(h0+w));g.closePath();g.fill();}}continue;}
  const side=ks[0]>ks[1]&&!(ks[0]===6&&ks[1]===6);if(ks[0]<4)continue;const h=(HALF_W[side?ks[1]:ks[0]]-.4)*u;if(side&&ks[0]>=6&&!J.town)continue; // a small road simply ends at the side of a highway: its slip roads carry the traffic
  g.fillStyle=tar;g.beginPath();g.arc(J.x,J.y,h*1.08,0,7);g.fill();
  for(const a of work){const q=along(a.p,Math.min(h*1.7,a.len*.3)),w=(HALF_W[a.k]-.45)*u;g.fillStyle=tar;g.beginPath();g.moveTo(J.x-q.uy*w,J.y+q.ux*w);g.lineTo(q.x-q.uy*w,q.y+q.ux*w);g.lineTo(q.x+q.uy*w,q.y-q.ux*w);g.lineTo(J.x+q.uy*w,J.y-q.ux*w);g.closePath();g.fill();
   if(u>.9&&!J.over){g.strokeStyle='rgba(244,244,236,.85)';g.lineWidth=.28*u;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(q.x-q.uy*w*.9,q.y+q.ux*w*.9);g.stroke();}}}
 yield;
 // cars, a few on every working road of any size
 if(u>1.3){let h=1;for(const r of seen){if(r.level<4||r.level!==r.peak)continue;const L=lengthOf(r.p),gap=(r.level>=6?11:19)*u,lane=r.level>=7?1.5:r.level===6?1.4:r.level===5?.8:.6;for(let d=gap*.5;d<L;d+=gap){h=(Math.imul(h,1103515245)+12345)>>>0;const f=(h>>>8)/16777216;if(f<.45)continue;const side=f<.72?1:-1,q=along(r.p,d+f*gap*.4),x=q.x-q.uy*lane*u*side,y=q.y+q.ux*lane*u*side;if(!on(x,y,0))continue;const l=(f>.93?1.05:.62)*u,w=.3*u;g.save();g.translate(x,y);g.rotate(Math.atan2(q.uy,q.ux));g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-l,-w+.22*u,l*2,w*2);g.fillStyle=PAINT[Math.floor(f*997)%PAINT.length];g.fillRect(-l,-w,l*2,w*2);g.fillStyle='rgba(18,24,30,.75)';g.fillRect(l*(side>0?.1:-.45),-w*.8,l*.35,w*1.6);g.restore();}}yield;}
 // Highway over the crossing road: the deck climbs onto concrete walls, the other road passes through the gap below.
 for(const J of junctions){if(!J.over||!J.main)continue;const [a,b]=J.main,rise=3*u,span=Math.min(17*u,a.len*.8,b.len*.8),others=J.arms.filter(q=>!J.main!.includes(q)),gapHalf=Math.max(...others.map(q=>HALF_W[q.k]),1.2)*u+.8*u,N=16,pts:{x:number;y:number;d:number;f:number}[]=[];
  for(let i=-N;i<=N;i++){const d=Math.abs(i)/N*span,q=along(i<0?a.p:b.p,d),e=Math.max(0,Math.min(1,(d-gapHalf-1*u)/Math.max(1,span-gapHalf-1*u))),f=1-e*e*(3-2*e);pts.push({x:q.x,y:q.y,d:i<0?-d:d,f});}
  const deck=pts.map(q=>[q.x,q.y-rise*q.f]),off=(i:number,s:number,h:number)=>{const p0=pts[Math.max(0,i-1)],p1=pts[Math.min(pts.length-1,i+1)],dx=p1.x-p0.x,dy=p1.y-p0.y,L=Math.hypot(dx,dy)||1;return [pts[i].x-dy/L*s,pts[i].y+dx/L*s-h];};
  const mid=N,n0=off(mid,1,0)[1]>pts[mid].y?1:-1,ka=a.k,kb=b.k,wide=(i:number)=>(HALF_W[i<N?ka:kb]+.05)*u;
  // the shadow it throws, the dark way under it, and the wall on the near side
  g.fillStyle='rgba(0,0,0,.26)';g.beginPath();pts.forEach((q,i)=>{const [x,y]=off(i,n0*wide(i),0);i?g.lineTo(x+q.f*rise*.5,y+q.f*rise*.45):g.moveTo(x,y);});for(let i=pts.length-1;i>=0;i--){const [x,y]=off(i,0,0);g.lineTo(x,y);}g.closePath();g.fill();
  for(let i=0;i<pts.length-1;i++){const open=Math.abs((pts[i].d+pts[i+1].d)/2)<gapHalf,[x0,y0]=off(i,n0*wide(i),0),[x1,y1]=off(i+1,n0*wide(i+1),0),h0=pts[i].f*rise,h1=pts[i+1].f*rise;g.beginPath();g.moveTo(x0-.3,y0);g.lineTo(x1+.3,y1);g.lineTo(x1+.3,y1-h1);g.lineTo(x0-.3,y0-h0);g.closePath();g.fillStyle=open?'rgba(22,22,24,.62)':i%2?'#a39e90':'#96917f';g.fill();if(!open&&u>1){g.strokeStyle='rgba(70,66,56,.5)';g.lineWidth=.16*u;g.beginPath();g.moveTo(x0,y0);g.lineTo(x0,y0-h0);g.stroke();}}
  g.lineCap='butt';if(ka===kb)draw(deck,ka);else{draw(deck.slice(0,N+1),ka);draw(deck.slice(N),kb);}
  // parapets
  for(const s of [-1,1]){g.beginPath();pts.forEach((q,i)=>{const [x,y]=off(i,s*wide(i),rise*q.f+.25*u*q.f);i?g.lineTo(x,y):g.moveTo(x,y);});g.strokeStyle=s===n0?'#d2cdbf':'#b4afa1';g.lineWidth=.42*u;g.stroke();}}
 yield;g.lineCap='butt';g.setLineDash([]);
 // green signs over the highway before each exit
 if(u>1.15)for(const J of junctions){if(J.arms.length<3)continue;for(const a of J.arms){if(!a.ok||a.k<6)continue;const d=(J.over?19:J.reach/u+4)*u;if(d>a.len*.62)continue;sign(g,along(a.p,d),HALF_W[a.k]*u,u);}}
 // lamp posts along working highways, on the near shoulder
 if(c>2.4)for(const r of seen){if(r.level<6||r.peak!==r.level)continue;const L=lamp(u*1.8,Math.round(tilt/3)*3),half=(r.level>=7?4.4:3.3)*u,gap=16*u;let run=gap/2;
  for(let i=1;i<r.p.length;i++){const [x0,y0]=r.p[i-1],[x1,y1]=r.p[i],len=Math.hypot(x1-x0,y1-y0);if(!len)continue;
   while(run<len){const f=run/len,x=x0+(x1-x0)*f,y=y0+(y1-y0)*f,nx=-(y1-y0)/len,ny=(x1-x0)/len,s=ny>0?1:-1;g.drawImage(L.cv,x+nx*half*s-L.ax,y+ny*half*s-L.ay);run+=gap;}run-=len;}}}
const PAINT=['#b8352b','#e4e0d4','#33363b','#3f6f9e','#c9a03c','#8d9298','#4d7a50'];
function boxOn(a:number,b:number,d:number,e:number,on:(x:number,y:number,m?:number)=>boolean){const m=Math.max(d-a,e-b)/2+80;return on((a+d)/2,(b+e)/2,m);}
// A gantry across the road where it runs up or down the screen; a post on the near shoulder where it runs across it.
function sign(g:CanvasRenderingContext2D,q:{x:number;y:number;ux:number;uy:number},half:number,u:number){const h=3.1*u,board=(x:number,y:number,w:number,t:number,sk=0)=>{g.fillStyle='#e9ece4';g.beginPath();g.moveTo(x-w,y-t-sk*w);g.lineTo(x+w,y-t+sk*w);g.lineTo(x+w,y+t+sk*w);g.lineTo(x-w,y+t-sk*w);g.closePath();g.fill();const i=.14*u;g.fillStyle='#1f7a4a';g.beginPath();g.moveTo(x-w+i,y-t+i-sk*w);g.lineTo(x+w-i,y-t+i+sk*w);g.lineTo(x+w-i,y+t-i+sk*w);g.lineTo(x-w+i,y+t-i-sk*w);g.closePath();g.fill();g.strokeStyle='#eef2ea';g.lineWidth=.17*u;g.beginPath();g.moveTo(x-w*.62,y-t*.35-sk*w*.62);g.lineTo(x+w*.5,y-t*.35+sk*w*.5);g.moveTo(x-w*.62,y+t*.3-sk*w*.62);g.lineTo(x+w*.15,y+t*.3+sk*w*.15);g.stroke();};
 const nx=-q.uy,ny=q.ux,reach=half+.7*u,post=(x:number,y:number)=>{g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=.3*u;g.beginPath();g.moveTo(x,y);g.lineTo(x+1.4*u,y+.9*u);g.stroke();g.strokeStyle='#6f7377';g.beginPath();g.moveTo(x,y);g.lineTo(x,y-h);g.stroke();};
 if(Math.abs(nx)>.64){const s=nx>0?1:-1,ax=q.x-nx*reach*s,ay=q.y-ny*reach*s,bx=q.x+nx*reach*s,by=q.y+ny*reach*s,sk=(by-ay)/(bx-ax);post(ax,ay);post(bx,by);g.strokeStyle='#83878b';g.lineWidth=.32*u;g.beginPath();g.moveTo(ax,ay-h);g.lineTo(bx,by-h);g.stroke();for(const f of [.27,.73])board(ax+(bx-ax)*f,ay+(by-ay)*f-h,(bx-ax)*.19,.85*u,sk);}
 else{const s=ny>0?1:-1,x=q.x+nx*reach*s,y=q.y+ny*reach*s;post(x,y);board(x,y-h,1.7*u,.9*u);}}

// Same road records on the three cartographic maps; pattern and width encode class, not colour alone.
export function drawFlatRoads(g:CanvasRenderingContext2D,ways:Way[],P:(x:number,y:number)=>number[],c:number,style:string){
 g.save();g.lineCap='round';g.lineJoin='round';
 for(const r of ways){if(c<SHOW[r.peak])continue;const width=Math.max(.7,ROAD_WIDE[r.peak]*roadUnit(c)*.45),bad=r.level<r.peak;
  const path=()=>{g.beginPath();r.pts.forEach(([x,y],i)=>{const p=P(x,y);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]);});};
  const line=(w:number,col:string,dash:number[])=>{g.lineWidth=w;g.strokeStyle=col;g.setLineDash(dash);path();g.stroke();};
  const col=style==='digital'?(r.peak>=6?'#ffd58d':r.peak>=4?'#80dfee':'#608c93'):style==='medieval'?(r.peak>=4?'#65412b':'#9a7047'):(r.peak>=6?'#dc8a40':r.peak>=4?'#e4b46d':'#a18f76');
  if(style==='modern'&&r.peak>=4)line(width+1.8,'#625c53',bad?[7,5]:[]);
  if(style==='digital'){g.shadowColor=col;g.shadowBlur=r.peak>=4?3:0;}
  line(width,col,bad?[7,5]:r.peak<=2?[2,4]:r.peak===3?[6,3]:[]);g.shadowBlur=0;
  if(r.peak>=6)line(Math.max(.6,width*.2),style==='digital'?'#0b2033':style==='medieval'?'#eddbb3':'#fff1cb',bad?[7,5]:[]);
  if(bad&&r.level)line(Math.max(.6,ROAD_WIDE[r.level]*roadUnit(c)*.25),style==='digital'?'#abffc9':style==='medieval'?'#30291d':'#665f4e',r.level<4?[2,3]:[]);
 }
 g.restore();
}
