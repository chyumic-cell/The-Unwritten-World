// A siege as a show on the map: the besiegers fire at the town, shells burst among its houses and smoke drifts up, and
// every half minute or so a plane crosses and drops a bomb that ends in a small mushroom cloud and drops a bomb. Only pictures: none of it changes the siege itself. Bursts, smoke and
// flames are drawn as a few flat-shaded facets with a dark edge, like the low-poly soldiers and vehicles.
import {drawPlane} from './troops.ts';
const rnd=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const edge=(a:number)=>`rgba(30,22,16,${(.55*a).toFixed(2)})`;

// A faceted ball: a ring of points around (x,y), each slice of the fan a little lighter or darker, lit from the top left.
function facets(c:CanvasRenderingContext2D,x:number,y:number,r:number,n:number,seed:number,base:number[],alpha:number,squash=1){
 const pts:number[][]=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2+rnd(seed+i)*.4,rr=r*(.78+rnd(seed*3+i)*.34);pts.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr*squash]);}
 for(let i=0;i<n;i++){const j=(i+1)%n,mid=(i+.5)/n*Math.PI*2,lit=.78+.42*Math.max(0,-Math.cos(mid+.8));
  c.fillStyle=`rgba(${Math.min(255,base[0]*lit)|0},${Math.min(255,base[1]*lit)|0},${Math.min(255,base[2]*lit)|0},${alpha})`;c.beginPath();c.moveTo(x,y);c.lineTo(pts[i][0],pts[i][1]);c.lineTo(pts[j][0],pts[j][1]);c.closePath();c.fill();}
 c.strokeStyle=edge(alpha);c.lineWidth=Math.max(.8,r*.06);c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.stroke();}

// A shell burst built like the smoke: a few faceted fireballs that swell and cool from white-yellow through orange to dark
// smoke, bits of debris thrown out on arcs, and the grey cloud rising and fading after.
function burst(c:CanvasRenderingContext2D,x:number,y:number,u:number,ph:number,seed:number,big=1){
 const fire=(q:number)=>q<.25?[255,246,200]:q<.5?[255,196,80]:q<.75?[236,112,40]:[150,70,40];
 if(ph<.16){const q=ph/.16;
  for(let j=0;j<5;j++){const a=rnd(seed+j)*Math.PI*2,d=u*.18*big*q*(j?1:0),r=u*(.1+q*.16)*big*(j?.7:1),cool=Math.min(1,q*1.6+j*.1);
   facets(c,x+Math.cos(a)*d,y+Math.sin(a)*d*.6-q*u*.15*big,r,7,seed*7+j,fire(cool),1-q*.35,.85);}
  for(let j=0;j<6;j++){const a=-Math.PI*(.1+.8*rnd(seed*3+j)),sp=u*(.5+rnd(seed+j*5)*.6)*big,dx=Math.cos(a)*sp*q,dy=Math.sin(a)*sp*q+q*q*u*.9*big,s=Math.max(1.2,u*.05*big);
   c.fillStyle=`rgba(46,38,30,${1-q})`;c.beginPath();c.moveTo(x+dx,y+dy-s);c.lineTo(x+dx+s,y+dy);c.lineTo(x+dx,y+dy+s*.7);c.lineTo(x+dx-s*.8,y+dy);c.closePath();c.fill();}} /* debris */
 const sm=Math.max(0,ph-.08)/.92;if(sm>0)for(let j=0;j<4;j++){const g=78+j*16,heat=Math.max(0,.15-sm)/.15;facets(c,x+(j-1.5)*u*.16*big*(1+sm),y-sm*u*1.4*big-j*u*.1-u*.1*big,u*(.17+sm*.42)*big*(j%2?.85:1),7,seed+j*7,[g+heat*90,g-4+heat*30,g-10],.85*(1-sm),.9);}}
// A small mushroom cloud, p from 0 to 1: a white flash and a ring of dust, then a stem rising into a rolling cap that
// cools from fire to grey and fades.
function mushroom(c:CanvasRenderingContext2D,x:number,y:number,u:number,p:number,seed:number){
 if(p<.12){const q=p/.12;facets(c,x,y-u*.1,u*(.3+q*.6),9,seed,[255,250,220],1-q*.5,.8);}
 const ring=Math.min(1,p*2.2);c.strokeStyle=`rgba(200,184,150,${.7*(1-ring)})`;c.lineWidth=Math.max(1,u*.07);c.beginPath();c.ellipse(x,y+u*.05,u*(.3+ring*1.3),u*(.1+ring*.42),0,0,7);c.stroke();
 const rise=Math.min(1,p*1.8),top=y-u*(.25+rise*1.5),fade=p<.65?1:1-(p-.65)/.35,heat=Math.max(0,1-p*2.2),tone=(g:number)=>[Math.round(g+heat*(255-g)),Math.round(g-6+heat*(150-g)),Math.round(g-14+heat*(60-g))];
 for(let s=0;s<5;s++){const v=s/5,cy=y-(y-top)*v,w=u*(.16+.06*Math.sin(p*9+s));facets(c,x+Math.sin(s*1.7+p*4)*u*.04,cy,w,6,seed+s,tone(120+s*6),.85*fade,1.2);} /* the stem */
 for(let s=0;s<7;s++){const a=s/7*Math.PI*2+p*1.5,rr=u*(.25+rise*.4),cx=x+Math.cos(a)*rr,cy=top+Math.sin(a)*rr*.35-u*.05;facets(c,cx,cy,u*(.2+rise*.22),7,seed*3+s,tone(110+(s%3)*14),.9*fade,.8);} /* the rolling cap */
 facets(c,x,top-u*.12,u*(.25+rise*.25),8,seed+40,tone(140),.9*fade,.8);
 c.fillStyle=`rgba(${tone(90).join(',')},${.6*fade})`;c.beginPath();c.ellipse(x,top+u*.1,u*(.35+rise*.45),u*.08,0,0,7);c.fill(); /* its dark underside */}

// tx,ty: the town on screen; phi,r: the side and radius of the besiegers' half circle; u: a soldier's size; t: seconds;
// seed: the army's number; modern: an army with motors brings shells and a plane; color: the besiegers' side colour.
// air: where the plane is put to be drawn later, above every unit and hill (the renderer draws it last)
export function drawSiege(c:CanvasRenderingContext2D,tx:number,ty:number,phi:number,r:number,u:number,t:number,seed:number,modern:boolean,color='#888888',tilt=35,air?:(()=>void)[]){
 c.save();c.lineCap='round';
 /* the map's camera: ground squashed by cos(tilt), heights by sin(tilt), as the soldiers and houses are drawn */
 const rad=Math.max(5,tilt)*Math.PI/180,UP=Math.sin(rad)/Math.sin(35*Math.PI/180),FL=Math.cos(rad)/Math.cos(35*Math.PI/180);
 // fires that keep burning, flat-faceted like the smoke: each flame is a tall shard of a few flat facets (lit left, shaded
 // right), orange round a yellow core, a dark-red rim. Its points jump to new places twelve times a second, a stepped
 // flicker like the old sprite games; some fires stand behind the town and some in front
 const shard=(x:number,y:number,w:number,hh:number,lean:number,s:number,col:number[],rim:boolean,body=true)=>{
  const j=(k:number)=>rnd(s*13+k)-.5,tx2=x+lean*hh+j(1)*w*.8,top=[tx2,y-hh*(.9+j(2)*.25)],
   l1=[x-w,y],l2=[x-w*.9+j(3)*w*.5+lean*hh*.35,y-hh*.42],l3=[x-w*.45+j(4)*w*.4+lean*hh*.7,y-hh*.72],
   r1=[x+w,y],r2=[x+w*.85+j(5)*w*.5+lean*hh*.35,y-hh*.38],r3=[x+w*.4+j(6)*w*.4+lean*hh*.7,y-hh*.66],mid=[x+lean*hh*.3,y-hh*.25];
  const poly=(pts:number[][],k:number)=>{c.fillStyle=`rgb(${col.map(v=>Math.min(255,Math.round(v*k))).join(',')})`;c.beginPath();pts.forEach((p,n)=>n?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill();};
  const out=[l1,l2,l3,top,r3,r2,r1];
  if(rim){c.fillStyle='rgba(120,30,14,.95)';c.beginPath();out.forEach((p,n)=>{const q=[p[0]+(p[0]-x)*.12,p[1]+(p[1]-y)*.08+(n===0||n===6?0:-1)];n?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]);});c.closePath();c.fill();}
  if(!body)return;poly([l1,l2,mid],1.05);poly([l2,l3,top,mid],1.12);poly([mid,top,r3,r2],.9);poly([mid,r2,r1,l1],.82);};
 const fireAt=(back:boolean)=>{const step=Math.floor(t*12);for(let k=0;k<3;k++){const x=tx+(rnd(seed*9+k)-.5)*u*1.8,y=ty+(k===0?-.25:k===1?.18:(rnd(seed*7+k)-.5)*.5)*u*FL;if((y<ty)!==back)continue;
  const size=.75+rnd(seed*5+k)*.35,wind=(rnd(seed+k*3)-.5)*.3,s=step*7+k*31+seed;
  c.fillStyle='rgba(60,24,10,.55)';c.beginPath();c.ellipse(x,y,u*.32*size,u*.32*size*.62*FL,0,0,7);c.fill(); /* the burnt patch it stands on, lying flat on the ground */
  c.fillStyle='rgba(255,140,40,.35)';c.beginPath();c.ellipse(x,y,u*.22*size,u*.22*size*.62*FL,0,0,7);c.fill(); /* embers */
  const sp=(t*.35+k*.5)%1;facets(c,x,y-(u*.7*size+sp*u*.6)*UP,u*(.12+sp*.12),6,seed+k,[96,92,86],.55*(1-sp)); /* its smoke, behind the flames */
  const fl=([[-.16,.62,.11],[.15,.55,.1],[0,1,.15]] as number[][]).map(([dx,hk,wk])=>({x:x+dx*u*size,y:y+(hk<1?-.04:.03)*u*size*FL/* the side flames a little behind, the tall one in front */,hh:u*.62*size*hk*(.85+rnd(s+dx*50)*.3)*UP,w:u*wk*size,s:s+dx*40}));
  for(const f of fl)shard(f.x,f.y,f.w,f.hh,wind,f.s,[236,104,30],true,false); /* one dark rim round the whole blaze */
  for(const f of fl)shard(f.x,f.y,f.w,f.hh,wind,f.s,[236,104,30],false);
  for(const f of fl)shard(f.x,f.y,f.w*.5,f.hh*.55,wind,f.s+3,[255,214,72],false);}};
 fireAt(true); /* the fires behind, under the smoke and shells */
 // shots from the half circle toward the walls
 for(let k=0;k<6;k++){const per=.9+rnd(seed+k)*.8,ph=(t/per+rnd(seed*3+k))%1;if(ph>.35)continue;const p=ph/.35,
   th=phi+(rnd(seed+k*7)-.5)*2.7,sx=tx+Math.cos(th)*r,sy=ty+Math.sin(th)*r*.5-u*.6,ex=tx+(rnd(seed+k*13+Math.floor(t/per))-.5)*u*1.4,ey=ty-u*.2+(rnd(seed+k*17)-.5)*u*.6,
   x0=sx+(ex-sx)*p,y0=sy+(ey-sy)*p,x1=sx+(ex-sx)*Math.min(1,p+.18),y1=sy+(ey-sy)*Math.min(1,p+.18);
  c.strokeStyle=modern?'rgba(255,224,120,.95)':'rgba(70,50,30,.9)';c.lineWidth=modern?1.8:1.3;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();}
 // a barrage: shells landing among the houses, one after another
 for(let k=0;k<5;k++){const per=1.6+rnd(seed*5+k)*1.4,cyc=Math.floor(t/per+rnd(seed+k*3)),ph=(t/per+rnd(seed+k*3))%1;
  burst(c,tx+(rnd(cyc*31+k+seed)-.5)*u*2.2,ty-u*.1+(rnd(cyc*17+k+seed)-.5)*u*.9,u,ph,cyc*13+k);}
 fireAt(false); /* the fires in front of the town, over the smoke */
 // a plane crosses about every thirty seconds and drops a bomb on the town
 if(modern){const fly=()=>{c.save();c.lineCap='round';const per=30,cyc=Math.floor((t+rnd(seed)*per)/per),ph=((t+rnd(seed)*per)%per)/per,F=.15/* the pass lasts 4.5 seconds */;if(ph<F){const q=ph/F,dir=rnd(seed*2+cyc)>.5?1:-1,span=u*9,
   px=tx-dir*span/2+dir*span*q,py=ty-(u*3.4+Math.sin(q*3)*u*.15)*UP;/* well above the rooftops and the hills */
  c.fillStyle='rgba(0,0,0,.2)';c.beginPath();c.ellipse(px,ty+u*.3*FL,u*.55,u*.16*FL,0,0,7);c.fill(); // its shadow on the ground
  drawPlane(c,px,py,u,dir,color,tilt);
  const drop=(q-.42)/.16;if(drop>0&&drop<1){/* it leaves the plane's belly where the plane was at .42 and falls forward onto the town */const bx0=tx-dir*span*.08,by0=ty-(u*3.4+Math.sin(.42*3)*u*.15)*UP-u*1.6*.48*Math.sin(rad)/* the body sits this far above its point on the map */,bx=bx0+(tx-bx0)*drop,by=by0+(ty-by0)*drop*drop;c.fillStyle='#3a3a36';c.strokeStyle=edge(1);c.lineWidth=1;c.beginPath();c.moveTo(bx,by-u*.14);c.lineTo(bx+u*.06,by);c.lineTo(bx,by+u*.1);c.lineTo(bx-u*.06,by);c.closePath();c.fill();c.stroke();}}
  const boom=(ph-F*.58)/(F*1.2);/* where the bomb lands: a flash, then a small mushroom cloud, only for show */if(boom>0&&boom<1)mushroom(c,tx,ty-u*.05,u,boom,cyc*7+seed);c.restore();};if(air)air.push(fly);else fly();}
 c.restore();}
