// How each kind of road looks on the map, at the standard of the buildings: real surfaces (worn earth, gravel,
// asphalt with grain), a raised bed that casts a shadow away from the sun, kerbs, lane markings, a barrier down the
// middle of the biggest highways, and lit 3D lamp posts along highways. A road that has fallen out of use is drawn
// at the best it was built to, broken into slabs and grown over, with what traffic remains running over it.
import {mesh,box,rasterModel} from './models.js';

                                                   
// Small textures, made once: grain is what makes a surface read as earth, stone or tar rather than flat paint.
const tex=new Map                             ();
function surface(g                         ,name       ,base         ,spread       ,spots              =null)                     {
 let t=tex.get(name);if(t)return t;const N=40,cv=document.createElement('canvas');cv.width=cv.height=N;const x=cv.getContext('2d') ,im=x.createImageData(N,N);let h=7;
 const rnd=()=>{h=(Math.imul(h,1103515245)+12345)>>>0;return (h>>>8)/16777216;};
 for(let i=0;i<N*N;i++){const k=1+(rnd()-.5)*spread,sp=spots&&rnd()<.07;for(let j=0;j<3;j++)im.data[i*4+j]=Math.max(0,Math.min(255,(sp?spots [j]:base[j])*k));im.data[i*4+3]=255;}
 x.putImageData(im,0,0);t=g.createPattern(cv,'repeat')||`rgb(${base})`;tex.set(name,t);return t;}

// A lamp post seen from the map's usual angle, with its shadow; one picture per size.
const lamps=new Map                                                   ();
function lamp(px       ,tilt       ){px=Math.max(4,Math.round(px));const key=px+":"+tilt;let L=lamps.get(key);if(L)return L;const m=mesh(),c=[70,72,76];
 box(m,-.04,-.04,0,.08,.08,.1,[120,118,112]);box(m,-.025,-.025,.1,.05,.05,1.1,c);box(m,-.025,-.025,1.18,.42,.05,.04,c);box(m,.3,-.06,1.1,.16,.12,.07,[60,60,62]);box(m,.32,-.045,1.09,.12,.09,.02,[255,236,170]);
 const size=Math.ceil(px*3.4),r=rasterModel(m,tilt,px,size,{outline:.45}),cv=document.createElement('canvas');cv.width=cv.height=size;cv.getContext('2d') .putImageData(new ImageData(r.rgba       ,size,size),0,0);
 L={cv,ax:r.anchor[0],ay:r.anchor[1]};lamps.set(key,L);if(lamps.size>40)lamps.delete(lamps.keys().next().value );return L;}

const SHOW=[9,1.4,1.2,1.1,1,.9,.8,.7]; // how far in (map pixels per unit) each kind starts to show
// How wide each kind is drawn, in road units (a road unit is roadUnit(c) pixels): trees keep off that much.
export const ROAD_WIDE=[0,1.2,2.3,2.8,3.2,4.6,7,9.2];
export const roadUnit=(c       )=>Math.max(.45,Math.min(3.2,c/5));
export const ROAD_BEND=[0,1,.9,.8,.6,.45,.3,.2];
const BROKEN=[6,3.5,2.5,5,9,2.5,3.5,7,4,4];

export function drawRoads(g                         ,ways      ,P                              ,c       ,tilt=35){
 const u=roadUnit(c),seen=ways.filter(r=>c>SHOW[r.peak]).map(r=>({...r,p:r.pts.map(([x,y])=>P(x,y))}));if(!seen.length)return;
 const line=(pts           ,off       )=>{g.beginPath();pts.forEach(([x,y],i)=>{let sx=x,sy=y;if(off){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;sx+=-dy/L*off;sy+=dx/L*off;}i?g.lineTo(sx,sy):g.moveTo(sx,sy);});g.stroke();};
 const stroke=(p           ,w       ,col    ,off=0,dash              =null,alpha=1)=>{g.globalAlpha=alpha;g.setLineDash(dash?dash.map(d=>d*u):[]);g.lineWidth=Math.max(w*u,u>.6?.5:.9);g.strokeStyle=col;line(p,off*u);g.globalAlpha=1;g.setLineDash([]);};
 const dirt=surface(g,'dirt',[172,138,94],.22,[120,96,66]),gravel=surface(g,'gravel',[168,162,148],.32,[110,104,96]),tar=surface(g,'tar',[78,79,82],.2,[96,96,98]),walk=surface(g,'walk',[188,182,170],.12,null),
  green='rgba(84,112,58,.8)';
 g.lineCap='round';g.lineJoin='round';
 // One road at a kind: `half` draws one carriageway only, off to one side (one lane kept open on a broken highway).
 const draw=(p           ,k       ,bad=false,side=0)=>{const a=bad?.55:1,d=bad?BROKEN:null,o=side;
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
 // beds and surfaces from the smallest kind up, so a crossing is laid by the bigger road
 for(let k=1;k<=7;k++)for(const r of seen)if(r.peak===k){const bad=r.peak>r.level;draw(r.p,k,bad);
  if(bad&&k>=2){stroke(r.p,.35,green,-(k>=6?2:.8),[2,5,1,7],.8);stroke(r.p,.35,green,k>=6?1.6:.6,[1,6,2,4],.8);}} // weeds in the cracks
 // what still runs over a broken road: a track across it, or one carriageway kept open on a broken highway
 for(const r of seen)if(r.peak>r.level&&r.level)draw(r.p,r.level,false,r.peak>=6&&r.level>=4?-1.5:0);
 g.lineCap='butt';g.setLineDash([]);
 // lamp posts along working highways, on the near shoulder
 if(c>2.4)for(const r of seen){if(r.level<6||r.peak!==r.level)continue;const L=lamp(u*1.8,Math.round(tilt/3)*3),half=(r.level>=7?4.4:3.3)*u,gap=16*u;let run=gap/2;
  for(let i=1;i<r.p.length;i++){const [x0,y0]=r.p[i-1],[x1,y1]=r.p[i],len=Math.hypot(x1-x0,y1-y0);if(!len)continue;
   while(run<len){const f=run/len,x=x0+(x1-x0)*f,y=y0+(y1-y0)*f,nx=-(y1-y0)/len,ny=(x1-x0)/len,s=ny>0?1:-1;g.drawImage(L.cv,x+nx*half*s-L.ax,y+ny*half*s-L.ay);run+=gap;}run-=len;}}}

// Same road records on the three cartographic maps; pattern and width encode class, not colour alone.
export function drawFlatRoads(g                         ,ways      ,P                              ,c       ,style       ){
 g.save();g.lineCap='round';g.lineJoin='round';
 for(const r of ways){if(c<SHOW[r.peak])continue;const width=Math.max(.7,ROAD_WIDE[r.peak]*roadUnit(c)*.45),bad=r.level<r.peak;
  const path=()=>{g.beginPath();r.pts.forEach(([x,y],i)=>{const p=P(x,y);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]);});};
  const line=(w       ,col       ,dash         )=>{g.lineWidth=w;g.strokeStyle=col;g.setLineDash(dash);path();g.stroke();};
  const col=style==='digital'?(r.peak>=6?'#ffd58d':r.peak>=4?'#80dfee':'#608c93'):style==='medieval'?(r.peak>=4?'#65412b':'#9a7047'):(r.peak>=6?'#dc8a40':r.peak>=4?'#e4b46d':'#a18f76');
  if(style==='modern'&&r.peak>=4)line(width+1.8,'#625c53',bad?[7,5]:[]);
  if(style==='digital'){g.shadowColor=col;g.shadowBlur=r.peak>=4?3:0;}
  line(width,col,bad?[7,5]:r.peak<=2?[2,4]:r.peak===3?[6,3]:[]);g.shadowBlur=0;
  if(r.peak>=6)line(Math.max(.6,width*.2),style==='digital'?'#0b2033':style==='medieval'?'#eddbb3':'#fff1cb',bad?[7,5]:[]);
  if(bad&&r.level)line(Math.max(.6,ROAD_WIDE[r.level]*roadUnit(c)*.25),style==='digital'?'#abffc9':style==='medieval'?'#30291d':'#665f4e',r.level<4?[2,3]:[]);
 }
 g.restore();
}
