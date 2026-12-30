// Three drawn maps beside the living one: a medieval chart in ink and wash, a modern atlas sheet, and a digital display.
// A style decides every colour and mark on the map, and how each kind of information is shown in its own palette.
import {W,H,clamp,lerp,sample,neighbors,rgb} from './core.ts';
import {ground} from './ground.ts';
import {siteOf} from './cities.ts';import {net,roadsNow,city} from './layout.ts';
import {capitalOf} from './game.ts';
import {root} from './politics.ts';
import {stitchSegments,simplifyLine,relaxLine} from './borders.ts';
type C=number[];
export type Style={id:string;name:string;flat:boolean;fog:C;sea:C;ink:string;halo:string;font:string;place:string;caps:boolean;border:Record<string,{color:string;width:number;dash:number[]}|null>;fill:number;edge:number;river:string;coast:string;coastWidth:number;people:C[];calm:C[];near:C[]};
export const STYLES:Record<string,Style>={
 living:{id:'living',name:'Satellite',flat:false,fog:[33,30,27],sea:[20,40,64],ink:'#f6ecd0',halo:'rgba(14,20,18,.72)',font:"'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif",place:'',caps:true,border:{},fill:0,edge:0,river:'',coast:'',coastWidth:0,
  people:[[60,58,66],[122,86,72],[196,128,66],[246,208,112],[255,248,214]],calm:[[168,44,40],[212,120,64],[206,190,130],[112,168,100],[44,134,92]],near:[[75,69,107],[64,134,154],[87,177,147],[245,218,135]]},
 medieval:{id:'medieval',name:'Paper map',flat:true,fog:[205,184,143],sea:[203,205,180],ink:'#3b2413',halo:'rgba(240,226,193,.8)',font:"'Palatino Linotype','Book Antiqua',Palatino,Georgia,serif",place:"italic",caps:true,
  border:{country:{color:'#7a1f14',width:2,dash:[]},state:{color:'#5a3a20',width:1.5,dash:[9,4]},major:{color:'#5a3a20',width:1.2,dash:[6,3,1,3]},internal:{color:'#6b4a2c',width:1,dash:[2,3]},province:{color:'rgba(107,74,44,.75)',width:.8,dash:[1,3]}},
  fill:.34,edge:.86,river:'#5f7f86',coast:'#3b2413',coastWidth:1.7,
  people:[[238,224,190],[226,190,132],[204,136,82],[166,76,48],[104,34,26]],calm:[[150,40,28],[204,120,74],[232,214,172],[164,176,112],[84,120,66]],near:[[236,222,188],[206,190,140],[142,150,104],[62,92,84]]},
 digital:{id:'digital',name:'Digital',flat:true,fog:[9,12,17],sea:[19,52,86],ink:'#f4f8fb',halo:'rgba(6,12,20,.92)',font:"'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif",place:'',caps:false,
  border:{country:{color:'#070c13',width:2.6,dash:[]},state:{color:'rgba(7,12,19,.8)',width:1.4,dash:[8,4]},major:{color:'rgba(7,12,19,.65)',width:1.1,dash:[5,4]},internal:{color:'rgba(7,12,19,.55)',width:.9,dash:[2,3]},province:{color:'rgba(7,12,19,.5)',width:.8,dash:[]}},
  fill:.74,edge:.82,river:'rgba(70,140,190,.8)',coast:'#a9d4ea',coastWidth:1.2,
  people:[[52,62,78],[46,92,142],[40,146,176],[112,206,170],[250,244,176]],calm:[[206,48,48],[230,124,58],[228,202,92],[128,186,94],[44,156,96]],near:[[60,66,84],[74,82,150],[168,84,176],[250,150,190]]},
 modern:{id:'modern',name:'Modern',flat:true,fog:[205,211,215],sea:[158,202,228],ink:'#1f2d38',halo:'rgba(255,255,255,.85)',font:"'Segoe UI',Calibri,Arial,sans-serif",place:'',caps:false,
  border:{country:{color:'#4a4350',width:1.8,dash:[]},state:{color:'#6b6470',width:1.2,dash:[8,3,2,3]},major:{color:'#7c7580',width:1,dash:[5,3]},internal:{color:'#8f8892',width:.9,dash:[2,3]},province:{color:'rgba(120,112,124,.7)',width:.7,dash:[2,2.5]}},
  fill:.76,edge:.76,river:'#5fa3cf',coast:'#4d86ab',coastWidth:1.1,
  people:[[255,252,214],[199,226,158],[104,189,150],[44,127,168],[28,48,112]],calm:[[200,62,66],[240,160,120],[246,240,214],[158,206,150],[50,140,96]],near:[[247,244,249],[201,184,220],[142,110,190],[76,30,120]]}};
export const styleOfView=(v:any):Style=>STYLES[v?.style]||STYLES.living;
export const ramp=(r:C[],t:number)=>{const s=clamp(t)*(r.length-1),k=Math.min(r.length-2,Math.floor(s));return r[k].map((v,i)=>lerp(v,r[k+1][i],s-k));};
export const rampCss=(r:C[])=>`linear-gradient(90deg,${r.map(c=>`rgb(${c.join(',')})`).join(',')})`;
// A nation's or a people's colour, as this map would print it.
export function tone(st:Style,c:C):C{if(!st.flat)return c;const m=(c[0]+c[1]+c[2])/3,sat=(k:number,add:number)=>c.map(v=>clamp(m+(v-m)*k+add,0,255));
 return st.id==='medieval'?sat(1.45,4).map((v,i)=>v*[1.04,.96,.86][i]):st.id==='digital'?sat(1.35,14):sat(.92,46);}
// ---- the ground itself ------------------------------------------------------------------------------------------
const PAPER=[236,221,187],WASH=[[232,220,178],[206,206,160],[240,220,170],[222,200,162],[244,238,222],[228,220,192],[204,204,168],[234,220,174],[230,198,156],[198,202,150],[236,218,164],[208,212,180]];
const ATLAS=[[198,221,160],[156,199,134],[247,230,176],[222,194,154],[250,251,252],[224,228,216],[168,201,166],[228,228,172],[234,202,158],[132,188,118],[234,225,156],[178,214,180]];
/* quiet land, clearly lighter than the sea: grass, woods, sand, hills and snow can just be told apart */
const NIGHT=[[78,98,84],[58,86,70],[122,110,82],[104,98,92],[150,162,172],[108,118,118],[64,92,86],[104,108,84],[116,92,80],[50,88,66],[112,108,76],[66,92,92]];
const landMemo=new WeakMap<object,Map<string,Float32Array>>();
// The bare land in this map's own tints, one climate running into the next.
export function landTints(st:Style,w:any,woods:boolean):Float32Array{let m=landMemo.get(w.height);if(!m)landMemo.set(w.height,m=new Map());const key=st.id+woods,old=m.get(key);if(old)return old;let a=new Float32Array(W*H*3);const on=(i:number)=>w.height[i]>0;for(let i=0;i<W*H;i++)if(on(i))a.set(baseLand(st,w,i,woods),i*3);
 for(let pass=0;pass<4;pass++){const o=new Float32Array(a.length),flat=pass%2===0;for(let i=0;i<W*H;i++){if(!on(i))continue;const x=i%W;let r=0,g=0,b=0,n=0;for(let k=-2;k<=2;k++){const j=flat?(x+k<0||x+k>=W?-1:i+k):i+k*W;if(j<0||j>=W*H||!on(j))continue;r+=a[j*3];g+=a[j*3+1];b+=a[j*3+2];n++;}o[i*3]=r/n;o[i*3+1]=g/n;o[i*3+2]=b/n;}a=o;}m.set(key,a);return a;}
// Small bites and points along the shore, finer than the map's own cells. Land only ever grows by it, so nothing built is drowned.
export const shoreLift=(h:number,x:number,y:number,grain:(u:number,v:number)=>number)=>h>0||h<-.018?h:h+Math.max(0,(grain(x*.55+7,y*.55+3)-.42)*.02+(grain(x*1.6+1,y*1.6+8)-.5)*.01);
function baseLand(st:Style,w:any,i:number,woods=true):C{const b=!woods&&st.id==='modern'&&[1,6,9,11].includes(w.biome[i])?0:w.biome[i],h=w.height[i];if(st.id==='medieval')return WASH[b].map((v,k)=>lerp(PAPER[k],v,.75));if(st.id==='digital')return NIGHT[b].map(v=>v*1.22+clamp(h)*40);
 const a=ATLAS[b];return h<.09||b===4?a:h<.24?a.map((v,k)=>lerp(v,[206,164,118][k],(h-.09)/.15*.85)):a.map((_,k)=>lerp([206,164,118][k],[244,240,236][k],clamp((h-.24)/.22)));}
// How far each land cell lies from land of another owner, up to four cells: colour gathers along a border like paint.
export function borderDepth(w:any,owner:any[]){const d=new Uint8Array(W*H).fill(9),q:number[]=[],z=w.zones;for(let i=0;i<d.length;i++){if(z[i]<0)continue;for(const j of neighbors(i))if(z[j]>=0&&owner[z[j]]!==owner[z[i]]){d[i]=0;q.push(i);break;}}
 for(let k=0;k<q.length;k++){const i=q[k];if(d[i]>=4)continue;for(const j of neighbors(i))if(z[j]>=0&&d[j]===9&&owner[z[j]]===owner[z[i]]){d[j]=d[i]+1;q.push(j);}}return d;}
export const edgeWeight=(st:Style,d:number)=>lerp(st.edge,st.fill,clamp(d/3.2));
// ---- painting ------------------------------------------------------------------------------------------------------
type Paint={width:number;height:number;ox:number;oy:number;scale:number;wrap:boolean;wrapY?:boolean;data:Uint8ClampedArray;pick:Int32Array|null;angle:number};
// Which cells carry a kind of wild land: 1 woods, 2 jungle, 3 pines, 4 marsh, 5 desert.
const WILD:Record<number,number>={1:1,9:2,6:3,11:4,2:5,8:5};
const GREEN:Record<number,C>={1:[30,70,44],2:[20,80,44],3:[36,72,60],4:[40,90,104],5:[196,160,96]};
export function paintFlat(w:any,st:Style,lc:Float32Array,P:Paint,grain:(u:number,v:number)=>number,part?:{y0:number;y1:number;hs:Float32Array}){const {width:bw,height:bh,ox,oy,scale,wrap,wrapY,data,pick,angle}=P,hh=ground(w),cell=3*scale,wide=Math.max(1,Math.round(st.coastWidth*(bw>600?1.3:.6))),ink=rgb(st.coast),med=st.id==='medieval',dig=st.id==='digital',hs=part?.hs||new Float32Array(bw*bh);
 for(let sy=part?.y0??0,yEnd=Math.min(bh,part?.y1??bh);sy<yEnd;sy++){const y=((sy+.5-oy)/scale-90)/(3*angle),yc=clamp(wrapY?((y%H)+H)%H:y,0,H-1.001),iy=yc|0,fy=yc-iy;for(let sx=0;sx<bw;sx++){const x=(sx+.5-ox)/cell,xs=wrap?((x%W)+W)%W:x,xc=clamp(xs,0,W-1.001),ix=xc|0,fx=xc-ix,i0=iy*W+ix,k=sy*bw+sx,gx=1-fx,gy=1-fy;
   const h=shoreLift((hh[i0]*gx+hh[i0+1]*fx)*gy+(hh[i0+W]*gx+hh[i0+W+1]*fx)*fy,xc,yc,grain);hs[k]=h;let r:number,g:number,b:number;
   if(h<=0){if(med){const n=grain(x*.5,y*.5),m=grain(x*3,y*3)*Math.min(1,cell/12),sh=clamp(1+h*22);r=lerp(203,176,sh)+n*12+m*5;g=lerp(205,192,sh)+n*12+m*5;b=lerp(180,180,sh)+n*9+m*5;
     // the engraver's strokes along the shore
     if(h>-.02*(.4+grain(sx*.5,(sy/4|0)*7.3))&&sy%4===0){r*=.72;g*=.7;b*=.66;}}
    else if(dig){const t=Math.exp(h*26);r=19+t*18;g=52+t*34;b=86+t*40;}
    else{const s=h>-.018?0:h>-.05?1:h>-.11?2:3;r=[196,178,164,152][s];g=[226,214,205,196][s];b=[240,234,229,223][s];}}
   else{const a=i0*3,c=a+W*3;r=(lc[a]*gx+lc[a+3]*fx)*gy+(lc[c]*gx+lc[c+3]*fx)*fy;g=(lc[a+1]*gx+lc[a+4]*fx)*gy+(lc[c+1]*gx+lc[c+4]*fx)*fy;b=(lc[a+2]*gx+lc[a+5]*fx)*gy+(lc[c+2]*gx+lc[c+5]*fx)*fy;
    if(med){const n=.93+grain(x*.4,y*.4)*.09+grain(x*4,y*4)*.05;r*=n;g*=n;b*=n*.99;}}
   const d=k*4;data[d]=r;data[d+1]=g;data[d+2]=b;data[d+3]=255;if(pick)pick[k]=(wrap||x>=0&&x<=W-1)&&(wrapY||y>=0&&y<=H-1)?Math.round(yc)*W+Math.min(W-1,Math.round(xc)):-1;}}
 if(part&&part.y1<bh)return;
 // the shoreline, cut from the picture itself so it fits it exactly
 for(let y=0;y<bh-wide;y++)for(let x=0;x<bw-wide;x++){const k=y*bw+x,s=hs[k]>0;if((hs[k+1]>0)===s&&(hs[k+bw]>0)===s)continue;for(let v=0;v<wide;v++)for(let u=0;u<wide;u++){const d=(k+v*bw+u)*4;data[d]=ink[0];data[d+1]=ink[1];data[d+2]=ink[2];}}}
// Wild land as marked-out areas: angular outlines, one list for each kind.
const wildMemo=new WeakMap<object,{kind:number;lines:number[][][]}[]>();
function wildAreas(w:any){const old=wildMemo.get(w.height);if(old)return old;const out:{kind:number;lines:number[][][]}[]=[];
 for(const kind of [1,2,3,4,5]){let m=new Float32Array(W*H);for(let i=0;i<m.length;i++)m[i]=w.height[i]>0&&WILD[w.biome[i]]===kind?1:0;
  for(let p=0;p<4;p++){const o=new Float32Array(m.length),s=p%2?W:1;for(let i=3*W;i<m.length-3*W;i++)o[i]=(m[i-2*s]+m[i-s]+m[i]+m[i+s]+m[i+2*s])/5;m=o;}
  const on=(x:number,y:number)=>x>0&&y>0&&x<W-1&&y<H-1&&m[y*W+x]>.5&&w.height[y*W+x]>0,seg:number[][]=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=on(x,y);if(a!==on(x-1,y))seg.push([x-.5,y-.5,x-.5,y+.5]);if(a!==on(x,y-1))seg.push([x-.5,y-.5,x+.5,y-.5]);}
  const lines=stitchSegments(seg).filter(l=>{let a=0;for(let k=1;k<l.length;k++)a+=l[k-1][0]*l[k][1]-l[k][0]*l[k-1][1];return Math.abs(a)>70;}).map(l=>simplifyLine(relaxLine(l,4),.9));if(lines.length)out.push({kind,lines});}
 wildMemo.set(w.height,out);return out;}
// Each kind of wild land has its own colour and its own way of being struck through.
function drawWild(g:CanvasRenderingContext2D,w:any,P:(x:number,y:number)=>number[],strong:boolean,width:number,height:number,mx:number,my:number){for(const {kind,lines} of wildAreas(w)){const col=GREEN[kind].join(','),path=new Path2D();for(const l of lines){l.forEach(([x,y],i)=>{const [a,b]=P(x,y);i?path.lineTo(a,b):path.moveTo(a,b);});path.closePath();}const k=strong?1:.42;
  g.save();g.clip(path,'evenodd');g.fillStyle=`rgba(${col},${.07*k})`;g.fill(path,'evenodd');g.strokeStyle=`rgba(${col},${.5*k})`;g.lineWidth=3.4;g.lineCap='butt';g.beginPath();const x0=-mx,x1=width+mx,y0=-my,y1=height+my,h=y1-y0,gap=kind===2?10:kind===4?12:14;
  if(kind===4){g.setLineDash([16,9]);for(let y=y0;y<y1;y+=gap){g.moveTo(x0+(y/gap%2)*12,y);g.lineTo(x1,y);}}
  else if(kind===3)for(let x=x0;x<x1;x+=gap){g.moveTo(x,y0);g.lineTo(x,y1);}
  else if(kind===5){g.setLineDash([3.4,11]);for(let x=x0-h;x<x1;x+=gap){g.moveTo(x,y1);g.lineTo(x+h,y0);}}
  else for(let x=x0-h;x<x1;x+=gap*1.35){g.moveTo(x,y1);g.lineTo(x+h,y0);}
  g.stroke();g.restore();g.save();g.lineJoin='miter';g.setLineDash([]);g.strokeStyle=`rgba(${col},${.95*k})`;g.lineWidth=2.4;g.stroke(path);g.restore();}}
const hash=(a:number,b:number,c=0)=>{let h=(a*374761393+b*668265263+c*1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
// Marks on the ground: ink hills, woods and castles on the old chart, plain dots on the atlas, lights on the display.
export function drawMarks(R:any,g:CanvasRenderingContext2D,st:Style,width:number,height:number,mx:number,my:number,shift:number){const w=R.state.world,v=R.state.view,cell=3*R.scale,gr=ground(w),P=(x:number,y:number)=>[R.ox+(x+shift)*cell,R.oy+(90+y*3*R.angle)*R.scale],on=(x:number,y:number)=>x>-mx-20&&y>-my-20&&x<width+mx+20&&y<height+my+20;
 g.save();g.lineCap='round';g.lineJoin='round';
 if(st.id==='digital'&&v.woods!==false&&v.mode==='Terrain')drawWild(g,w,P,false,width,height,mx,my);
 if(false as boolean){ // the shore glowed
  const c=document.createElement('canvas');c.width=g.canvas.width;c.height=g.canvas.height;c.getContext('2d')!.drawImage(g.canvas,0,0);const o=c.getContext('2d')!;o.globalCompositeOperation='multiply';o.fillStyle='#89a';o.fillRect(0,0,c.width,c.height);g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='lighter';g.globalAlpha=.55;g.filter='blur(5px)';g.drawImage(c,0,0);g.restore();}
 if(st.id==='medieval'){const px=19,step=Math.max(1,2**Math.round(Math.log2(px/cell)*2)/1),s=2**(Math.round(Math.log2(px/cell)*2)/2),plain=v.mode==='Terrain';void step;const sites=w.provinces.map((p:any)=>siteOf(w,p)),near=new Set<number>();for(const q of sites)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)near.add(Math.round(q.x/s)+a+(Math.round(q.y/s)+b)*4096);
  g.strokeStyle=st.ink;g.lineWidth=1;g.globalAlpha=plain?.82:.5;const x0=Math.max(1,Math.floor((-mx-R.ox)/cell-shift)),x1=Math.min(W-2,(width+mx-R.ox)/cell-shift),y0=Math.max(1,((-my-R.oy)/R.scale-90)/3),y1=Math.min(H-2,((height+my-R.oy)/R.scale-90)/3);
  for(let b=Math.floor(y0/s);b<=y1/s;b++)for(let a=Math.floor(x0/s);a<=x1/s;a++){const x=(a+.2+.6*hash(a,b))*s,y=(b+.2+.6*hash(a,b,1))*s;if(x<1||y<1||x>W-2||y>H-2)continue;const h=sample(gr,x,y),i=Math.round(y)*W+Math.round(x);if(h<=.02||w.zones[i]<0)continue;const bio=w.biome[i],r=hash(a,b,2),e=w.height[i];if(v.woods===false&&e<=.12)continue;if(near.has(Math.round(x/s)+Math.round(y/s)*4096))continue;const [sx,sy]=P(x,y);
   if(e>.12){const z=(6+Math.min(9,e*30))*(.8+r*.4);g.fillStyle=e>.27||bio===4?'rgba(250,244,228,.95)':'rgba(228,206,164,.95)';g.beginPath();g.moveTo(sx-z,sy);g.quadraticCurveTo(sx-z*.35,sy-z*.5,sx-z*.05,sy-z*1.25);g.quadraticCurveTo(sx+z*.35,sy-z*.55,sx+z,sy);g.fill();g.stroke();g.beginPath();for(let k=0;k<4;k++){g.moveTo(sx+z*(.02+k*.16),sy-z*(1.05-k*.26));g.lineTo(sx+z*(.12+k*.17),sy-z*(.3-k*.08));}g.stroke();}
   else if([1,6,9].includes(bio)&&r<.8){const z=4.2+r*1.6;g.fillStyle=bio===9?'rgba(150,160,96,.9)':'rgba(176,176,120,.9)';for(const [u,t] of [[-z*.9,0],[z*.7,z*.25],[-.1*z,z*.6]]){g.beginPath();if(bio===6){g.moveTo(sx+u-z*.5,sy+t);g.lineTo(sx+u,sy+t-z*1.5);g.lineTo(sx+u+z*.5,sy+t);g.closePath();}else g.arc(sx+u,sy+t-z*.6,z*.55,0,7);g.fill();g.stroke();}}
   else if(bio===11&&r<.6){g.beginPath();for(const u of [-3,0,3]){g.moveTo(sx+u,sy);g.lineTo(sx+u*1.6,sy-5);}g.moveTo(sx-6,sy+1);g.lineTo(sx+6,sy+1);g.stroke();}
   else if((bio===2||bio===8)&&r<.55){g.fillStyle=st.ink;for(let k=0;k<4;k++){g.beginPath();g.arc(sx+(hash(a,b,k+5)-.5)*14,sy+(hash(a,b,k+9)-.5)*9,.7,0,7);g.fill();}}}
  g.globalAlpha=1;}
 if(v.settlements){const game=R.state.sim?.game,seats=new Set<number>(),crowns=new Set<number>(),towns=new Map<string,number>();for(const p of w.provinces){const q=root(w,p.id);towns.set(q,(towns.get(q)||0)+1);}if(game)for(const [q,n] of towns)if(n>1)crowns.add(capitalOf(w,game,q));/* a star marks the capital of a country of several towns, and your own */if(game)for(const q of new Set(w.provinces.map((p:any)=>root(w,p.id))) as Set<string>)seats.add(capitalOf(w,game,q));const mid=w.provinces.map((p:any)=>p.population).sort((a:number,b:number)=>a-b)[w.provinces.length>>1]||1;
  // Close up, every house stands in its place, drawn the way this map draws houses.
  const close=cell>=9;if(close)for(const o of (N=>city(R.state,N,roadsNow(R.state,N)).homes)(net(w)).sort((a:any,b:any)=>a.y-b.y)){const [x,y]=P(o.x,o.y);if(!on(x,y))continue;const [cul,fl,variant,worn]=o.kind.slice(1).split('.').map(Number),z=Math.max(1.6,cell*o.size*.42),odd=hash(Math.round(o.x*50),Math.round(o.y*50));
   if(st.id==='modern'){g.fillStyle=fl>=9?'#8a6f86':fl>=3?'#b08f86':'#c9b3a2';g.strokeStyle='rgba(70,56,60,.7)';g.lineWidth=.6;g.beginPath();const q=z*(fl>=3?.95:.75);if(odd<.3){g.moveTo(x-q,y-q*.7);g.lineTo(x+q,y-q*.7);g.lineTo(x+q,y);g.lineTo(x,y);g.lineTo(x,y+q*.7);g.lineTo(x-q,y+q*.7);g.closePath();}else g.rect(x-q,y-q*(.5+odd*.3),q*2,q*(1+odd*.6));g.fill();g.stroke();}
   else if(st.id==='digital'){const q=z*.8,d=q*.45,h=z*(.7+Math.min(14,fl)*.42),col=fl>=9?'255,214,130':fl>=3?'130,230,255':'90,180,230';g.strokeStyle=`rgba(${col},.8)`;g.lineWidth=.8;g.fillStyle=`rgba(${col},.12)`;g.beginPath();g.rect(x-q,y-h,q*2,h);g.moveTo(x-q,y-h);g.lineTo(x-q+d,y-h-d);g.lineTo(x+q+d,y-h-d);g.lineTo(x+q,y-h);g.moveTo(x+q+d,y-h-d);g.lineTo(x+q+d,y-d);g.lineTo(x+q,y);g.fill();g.stroke();if(fl>=3){g.beginPath();for(let k=1;k<Math.min(fl,8);k+=2){const t=y-h*k/Math.min(fl,8);g.moveTo(x-q,t);g.lineTo(x+q,t);}g.strokeStyle=`rgba(${col},.35)`;g.stroke();}}
   else{const q=z*.8,h=q*(.8+Math.min(6,fl)*.4);g.strokeStyle=st.ink;g.lineWidth=.8;g.fillStyle='#eddcb2';g.beginPath();g.rect(x-q,y-h,q*2,h);g.fill();g.stroke();g.fillStyle=['#a8553a','#8d6b3e','#6f7c5a','#94503f','#7a6a74'][Math.abs(cul)%5];g.beginPath();if(cul%4===1){g.arc(x,y-h,q,Math.PI,0);g.closePath();}else if(cul%4===2){g.rect(x-q*1.1,y-h-q*.35,q*2.2,q*.4);}else{g.moveTo(x-q*1.25,y-h);g.lineTo(x,y-h-q*(cul%4===3?2:1.1));g.lineTo(x+q*1.25,y-h);g.closePath();}g.fill();g.stroke();}
   if(worn){g.save();g.strokeStyle=st.id==='digital'?'#ffad78':st.id==='medieval'?'#77634d':'#6b5965';g.lineWidth=1;g.setLineDash([2,2]);g.strokeRect(x-z,y-z*1.8,z*2,z*1.8);g.setLineDash([]);g.beginPath();g.moveTo(x-z,y-z*1.5);g.lineTo(x+z,y);g.stroke();g.restore();}}
  for(const p of w.provinces.slice().sort((a:any,b:any)=>a.y-b.y)){const q=siteOf(w,p),[x,y]=P(q.x,q.y);if(!on(x,y))continue;const k=clamp(.75+Math.log2(p.population/mid+.3)*.2,.6,1.7)*clamp(cell/6,.55,1.15),cap=seats.has(p.index);if(close&&!cap)continue;
   if(st.id==='medieval'){const z=5.5*k;g.strokeStyle=st.ink;g.lineWidth=1;g.fillStyle=cap?'#b8452f':'#ead9b0';if(cap||k>1){g.beginPath();g.moveTo(x-z,y);for(const [a,b] of [[-1,-1.1],[-.6,-1.1],[-.6,-.7],[-.3,-.7],[-.3,-1.7],[.3,-1.7],[.3,-.7],[.6,-.7],[.6,-1.1],[1,-1.1],[1,0]])g.lineTo(x+a*z,y+b*z);g.closePath();g.fill();g.stroke();}else{g.beginPath();g.rect(x-z*.55,y-z*.7,z*1.1,z*.7);g.fill();g.stroke();g.beginPath();g.moveTo(x-z*.75,y-z*.65);g.lineTo(x,y-z*1.4);g.lineTo(x+z*.75,y-z*.65);g.closePath();g.fillStyle='#a8553a';g.fill();g.stroke();}}
   else if(st.id==='digital'){const star=cap&&(crowns.has(p.index)||p.id===R.state.home),z=(star?5:2.7)*Math.max(.8,k);g.fillStyle=star?'#ffd98a':'#fff';g.strokeStyle='#070c13';g.lineWidth=1.6;g.beginPath();if(star)for(let q=0;q<10;q++){const t=-Math.PI/2+q*Math.PI/5,l=q%2?z*.62:z*1.35;g.lineTo(x+Math.cos(t)*l,y+Math.sin(t)*l);}else g.arc(x,y,z,0,7);g.closePath();g.stroke();g.fill();}
   else{const z=2.3*k;g.fillStyle='#fff';g.strokeStyle='#1f2d38';g.lineWidth=1.3;g.beginPath();if(cap)g.rect(x-z*1.25,y-z*1.25,z*2.5,z*2.5);else g.arc(x,y,z,0,7);g.fill();g.stroke();if(cap){g.fillStyle='#c0392b';g.fillRect(x-z*.6,y-z*.6,z*1.2,z*1.2);}}}}
 g.restore();}
// Lines of the globe, or of the compass, over the whole sheet.
export function drawGrid(R:any,c:CanvasRenderingContext2D,st:Style,width:number,height:number){const cell=3*R.scale,X=(x:number)=>R.ox+x*cell,Y=(y:number)=>R.oy+(90+y*3)*R.scale;c.save();
 if(st.id==='medieval'){const fx=W*.055,fy=H*.86,x=X(fx),y=Y(fy),L=W*cell*1.4;c.beginPath();c.rect(X(0),Y(0),W*cell,H*cell);c.clip();c.strokeStyle='rgba(92,58,30,.16)';c.lineWidth=.8;c.beginPath();for(let k=0;k<32;k++){const t=k*Math.PI/16;c.moveTo(x,y);c.lineTo(x+Math.cos(t)*L,y+Math.sin(t)*L);}c.stroke();
  const r=clamp(W*cell*.03,16,54);c.fillStyle='#ead9b0';c.strokeStyle=st.ink;c.lineWidth=1.2;c.beginPath();c.arc(x,y,r*.62,0,7);c.fill();c.stroke();for(let k=0;k<8;k++){const t=k*Math.PI/4-Math.PI/2,l=k%2?r*.72:r*1.15,p=(a:number,d:number)=>[x+Math.cos(a)*d,y+Math.sin(a)*d];for(const s of [-1,1]){c.beginPath();c.moveTo(x,y);c.lineTo(...p(t+s*.32,r*.3) as [number,number]);c.lineTo(...p(t,l) as [number,number]);c.closePath();c.fillStyle=s>0?st.ink:k%2?'#ead9b0':'#b8452f';c.fill();c.stroke();}}}
 else{const dig=st.id==='digital',s=W/12;c.lineWidth=dig?1:.8;for(let k=0;k<=12;k++){const x=X(k*s);if(x<-2||x>width+2)continue;c.strokeStyle=dig?`rgba(170,205,230,${k%3?.04:.09})`:'rgba(255,255,255,.4)';c.beginPath();c.moveTo(x,Math.max(0,Y(0)));c.lineTo(x,Math.min(height,Y(H)));c.stroke();}
  for(let k=0;k<=8;k++){const y=Y(k*s);if(y<-2||y>height+2)continue;c.strokeStyle=dig?`rgba(170,205,230,${k%2?.04:.09})`:'rgba(255,255,255,.4)';c.beginPath();c.moveTo(Math.max(0,X(0)),y);c.lineTo(Math.min(width,X(W)),y);c.stroke();}}
 c.restore();}
// ---- lettering: great names across the realms, small ones beside the towns, never one on top of another ------------
const realmNames=new WeakMap<object,{key:string;list:any[]}>();
function realms(R:any){const w=R.state.world,g=R.state.sim?.game,sight=R.sight,key=w.revision+':'+(sight?sight.lv.join(''):'');const old=realmNames.get(w);if(old&&old.key===key)return old.list;const by=new Map<string,any[]>();for(const p of w.provinces){if(sight&&!sight.lv[p.index])continue;const rt=root(w,p.id);if(!by.has(rt))by.set(rt,[]);by.get(rt)!.push(p);}const list:any[]=[];
 for(const [rt,ps] of by){if(ps.length<2||!g)continue;const cap=w.provinces[capitalOf(w,g,rt)],own=ps.filter((p:any)=>p.component===cap.component);if(own.length<2)continue;let n=0,mx=0,my=0,sxx=0,sxy=0,syy=0;const pts:number[]=[];for(const p of own)for(let k=0;k<p.footprint.length;k+=5)pts.push(p.footprint[k]);for(const i of pts){mx+=i%W;my+=i/W|0;n++;}mx/=n;my/=n;for(const i of pts){const dx=i%W-mx,dy=(i/W|0)-my;sxx+=dx*dx;sxy+=dx*dy;syy+=dy*dy;}const th=.5*Math.atan2(2*sxy,sxx-syy),l=Math.sqrt((sxx*Math.cos(th)**2+2*sxy*Math.sin(th)*Math.cos(th)+syy*Math.sin(th)**2)/n)*3.3,t=Math.sqrt(Math.max(1,(sxx*Math.sin(th)**2-2*sxy*Math.sin(th)*Math.cos(th)+syy*Math.cos(th)**2)/n))*3.3;const T=clamp(th,-.6,.6),long=l*Math.max(.5,Math.cos(Math.abs(th)-Math.min(Math.abs(th),.6)));
  /* the great name slides across the country, away from the middle, to where it runs over the fewest towns */let off=0,least=1e9;for(const k of [0,.12,-.12,.22,-.22,.3,-.3]){const cx=mx-Math.sin(T)*t*k,cy=my+Math.cos(T)*t*k;let hit=Math.abs(k)*.9;for(const p of ps){const q=siteOf(w,p),dx=q.x-cx,dy=q.y-cy;if(Math.abs(dx*Math.cos(T)+dy*Math.sin(T))<long*.5&&Math.abs(dy*Math.cos(T)-dx*Math.sin(T))<t*.13)hit++;}if(hit<least-1e-9){least=hit;off=k;}}mx-=Math.sin(T)*t*off;my+=Math.cos(T)*t*off;
  list.push({name:cap.name,x:mx,y:my,th:T,len:long,thick:t,size:own.length});}
 list.sort((a,b)=>b.size-a.size);realmNames.set(w,{key,list});return list;}
export function drawNames(R:any,c:CanvasRenderingContext2D,st:Style,width:number,height:number,copies:number[],active:Set<any>){const w=R.state.world,cell=3*R.scale,boxes:number[][]=[],free=(x:number,y:number,a:number,b:number)=>{if(boxes.some(q=>Math.abs(q[0]-x)<q[2]+a&&Math.abs(q[1]-y)<q[3]+b))return false;boxes.push([x,y,a,b]);return true;};c.save();c.lineJoin='round';c.textBaseline='middle';
 for(const kc of copies)for(const r of realms(R)){const [x0,y]=R.screen(r.x,r.y),x=x0+kc*W*cell,t=st.caps?r.name.toUpperCase():r.name,n=t.length,fs=Math.min(r.len*cell*.8/(n*.95),r.thick*cell*.36,32);if(fs<12||x<-200||x>width+200||y<-50||y>height+50)continue;c.font=`${600} ${fs}px ${st.font}`;const gap=fs*(st.id==='modern'?.22:.42),ws=[...t].map(q=>c.measureText(q).width),all=ws.reduce((a,b)=>a+b,0)+gap*(n-1);if(!free(x,y,all*.5*Math.cos(r.th)+4,fs*.5+Math.abs(Math.sin(r.th))*all*.35))continue;c.save();c.translate(x,y);c.rotate(r.th);c.textAlign='left';let q=-all/2;c.lineWidth=Math.max(2.5,fs*.16);c.strokeStyle=st.halo;[...t].forEach((ch,i)=>{c.strokeText(ch,q,0);q+=ws[i]+gap;});q=-all/2;c.fillStyle=st.ink;c.globalAlpha=.88;[...t].forEach((ch,i)=>{c.fillText(ch,q,0);q+=ws[i]+gap;});c.restore();}
 const ps=w.provinces.filter((p:any)=>!R.sight||R.sight.lv[p.index]).sort((a:any,b:any)=>(active.has(b)?1:0)-(active.has(a)?1:0)||b.population-a.population),fs=clamp(cell*1.5,10.5,15);
 for(const kc of copies)for(const p of ps){const at=siteOf(w,p),[x0,y0]=R.screen(at.x,at.y),x=x0+kc*W*cell,y=y0+fs*.95;if(x<-60||x>width+60||y<-20||y>height+20)continue;const a=active.has(p);c.font=`${st.place} ${a||st.id==='digital'?700:st.id==='modern'?500:400} ${fs}px ${st.font}`;const t=p.name,l=c.measureText(t).width/2;if(!free(x,y,l+3,fs*.55)&&!a)continue;c.textAlign='center';c.lineWidth=3;c.strokeStyle=st.halo;c.strokeText(t,x,y);c.fillStyle=a?(st.id==='digital'||!st.flat?'#ffd98a':'#a02c18'):st.ink;c.fillText(t,x,y);}
 c.restore();}
