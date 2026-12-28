// Streets, worn ground, gardens, parks and fields of the towns, and the quays by the sea, painted on the ground under the
// buildings: soft and uneven, as a town looks from high above. A picture only (see layout.ts).
import type {City} from './layout.ts';
type Pt=(x:number,y:number)=>number[];
const n01=(a:number)=>{const v=Math.sin(a*12.9898)*43758.5453;return v-Math.floor(v);};
const CROP=[[164,154,92],[128,142,78],[178,162,108],[112,130,70],[146,122,84],[150,150,86],[122,116,74]];
export function* drawStreets(g:CanvasRenderingContext2D,C:City,P:Pt,c:number,on:(x:number,y:number)=>boolean,solid:number,tilt:number):Generator<void,void,void>{
 const S=C.plan.size,px=S*c,flat=Math.max(.36,Math.cos(tilt*Math.PI/180)),wide=C.plan.street*c;let turn=0;g.save();g.lineCap='round';g.lineJoin='round';
 // an uneven round patch: r in pixels, never a true circle
 const blob=(x:number,y:number,r:number,v:number)=>{const n=11,p:number[][]=[];for(let k=0;k<n;k++){const a=k/n*6.2832,q=r*(.8+n01(v*3.7+k*1.9)*.38);p.push([x+Math.cos(a)*q,y+Math.sin(a)*q*flat]);}g.moveTo((p[0][0]+p[n-1][0])/2,(p[0][1]+p[n-1][1])/2);for(let k=0;k<n;k++){const a=p[k],b=p[(k+1)%n];g.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);}};
 for(const f of C.fields){const p=f.pts.map(([x,y])=>P(x,y));if(!on(p[0][0],p[0][1]))continue;if(++turn%40===0)yield;const [r,q,b]=CROP[f.tone],mid=(a:number[],d:number[],t:number)=>[a[0]+(d[0]-a[0])*t,a[1]+(d[1]-a[1])*t];g.globalAlpha=.62*solid;g.fillStyle=`rgb(${r},${q},${b})`;g.beginPath();const e=p.map((a,k)=>mid(a,p[(k+2)%4],.035));e.forEach((a,k)=>{const d=e[(k+1)%4],s=mid(a,d,.12),t=mid(a,d,.88);k?g.lineTo(s[0],s[1]):g.moveTo(s[0],s[1]);g.lineTo(t[0],t[1]);const n=mid(d,e[(k+2)%4],.12);g.quadraticCurveTo(d[0],d[1],n[0],n[1]);});g.closePath();g.fill();
  if(f.rows&&px>9){g.globalAlpha=.22*solid;g.strokeStyle='rgb(70,62,34)';g.lineWidth=Math.max(.5,px*.035);g.beginPath();for(let k=1;k<f.rows*2;k++){const t=k/(f.rows*2),a=mid(e[0],e[3],t),d=mid(e[1],e[2],t);g.moveTo(a[0]+(d[0]-a[0])*.06,a[1]+(d[1]-a[1])*.06);g.lineTo(a[0]+(d[0]-a[0])*.94,a[1]+(d[1]-a[1])*.94);}g.stroke();}}
 yield;
 // ground worn by people round the houses, fading into the country; in richer towns, gardens behind them
 const homes=C.homes.map(o=>({o,p:P(o.x,o.y)})).filter(q=>on(q.p[0],q.p[1]));
 for(const [r,a] of [[1.5,.1],[1.12,.13],[.8,.16]])for(let k=0;k<homes.length;k+=160){g.globalAlpha=a*solid;g.fillStyle='rgb(150,136,104)';g.beginPath();for(const {o,p} of homes.slice(k,k+160))blob(p[0],p[1],px*r,o.id);g.fill('nonzero');yield;}
 g.globalAlpha=.34*solid;for(const [rich,col] of [[1,'rgb(104,122,70)'],[2,'rgb(88,122,62)']] as [number,string][]){g.fillStyle=col;g.beginPath();for(const {o,p} of homes){const z=o.spot;if(!z||C.rich[o.prov]!==rich||n01(o.id*1.7)>(rich===2?.9:.5))continue;const q=P(o.x-z.fx*S*.5,o.y-z.fy*S*.5);blob(q[0],q[1],px*(.34+n01(o.id)*.2),o.id+5);void p;}g.fill();}
 yield;
 for(const y of C.yards){const [x,b]=P(y.x,y.y);if(!on(x,b))continue;g.globalAlpha=.5*solid;g.fillStyle='rgb(134,126,110)';g.beginPath();blob(x,b,y.r*c*1.12,y.v);g.fill();g.globalAlpha=.55*solid;g.fillStyle='rgb(150,143,128)';g.beginPath();blob(x,b,y.r*c*.94,y.v+3);g.fill();}
 // a park is what the town can pay for: a dusty common, a green, or a garden with paths and a pond
 for(const k of C.parks){const [x,y]=P(k.x,k.y);if(!on(x,y))continue;const r=k.r*c;g.globalAlpha=.75*solid;g.fillStyle=['rgb(158,144,104)','rgb(118,134,78)','rgb(98,130,68)'][k.rich];g.beginPath();blob(x,y,r,k.v);g.fill();
  if(k.rich===0){g.globalAlpha=.3*solid;g.fillStyle='rgb(112,122,72)';g.beginPath();blob(x-r*.2,y+r*.15,r*.45,k.v+1);g.fill();}
  else{g.globalAlpha=.8*solid;g.strokeStyle='rgb(176,162,126)';g.lineWidth=Math.max(.7,px*.06);g.beginPath();const a=n01(k.v)*6.28;g.moveTo(x+Math.cos(a)*r*.95,y+Math.sin(a)*r*.95*flat);g.bezierCurveTo(x+Math.cos(a+.9)*r*.4,y+Math.sin(a+.9)*r*.4*flat,x-Math.cos(a+.7)*r*.4,y-Math.sin(a+.7)*r*.4*flat,x-Math.cos(a+.2)*r*.95,y-Math.sin(a+.2)*r*.95*flat);g.stroke();
   if(k.rich===2){const u=x+Math.cos(a+1.6)*r*.38,v=y+Math.sin(a+1.6)*r*.38*flat;g.fillStyle='rgb(150,146,112)';g.beginPath();blob(u,v,r*.36,k.v+2);g.fill();g.globalAlpha=.95*solid;g.fillStyle='rgb(70,104,116)';g.beginPath();blob(u,v,r*.29,k.v+2);g.fill();}}}
 yield;
 // the way from each door to the street
 if(px>9){g.globalAlpha=.5*solid;g.strokeStyle='rgb(170,156,124)';g.lineWidth=Math.max(.6,px*.085);g.beginPath();for(const {o,p} of homes){const z=o.spot;if(!z)continue;const q=P(o.x+z.fx*S*.62,o.y+z.fy*S*.62);g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);}g.stroke();}
 // the lanes between the houses, bending a little, as they were always drawn here
 g.globalAlpha=1;for(const [w,col,a] of [[.32,'rgb(104,84,50)',.42],[.2,'rgb(202,180,132)',.85]] as [number,string,number][]){g.globalAlpha=a*solid;g.strokeStyle=col;g.lineWidth=px*w;g.beginPath();for(const [ax,ay,bx,by] of C.lanes){const A=P(ax,ay+.3*S);if(!on(A[0],A[1]))continue;const B=P(bx,by+.3*S),M=P((ax+bx)/2+(by-ay)*.16,(ay+by)/2+.3*S-(bx-ax)*.16);g.moveTo(A[0],A[1]);g.quadraticCurveTo(M[0],M[1],B[0],B[1]);}g.stroke();yield;}
 // streets: a worn edge, then earth in small and poor towns or weathered asphalt in the rest
 const lines=C.streets.filter(s=>!s.main).map(s=>({s,p:s.pts.map(([x,y])=>P(x,y))})).filter(q=>on(q.p[0][0],q.p[0][1])||on(q.p[q.p.length-1][0],q.p[q.p.length-1][1])),pass=(w:number,a:number,dirt:string,tar:string)=>{for(const [paved,track] of [[false,true],[false,false],[true,false]]){g.globalAlpha=a*solid;g.strokeStyle=paved?tar:dirt;g.lineWidth=Math.max(.8,w*wide*(track?.55:1));g.beginPath();for(const {s,p} of lines){if(s.paved!==paved||s.track!==track)continue;g.moveTo(p[0][0],p[0][1]);for(let k=1;k<p.length-1;k++)g.quadraticCurveTo(p[k][0],p[k][1],(p[k][0]+p[k+1][0])/2,(p[k][1]+p[k+1][1])/2);g.lineTo(p[p.length-1][0],p[p.length-1][1]);}g.stroke();}};
 pass(1.6,.3,'rgb(128,108,74)','rgb(128,118,96)');pass(1.12,.55,'rgb(142,120,84)','rgb(140,134,120)');yield;pass(.86,.95,'rgb(170,148,108)','rgb(104,102,98)');pass(.4,.28,'rgb(190,170,130)','rgb(124,121,115)');
 g.globalAlpha=1;g.restore();}

// Quays and piers. Drawn after the roads, since the last road runs out onto them.
export function drawPorts(g:CanvasRenderingContext2D,C:City,P:Pt,c:number,on:(x:number,y:number,m?:number)=>boolean){const s=C.plan.size,px=s*c;g.save();g.lineCap='butt';
 C.plan.ports.forEach((o,i)=>{if(!o||!C.ports.includes(i))return;const {q,big}=o,t=[-q.dy,q.dx],[sx,sy]=P(q.x,q.y);if(!on(sx,sy,px*6))return;const at=(a:number,d:number)=>P(q.x+t[0]*a*s+q.dx*d*s,q.y+t[1]*a*s+q.dy*d*s);
  const quad=(a0:number,d0:number,a1:number,d1:number,col:string,drop=0)=>{const l=[at(a0,d0),at(a1,d0),at(a1,d1),at(a0,d1)];g.beginPath();l.forEach(([x,y],k)=>k?g.lineTo(x,y+drop):g.moveTo(x,y+drop));g.closePath();g.fillStyle=col;g.fill();};
  const wall=(a0:number,d0:number,a1:number,d1:number,h:number,col:string)=>{for(let k=h;k>0;k-=Math.max(.8,h/6))quad(a0,d0,a1,d1,col,k);};
  if(big){wall(-3.1,-2.4,3.1,.72,px*.16,'#6d6a62');quad(-3.1,-2.4,3.1,.72,'#a7a498');quad(-3.0,-.35,3.0,-.28,'#d9b64a');for(const d of [.02,.56]){quad(-3.0,d,3.0,d+.04,'#55565a');}
   g.strokeStyle='rgba(80,78,70,.35)';g.lineWidth=Math.max(.5,px*.02);g.beginPath();for(let a=-2.6;a<3;a+=.65){const [x,y]=at(a,-2.4),[u,v]=at(a,.72);g.moveTo(x,y);g.lineTo(u,v);}g.stroke();for(let a=-2.9;a<3;a+=.55){const [x,y]=at(a,.68);g.fillStyle='#3a3b3e';g.fillRect(x-px*.03,y-px*.05,px*.06,px*.07);}}
  else{wall(-.13,-.3,.13,2.5,px*.1,'#4f3a28');wall(-.55,2.35,.55,2.62,px*.1,'#4f3a28');quad(-.13,-.5,.13,2.5,'#a5825a');quad(-.55,2.35,.55,2.62,'#a5825a');if(px>8){g.strokeStyle='rgba(70,48,30,.6)';g.lineWidth=Math.max(.5,px*.025);g.beginPath();for(let d=-.4;d<2.4;d+=.14){const [x,y]=at(-.13,d),[u,v]=at(.13,d);g.moveTo(x,y);g.lineTo(u,v);}for(let a=-.5;a<.55;a+=.14){const [x,y]=at(a,2.35),[u,v]=at(a,2.62);g.moveTo(x,y);g.lineTo(u,v);}g.stroke();}}
 });g.restore();}
