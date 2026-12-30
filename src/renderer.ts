import {groupHosts} from './symbols.ts';import {openOf} from './desk.ts';
import {drawSiege} from './siegefx.ts';
import {faithPaint} from './faith.ts';
import {activeRoutes,shipment} from './commerce.ts';import {SECTOR_COLOURS} from './citytrade.ts';
import {drawUnitMark} from './unitmarks.ts';
import {roadList} from './roads.ts';import {drawRoads,ROAD_WIDE,roadUnit,drawFlatRoads} from './roadart.ts';import {netSteps,net,roadsNow,city,planSteps,type Roads,type City} from './layout.ts';import {drawStreets,drawPorts} from './streetart.ts';import {structure,room} from './cityart.ts';
import {playerSight,type Sight} from './sight.ts';
import {seaLanes,alongSea,isSea,seaSight} from './sea.ts';
import {LADDER,styleFor,isHigh,borderStyles,simplifyLine,sharedArcs,loopsAround,type Arc,type BorderKind} from './borders.ts';
const arcMemo=new WeakMap<any,Arc[]>();
import {W,H,setGrid,setWrap,wrapOf,WRAP,wdx,wdy,clamp,lerp,sample,palette,rgb,nationalColor,neighbors,rng} from './core.ts';
import {localShares,similarity,referencePopulation} from './world.ts';
import {root,chain,borderTier} from './politics.ts';import {realm,playerRoot,sovereign} from './game.ts';
import {siteOf} from './cities.ts';import {SEATS,placed} from './council.ts';import {deposits,COLOURS} from './goods.ts';
import {ground} from './ground.ts';
import {WAYS} from './ways.ts';import {drawHost,figuresFor,figureTime} from './troops.ts';
import {stances,STANCE_COLOUR} from './stance.ts';import {startTones,TONE_COLOUR} from './coach.ts';
import {styleOfView,ramp,tone,landTints,shoreLift,borderDepth,edgeWeight,paintFlat,drawMarks,drawGrid,drawNames} from './styles.ts';
import {regard} from './regions.ts';
import {building,settlement,trees,ruin,broadleaf,conifer,rasterModel} from './models.ts';

export const effectiveTilt=(cam:any)=>cam.tilt*clamp((cam.zoom-.5)/1.2,0,1);
export const defaultCamera=()=>({zoom:2.25,panX:0,panY:0,tilt:35,relief:.33,auto:true});
const parentDepth=(v:any)=>Math.max(1,v.depth);
export const defaultView=()=>({style:'living',woods:true,symbols:true,wrap:false,mode:'Terrain',borders:'Every province',depth:4,opacity:.7,names:true,settlements:true,infrastructure:true,reference:'p0',scope:'Settlement',factor:-1,distant:false,parent:''});

// Seeded value noise lattice (visual texture only; never touches simulation state).
const NT=(()=>{const r=rng('render/noise'),t=new Float32Array(65536);for(let i=0;i<65536;i++)t[i]=r();return t;})();
function nz(u:number,v:number){const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,s=a*a*(3-2*a),t=b*b*(3-2*b),i0=i&255,i1=(i+1)&255,j0=(j&255)<<8,j1=((j+1)&255)<<8;return (NT[i0+j0]*(1-s)+NT[i1+j0]*s)*(1-t)+(NT[i0+j1]*(1-s)+NT[i1+j1]*s)*t;}
const BASE=[[112,134,68],[58,86,46],[198,174,122],[136,122,96],[232,235,238],[142,148,120],[46,74,60],[154,150,92],[158,112,82],[36,92,46],[166,154,84],[84,106,78]];
const bcCache=new WeakMap<object,Float32Array>();
// Biome colours are blurred over land so climate zones blend into each other like paint instead of stepping.
function biomeColors(w:any){let m=bcCache.get(w.height);if(m&&m.length===W*H*3)return m;const n=W*H,hh=w.height as Float32Array;let a=new Float32Array(n*3);const land=new Uint8Array(n);for(let i=0;i<n;i++)if(hh[i]>0){const c=BASE[w.biome[i]]||BASE[0];a[i*3]=c[0];a[i*3+1]=c[1];a[i*3+2]=c[2];land[i]=1;}
 for(let pass=0;pass<2;pass++)for(const horiz of [true,false]){const na=new Float32Array(n*3),R=3;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!land[i])continue;let s0=0,s1=0,s2=0,sw=0;for(let k=-R;k<=R;k++){const xx=horiz?x+k:x,yy=horiz?y:y+k;if(xx<0||yy<0||xx>=W||yy>=H)continue;const j=yy*W+xx;if(!land[j])continue;s0+=a[j*3];s1+=a[j*3+1];s2+=a[j*3+2];sw++;}na[i*3]=s0/sw;na[i*3+1]=s1/sw;na[i*3+2]=s2/sw;}a=na;}
 bcCache.set(w.height,a);return a;}
const LAKE_DEEP=[40,98,118],LAKE_SHALLOW=[118,184,178];
const lakeCache=new WeakMap<object,Uint8Array>();
function lakeMask(w:any){let m=lakeCache.get(w.height);if(m)return m;const hh=w.height as Float32Array;m=new Uint8Array(W*H);const sea=new Uint8Array(W*H),q:number[]=[];for(let x=0;x<W;x++)for(const y of [0,H-1]){const i=y*W+x;if(hh[i]<=0&&!sea[i]){sea[i]=1;q.push(i);}}for(let y=0;y<H;y++)for(const x of [0,W-1]){const i=y*W+x;if(hh[i]<=0&&!sea[i]){sea[i]=1;q.push(i);}}
 for(let k=0;k<q.length;k++){const i=q[k],x=i%W,y=i/W|0;for(const j of [x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1])if(j>=0&&hh[j]<=0&&!sea[j]){sea[j]=1;q.push(j);}}
 for(let i=0;i<W*H;i++)if(hh[i]<=0&&!sea[i])m[i]=1;for(let k=0;k<3;k++){const o=m.slice();for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!o[i]&&hh[i]>0&&(o[i-1]||o[i+1]||o[i-W]||o[i+W]))m[i]=1;}} // the rim belongs to the lake, so its edge is never painted as sea
 lakeCache.set(w.height,m);return m;}
const DEEP=[18,38,62],SHALLOW=[70,128,142];
const SEA_CSS='#12263e';

type Paint={width:number;height:number;ox:number;oy:number;scale:number;angle:number;up:number;detail:boolean;wrap:boolean;wrapY?:boolean;data:Uint8ClampedArray;pick:Int32Array|null};
// Painter's-algorithm scan of the height field at screen resolution. Every sample uses the same projection as picking and borders.
function paintTerrain(w:any,lc:Float32Array,hmax:number,P:Paint,from=0,to=P.width){
 const {width:bw,height:bh,ox,oy,scale,angle,up,data,pick,detail,wrap,wrapY}=P,hh=ground(w),cell=3*scale,lakes=lakeMask(w);
 // Beyond the map edge the ocean simply continues (heights/colours are clamped to the edge, which the generator guarantees is water).
 const yLo=Math.max(-1500,(-oy/scale-90)/(3*angle)-1),yHi=Math.min(H+1500,((bh-oy)/scale-90+3*up*hmax)/(3*angle)+1),dy=Math.min(.5,1/(cell*angle));
 for(let sx=from;sx<Math.min(bw,to);sx++){
  const x=(sx+.5-ox)/cell,inX=x>=0&&x<=W-1.001,xs=wrap?((x%W)+W)%W:x,xc=xs<0?0:xs>W-1.001?W-1.001:xs;
  const ix=xc|0,fx=xc-ix,gx=1-fx,dx=wrap&&ix===W-1?1-W:1;let last=-2;
  for(let y=yLo;y<=yHi;y+=dy){
   const ys=wrapY?((y%H)+H)%H:y,yc=ys<0?0:ys>H-1.001?H-1.001:ys,iy=yc|0,fy=yc-iy,gy=1-fy,i0=iy*W+ix,dW=wrapY&&iy===H-1?W-W*H:W;
   const hr=shoreLift((hh[i0]*gx+hh[i0+dx]*fx)*gy+(hh[i0+dW]*gx+hh[i0+dW+dx]*fx)*fy,xc,yc,nz),hl=hr>0?hr:0;
   const row=Math.round(oy+(90+y*3*angle-hl*up*3)*scale);
   if(row<0){last=row;continue;}
   let r:number,g:number,b:number;
   if(hr<=0){
    const t=Math.exp(hr*45)*.8,wn=detail?(nz(x*2.4,y*2.4)-.5)*.1+(nz(x*9,y*9)-.5)*.05:0;
    const lk=lakes[i0]===1,D=lk?LAKE_DEEP:DEEP,Sh=lk?LAKE_SHALLOW:SHALLOW,tt=lk?Math.min(1,t*1.5+.15):t;
    r=lerp(D[0],Sh[0],tt)*(1+wn);g=lerp(D[1],Sh[1],tt)*(1+wn);b=lerp(D[2],Sh[2],tt)*(1+wn);
    if(hr>-.007){const f=(1+hr/.007)*.4;r=lerp(r,214,f);g=lerp(g,230,f);b=lerp(b,226,f);}
   }else{
    const a=i0*3,c=a+dW*3,e=dx*3;
    r=(lc[a]*gx+lc[a+e]*fx)*gy+(lc[c]*gx+lc[c+e]*fx)*fy;g=(lc[a+1]*gx+lc[a+1+e]*fx)*gy+(lc[c+1]*gx+lc[c+1+e]*fx)*fy;b=(lc[a+2]*gx+lc[a+2+e]*fx)*gy+(lc[c+2]*gx+lc[c+2+e]*fx)*fy;
    if(detail){
     const n1=nz(x*1.4,y*1.4),n2=nz(x*6.3+11,y*6.3+7),n3=nz(x*.35+3,y*.35+9),rock=Math.min(1,hl*4),m=1+(n1-.5)*.2+(n2-.5)*(.2+.2*rock),dry=(n3-.5)*.22;
     r*=m+dry*.6;g*=m+dry*.15;b*=m-dry*.25;
    }
    if(hr<.03){const f=(1-hr/.03)*.3;r=lerp(r,222,f);g=lerp(g,214,f);b=lerp(b,168,f);}
   }
   const start=last===-2?row:Math.max(0,Math.min(row,last+1)),end=row<bh?row:bh-1;
   if(start<=end){
    const pc=pick?(inX||wrap)&&(wrapY||y>=0&&y<=H-1)?(Math.round(ys)%H)*W+Math.min(W-1,Math.round(xc)):-1:0; // the real cell, in every repeat of a joined world, so fog and taps find it
    for(let yy=start;yy<=end;yy++){const k=yy*bw+sx,d=k*4;data[d]=r;data[d+1]=g;data[d+2]=b;data[d+3]=255;if(pick)pick[k]=pc;}
   }
   last=row;
  }
 }
}
const SPRITE_STEPS=[8,10,12,16,20,26,32,42,54,68];
const kind0=(o:any)=>o.kind[0]==='h'||o.kind[0]==='x',B_STEPS=[4,5,6,7,8,10,12,14,17,20,24,29,35,42,50,60,72];
const snapB=(p:number)=>B_STEPS.reduce((a,b)=>Math.abs(b-p)<Math.abs(a-p)?b:a);
const snap=(p:number)=>SPRITE_STEPS.reduce((a,b)=>Math.abs(b-p)<Math.abs(a-p)?b:a);

// A firefight, drawn for the look of it: two lines of riflemen a little apart, some kneeling, aiming across the gap and
// firing in turn. Each shot is a muzzle flash, a streak across the gap, a puff of gunsmoke that drifts off, and a kick of
// dirt where it lands; now and then a man goes down.
function drawClash(c:CanvasRenderingContext2D,x:number,y:number,u:number,t:number,seed:number){const h=(k:number)=>{const q=Math.sin(k*127.1+seed*311.7)*43758.5453;return q-Math.floor(q);};
 u*=1.5;c.save();const gap=u*.82,lw=Math.max(1.8,u*.085);
 // gunsmoke hanging over both lines and drifting away
 for(let i=0;i<10;i++){const ph=(t*.3+h(i))%1,side=i%2?1:-1,px=x+side*(gap*.75+ph*u*.35)+(h(i+3)-.5)*u*.35,py=y-u*.22-ph*u*.55,r=u*(.1+ph*.34);c.fillStyle=`rgba(228,226,216,${.4*(1-ph)})`;c.beginPath();c.ellipse(px,py,r,r*.7,0,0,7);c.fill();}
 c.shadowColor='rgba(20,8,4,.9)';c.shadowBlur=2;
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const kneel=i%2===0,fx=x+side*(gap+(kneel?0:u*.26)),fy=y+(i-1.5)*u*.22,col=side<0?'#fff1b8':'#ff8d6b';
  if(h(Math.floor(t*.45)+i*7+(side>0?3:0))<.06){c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.moveTo(fx-u*.13,fy+u*.06);c.lineTo(fx+u*.13,fy+u*.08);c.stroke();continue;} // fallen
  const cyc=(t*1.15+h(i*11+(side>0?5:0)))%1,kick=cyc<.12?(1-cyc/.12)*u*.035:0,top=fy-u*(kneel?.15:.24),sh=top+u*.09;
  c.strokeStyle=col;c.fillStyle=col;c.lineWidth=lw;
  c.beginPath();c.arc(fx+side*kick,top,u*.07,0,7);c.fill();                                      // head
  c.beginPath();c.moveTo(fx+side*kick,top+u*.05);c.lineTo(fx+side*kick,kneel?fy-u*.02:fy+u*.05);  // body
  if(kneel){c.lineTo(fx-side*u*.08,fy-u*.02);c.lineTo(fx-side*u*.08,fy+u*.06);}c.stroke();
  // the rifle, levelled at the other line
  const bx=fx+side*kick,mx=bx-side*u*.3,my=sh-u*.015;c.strokeStyle='#2b241c';c.lineWidth=lw*.9;c.beginPath();c.moveTo(bx+side*u*.03,sh+u*.01);c.lineTo(mx,my);c.stroke();
  c.strokeStyle=col;c.lineWidth=lw*.7;c.beginPath();c.moveTo(bx,sh);c.lineTo(bx-side*u*.13,sh+u*.005);c.stroke();
  if(cyc<.07){const f=1-cyc/.07;c.shadowBlur=6;c.shadowColor='rgba(255,210,120,.9)';c.fillStyle=`rgba(255,246,200,${.95*f})`;c.beginPath();c.moveTo(mx-side*u*.13,my);c.lineTo(mx,my-u*.045);c.lineTo(mx,my+u*.045);c.closePath();c.fill();
   c.fillStyle=`rgba(255,190,90,${f})`;c.beginPath();c.arc(mx,my,u*.04,0,7);c.fill();c.shadowBlur=2;c.shadowColor='rgba(20,8,4,.9)';}
  // the shot crossing the gap, and the dirt it throws up where it lands
  const tx=x-side*gap*.95,ty=y+(h(i*3+Math.floor(t*1.15))-.5)*u*.6;
  if(cyc<.1){const k=cyc/.1,px=mx+(tx-mx)*k,py=my+(ty-my)*k,dx=(tx-mx),dy=(ty-my),L=Math.hypot(dx,dy)||1;c.strokeStyle='rgba(255,236,170,.85)';c.lineWidth=1.2;c.beginPath();c.moveTo(px,py);c.lineTo(px-dx/L*u*.16,py-dy/L*u*.16);c.stroke();}
  else if(cyc<.26){const k=(cyc-.1)/.16;c.fillStyle=`rgba(118,92,62,${.6*(1-k)})`;c.beginPath();c.ellipse(tx,ty+u*.08-k*u*.08,u*(.03+k*.07),u*(.03+k*.05),0,0,7);c.fill();}
 }
 c.restore();}
export class Renderer{
 canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D;state:any;buf=document.createElement('canvas');mini=document.createElement('canvas');pick:Int32Array=new Int32Array(1);
 shiftX=0;route:any=null;selArmy:number|null=null;live=false;marching=false;hostAt=new Map<number,number[]>();fights=new Map<number,any>();ghosts:any[]=[];timing:any={};sceneTiming:any={};scale=1;ox=0;oy=0;angle=1;up=1;tilt=35;frames:number[]=[];renderMs=0;models:any={};colorWorld:any=null;colorKey='';colors=new Float32Array(W*H*3);landColors=new Float32Array(W*H*3);borderPaths:Record<string,Path2D>={};pings:{x:number;y:number;t0:number;kind:string}[]=[];markers:any[]=[];markerBoxes:{x:number;y:number;r:number;m:any}[]=[];
 rendered:any={ox:0,oy:0,scale:1,tilt:0,res:1,bw:1,bh:1,mx:0,my:0,show:null};hmaxCache=new WeakMap<object,number>();treeCache=new WeakMap<object,any>();roadCache=new WeakMap<object,any>();landCellsCache=new WeakMap<object,number>();sprites=new Map<string,any>();geo=new Map<string,any>();geoKey='';
 constructor(canvas:HTMLCanvasElement,state:any){this.canvas=canvas;this.ctx=canvas.getContext('2d')!;this.state=state;this.mini.width=340;this.mini.height=224;this.measure();if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{const a=this.vw,b=this.vh;this.measure();if(a!==this.vw||b!==this.vh)this.draw();}).observe(canvas);}
 // The size of the map on the screen, kept: asking the page for it makes the browser lay out every panel again first.
 vw=0;vh=0;measure(){this.vw=this.canvas.clientWidth;this.vh=this.canvas.clientHeight;}
 sight:Sight|null=null;fogKey='';fogCells:Uint8Array|null=null;
 // How hidden every map cell is, 0 to 255. Sea belongs to the nearest seen shore for a short way out, then to the unknown.
 *fogOf(w:any):Generator<void,void,void>{const v=this.sight=playerSight(this.state);if(!v){this.fogCells=null;this.fogKey='';seaSight(null,'');return;}const wake:number[]=this.state.sim?.game?.wake||[],key=w.settings.seed+W+v.lv.join('')+'~'+wake.length;if(key===this.fogKey&&this.fogCells)return;const n=W*H,a=new Uint8Array(n).fill(255),d=new Int16Array(n).fill(-1);
  for(const [want,val,sea] of [[1,118,13],[2,0,9]]){yield;d.fill(-1);const q:number[]=[];for(let i=0;i<n;i++){if(i%30000===29999)yield;const z=w.zones[i];if(z>=0&&v.lv[z]>=want){d[i]=0;a[i]=Math.min(a[i],val);q.push(i);}}for(let h=0;h<q.length;h++){if(h%3000===2999)yield;const i=q[h];if(d[i]>=sea)continue;for(const j of neighbors(i))if(d[j]<0&&w.zones[j]<0){d[j]=d[i]+1;a[j]=Math.min(a[j],val);q.push(j);}}}
  /* waters crossed by the player's fleets and sea trade stay charted, a few cells either side of the way */{const d2=new Int16Array(n).fill(-1),q:number[]=[];for(const c of wake)if(c>=0&&c<n&&d2[c]<0){d2[c]=0;a[c]=Math.min(a[c],118);q.push(c);}for(let h=0;h<q.length;h++){const i=q[h];if(d2[i]>=5)continue;for(const j of neighbors(i))if(d2[j]<0&&w.zones[j]<0){d2[j]=d2[i]+1;a[j]=Math.min(a[j],118);q.push(j);}}}
  yield;let s=Float32Array.from(a);for(let p=0;p<2;p++){const t=s.slice();for(let i=0;i<n;i++){if(i%3000===2999)yield;let x=s[i]*2,c=2;for(const j of neighbors(i)){x+=s[j];c++;}t[i]=x/c;}s=t;}yield;this.fogCells=Uint8Array.from(s,x=>Math.round(x));this.fogKey=key;seaSight(Uint8Array.from(this.fogCells,x=>x<200?1:0),key);}
 // Laid over the finished picture through the pick buffer, so hills in hidden land stay hidden at any tilt.
 paintFog(g:CanvasRenderingContext2D,pick:Int32Array,bw:number,bh:number){const it=this.fogSteps(g,pick,bw,bh);while(!it.next().done);}
 *fogSteps(g:CanvasRenderingContext2D,pick:Int32Array,bw:number,bh:number):Generator<void,void,void>{const f=this.fogCells,F=styleOfView(this.state.view).fog,st0=styleOfView(this.state.view).id==='digital';if(!f)return;const st=bw>800?4:1,ow=Math.ceil(bw/st),oh=Math.ceil(bh/st),im=new ImageData(ow,oh),D=im.data;
  for(let y=0;y<oh;y++){if(y%4===3)yield;for(let x=0;x<ow;x++){const k=(y*ow+x)*4,c=pick[Math.min(bh-1,y*st)*bw+Math.min(bw-1,x*st)],al=c<0?255:f[c],plain=st0,u=c<0?x*.05:(c%W)*.09,t=c<0?y*.05:(c/W|0)*.09,m=plain?0:nz(u,t)*.6+nz(u*2.7+9,t*2.7)*.4;D[k]=F[0]+m*24;D[k+1]=F[1]+m*21;D[k+2]=F[2]+m*18;D[k+3]=al;}}yield;
  const o=document.createElement('canvas');o.width=ow;o.height=oh;o.getContext('2d')!.putImageData(im,0,0);g.save();g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';if(st>1)g.filter='blur('+st*1.5+'px)';g.drawImage(o,-st*2,-st*2,ow*st+st*4,oh*st+st*4);g.restore();}
 // The outline of a set of districts, coast included, made of the very lines the borders are drawn with.
 arcs(w:any):Arc[]{let l=arcMemo.get(w.zones);if(!l){const h=ground(w);arcMemo.set(w.zones,l=sharedArcs(w.zones,W,H,(x,y)=>shoreLift(sample(h,x,y),x,y,nz),(x,y)=>sample(h,x,y)));}return l;}
 trace(path:Path2D,l:number[][]){const far=this.up>0?Math.min(16,this.hmax(this.state.world)*this.up/this.angle):0;simplifyLine(l,.3/(3*this.scale)).forEach(([x,y],i)=>{let [px,py]=this.projection(x,y);for(let d=.75;d<far;d+=.75)py=Math.min(py,this.projection(x,y+d)[1]); // a line behind a hill runs along the hill's visible edge, not across its face
  i?path.lineTo(px,py):path.moveTo(px,py);});}
 outline(w:any,inside:(z:number)=>boolean){const path=new Path2D();for(const l of loopsAround(this.arcs(w),inside)){this.trace(path,l);path.closePath();}return path;}
 outlines=new Map<string,Path2D>();
 // Your realm has a thin blue line on each side of its border and realms at war with you a red one; the district you chose is outlined.
 paintOutlines(c:CanvasRenderingContext2D,bf:number){const s=this.state,w=s.world,g=s.sim?.game,px=(n:number)=>n/this.scale,get=(key:string,f:()=>Path2D)=>{let p=this.outlines.get(key);if(!p){if(this.outlines.size>12)this.outlines.clear();this.outlines.set(key,p=f());}return p;};c.save();c.setLineDash([]);
  const sel=w.provinces.find((p:any)=>p.id===s.selected);if(sel&&(!this.sight||this.sight.lv[sel.index])){const p=get('sel'+sel.id,()=>this.outline(w,z=>z===sel.index));c.fillStyle='rgba(255,246,206,.08)';c.fill(p,'evenodd');for(const [width,al] of [[12,.08],[6,.16]] as const){c.strokeStyle=`rgba(240,214,150,${al})`;c.lineWidth=px(width);c.stroke(p);}c.strokeStyle='rgba(250,238,205,.85)';c.lineWidth=px(2);/* a quiet mark for the chosen district */c.stroke(p);this.glowPath=p;}else this.glowPath=null;
  // your realm: a thin blue line on each side of the black border; realms at war with you: the same in red
  if(g?.player&&!g.player.over){const me=playerRoot(w,g)!,mine=new Set(realm(w,me)),foes=[...new Set(openOf(g.war?.wars).filter((x:any)=>x.open&&(x.a===me||x.b===me)).map((x:any)=>x.a===me?x.b:x.a))].sort() as string[];
   const pair=(p:Path2D,col:string)=>{c.strokeStyle=col;c.lineWidth=px(5.2*Math.max(.6,bf));c.stroke(p);c.strokeStyle='rgba(16,14,12,.95)';c.lineWidth=px(2.2*Math.max(.6,bf));c.stroke(p);};
   for(const f of foes){const land=new Set(realm(w,f));if(!land.size)continue;pair(get('foe'+f+':'+w.revision+':'+land.size,()=>this.outline(w,z=>land.has(z))),'rgba(214,58,48,.9)');}
   pair(get('mine'+w.revision+':'+mine.size,()=>this.outline(w,z=>mine.has(z))),'rgba(70,140,235,.95)');}
  c.restore();}
 glowPath:Path2D|null=null;
 get cache(){return {width:W*3,height:H*3*this.angle+110};}
 projection(x:number,y:number,z?:number){const h=z??Math.max(0,sample(ground(this.state.world),x,y));return [x*3,90+y*3*this.angle-h*this.up*3];}
 screen(x:number,y:number){const [a,b]=this.projection(x,y);return [this.ox+a*this.scale,this.oy+b*this.scale];}
 // Camera → screen placement. The base scale does not depend on tilt, so zoom never jumps when tilt changes.
 view(width:number,height:number){{const c0=this.state.camera,d0=defaultCamera() as any;for(const k of ["zoom","panX","panY","tilt","relief"])if(!Number.isFinite(c0[k]))c0[k]=d0[k];}const cam=this.state.camera,base=Math.min(width/(W*3),height/(H*3*.9+110));this.scale=base*cam.zoom;const cw=W*3*this.scale,ch=(H*3*this.angle+110)*this.scale,wrap=WRAP.x,pY=H*3*this.angle*this.scale;if(wrap)cam.panX-=Math.round(cam.panX/cw)*cw;if(WRAP.y)cam.panY-=Math.round(cam.panY/pY)*pY;const ox=(width-cw)/2+cam.panX,oy=(height-ch)/2+cam.panY;
  // Keep at least a fifth of the world in view so the map can never be lost off-screen.
  const cx=wrap?ox:clamp(ox,width*.2-cw,width*.8),cy=WRAP.y?oy:clamp(oy,height*.2-ch,height*.8);cam.panX+=cx-ox;cam.panY+=cy-oy;this.ox=cx;this.oy=cy;}
 *colorGrid():Generator<void,boolean,void>{
  const {world:w,view:v}=this.state,ordersKey=v.mode==='Ministries'?placed(this.state).map(q=>q.key+q.work.at).join():'',key=JSON.stringify([ordersKey,v.style,v.woods,['Population','Contentment','Regard','Trade','Start'].includes(v.mode)?Math.floor((this.state.sim?.day||0)/30):0,v.mode==='Regard'?this.state.selected:0,v.mode==='Sides'?stances(this.state).map(x=>x[0]).join(''):0,v.mode,v.opacity,v.reference,v.scope,v.factor,v.depth,v.parent,v.mode==='Religion'?[this.state.sim?.game?.rel?.ver,(v as any).faithView,(v as any).faithSel,this.state.sim?.game?.faith]:0,['Political','Administration'].includes(v.mode)&&this.sight?this.sight.seen.map((q:any,i:number)=>this.sight!.stale[i]?q.c:0).join():0]);if(this.colorWorld===w&&this.colorKey===key)return false;this.colorKey='';/* unfinished colours must never pass for finished ones */yield;
  const colors=this.colors,dim=['Culture','Language','Ethnicity','Religion'].indexOf(v.mode),pal=palette.map(rgb),home=referencePopulation(w,v.reference,v.scope),
  political=w.provinces.map((p:any)=>{const ancestors=chain(w,p.id).reverse();let id=root(w,p.id);if(v.mode==='Provinces')return nationalColor(p.index);if(this.sight?.stale[p.index])return nationalColor(this.sight.seen[p.index]!.c);if(v.mode==='Administration'){const parent=v.parent,at=parent?ancestors.indexOf(parent):-1;id=at>=0?ancestors[at+1]||parent:ancestors[Math.min(v.depth,ancestors.length-1)];}const sovereign=root(w,p.id),color=nationalColor(w.nodes[sovereign].color);if(v.mode==='Administration'){let c=color as number[];const lv=ancestors.slice(1,-1),TINT=[[214,96,74],[84,150,196],[222,176,72],[112,170,104],[164,112,186],[70,164,158]];lv.slice(0,parentDepth(v)).forEach((u:string,k:number)=>{const q=w.nodes[u].color%6;if(k===0)c=c.map((n,j)=>n*.5+TINT[q][j]*.5);else{const d=[-24,16,-8,28,2,-34][q]/k;c=c.map((n,j)=>clamp(n+d+(j===q%3?14/k:0),0,255));}});return c;}void id;return color;});
  const bcol=styleOfView(v).flat?landTints(styleOfView(v),w,v.woods!==false):biomeColors(w),blend=(a:number[],b:number[],t:number)=>a.map((c,i)=>lerp(c,b[i],t));
  const gm=this.state.sim?.game,faithCol=v.mode==='Religion'&&gm&&gm.rel?faithPaint(this.state,(v as any).faithView||'denom',(v as any).faithSel??-1,pal):null;
  // One figure for each district, spread over the colours of the map in use: people to the land, or how content they are.
  const st=styleOfView(v),known=(k:number)=>!this.sight||this.sight.lv[k]>0&&!this.sight.stale[k];let scaleOf:((k:number)=>number[])|null=null;
  if(v.mode==='Population'){const d=w.provinces.map((p:any)=>p.population/Math.max(1,p.footprint.length)),top=d.slice().sort((a:number,b:number)=>a-b)[Math.floor(d.length*.96)]||1;scaleOf=k=>ramp(st.people,Math.sqrt(d[k]/top));}
  else if(v.mode==='Sides'){const side=stances(this.state);scaleOf=k=>STANCE_COLOUR[side[k]];}
  else if(v.mode==='Start'&&gm){const tones=startTones(this.state);scaleOf=k=>TONE_COLOUR[tones[k]];}
  else if(v.mode==='Contentment'&&gm?.stab)scaleOf=k=>ramp(st.calm,(gm.stab[k]-15)/75);
  else if(v.mode==='Trade'&&gm?.sector){const cols=SECTOR_COLOURS.map(rgb);scaleOf=k=>tone(st,cols[gm.sector[k]||0]);} /* each district in the colour of its sector of business */
  /* What the chosen place thinks of every other: green is friendly, red is hostile, no colour is indifferent. */
  let regardOf:((k:number)=>number)|null=null;if(v.mode==='Regard'&&gm){const sel=Math.max(0,w.provinces.findIndex((p:any)=>p.id===this.state.selected)),memo=new Map<number,number>();regardOf=k=>{let r=memo.get(k);if(r===undefined){r=k===sel?999:regard(this.state,sel,k).v;memo.set(k,r);}return r;};}
  // Where the ministries work: their colours on your own pale land, everything else drained of colour.
  if(v.mode==='Ministries'){const at=new Map<number,number[][]>();for(const q of placed(this.state)){const i=q.work.at>=0?q.work.at:q.at;if(!at.has(i))at.set(i,[]);at.get(i)!.push(tone(st,rgb(SEATS[q.key].color)));}const mine=new Set(gm?.player&&!gm.player.over?realm(w,playerRoot(w,gm)!):[]),pale=st.id==='digital'?[46,84,112]:[214,204,178],dull=st.id==='digital'?[14,28,44]:[122,120,112];scaleOf=k=>{const l=at.get(k);return l?[0,1,2].map(d=>l.reduce((a,c)=>a+c[d],0)/l.length):mine.has(k)?pale:dull;};}
  const area=['Political','Provinces','Administration'].includes(v.mode),deep=st.flat&&(area||v.mode==='Ministries')?borderDepth(w,area?political.map((c:any)=>c.join()):w.provinces.map((_:any,k:number)=>scaleOf!(k).join())):null,toned=st.flat?political.map((c:any)=>tone(st,c)):political,palT=pal.map(c=>tone(st,c));
  const gr=ground(w);const heavy=v.mode==='Connections'?1:4;yield;for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(!x&&y%heavy===0||heavy===1&&x%60===0)yield;const i=y*W+x,h=w.height[i];if(h<=0){colors[i*3]=DEEP[0];colors[i*3+1]=DEEP[1];colors[i*3+2]=DEEP[2];continue;}
   const z=w.zones[i];let c=[bcol[i*3],bcol[i*3+1],bcol[i*3+2]];
   if(area)c=blend(c,toned[z],st.flat?clamp(edgeWeight(st,deep![i])*(.45+v.opacity*.8)):v.opacity);
   else if(regardOf){if(z>=0&&known(z)){const r=regardOf(z);if(r===999)c=blend(c,[255,255,255],.55);else{const t=clamp(Math.abs(r)/50,0,1);if(t>.08)c=blend(c,r>0?[40,200,70]:[225,35,35],.2+.7*t);}}}
   else if(scaleOf){if(z>=0&&known(z))c=blend(c,scaleOf(z),st.flat?(v.mode==='Ministries'?(st.id==='digital'?.42:.62)*Math.min(1,.35+deep![i]*.22):.9):Math.max(v.opacity,.78));}
   else if(v.mode==='Religion'&&faithCol){const fc=faithCol[w.zones[i]];if(fc)c=blend(c,tone(st,fc.c),clamp(.35+.6*fc.a,0,.9));}
   /* Each place in the colour of its main people (tongue, culture); strong where they are most, fainter where it is mixed. */
   else if(dim>=0&&w.fields[dim]){const shares=localShares(w,x,y,dim)!;let top=0;for(let k=1;k<20;k++)if(shares[k]>shares[top])top=k;const sh=shares[top];c=blend(c,pal[top],clamp((.35+.65*clamp((sh-.3)/.4,0,1))*Math.max(.75,v.opacity),0,.92));}
   else if(v.mode==='Connections'){const shares=[0,1,2,3].map(d=>localShares(w,x,y,d)),score=similarity(shares,home.shares,v.factor).value;if(score!==null){c=blend(c,ramp(st.near,score),st.flat?.9:v.opacity);}}
   if(st.id==='medieval'||st.id==='digital'){colors[i*3]=c[0];colors[i*3+1]=c[1];colors[i*3+2]=c[2];continue;}
   // Stronger relief shading, light from the north-west.
   const dx=(sample(gr,x+1,y)-sample(gr,x-1,y))*16,dy=(sample(gr,x,y+1)-sample(gr,x,y-1))*16,shade=clamp(.9+(-dx*.55-dy*.7+.2)/Math.sqrt(1+dx*dx+dy*dy)*1.15,.5,1.22)*(st.flat?.35:1)+(st.flat?.66:0);
   colors[i*3]=c[0]*shade;colors[i*3+1]=c[1]*shade;colors[i*3+2]=c[2]*shade;}
  // Extend land colours two cells over the shore so coastlines are cut per pixel from the height contour.
  const lc=this.landColors;lc.set(colors);let dry=new Uint8Array(W*H);for(let i=0;i<W*H;i++)dry[i]=w.height[i]>0?1:0;
  for(let pass=0;pass<2;pass++){yield;const next=dry.slice();for(let i=0;i<W*H;i++){if(dry[i])continue;let r=0,g=0,b=0,n=0;for(const j of neighbors(i))if(dry[j]){r+=lc[j*3];g+=lc[j*3+1];b+=lc[j*3+2];n++;}if(n){lc[i*3]=r/n;lc[i*3+1]=g/n;lc[i*3+2]=b/n;next[i]=1;}}dry=next;}
  this.colorWorld=w;this.colorKey=key;return true;
 }
 // Nearest same-landmass neighbour for every fourth settlement; computed once per world.
 // The roads of the running game: one network, worked out once for a world, with the kind each stretch has today.
 roadNet(w:any):Roads{void w;return roadsNow(this.state,net(this.state.world));}
 hmax(w:any){let m=this.hmaxCache.get(w.height);if(m===undefined){m=0;for(const n of w.height)if(n>m)m=n;this.hmaxCache.set(w.height,m);}return m;}
 forest(w:any){let f=this.treeCache.get(w.height);if(f)return f;
  const r=rng(w.settings.seed+'/render/trees');
  const xs:number[]=[],ys:number[]=[],ks:number[]=[];
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(w.height[i]<=.012)continue;const b=w.biome[i];let n=0,conif=false;
   if(b===1)n=4+Math.floor(w.rain[i]*5);else if(b===0){if(w.rain[i]>.42&&nz(x*.3,y*.3)>.5)n=2;else if(r()<.1)n=1;}else if(b===3&&w.height[i]<.3){n=r()<.55?2:0;conif=true;}
   else if(b===6){n=3+Math.floor(w.rain[i]*3);conif=true;}else if(b===9){n=5+Math.floor(w.rain[i]*4);}else if(b===5){n=r()<.2?1:0;conif=true;}else if(b===10){n=r()<.24?1:0;}else if(b===7){n=r()<.07?1:0;}else if(b===11){n=r()<.35?1:0;}
   // woods are never one even carpet: glades open in them, wide in dry country and rare in the jungle
   if(n>2){const q=nz(x*.17+40,y*.17)*.7+nz(x*.45,y*.45+70)*.3,open=b===9?.26:.4;if(q<open)n=q<open-.09?(r()<.3?1:0):Math.ceil(n*.4);}
   for(let k=0;k<n;k++){if(r()<.1)continue;xs.push(x+r()-.5);ys.push(y+r()-.5);ks.push(conif?4:Math.floor(r()*4));}}
  const order=Array.from(xs.keys()).sort((a,b)=>ys[a]-ys[b]);f={x:Float32Array.from(order,i=>xs[i]),y:Float32Array.from(order,i=>ys[i]),k:Uint8Array.from(order,i=>ks[i]),n:order.length};this.treeCache.set(w.height,f);return f;}
 // 3D source geometry rasterised with lighting and depth testing, cropped to its bounding box and cached per tilt and pixel density.
 /* one thing that cannot be drawn is left out; it must never cost the player the whole map */
 sprite(kind:string,pixels:number):any{try{return this.makeSprite(kind,pixels);}catch(e){console.error('left out of the map: '+kind,e);const s={rgba:new Uint8ClampedArray(4),ax:0,ay:0,w:1,h:1,pixels:pixels>0?pixels:8,size:1};this.sprites.set(`${kind}:${Math.round(this.tilt/3)*3}:${s.pixels}`,s);return s;}}
 makeSprite(kind:string,pixels:number){if(!(pixels>0))pixels=8;const tq=Math.round(this.tilt/3)*3,key=`${kind}:${tq}:${pixels}`;let s=this.sprites.get(key);if(s)return s;
  const own=kind[0]==='x'?structure(kind):null,m=own?own:kind==='town'?settlement():kind[0]==='h'?building(...(kind.slice(1).split('.').map(Number) as [number,number,number,number])):kind==='ruin'?ruin():kind==='conifer'?conifer():kind==='pines'?trees():broadleaf(Number(kind.slice(1))||0),size=own?Math.max(16,Math.ceil(pixels*room(own,tq))):Math.max(24,Math.round(pixels*(kind[0]==='h'?3+.75*Number(kind.split('.')[1]):kind.startsWith('town')||kind==='ruin'||kind==='pines'?4.4:2.6))),res=rasterModel(m,tq,pixels,size);
  let x0=size,y0=size,x1=-1,y1=-1;for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(res.rgba[(y*size+x)*4+3]){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  // cut straight out of the raster: a canvas for each of a few hundred houses took longer than drawing them
  const cw=Math.max(1,x1-x0+1),ch=Math.max(1,y1-y0+1),cut=new Uint8ClampedArray(cw*ch*4);if(x1>=0)for(let y=0;y<ch;y++)cut.set(res.rgba.subarray(((y0+y)*size+x0)*4,((y0+y)*size+x0+cw)*4),y*cw*4);else x0=y0=0;
  s={rgba:cut,ax:res.anchor[0]-x0,ay:res.anchor[1]-y0,w:cw,h:ch,pixels,size};if(this.sprites.size>2400)this.sprites.clear();this.sprites.set(key,s);return s;}
 /** Everything at once, for a new world or a first picture. */
 rebuild(){this.job=null;const it=this.steps();while(!it.next().done);this.paint(performance.now());}
 // The same picture painted in small pieces. The painter keeps a view of its own, put in place only while it works, so
 // the map can be moved about on the old picture until the new one is ready.
 *steps(draft=false):Generator<void,void,void>{
  setGrid(this.state.world.grid[0],this.state.world.grid[1]);setWrap(wrapOf(this.state.world));
  if(this.colors.length!==W*H*3){this.colors=new Float32Array(W*H*3);this.landColors=new Float32Array(W*H*3);this.colorWorld=null;}
  const start=performance.now(),{world:w,camera:cam,view:v}=this.state,cv=this.canvas,width=this.vw||1024,height=this.vh||768;
  const st=styleOfView(v);this.tilt=st.flat?0:effectiveTilt(cam);this.angle=Math.max(.36,Math.cos(this.tilt*Math.PI/180));this.up=Math.sin(this.tilt*Math.PI/180)*90*cam.relief;
  yield* this.fogOf(w);yield;yield* this.colorGrid();yield;this.view(width,height);
  const mx=Math.round(width*.12),my=Math.round(height*.12),res=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(3.6e6/((width+2*mx)*(height+2*my))))*(draft?.4:1),bw=Math.round((width+2*mx)*res),bh=Math.round((height+2*my)*res),hmax=this.hmax(w);
  yield;const t0=performance.now(),image=new ImageData(bw,bh);this.pick=new Int32Array(bw*bh).fill(-1);
  const P0={width:bw,height:bh,ox:(this.ox+mx)*res,oy:(this.oy+my)*res,scale:this.scale*res,angle:this.angle,up:this.up,detail:true,wrap:WRAP.x,wrapY:WRAP.y,data:image.data,pick:this.pick};
  if(st.flat){const hs=new Float32Array(bw*bh);for(let y=0;y<bh;y+=32){paintFlat(w,st,this.landColors,P0,nz,{y0:y,y1:y+32,hs});yield;}}
  else for(let x=0;x<bw;x+=16){paintTerrain(w,this.landColors,hmax,P0,x,x+16);yield;}
  const t1=performance.now();this.buf.width=bw;this.buf.height=bh;const g=this.buf.getContext('2d',{willReadFrequently:true})!;g.putImageData(image,0,0);this.rendered={ox:this.ox,oy:this.oy,scale:this.scale,tilt:this.tilt,res,bw,bh,mx,my,show:null};yield;
  if(draft){yield* this.fogSteps(g,this.pick,bw,bh);this.present(bw,bh);this.rendered.rough=true;return;}
  g.setTransform(res,0,0,res,mx*res,my*res);yield* this.scene(g,width,height,mx,my,'below');if(st.flat)for(const k of this.copies(width,mx))drawMarks(this,g,st,width,height,mx,my,k*W);g.setTransform(1,0,0,1,0,0);const tf=performance.now();if(!st.flat){yield;const withGround=g.getImageData(0,0,bw,bh);yield;yield* this.blitForest(withGround,width,height,mx,my,res);g.putImageData(withGround,0,0);yield;}yield* this.fogSteps(g,this.pick,bw,bh);this.sceneTiming.trees=Math.round(performance.now()-tf);g.setTransform(res,0,0,res,mx*res,my*res);g.setTransform(1,0,0,1,0,0);yield;const t2=performance.now();
  {const mk=this.colorKey+this.fogKey;if(this.miniKey!==mk||this.miniOf!==w){yield* this.paintMini(w);yield;this.miniKey=mk;this.miniOf=w;}}this.timing={colorsAndSetup:Math.round(t0-start),terrain:Math.round(t1-t0),scene:Math.round(t2-t1),mini:Math.round(performance.now()-t2)};
  // Border paths in map-pixel space; drawn live so line weight and dot spacing stay constant in screen pixels.
  const paths:Record<string,Path2D>={};let turn=0;
  const gf=this.state.sim?.game,meR=gf?.player&&!gf.player.over?playerRoot(w,gf):null,today=this.state.sim?.day??0,pact=new Set<string>();for(const x of gf?.guards||[])if(x.until>today){pact.add(x.a+'|'+x.b);pact.add(x.b+'|'+x.a);}for(const x of gf?.wards||[]){pact.add(x.lord+'|'+x.ward);pact.add(x.ward+'|'+x.lord);}for(const [r,t] of Object.entries(gf?.treaties||{}))if((t as number)>today&&meR){pact.add(meR+'|'+r);pact.add(r+'|'+meR);}const pals=(a:string,b:string)=>pact.has(a+'|'+b);
  const between=new Map<string,Arc[]>();for(const r of this.arcs(w)){const k=r.a+':'+r.b,l=between.get(k);if(l)l.push(r);else between.set(k,[r]);}
  if(v.borders!=='Off')for(const e of w.edges){if(++turn%60===0)yield;
   const vs=this.sight;if(vs&&!vs.lv[e.a]&&!vs.lv[e.b])continue;
   // a remembered place keeps the border it had when last seen
   const type:BorderKind=vs&&(vs.stale[e.a]||vs.stale[e.b])&&vs.lv[e.a]&&vs.lv[e.b]?(vs.seen[e.a]!.o===vs.seen[e.b]!.o?'province':'country'):borderTier(w,e.a,e.b) as BorderKind;
   if(v.borders==='Countries'&&type!=='country')continue;
   if(v.borders==='Major divisions'&&['internal','province'].includes(type))continue;
   if(v.borders==='Selected depth'){const a=chain(w,w.provinces[e.a].id).reverse(),b=chain(w,w.provinces[e.b].id).reverse();if(a[Math.min(v.depth,a.length-1)]===b[Math.min(v.depth,b.length-1)])continue;}
   const at=type==='country'&&pals(sovereign(w,e.a),sovereign(w,e.b))?'friend':type,path=paths[at]??=new Path2D();
   for(const r of between.get(e.a+':'+e.b)||[])this.trace(path,r.points);
  }
  this.models={town:this.sprite('town',24),trees:this.sprite('pines',18),ruin:this.sprite('ruin',18)};
  yield;
  // a copy the screen can slide about quickly
  this.present(bw,bh);
  this.borderPaths=paths;this.outlines.clear();this.lines=null;this.renderMs=performance.now()-start;
 }
 present(bw:number,bh:number){const show=this.shows[this.showAt^=1];show.width=bw;show.height=bh;show.getContext('2d')!.drawImage(this.buf,0,0);this.rendered.show=show;}
 shows=[document.createElement('canvas'),document.createElement('canvas')];showAt=0;spare=document.createElement('canvas');miniKey='';miniOf:any=null;wide:any=null;wideKey='';
 job:{it:Generator<void,void,void>;view:any;w:any;main:boolean;draft?:boolean}|null=null;onready:null|(()=>void)=null;started='';
 /** Paint a sharp picture of the present view in the background. */
 refine(){if(this.heightOf!==this.state.world.height){/* another world: the old picture is of no use */this.heightOf=this.state.world.height;this.rendered={...this.rendered,show:null};this.wide=this.lines=this.marks=null;this.urgent=true;this.view(this.vw,this.vh);}
  this.started=this.viewKey();/* a rough picture has no trees or houses: it is only for when there is nothing to show yet. Otherwise the finished one stays up until the next is ready, so nothing blinks */const draft=this.urgent&&!this.rendered.show||this.lost();this.hurry=this.urgent;this.urgent=false;this.job={it:this.steps(draft),view:{...this.viewNow(),buf:this.spare},w:this.state.world,main:true,draft};this.wanted=true;}
 heightOf:any=null;
 /** The map has jumped so far that a good part of the screen has no sharp picture at all: then the bare land comes first, at once. */
 lost(){return !!this.rendered.show&&this.room(this.rendered)<-.3;}
 viewKey(){const c=this.state.camera;return [c.zoom,c.panX,c.panY,c.tilt,c.relief,this.vw,this.vh].join();}
 viewNow(){return {ox:this.ox,oy:this.oy,scale:this.scale,angle:this.angle,up:this.up,tilt:this.tilt,rendered:this.rendered,pick:this.pick,buf:this.buf,shiftX:this.shiftX};}
 work(ms:number){const j=this.job;if(!j)return;if(j.w!==this.state.world&&j.w.height!==this.state.world.height){this.job=null;return;}
  if(j.w!==this.state.world){if(j.main)this.refine();else this.job=null;return;}/* a border moved meanwhile: start again */
  const mine=this.viewNow(),end=performance.now()+ms;Object.assign(this,j.view);let done=false;try{do{if(j.it.next().done){done=true;break;}}while(performance.now()<end);}catch(e){this.job=null;Object.assign(this,mine);this.started='';this.restUntil=performance.now()+2000;/* try again shortly: one bad picture must not leave the old one up for good */throw e;}
  if(!done){j.view=this.viewNow();Object.assign(this,mine);return;}
  this.job=null;if(j.main){if(j.draft){this.lines=null;this.started='';}else this.hurry=false;this.spare=mine.buf;this.view(this.vw,this.vh);this.onready?.();if(j.draft){this.refine();this.hurry=true;}}else Object.assign(this,mine);this.wanted=true;}
 // The whole world, small and soft: what is seen at the edges while the map is moved further than the sharp picture reaches.
 *wideSteps(key:string):Generator<void,void,void>{const w=this.state.world,st=styleOfView(this.state.view),scale=1000/(W*3),bw=1000,bh=Math.ceil((H*3*this.angle+110)*scale),image=new ImageData(bw,bh),pick=new Int32Array(bw*bh).fill(-1),P0={width:bw,height:bh,ox:0,oy:0,scale,angle:this.angle,up:this.up,detail:false,wrap:WRAP.x,wrapY:WRAP.y,data:image.data,pick},tilt=this.tilt;
  if(st.flat){const hs=new Float32Array(bw*bh);for(let y=0;y<bh;y+=32){paintFlat(w,st,this.landColors,P0,nz,{y0:y,y1:y+32,hs});yield;}}else for(let x=0;x<bw;x+=8){paintTerrain(w,this.landColors,this.hmax(w),P0,x,x+8);yield;}
  const show=document.createElement('canvas');show.width=bw;show.height=bh;const g=show.getContext('2d')!;g.putImageData(image,0,0);yield* this.fogSteps(g,pick,bw,bh);this.wide={ox:0,oy:0,scale,tilt,res:1,bw,bh,mx:0,my:0,show};this.wideKey=key;}
 // ---- moving about ------------------------------------------------------------------------------------------
 restUntil=0;wanted=false;movingUntil=0;wasMoving=false;lines:any=null;linesAt=0;linesCanvas=document.createElement('canvas');
 touched=-1e9;urgent=false;hurry=false;
 get moving(){return performance.now()<this.movingUntil;}
 /** The map is being dragged or zoomed: slide the finished pictures, sharpen later. */
 move(){this.view(this.vw,this.vh);this.movingUntil=performance.now()+140;this.wanted=true;}
 /** Something on the map changed. soft: only what moves by itself (armies, pings), or the clock. */
 draw(soft=false){this.view(this.vw,this.vh);if(!soft)this.lines=null;this.wanted=true;}
 /** Once per screen refresh. */
 tick(now:number,busy=false){const moving=now<this.movingUntil;if(!this.rendered.show){if(!this.job||!this.job.main)this.refine();this.work(90);if(!this.rendered.show)return;}
  if(this.wasMoving&&!moving)this.wanted=true;this.wasMoving=moving;
  if(!this.job&&now>=this.restUntil){const off=this.room(this.rendered)<(moving?.02:.05),blur=!moving&&(this.rendered.scale!==this.scale||Math.abs(this.rendered.tilt-this.tiltNow())>.01);
   if((off||blur||!this.started/* a picture that failed is still owed */)&&this.started!==this.viewKey()&&(!moving||this.rendered.scale===this.scale))this.refine();
   else if(!moving){const k=[this.colorKey,this.fogKey,this.angle,this.up].join('~');if(this.wideKey!==k&&this.miniOf===this.state.world)this.job={it:this.wideSteps(k),view:this.viewNow(),w:this.state.world,main:false};}}
  if(this.job)this.work(moving?6:now-this.touched<250?10:this.hurry?80:this.rendered.rough||this.room(this.rendered)<0?45:busy?10:32);/* nothing else to do: get it sharp quickly */
  if(this.wanted)this.paint(now,moving);}
 tiltNow(){return styleOfView(this.state.view).flat?0:effectiveTilt(this.state.camera);}
 // How much of a picture is left beyond the edge of the screen, as a share of it; below nothing, the edge is showing.
 room(R:any){const k=this.scale/R.scale,W0=this.vw||1,H0=this.vh||1,[x,y]=this.place(R),w=R.bw/R.res*k,h=R.bh/R.res*k;return Math.min(-x/W0,-y/H0,(x+w-W0)/W0,(y+h-H0)/H0);}
 place(R:any){const k=this.scale/R.scale;let x=this.ox-(R.ox+R.mx)*k,y=this.oy-(R.oy+R.my)*k;if(R!==this.wide){if(WRAP.x){const p=W*3*this.scale;x+=Math.round((-R.mx*k-x)/p)*p;}if(WRAP.y){const p=H*3*this.angle*this.scale;y+=Math.round((-R.my*k-y)/p)*p;}}return [x,y];}
 lay(c:CanvasRenderingContext2D,R:any,dx=0,dy=0){const k=this.scale/R.scale,[x,y]=this.place(R);c.drawImage(R.show,x+dx,y+dy,R.bw/R.res*k,R.bh/R.res*k);}
 // Everything that lives on the ground and is baked into the screen-resolution buffer: fields, roads, rivers, forests, settlements.
 // Horizontal copies of the world that touch the (margined) viewport; only one unless wrap-around is on.
 // Vertical copies, for a world whose north and south edges join: drawn by moving the map's origin one world-height at a time.
 rows(height:number,my:number){if(!WRAP.y)return [0];const ch=H*3*this.angle*this.scale,a=Math.floor((-my-this.oy)/ch)-1,b=Math.floor((height+my-this.oy)/ch)+1,out:number[]=[];for(let k=a;k<=b;k++)out.push(k);return out;}
 inRows(height:number,my:number,f:()=>void){const oy=this.oy,ch=H*3*this.angle*this.scale;try{for(const r of this.rows(height,my)){this.oy=oy+r*ch;f();}}finally{this.oy=oy;}}
 copies(width:number,mx:number){if(!WRAP.x)return [0];const cw=W*3*this.scale,a=Math.floor((-mx-this.ox)/cw),b=Math.floor((width+mx-this.ox)/cw),out:number[]=[];for(let k=a;k<=b;k++)out.push(k);return out;}
 *scene(g:CanvasRenderingContext2D,width:number,height:number,mx:number,my:number,phase:'below'|'above'):Generator<void,void,void>{const oy=this.oy,ch=H*3*this.angle*this.scale;for(const r of this.rows(height,my)){this.oy=oy+r*ch;for(const k of this.copies(width,mx)){this.shiftX=k*W;yield* this.sceneOne(g,width,height,mx,my,phase);}this.shiftX=0;}this.oy=oy;}
 *sceneOne(g:CanvasRenderingContext2D,width:number,height:number,mx:number,my:number,phase:'below'|'above'):Generator<void,void,void>{
  const {world:w,view:v}=this.state,c=3*this.scale,res=this.rendered.res,P=(x:number,y:number):number[]=>{const h=Math.max(0,sample(ground(w),x,y));return [this.ox+(x+this.shiftX)*3*this.scale,this.oy+(90+y*3*this.angle-h*this.up*3)*this.scale];};
  const on=(sx:number,sy:number,m=60)=>sx>-mx-m&&sy>-my-m&&sx<width+mx+m&&sy<height+my+m;g.lineJoin='round';g.lineCap='round';
  const T:any=this.sceneTiming=phase==='below'?{}:this.sceneTiming,mark=(k:string,t:number)=>{T[k]=Math.round(performance.now()-t);};let tt=performance.now();
  if(phase==='below'){const st=styleOfView(v);
  const N=yield* netSteps(w),R=roadsNow(this.state,N);yield;if(!st.flat&&c>2.4&&v.settlements)yield* planSteps(this.state,N,R);yield;this.city=!st.flat&&c>2.4&&v.settlements?city(this.state,N,R):null;this.built=this.city?[...this.city.homes,...(c>=6?this.city.things:[])]:[];
  mark('plan',tt);yield;tt=performance.now();
  // Rivers: smoothed, widening towards the mouth.
  {const wid=clamp(this.scale*.5,.9,3.4);
   for(const river of w.rivers){let pts:number[][]=river.map((i:number)=>[i%W,(i/W|0)]);for(let r=0;r<2;r++){const out=[pts[0]];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];out.push([.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]],[.25*a[0]+.75*b[0],.25*a[1]+.75*b[1]]);}out.push(pts.at(-1)!);pts=out;}
    const sp=pts.map(([x,y])=>P(x,y));if(!sp.some(([x,y])=>on(x,y,30)))continue;
    for(const [style,mul] of (st.flat?[[st.river,.75]]:[['rgba(86,120,132,.9)',1.7],['rgba(176,204,208,.95)',1]]) as [string,number][]){for(let k=1;k<sp.length;k++){const f=k/sp.length;g.beginPath();g.moveTo(sp[k-1][0],sp[k-1][1]);g.lineTo(sp[k][0],sp[k][1]);g.lineWidth=(.5+1.9*f)*wid*mul;g.strokeStyle=style;g.stroke();}}}}
  mark('rivers',tt);yield;tt=performance.now();
  // Streets, blocks and fields of the towns; then the roads over them, with their junctions; then the quays.
  this.roadK=roadUnit(c)/c;if(this.city&&c>=5)yield* drawStreets(g,this.city,P,c,(x:number,y:number)=>on(x,y,c*this.city!.plan.size*6),v.mode==='Terrain'?1:.5,this.tilt);mark('streets',tt);yield;tt=performance.now();
  if(v.infrastructure){if(st.flat)drawFlatRoads(g,R.ways,P,c,st.id);else yield* drawRoads(g,R,P,c,this.tilt,on);}
  if(this.city&&c>=6)drawPorts(g,this.city,P,c,on);
  mark('roads',tt);}
 }
 // Forests: individual rounded trees (3D-rendered sprites) copied straight into the pixel buffer, far-to-near.
 *blitForest(image:ImageData,width:number,height:number,mx:number,my:number,res:number):Generator<void,void,void>{const oy=this.oy,ch=H*3*this.angle*this.scale;for(const r of this.rows(height,my)){this.oy=oy+r*ch;for(const k of this.copies(width,mx)){this.shiftX=k*W;yield* this.blitForestOne(image,width,height,mx,my,res);}this.shiftX=0;}this.oy=oy;}
 built:any[]=[];city:City|null=null;roadK=.2;mask=new Uint8Array(0);
 // Where no tree may stand (2) and where only some may (1), four spots to a map unit: houses and ruins, fields, roads, rivers.
 *clearings(w:any,objs:any[]):Generator<void,Uint8Array,void>{let turn=0;const Q=4,w4=W*Q,h4=H*Q,M=this.mask.length===w4*h4?this.mask.fill(0):(this.mask=new Uint8Array(w4*h4)),disc=(x:number,y:number,r:number,v:number)=>{const X=(x+.5)*Q,Y=(y+.5)*Q,q=r*Q;for(let b=Math.max(0,Math.floor(Y-q));b<=Math.min(h4-1,Y+q);b++)for(let a=Math.max(0,Math.floor(X-q));a<=Math.min(w4-1,X+q);a++)if((a-X)**2+(b-Y)**2<=q*q&&M[b*w4+a]<v)M[b*w4+a]=v;};
  // roads first (value 3, sampled finely so there are no gaps), then only the buildings that do not stand on one
  if(this.state.view.infrastructure)for(const r of this.roadNet(w).ways){if(++turn%30===0)yield;const rad=Math.max(.14,ROAD_WIDE[r.peak]*this.roadK/2+.12);for(let i=0;i<r.pts.length;i++){const [x,y]=r.pts[i];disc(x,y,rad,3);if(i){const [x0,y0]=r.pts[i-1],n=Math.max(1,Math.ceil(Math.hypot(x-x0,y-y0)/(rad*.6)));for(let k=1;k<n;k++)disc(lerp(x0,x,k/n),lerp(y0,y,k/n),rad,3);}}}
  for(let i=objs.length-1;i>=0;i--){const o=objs[i];if((o.loose||o.kind==='ruin')&&M[clamp((o.y+.5)*Q|0,0,h4-1)*w4+clamp((o.x+.5)*Q|0,0,w4-1)]===3)objs.splice(i,1);}yield;
  if(this.city&&3*this.scale>=5){const C=this.city,S=C.plan.size;for(const q of C.streets)if(!q.main)for(const [x,y] of q.pts)disc(x,y,S*.34,2);for(const k of C.parks)disc(k.x,k.y,k.r*.95,2);for(const k of C.yards)disc(k.x,k.y,k.r,2);for(const f of C.fields){const [a,b,d,e]=f.pts;for(const u of [.15,.38,.62,.85])for(const v of [.15,.5,.85])disc((a[0]*(1-u)+b[0]*u)*(1-v)+(e[0]*(1-u)+d[0]*u)*v,(a[1]*(1-u)+b[1]*u)*(1-v)+(e[1]*(1-u)+d[1]*u)*v,S*.3,2);}yield;
   for(const i of C.ports){const {q,big}=C.plan.ports[i]!;for(let a=big?-3:-.5;a<=(big?3:1);a+=.5)for(let d=big?-2.3:-.5;d<1;d+=.5)disc(q.x-q.dy*a*S+q.dx*d*S,q.y+q.dx*a*S+q.dy*d*S,S*.45,2);}yield;}
  for(const o of objs){if(o.kind[0]==='x')continue;disc(o.x,o.y,o.size*1.3,1);disc(o.x,o.y-.12*o.size,o.size*.46,2);}
  yield;for(const river of w.rivers)for(let k=1;k<river.length;k++){const a=river[k-1],b=river[k];for(let f=0;f<1;f+=.25)disc(lerp(a%W,b%W,f),lerp(a/W|0,b/W|0,f),.3,2);}
  return M;}
 *blitForestOne(image:ImageData,width:number,height:number,mx:number,my:number,res:number):Generator<void,void,void>{
  const w=this.state.world,c=3*this.scale;if(c<=2.4)return;const f=this.state.view.woods===false?{n:0,x:[],y:[],k:[]} as any:this.forest(w);const strideC=c<4?3:c<6?2:1,pix=clamp(Math.round(c*res),6,60),sprites=[0,1,2,3].map(k=>this.sprite('b'+k,pix)).concat(this.sprite('conifer',pix)),data=image.data,bw=image.width,bh=image.height;
  const yMin=((-my-this.oy)/this.scale-90-20)/(3*this.angle)-2,yMax=((height+my-this.oy)/this.scale-90+3*this.up*this.hmax(w))/(3*this.angle)+2,hh=ground(w);
  let lo=0,hi=f.n;while(lo<hi){const mid=(lo+hi)>>1;if(f.y[mid]<yMin)lo=mid+1;else hi=mid;}
  let up=lo,top=f.n;while(up<top){const mid=(up+top)>>1;if(f.y[mid]<=yMax)up=mid+1;else top=mid;}
  const tint=this.state.view.mode==='Terrain'?0:Math.min(.72,.3+this.state.view.opacity*.5);const share=Math.min(1,(width+2*mx)/(W*3*this.scale)),stride=Math.max(strideC,Math.ceil((up-lo)*share/26000));
  // Trees and buildings go down together, far to near, so a house stands among its trees: some behind it, some before it.
  const v=this.state.view,objs:any[]=[...this.built,...(v.infrastructure?w.ruins.map(([x,y]:number[])=>({x,y,kind:'ruin',size:1.3})):[])].sort((a,b)=>a.y-b.y),M=yield* this.clearings(w,objs),small=[0,1,2,3].map(k=>this.sprite('b'+k,Math.max(5,Math.round(pix*.7)))).concat(this.sprite('conifer',Math.max(5,Math.round(pix*.72)))),put=(o:any)=>this.blitObject(o,data,bw,bh,width,height,mx,my,res,hh);let oi=0,turn=0,made=this.sprites.size;yield;
  for(let i=lo;i<f.n;i+=stride){if(++turn%300===0||this.sprites.size!==made){made=this.sprites.size;yield;}const ty=f.y[i];if(ty>yMax)break;while(oi<objs.length&&objs[oi].y+objs[oi].size*.3<ty)put(objs[oi++]);const tx=f.x[i],spot=M[clamp((ty+.5)*4|0,0,H*4-1)*W*4+clamp((tx+.5)*4|0,0,W*4-1)];if(spot>=2||spot===1&&i%5<1)continue;const sx0=this.ox+(tx+this.shiftX)*3*this.scale;if(sx0<-mx-20||sx0>width+mx+20)continue;
   const ix=Math.min(W-2,tx|0),iy=Math.min(H-2,ty|0),fx=tx-ix,fy=ty-iy,i0=iy*W+ix,hr=(hh[i0]*(1-fx)+hh[i0+1]*fx)*(1-fy)+(hh[i0+W]*(1-fx)+hh[i0+W+1]*fx)*fy,h=hr>0?hr:0,sy0=this.oy+(90+ty*3*this.angle-h*this.up*3)*this.scale;
   const s=(spot||i*7%10<4?small:sprites)[f.k[i]],bx=Math.round((sx0+mx)*res-s.ax),by=Math.round((sy0+my)*res-s.ay),rgba=s.rgba;
   for(let y=0;y<s.h;y++){const yy=by+y;if(yy<0||yy>=bh)continue;for(let x=0;x<s.w;x++){const xx=bx+x;if(xx<0||xx>=bw)continue;const si=(y*s.w+x)*4,al=rgba[si+3];if(al<8)continue;const di=(yy*bw+xx)*4,q=al/255*(1-tint);data[di]=rgba[si]*q+data[di]*(1-q);data[di+1]=rgba[si+1]*q+data[di+1]*(1-q);data[di+2]=rgba[si+2]*q+data[di+2]*(1-q);}}}
  while(oi<objs.length){if(++turn%40===0||this.sprites.size!==made){made=this.sprites.size;yield;}put(objs[oi++]);}}
 // A building or ruin: soft ground shadow, then the 3D-rendered sprite, its colours a little weathered.
 blitObject(o:any,data:Uint8ClampedArray,bw:number,bh:number,width:number,height:number,mx:number,my:number,res:number,hh:any){const c=3*this.scale;
  {const sx0=this.ox+(o.x+this.shiftX)*3*this.scale;if(sx0<-mx-60||sx0>width+mx+60)return;const hr=Math.max(0,sample(hh,o.x,o.y)),sy0=this.oy+(90+o.y*3*this.angle-hr*this.up*3)*this.scale;if(sy0<-my-60||sy0>height+my+60)return;
   const want=c*res*o.size*(o.kind[0]==='h'?.9:1);if(want<(kind0(o)?4:6)){if(o.kind[0]==='x')return;const bx=Math.round((sx0+mx)*res),by=Math.round((sy0+my)*res),n=want<3.5?1:2;for(let y=by-n;y<=by;y++)for(let x=bx-n;x<=bx;x++){if(x<0||y<0||x>=bw||y>=bh)continue;const di=(y*bw+x)*4;data[di]=226;data[di+1]=196;data[di+2]=150;}return;}
   const s=this.sprite(o.kind,kind0(o)?snapB(want):clamp(Math.round(want),6,80)),cx=(sx0+mx)*res+c*res*.18*o.size,cy=(sy0+my)*res+c*res*.1*o.size,rx=c*res*.44*o.size,ry=c*res*.16*o.size;
   if(0)for(let y=Math.max(0,Math.floor(cy-ry));y<=Math.min(bh-1,Math.ceil(cy+ry));y++)for(let x=Math.max(0,Math.floor(cx-rx));x<=Math.min(bw-1,Math.ceil(cx+rx));x++){const e=((x-cx)/rx)**2+((y-cy)/ry)**2;if(e<1){const di=(y*bw+x)*4,k=1-.34*(1-e)**.7;data[di]*=k;data[di+1]*=k;data[di+2]*=k;}}
   const bx=Math.round((sx0+mx)*res-s.ax),by=Math.round((sy0+my)*res-s.ay),rgba=s.rgba;
   for(let y=0;y<s.h;y++){const yy=by+y;if(yy<0||yy>=bh)continue;for(let x=0;x<s.w;x++){const xx=bx+x;if(xx<0||xx>=bw)continue;const si=(y*s.w+x)*4,al=rgba[si+3];if(al<8)continue;const di=(yy*bw+xx)*4;const lum=(rgba[si]*.3+rgba[si+1]*.55+rgba[si+2]*.15)*.08,foot=y>s.h-3-s.h*.08?.84:1,q=al/255;data[di]=((rgba[si]*.93+lum+2)*foot)*q+data[di]*(1-q);data[di+1]=((rgba[si+1]*.93+lum+1)*foot)*q+data[di+1]*(1-q);data[di+2]=((rgba[si+2]*.93+lum)*foot)*q+data[di+2]*(1-q);}}}
 }
 *paintMini(w:any):Generator<void,void,void>{const m=this.mini,g=m.getContext('2d')!,image=new ImageData(m.width,m.height),s=Math.min(m.width/(W*3),m.height/(H*3));
  const mp=new Int32Array(m.width*m.height).fill(-1),st=styleOfView(this.state.view);for(let from=0;from<m.width;from+=40){if(st.flat)paintFlat(w,st,this.landColors,{width:m.width,height:m.height,ox:(m.width-W*3*s)/2,oy:(m.height-H*3*s)/2-90*s,scale:s,angle:1,wrap:false,data:image.data,pick:mp},nz);else paintTerrain(w,this.landColors,this.hmax(w),{width:m.width,height:m.height,ox:(m.width-W*3*s)/2,oy:(m.height-H*3*s)/2-90*s,scale:s,angle:1,up:0,detail:false,wrap:false,data:image.data,pick:mp},from,from+40);if(st.flat)break;yield;}g.putImageData(image,0,0);yield* this.fogSteps(g,mp,m.width,m.height);}
 labelGeometry(w:any,p:any){const key=w.settings.seed+w.provinces.length;if(this.geoKey!==key){this.geo.clear();this.geoKey=key;}let g=this.geo.get(p.id);if(g)return g;
  const cells=p.footprint,n=cells.length;let mx=0,my=0;for(const i of cells){mx+=i%W;my+=(i/W|0);}mx/=n;my/=n;let sxx=0,sxy=0,syy=0;for(const i of cells){const dx=i%W-mx,dy=(i/W|0)-my;sxx+=dx*dx;sxy+=dx*dy;syy+=dy*dy;}
  const th=.5*Math.atan2(2*sxy,sxx-syy),c=Math.cos(th),s=Math.sin(th);let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9,best=cells[0],bd=1e9;
  for(const i of cells){const dx=i%W-mx,dy=(i/W|0)-my,u=dx*c+dy*s,t=-dx*s+dy*c;a0=Math.min(a0,u);a1=Math.max(a1,u);b0=Math.min(b0,t);b1=Math.max(b1,t);const d=dx*dx+dy*dy;if(d<bd){bd=d;best=i;}}
  g={x:best%W,y:best/W|0,theta:th,len:Math.max(2,a1-a0),thick:Math.max(2,b1-b0)};this.geo.set(p.id,g);return g;}
 markerAt(px:number,py:number){let best:any=null,bd=1e9;for(const b of this.markerBoxes){const d=b.hw?Math.max(Math.abs(py-b.y),Math.abs(px-b.x)-b.hw+b.r):Math.hypot(px-b.x,py-b.y);if(d<=b.r+(b.hw?1:3)&&d<bd){best=b;bd=d;}}return best?best.m:null;}
 // Upright badges that hover over a province on a short stalk, so they stay legible however the map is tilted.
 // What each known district holds: a drop for fuel, an ingot for iron, a jewel for a luxury, with the amount beside it.
 drawGoods(c:CanvasRenderingContext2D,width:number,height:number,copies:number[]){const w=this.state.world,D=deposits(w),R=clamp(3.2*this.scale*2.2,5,15);c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  for(const p of w.provinces){if(this.sight&&!this.sight.lv[p.index])continue;const d=D[p.index],l:[string,number][]=[];if(d.iron)l.push(['Iron',d.iron]);if(d.fuel)l.push(['Fuel',d.fuel]);if(d.lux)l.push([d.lux,d.units]);if(!l.length)continue;const s=siteOf(w,p),[x0,y1]=this.screen(s.x,s.y),y0=y1-R*1.25;
   for(const kc of copies)l.forEach(([k,n],j)=>{const x=x0+kc*W*3*this.scale+(j-(l.length-1)/2)*R*2.3,y=y0;if(x<-20||y<-20||x>width+20||y>height+20)return;c.fillStyle='rgba(20,17,14,.9)';c.strokeStyle=COLOURS[k];c.lineWidth=1.6;c.beginPath();c.arc(x,y,R,0,7);c.fill();c.stroke();c.fillStyle=COLOURS[k];const q=R*.55;c.beginPath();
    if(k==='Fuel'){c.moveTo(x,y-q*1.2);c.bezierCurveTo(x+q*1.5,y+q*.4,x+q*.7,y+q*1.1,x,y+q*1.1);c.bezierCurveTo(x-q*.7,y+q*1.1,x-q*1.5,y+q*.4,x,y-q*1.2);}
    else if(k==='Iron'){c.moveTo(x-q*.6,y-q*.6);c.lineTo(x+q*.6,y-q*.6);c.lineTo(x+q*1.2,y+q*.7);c.lineTo(x-q*1.2,y+q*.7);c.closePath();}
    else{c.moveTo(x,y-q);c.lineTo(x+q,y-q*.1);c.lineTo(x,y+q*1.1);c.lineTo(x-q,y-q*.1);c.closePath();}c.fill();
    if(R>8){c.font=`700 ${Math.round(R*.85)}px 'Segoe UI',Roboto,Arial,sans-serif`;c.lineWidth=3;c.strokeStyle='#14110e';c.strokeText(String(n),x+R*.8,y+R*.85);c.fillStyle='#fff';c.fillText(String(n),x+R*.8,y+R*.85);}});}
  c.restore();}
 drawFreight(c:CanvasRenderingContext2D,copies:number[]){const w=this.state.world;
  if(this.state.view.freight){
   const s=this.state,pr=playerRoot(w,s.sim.game);
   c.save();c.lineCap='round';
   for(const item of activeRoutes(s)){
    if(s.view.freight!=='all'&&item.id!==s.view.freight)continue;
    const path=shipment(s,item.from,item.to,1).path;
    for(const kc of copies)for(let j=1;j<path.length;j++){
     const a=path[j-1],b=path[j];if(this.sight&&(!this.sight.lv[a]||!this.sight.lv[b]))continue;
     const pa=siteOf(w,w.provinces[a]),pb=siteOf(w,w.provinces[b]),pt=(px:number,py:number)=>{const [x,y]=this.screen(px,py);return [x+kc*W*3*this.scale,y];};
     const [x,y]=pt(pa.x,pa.y),[u,v]=pt(pa.x+wdx(pb.x-pa.x),pa.y+wdy(pb.y-pa.y)),angle=Math.atan2(v-y,u-x);
     c.save();c.translate(x,y);c.rotate(angle);const len=Math.hypot(u-x,v-y),dy=3;
     c.strokeStyle='#1b2029';c.lineWidth=5;c.beginPath();c.moveTo(0,dy);c.lineTo(len,dy);c.stroke();
     c.strokeStyle=item.to===pr?'#ffd475':'#71d6ed';c.lineWidth=2.5;c.stroke();
     if(len>20){c.fillStyle=c.strokeStyle;c.beginPath();c.moveTo(len*.6+5,dy);c.lineTo(len*.6-4,dy-4);c.lineTo(len*.6-4,dy+4);c.fill();}
     c.restore();
    }
   }
   c.restore();
  }
 }
 // The Trade view: a line for every pair of towns that trade, thicker for more coin, in the colour of what goes the main way,
 // with an arrow toward the buyer.
 drawTradeLinks(c:CanvasRenderingContext2D,copies:number[]){const s=this.state,w=s.world,g=s.sim?.game;if(s.view.mode!=='Trade'||!g?.links)return;
  c.save();c.lineCap='round';
  /* every route except food, which nearly every town sells; the chosen district shows all its own links, food too, and the rest fade */
  const sel=w.provinces.findIndex((p:any)=>p.id===s.selected),all=Object.values<any>(g.links).filter((l:any)=>(l.ab||0)+(l.ba||0)>.2); 
  for(const l of all){const v=(l.ab||0)+(l.ba||0),a=l.a,b=l.b,mine=a===sel||b===sel;if(this.sight&&(!this.sight.lv[a]||!this.sight.lv[b]))continue;
   const main=(l.ab||0)>=(l.ba||0),k=main?l.kab:l.kba,from=main?a:b,to=main?b:a,col=SECTOR_COLOURS[k>=0?k:0],food=!(k>0);if(food&&!mine)continue;const wd=1+Math.min(7,Math.sqrt(v)*.9);c.globalAlpha=sel>=0&&!mine?.3:1;
   for(const kc of copies){const pa=siteOf(w,w.provinces[from]),pb=siteOf(w,w.provinces[to]),pt=(px:number,py:number)=>{const [x,y]=this.screen(px,py);return [x+kc*W*3*this.scale,y];};
    const [x,y]=pt(pa.x,pa.y),[u,q]=pt(pa.x+wdx(pb.x-pa.x),pa.y+wdy(pb.y-pa.y)),len=Math.hypot(u-x,q-y);if(len<2)continue;
    c.strokeStyle='rgba(20,24,32,.75)';c.lineWidth=wd+2.5;c.beginPath();c.moveTo(x,y);c.lineTo(u,q);c.stroke();
    c.strokeStyle=col;c.lineWidth=wd;c.stroke();
    if(len>24){const ang=Math.atan2(q-y,u-x),mx=x+(u-x)*.6,my=y+(q-y)*.6,h=4+wd*.8;c.fillStyle=col;c.beginPath();c.moveTo(mx+Math.cos(ang)*h,my+Math.sin(ang)*h);c.lineTo(mx+Math.cos(ang+2.5)*h,my+Math.sin(ang+2.5)*h);c.lineTo(mx+Math.cos(ang-2.5)*h,my+Math.sin(ang-2.5)*h);c.fill();}}}
  c.globalAlpha=1;c.restore();}
 drawMarkers(c:CanvasRenderingContext2D,width:number,height:number,copies:number[]){const w=this.state.world,cell=3*this.scale,sizeK=Math.max(.72,Math.min(1.3,cell/7)),R=11*sizeK,lift=(24+10*this.angle)*sizeK,sparse=cell<4,boxes:any[]=[];
  // sea lanes: the crossings merchants and armies can use
  {c.save();c.strokeStyle='rgba(226,238,240,.42)';c.lineWidth=1.6;c.setLineDash([3,7]);c.lineCap='round';for(const l of seaLanes(w)){if(this.sight&&(!this.sight.lv[l.a]||!this.sight.lv[l.b]))continue;const A=w.provinces[l.a],B=w.provinces[l.b];for(const kc of copies){const o=kc*W*3*this.scale,[x0,y0]=this.screen(A.x,A.y),[x1,y1]=this.screen(A.x+wdx(B.x-A.x),A.y+wdy(B.y-A.y)),bend=Math.hypot(x1-x0,y1-y0)*.12;if(Math.max(x0,x1)+o<0||Math.min(x0,x1)+o>width||Math.max(y0,y1)<0||Math.min(y0,y1)-bend>height)continue;c.beginPath();c.moveTo(x0+o,y0);c.quadraticCurveTo((x0+x1)/2+o,(y0+y1)/2-bend,x1+o,y1);c.stroke();}}c.restore();}
  if(this.route){c.save();for(const kc of copies){let lx=NaN,ly=NaN;const pts=[this.route.from,...this.route.path].map((i:number)=>{const p=siteOf(w,w.provinces[i]);lx=isNaN(lx)?p.x:lx+wdx(p.x-lx);ly=isNaN(ly)?p.y:ly+wdy(p.y-ly);const [x0,y0]=this.screen(lx,ly);return [x0+kc*W*3*this.scale,y0];});c.strokeStyle='rgba(8,20,26,.8)';c.lineWidth=6;c.lineCap='round';c.lineJoin='round';c.beginPath();pts.forEach((q:number[],k:number)=>k?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke();c.strokeStyle='#f2c14e';c.lineWidth=3;c.setLineDash([9,6]);c.stroke();c.setLineDash([]);const e=pts[pts.length-1];c.fillStyle='#f2c14e';c.beginPath();c.arc(e[0],e[1],6,0,7);c.fill();}c.restore();}
  const ORDER=['seat','army','battle','siege','raid','decision','unrest','hunger','envoy','marshal','steward','spymaster','scholar','spy'],MIN=new Set(Object.keys(SEATS)),wide=this.state.view.mode==='Ministries',words=cell>=6.5||wide;
  const by=new Map<number,any[]>();for(const m of this.markers){if(m.kind==='army')continue;if(wide&&!MIN.has(m.kind)&&m.kind!=='seat'&&m.kind!=='spy')continue;if(sparse&&(!m.sign||MIN.has(m.kind)&&!wide)&&!['seat','army','battle'].includes(m.kind))continue;/* from far away everyday work is not drawn */if(!by.has(m.prov))by.set(m.prov,[]);by.get(m.prov)!.push(m);}
  const disc=(m:any,x:number,y:number,r:number,on:any=c)=>{const c=on;c.save();c.fillStyle='#14202a';c.strokeStyle=m.color;c.lineWidth=2;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.stroke();c.translate(x,y);c.scale(r/11,r/11);this.glyph(c,m.kind,m.color);c.restore();};
  for(const [i,all] of by)for(const kc of copies){const p=siteOf(w,w.provinces[i]),[x0,y0]=this.screen(p.x,p.y),x=x0+kc*W*3*this.scale;if(x<-40||y0<-60||x>width+40||y0>height+40)continue;
   all.sort((a:any,b:any)=>ORDER.indexOf(a.kind)-ORDER.indexOf(b.kind));
   // Things with words hang as signs above the town, one over another; the rest are symbols in a row below them.
   const signs=words?all.filter((m:any)=>m.sign):[],shown=all.filter((m:any)=>!signs.includes(m)).slice(0,6);
   const base=y0-lift,gap=R*2.15;
   c.save();c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(x,y0,R*.55,R*.22,0,0,7);c.fill();c.strokeStyle='#0b1c24';c.lineWidth=2.6;c.beginPath();c.moveTo(x,y0);c.lineTo(x,base+R*.7);c.stroke();c.strokeStyle='#d8c79a';c.lineWidth=1;c.stroke();c.restore();
   shown.forEach((m:any,k:number)=>{const bx=x+(k-(shown.length-1)/2)*gap,by2=base;
    if(m.kind==='army'){c.save();const sel=m.armyId===this.selArmy,KS=1.35,ph=R*1.7*KS,bw=R*1.45*KS,bh=R*1.05*KS,top=by2-R*1.5;c.lineJoin='round';c.strokeStyle='#0b1c24';c.lineWidth=3.4;c.beginPath();c.moveTo(bx,top);c.lineTo(bx,top+ph);c.stroke();c.strokeStyle=sel?'#fff':'#d8dde0';c.lineWidth=1.6;c.stroke();
     c.beginPath();c.moveTo(bx,top);c.lineTo(bx+bw,top);c.lineTo(bx+bw*.78,top+bh*.5);c.lineTo(bx+bw,top+bh);c.lineTo(bx,top+bh);c.closePath();c.fillStyle=m.color;c.fill();c.strokeStyle='#0b1c24';c.lineWidth=2;c.stroke();c.fillStyle='rgba(255,255,255,.28)';c.fillRect(bx+1,top+1,bw*.7,bh*.28);c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1.3;c.beginPath();c.moveTo(bx+bw*.18,top+bh*.78);c.lineTo(bx+bw*.5,top+bh*.2);c.moveTo(bx+bw*.5,top+bh*.78);c.lineTo(bx+bw*.18,top+bh*.2);c.stroke();
     c.font=`700 ${Math.round(11*sizeK)}px 'Segoe UI',Roboto,Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';const t=String(m.count),tw=c.measureText(t).width+10;c.fillStyle='rgba(8,20,26,.94)';c.strokeStyle=m.color;c.lineWidth=1.8;c.beginPath();c.roundRect(bx-tw/2+R*.3,by2+R*.75,tw,14*sizeK,6);c.fill();c.stroke();c.fillStyle='#fff';c.fillText(t,bx+R*.3,by2+R*.75+7*sizeK);c.restore();}
    else disc(m,bx,by2,R);
    boxes.push({x:bx,y:by2,r:R+(m.kind==='army'?5:0),m});});
   const h=clamp(19*sizeK,16,23),fs=clamp(12*sizeK,11,14);let y=base-(shown.length?R+(shown.some((m:any)=>m.kind==='army')?R*.7:0)+h*.5+3:0);
   for(const m of signs.slice(0,5)){const s=this.signPicture(c.getTransform().a||1,m,h,fs,disc),l=Math.round((x-s.wd/2-3)*s.k)/s.k,top=Math.round((y-h/2-3)*s.k)/s.k;c.drawImage(s.cv,l,top,s.cv.width/s.k,s.cv.height/s.k);boxes.push({x,y,r:h/2,hw:s.wd/2,m});y-=h+3;}}
  this.air=[];this.drawHosts(c,width,height,copies,sizeK,R,sparse,boxes);for(const f of this.air)f();this.air=[];this.markerBoxes=boxes;}
 // Measuring and writing words is slow, so each sign is drawn once and then used as a picture.
 signPictures=new Map<string,{cv:HTMLCanvasElement;k:number;wd:number}>();
 signPicture(k:number,m:any,h:number,fs:number,disc:(m:any,x:number,y:number,r:number,on?:any)=>void){const key=[m.sign,m.kind,m.color,h.toFixed(1),k].join('|');let s=this.signPictures.get(key);if(s)return s;if(this.signPictures.size>400)this.signPictures.clear();
  const cv=document.createElement('canvas');let c=cv.getContext('2d')!;const font=`600 ${fs}px system-ui,sans-serif`;c.font=font;const wd=c.measureText(m.sign).width+h+13;cv.width=Math.ceil((wd+6)*k);cv.height=Math.ceil((h+6)*k);c.setTransform(k,0,0,k,0,0);
  const l=3,y=3+h/2;c.save();c.font=font;c.fillStyle='rgba(20,30,38,.93)';c.strokeStyle=m.color;c.lineWidth=1.6;c.beginPath();c.roundRect(l,y-h/2,wd,h,h/2);c.fill();c.stroke();c.fillStyle='#fff';c.textAlign='left';c.textBaseline='middle';c.fillText(m.sign,l+h+5,y+.5);c.restore();disc(m,l+h/2,y,h/2+1,c);s={cv,k,wd};this.signPictures.set(key,s);return s;}
 air:(()=>void)[]=[];
 // Armies as soldiers on the ground beside their town, or walking the road to the next one. A few figures stand for the
 // host, drawn in its people's way of war, with the true number under them. Positions ease, so a march is a walk.
 drawHosts(c:CanvasRenderingContext2D,width:number,height:number,copies:number[],sizeK:number,R:number,sparse:boolean,boxes:any[]){const w=this.state.world,now=performance.now()/1000,per=new Map<number,number>(),u=clamp(28*sizeK,22,36)*(sparse?.7:1),k3=3*this.scale,seen=new Set<number>();let moving=false;
  const clash=new Map<number,{x:number;y:number;n:number;seed:number}>();const all0=this.markers.filter((m:any)=>m.kind==='army'),hosts=(sparse?groupHosts(all0,(m:any)=>{const p=siteOf(w,w.provinces[m.prov]);return this.screen(p.x,p.y) as [number,number];},46,this.selArmy):all0).sort((a:any,b:any)=>(a.to!==undefined?1:0)-(b.to!==undefined?1:0));
  for(const m of hosts){const k=m.to===undefined?(per.get(m.prov)||0):0;if(m.to===undefined)per.set(m.prov,k+1);seen.add(m.armyId);
   const A=siteOf(w,w.provinces[m.prov]);let wx=A.x,wy=A.y,dir=m.dir??1;if(m.fighting&&m.to===undefined)dir=k%2?-1:1; // in a battle the hosts stand facing each other
   if(m.to!==undefined){const B=siteOf(w,w.provinces[m.to]),bx=wdx(B.x-A.x),by=wdy(B.y-A.y);wx=A.x+bx*m.prog;wy=A.y+by*m.prog;dir=bx>=0?1:-1; // across a joined edge, the short way
    // by sea, the ship follows the water around the land instead of a straight line over it
    if(isSea(w,m.prov,m.to)){const v=alongSea(w,m.prov,m.to,A,B,m.prog);if(v){wx=v.x;wy=v.y;dir=v.dir;}}}
   wx+=(R*1.2+k*u*2.6)/k3;wy+=u*1.1/k3;
   let at=this.hostAt.get(m.armyId);if(!at||Math.hypot(at[0]-wx,at[1]-wy)>25){at=[wx,wy,dir];this.hostAt.set(m.armyId,at);}
   else{at[0]+=(wx-at[0])*.18;at[1]+=(wy-at[1])*.18;at[2]=dir;}
   const afloat=!!m.sea||m.to!==undefined&&sample(ground(w),at[0],at[1])<=0;
   const going=m.to!==undefined&&this.live||Math.hypot(at[0]-wx,at[1]-wy)>.02;if(going)moving=true;
   const [sx,sy]=this.screen(at[0],at[1]),L=WAYS[m.way]?.look||WAYS[0].look,n=figuresFor(m.str||0);if(m.fighting){const q=clash.get(m.prov)||{x:0,y:0,n:0,seed:m.prov};q.x+=sx;q.y+=sy;q.n++;clash.set(m.prov,q);moving=true;}
   // a battle is remembered from its start: the figures it began with, and as many of them lying dead as the host has really lost
   let nn=n,dead=0;if(m.fighting&&!afloat){let f=this.fights.get(m.armyId);if(!f){f={str0:m.str||1,n0:n};this.fights.set(m.armyId,f);}f.str0=Math.max(f.str0,m.str||0);f.n0=Math.max(f.n0,n);nn=f.n0;dead=Math.max(0,Math.min(nn-1,Math.round(nn*(1-(m.str||0)/f.str0))));Object.assign(f,{L,color:m.color,x:at[0],y:at[1],dir});}else this.fights.delete(m.armyId);
   if(sparse&&nn>3){dead=Math.round(dead*3/nn);nn=3;}
   const siege=!!m.siege&&!afloat&&!m.fighting;if(siege)moving=true;const [tsx,tsy]=siege?this.screen(A.x,A.y):[0,0],phi=k%2?Math.PI:0,rr=u*(2.8+Math.floor(k/2)*1.3);
   for(const kc of copies){const tx=tsx+kc*W*3*this.scale,x=siege?tx+Math.cos(phi)*rr*1.9:sx+kc*W*3*this.scale,y=siege?tsy+u*.2:sy;if(x<-80||y<-60||x>width+80||y>height+60)continue;
    if(siege)drawSiege(c,tx,tsy,phi,rr,u,now,m.armyId,!!m.motor,m.color,this.tilt,this.air);
    if(m.armyId===this.selArmy){c.save();c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.ellipse(x,y+2,u*1.3,u*.45,0,0,7);c.stroke();c.restore();}
    if(styleOfView(this.state.view).flat){const half=drawUnitMark(c,x,y,u,m.way,{style:styleOfView(this.state.view).id,color:m.color,count:Number(m.str??m.count)||0,moving:going,dir,t:now,afloat,selected:m.armyId===this.selArmy});boxes.push({x,y:y-u*.35,r:u*1.05,hw:half+u*.4,m});continue;}
    const half=drawHost(c,x,y,u,L,m.color,{n:m.fighting&&!afloat?nn:sparse?Math.min(3,n):n,moving:going&&!m.fighting,t:now,dir:siege?(tsx<sx?-1:1):m.fighting?dir:at[2],motor:m.motor,sea:afloat,seed:m.armyId,tilt:this.tilt,fight:(!!m.fighting||siege)&&!afloat,dead,ring:siege&&!styleOfView(this.state.view).flat?{x:tx,y:tsy,r:rr,phi}:undefined});
    c.save();c.font=`700 ${Math.round(11*sizeK)}px 'Segoe UI',Roboto,Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';const t=typeof m.count==='number'?m.count.toLocaleString():String(m.count),tw=c.measureText(t).width+10,ty=y+u*.38;c.fillStyle='rgba(8,20,26,.94)';c.strokeStyle=m.color;c.lineWidth=1.8;c.beginPath();c.roundRect(x-tw/2,ty,tw,14*sizeK,6);c.fill();c.stroke();c.fillStyle='#fff';c.fillText(t,x,ty+7*sizeK);c.restore();
    boxes.push({x,y:y-u*.4,r:u*.75,hw:Math.max(half,tw/2),m});}}
  void drawClash; // the soldiers themselves now do the fighting (troops.ts)
  // a host destroyed in battle does not vanish: its last men fall one after another where they stood, then the field clears
  for(const [id,f] of this.fights)if(!seen.has(id)){this.ghosts.push({...f,id,t0:now});this.fights.delete(id);}
  this.ghosts=this.ghosts.filter((g:any)=>now-g.t0<g.n0*.45+4);
  for(const g of this.ghosts){const since=now-g.t0,[sx,sy]=this.screen(g.x,g.y),n0=sparse?Math.min(3,g.n0):g.n0;moving=true;
   for(const kc of copies){const x=sx+kc*W*3*this.scale;if(x<-80||sy<-60||x>width+80||sy>height+60)continue;c.save();c.globalAlpha=Math.max(0,Math.min(1,g.n0*.45+4-since));drawHost(c,x,sy,u,g.L,g.color,{n:n0,moving:false,t:now,dir:g.dir,seed:g.id,tilt:this.tilt,fight:true,dead:n0,since});c.restore();}}
  for(const id of [...this.hostAt.keys()])if(!seen.has(id))this.hostAt.delete(id);this.marching=moving;}
 // One symbol as a small picture, for the key and the panels.
 icons=new Map<string,string>();
 icon(kind:string,color:string){const k=kind+color;let u=this.icons.get(k);if(u)return u;const q=document.createElement('canvas');q.width=q.height=68;const c=q.getContext('2d')!;c.scale(68/24,68/24);c.translate(12,12);c.fillStyle='#14202a';c.strokeStyle=color;c.lineWidth=1.8;c.beginPath();c.arc(0,0,10.8,0,7);c.fill();c.stroke();c.scale(.95,.95);this.glyph(c,kind,color);u=q.toDataURL();this.icons.set(k,u);return u;}
 glyph(c:CanvasRenderingContext2D,kind:string,col:string,count?:number){c.fillStyle=col;c.strokeStyle=col;c.lineWidth=1.8;c.lineCap='round';c.lineJoin='round';
  if(kind==='seat'){/* a radio mast on the air: whoever rules, broadcasts from here */c.lineWidth=1.5;c.beginPath();c.moveTo(-4,7);c.lineTo(0,-3);c.lineTo(4,7);c.moveTo(-2.4,3);c.lineTo(2.4,3);for(const d of [-1,1]){const at=d<0?Math.PI:0;for(const R of [3.6,6.6]){c.moveTo(R*Math.cos(at-.8),-4+R*Math.sin(at-.8));c.arc(0,-4,R,at-.8,at+.8);}}c.stroke();c.beginPath();c.arc(0,-4,1.5,0,7);c.fill();}
  else if(kind==='hunger'){for(const d of [-4,0,4]){c.beginPath();c.moveTo(d,6);c.lineTo(d,-5);c.stroke();c.beginPath();c.ellipse(d-1.4,-3,1.3,2.4,-.5,0,7);c.ellipse(d+1.4,-1,1.3,2.4,.5,0,7);c.fill();}c.strokeStyle='#e0505a';c.beginPath();c.moveTo(-7,-7);c.lineTo(7,7);c.stroke();}
  else if(kind==='unrest'){c.beginPath();c.moveTo(0,-8);c.bezierCurveTo(7,-2,6,4,0,7);c.bezierCurveTo(-6,4,-5,-1,-2,-3);c.bezierCurveTo(-2,-1,0,-1,0,-8);c.fill();}
  else if(kind==='siege'){c.beginPath();c.rect(-6,-1,12,8);c.moveTo(-6,-1);c.lineTo(-6,-6);c.lineTo(-3,-6);c.lineTo(-3,-3);c.lineTo(-1,-3);c.lineTo(-1,-6);c.lineTo(1,-6);c.lineTo(1,-3);c.lineTo(3,-3);c.lineTo(3,-6);c.lineTo(6,-6);c.lineTo(6,-1);c.fill();c.stroke();}
  else if(kind==='raid'||kind==='battle'){c.beginPath();c.moveTo(-6,6);c.lineTo(5,-5);c.moveTo(6,6);c.lineTo(-5,-5);c.stroke();c.beginPath();c.moveTo(-6,-1);c.lineTo(-2,3);c.moveTo(6,-1);c.lineTo(2,3);c.stroke();}
  else if(kind==='spy'){c.beginPath();c.moveTo(-7,0);c.quadraticCurveTo(0,-7,7,0);c.quadraticCurveTo(0,7,-7,0);c.stroke();c.beginPath();c.arc(0,0,2.6,0,7);c.fill();}
  // the ministries: a letter, a shield, coins, a hat over a pair of glasses, an open book
  else if(kind==='envoy'){c.beginPath();c.rect(-6.5,-4.5,13,9);c.moveTo(-6.5,-4.5);c.lineTo(0,1);c.lineTo(6.5,-4.5);c.stroke();}
  else if(kind==='marshal'){c.beginPath();c.moveTo(0,-7);c.lineTo(6,-4.5);c.quadraticCurveTo(6,4,0,7.5);c.quadraticCurveTo(-6,4,-6,-4.5);c.closePath();c.fill();}
  else if(kind==='steward'){for(const [x,y] of [[-2.5,4.5],[-2.5,1.5],[-2.5,-1.5],[3.5,4.5]]){c.beginPath();c.ellipse(x,y,4.2,2,0,0,7);c.fill();c.lineWidth=.9;c.strokeStyle='#14202a';c.stroke();}}
  else if(kind==='spymaster'){c.beginPath();c.moveTo(-7.5,-2);c.lineTo(7.5,-2);c.stroke();c.beginPath();c.moveTo(-4.3,-2.5);c.lineTo(-3,-7);c.lineTo(3,-7);c.lineTo(4.3,-2.5);c.closePath();c.fill();c.lineWidth=1.5;c.beginPath();c.arc(-3,2.8,2.3,0,7);c.stroke();c.beginPath();c.arc(3,2.8,2.3,0,7);c.stroke();}
  else if(kind==='scholar'){c.beginPath();c.moveTo(0,-3.5);c.quadraticCurveTo(-3.5,-6,-7,-4.5);c.lineTo(-7,4);c.quadraticCurveTo(-3.5,2.5,0,5);c.quadraticCurveTo(3.5,2.5,7,4);c.lineTo(7,-4.5);c.quadraticCurveTo(3.5,-6,0,-3.5);c.lineTo(0,5);c.stroke();}
  else if(kind==='works'){c.beginPath();c.moveTo(-5,6);c.lineTo(3,-2);c.stroke();c.fillRect(-1,-7,8,5);}
  else if(kind==='army'){c.beginPath();c.moveTo(-1,7);c.lineTo(-1,-7);c.lineTo(7,-4);c.lineTo(-1,-1);c.fill();c.stroke();if(count!==undefined){c.fillStyle='#fff';c.font='700 8px "Segoe UI",Roboto,Arial,sans-serif';c.textAlign='center';c.fillText(String(count),0,9);}}
  else{c.font='700 16px "Segoe UI",Roboto,Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('!',0,1);}}
 get pinging(){const now=performance.now();this.pings=this.pings.filter(p=>now-p.t0<7000);return this.pings.length>0;}
 ping(x:number,y:number,kind:string){this.pings.push({x,y,t0:performance.now(),kind});if(this.pings.length>24)this.pings.shift();}
 drawPings(c:CanvasRenderingContext2D,width:number,height:number,copies:number[]){const now=performance.now(),tone:Record<string,string>={famine:'#e07a5f',epidemic:'#e07a5f',revolt:'#e0505a',death:'#d8d8d8',raid:'#e07a5f',decision:'#f2c14e',election:'#f2c14e',succession:'#f2c14e',leaderless:'#e07a5f',union:'#6cdfd2',marriage:'#f4a6c8',birth:'#a8e6a1',charter:'#f2c14e',gameover:'#e0505a'};
  for(const q of this.pings){const age=(now-q.t0)/7000;if(age>=1)continue;for(const kc of copies){const [x0,y]=this.screen(q.x,q.y),x=x0+kc*W*3*this.scale;if(x<-60||y<-60||x>width+60||y>height+60)continue;const col=tone[q.kind]||'#f2c14e';c.save();c.globalAlpha=Math.max(0,1-age);c.strokeStyle=col;c.lineWidth=3;for(let k=0;k<2;k++){const t=(age*2+k*.5)%1;c.globalAlpha=Math.max(0,(1-age)*(1-t));c.beginPath();c.ellipse(x,y,10+t*52,(10+t*52)*.45,0,0,7);c.stroke();}c.globalAlpha=Math.max(0,1-age*.7);c.fillStyle=col;c.beginPath();c.arc(x,y-26-age*10,5,0,7);c.fill();c.lineWidth=2;c.strokeStyle='#0e2935';c.stroke();c.restore();}}}
 paint(now:number,moving=false){this.wanted=false;const start=performance.now(),cv=this.canvas,c=this.ctx,dpr=Math.min(window.devicePixelRatio||1,2),width=this.vw,height=this.vh;if(cv.width!==Math.round(width*dpr)||cv.height!==Math.round(height*dpr)){cv.width=Math.round(width*dpr);cv.height=Math.round(height*dpr);}
  c.setTransform(dpr,0,0,dpr,0,0);const cam=this.state.camera;this.view(width,height);
  const st=styleOfView(this.state.view);c.fillStyle=st.flat?`rgb(${(this.sight?st.fog.map(n=>n+11):st.sea).join(',')})`:this.sight?'#2c2824':SEA_CSS;c.fillRect(0,0,width,height);
  // The baked buffer follows pan and zoom instantly; it is regenerated at full resolution when motion settles.
  c.imageSmoothingQuality=moving?'low':'high';
  if(this.wide&&this.room(this.rendered)<0)this.inRows(height,0,()=>{for(const q of this.copies(width,0))this.lay(c,this.wide,q*W*3*this.scale);});
  if(this.rendered.show)this.lay(c,this.rendered);
  // borders and names are a picture of their own, drawn anew only when they change or the map has come to rest elsewhere
  {const L=this.lines,key=this.lineKey(width,height,dpr);const out=!L||this.room(L)<0,stale=!L||L.key!==key||L.scale!==this.scale||L.angle!==this.angle;
   if(!L||!moving&&(stale||out)||moving&&out&&L.scale===this.scale&&now-this.linesAt>250){this.linesAt=now;this.paintLines(width,height,dpr,key);}this.lay(c,this.lines);}
  // armies and badges: drawn straight on the screen at rest; while the map moves they are a picture that slides with it
  figureTime.late=false;figureTime.left=moving?3:14;
  if(!moving){this.marks=null;this.living(c,width,height);if(figureTime.late)this.wanted=true;}
  else{const M=this.marks,q=M?this.scale/M.scale:0,old=M?now-this.marksAt:1e9;if(!M||old>450||old>130&&(this.room(M)<0||q>1.25||q<.8))this.paintMarks(width,height,dpr,now);this.lay(c,this.marks);}
  figureTime.left=Infinity;
  const readout=document.getElementById('cameraReadout'),said=`${Math.round(cam.zoom*100)}% · tilt ${Math.round(this.tilt)}° · 1 map unit ≈ ${this.state.world.settings.size} km`;if(readout&&readout.textContent!==said)readout.textContent=said;this.minimap(width,height);this.frames.push(performance.now()-start);if(this.frames.length>100)this.frames.shift();
 }
 living(c:CanvasRenderingContext2D,width:number,height:number){const boxes:any[]=[];/* what can be tapped, in every repeat of the map */this.inRows(height,0,()=>{const copies=this.copies(width,0);this.drawPings(c,width,height,copies);this.drawFreight(c,copies);if(this.state.view.symbols!==false)this.drawMarkers(c,width,height,copies);else this.markerBoxes=[];boxes.push(...this.markerBoxes);});this.markerBoxes=boxes;}
 marks:any=null;marksAt=0;marksCanvas=document.createElement('canvas');
 paintMarks(width0:number,height0:number,dpr0:number,now:number){const dpr=Math.min(dpr0,2),mx=Math.round(width0*.12),my=Math.round(height0*.12),width=width0+2*mx,height=height0+2*my,cv=this.marksCanvas,bw=Math.round(width*dpr),bh=Math.round(height*dpr);if(cv.width!==bw||cv.height!==bh){cv.width=bw;cv.height=bh;}const c=cv.getContext('2d')!,boxes=this.markerBoxes;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,bw,bh);c.setTransform(dpr,0,0,dpr,0,0);
  this.marksAt=now;this.marks={ox:this.ox,oy:this.oy,scale:this.scale,res:dpr,bw,bh,mx,my,show:cv};this.ox+=mx;this.oy+=my;try{this.living(c,width,height);}finally{this.ox-=mx;this.oy-=my;this.markerBoxes=boxes;}}
 lineKey(width:number,height:number,dpr:number){const s=this.state,g=s.sim?.game;return [width,height,dpr,s.world.revision,s.selected,s.home,JSON.stringify(s.view),this.fogKey.length,Math.floor((s.sim?.day||0)/30),openOf(g?.war?.wars).map((x:any)=>x.id).join('.')].join('|');}
 // Borders, names and labels for the screen and a margin round it.
 paintLines(width0:number,height0:number,dpr:number,key:string){const mx=Math.round(width0*.12),my=Math.round(height0*.12),width=width0+2*mx,height=height0+2*my,cv=this.linesCanvas,bw=Math.round(width*dpr),bh=Math.round(height*dpr);if(cv.width!==bw||cv.height!==bh){cv.width=bw;cv.height=bh;}const c=cv.getContext('2d')!,st=styleOfView(this.state.view);c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,bw,bh);c.setTransform(dpr,0,0,dpr,0,0);
  this.lines={ox:this.ox,oy:this.oy,scale:this.scale,angle:this.angle,res:dpr,bw,bh,mx,my,show:cv,key};this.ox+=mx;this.oy+=my;try{this.linesOn(c,st,width,height);}finally{this.ox-=mx;this.oy-=my;}}
 linesOn(c:CanvasRenderingContext2D,st:any,width:number,height:number){
  const w0=this.state.world;
  const landCells=this.landCellsCache.get(w0.height)??(()=>{let n=0;for(const h of w0.height)if(h>0)n++;this.landCellsCache.set(w0.height,n);return n;})(),bf=clamp(Math.sqrt(landCells/w0.provinces.length)*3*this.scale/78,.32,1);
  this.inRows(height,0,()=>{const copies=this.copies(width,0);
  for(const kc of copies){c.save();c.translate(this.ox+kc*W*3*this.scale,this.oy);c.scale(this.scale,this.scale);c.lineCap='round';c.lineJoin='round';
  this.paintOutlines(c,bf);
  // International borders get a soft dark halo so they read over any terrain; finer lines stay dotted.
  {const soft=this.borderPaths.friend;if(soft){c.setLineDash([]);c.lineWidth=1.7*bf/this.scale;c.strokeStyle='rgba(18,16,14,.62)';c.stroke(soft);}}/* friends share a thin line, strangers a heavy one */
  const halo=this.borderPaths.country;if(halo&&!st.flat){c.lineWidth=5.5*bf/this.scale;c.strokeStyle='rgba(10,12,12,.22)';c.setLineDash([]);c.stroke(halo);}
  for(const [kind] of LADDER){const path=this.borderPaths[kind];if(!path)continue;const style=styleFor(kind,st.border);const inner=kind==='province'||kind==='internal',lw=inner?Math.max(style.width*bf,kind==='internal'?1.5:1.2):0;if(!st.flat&&inner&&!st.border?.[kind]){c.save();c.setLineDash([]);c.lineWidth=(lw+1.4)/this.scale;c.strokeStyle='rgba(8,10,10,.55)';c.stroke(path);c.restore();} // districts: a soft dark edge under a light dash, so they read on snow and on forest alike
   /* district lines keep a readable thickness however many provinces share the map */c.lineWidth=(inner?lw:style.width*bf)/this.scale;if(false){c.save();c.setLineDash([]);c.globalCompositeOperation='lighter';for(const [m,a] of [[9,.1],[5,.2]]){c.lineWidth=m*bf/this.scale;c.strokeStyle=`rgba(60,190,255,${a})`;c.stroke(path);}c.restore();c.lineWidth=style.width*bf/this.scale;}
   if(!st.flat&&(kind==='state'||kind==='major'||isHigh(kind))){c.save();c.setLineDash([]);c.lineWidth*=kind!=='major'?2.5:2.1;c.strokeStyle=kind!=='major'?'rgba(255,238,190,.5)':'rgba(255,238,190,.26)';c.stroke(path);c.restore();}c.strokeStyle=style.color;c.setLineDash(style.dash.map(n=>n*(inner?Math.max(bf,.8):bf)/this.scale));c.stroke(path);}if(this.glowPath){c.setLineDash([]);c.strokeStyle='#fff3c4';c.lineWidth=2.2/this.scale;c.stroke(this.glowPath);}c.restore();}
  const {world:w,view:v}=this.state,shown=(p:any)=>p&&(!this.sight||this.sight.lv[p.index])?p:null,selected=shown(w.provinces.find((p:any)=>p.id===this.state.selected)),home=shown(w.provinces.find((p:any)=>p.id===v.reference)),cell=3*this.scale;
  if(st.flat)drawGrid(this,c,st,width,height);{if(v.names)drawNames(this,c,st,width,height,copies,new Set([selected,home].filter(Boolean)));}
  if(v.mode==='Resources')this.drawGoods(c,width,height,copies);
  this.drawTradeLinks(c,copies);
  for(const kc of copies)for(const p of [selected,home].filter(Boolean)){const at=siteOf(w,p),[x0,y]=this.screen(at.x,at.y),x=x0+kc*W*3*this.scale;if(x<0||y<0||x>width||y>height)continue;
   if(!v.names){c.font='600 14px "Segoe UI",Roboto,Arial,sans-serif';c.textAlign='center';const label=p.name+(p.id===this.state.home?' ★':'');c.lineWidth=3;c.strokeStyle='#0e2935e8';c.strokeText(label,x,y-18);c.fillStyle='#ffe6ad';c.fillText(label,x,y-18);}}
  });
 }
 minimap(width:number,height:number){const m=document.getElementById('minimap') as HTMLCanvasElement|null;if(!m)return;const g=m.getContext('2d')!,mw=m.width,mh=m.height;g.clearRect(0,0,mw,mh);g.drawImage(this.mini,0,0,mw,mh);
  const s=Math.min(this.mini.width/(W*3),this.mini.height/(H*3)),k=mw/this.mini.width,ox=(this.mini.width-W*3*s)/2,oy=(this.mini.height-H*3*s)/2;
  const toMini=(sx:number,sy:number)=>{const wx=(sx-this.ox)/(3*this.scale),wy=((sy-this.oy)/this.scale-90)/(3*this.angle);return [(ox+wx*3*s)*k,(oy+wy*3*s)*k];};
  const [x0,y0]=toMini(0,0),[x1,y1]=toMini(width,height),a=clamp(Math.min(x0,x1),0,mw),b=clamp(Math.min(y0,y1),0,mh),c=clamp(Math.max(x0,x1),0,mw),d=clamp(Math.max(y0,y1),0,mh);
  g.strokeStyle='#f6e2ab';g.lineWidth=2;g.strokeRect(a+1,b+1,Math.max(4,c-a-2),Math.max(4,d-b-2));}
 // The middle of the part of the map that no panel covers. The app replaces this on small screens.
 middle:()=>[number,number]=()=>[this.vw/2,this.vh/2];
 centerOn(x:number,y:number){const [sx,sy]=this.screen(x,y),[mx,my]=this.middle();this.state.camera.panX+=mx-sx;this.state.camera.panY+=my-sy;this.view(this.vw,this.vh);this.lines=null;this.wanted=true;}
 minimapToWorld(fx:number,fy:number){const m=this.mini,s=Math.min(m.width/(W*3),m.height/(H*3)),ox=(m.width-W*3*s)/2,oy=(m.height-H*3*s)/2;return [clamp((fx*m.width-ox)/(3*s),0,W-1),clamp((fy*m.height-oy)/(3*s),0,H-1)];}
 /** The spot of the map under a point of the screen, worked out from the land itself, so it does not matter which picture is up. */
 cellAt(sx:number,sy:number){const hh=ground(this.state.world);let x=Math.round((sx-this.ox)/(3*this.scale));if(WRAP.x)x=((x%W)+W)%W;if(x<0||x>=W)return -1;
  const z=(sy-this.oy)/this.scale-90,flat=z/(3*this.angle),rows=WRAP.y?[-H,0,H]:[0];
  // the nearest land hides what lies behind it: from the front backwards, the first spot that reaches up to the point
  for(let y=Math.ceil(flat+this.up*this.hmax(this.state.world)/this.angle)+1;y>=Math.floor(flat)-1;y--)for(const r of rows){const q=y+r;if(q<0||q>=H)continue;const top=(y-.5)*3*this.angle-Math.max(0,hh[q*W+x])*this.up*3;if(top<=z)return q*W+x;}
  return -1;}
 hit(sx:number,sy:number){const w=this.state.world,period=W*3*this.scale,wrap=WRAP.x,periodY=H*3*this.angle*this.scale,nearest=w.provinces.map((p:any)=>{const at=siteOf(w,p);let [x,y]=this.screen(at.x,at.y);if(wrap)x+=Math.round((sx-x)/period)*period;if(WRAP.y)y+=Math.round((sy-y)/periodY)*periodY;return {p,d:Math.hypot(x-sx,y-sy)};}).sort((a:any,b:any)=>a.d-b.d)[0];if(this.state.view.settlements&&nearest.d<16)return {province:nearest.p,x:nearest.p.x,y:nearest.p.y};
  const cell=this.cellAt(sx,sy);if(cell<0)return null;
  // in the dark nobody can tell land from water, so a click there means the nearest unexplored land
  if(w.zones[cell]<0){if(!this.sight||!this.fogCells||this.fogCells[cell]<190)return null;const cx=cell%W,cy=cell/W|0,dark=w.provinces.filter((p:any)=>!this.sight!.lv[p.index]);if(!dark.length)return null;const p=dark.reduce((a:any,b:any)=>Math.hypot(b.x-cx,b.y-cy)<Math.hypot(a.x-cx,a.y-cy)?b:a);return {province:p,x:p.x,y:p.y};}
  return {province:w.provinces[w.zones[cell]],x:cell%W,y:cell/W|0};}
 focus(){this.view(this.vw,this.vh);/* the new zoom first, or it aims by the old one */const p=this.state.world.provinces.find((p:any)=>p.id===this.state.selected);this.centerOn(p.x,p.y);}
}
