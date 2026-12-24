// A siege as a show on the map: the besiegers fire at the town, shells burst among its houses and smoke drifts up, and
// now and then a plane crosses and drops a bomb. Only pictures: none of it changes the siege itself. Bursts, smoke and
// flames are drawn as a few flat-shaded facets with a dark edge, like the low-poly soldiers and vehicles.
import {drawPlane} from './troops.js';
const rnd=(n       )=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const edge=(a       )=>`rgba(30,22,16,${(.55*a).toFixed(2)})`;

// A faceted ball: a ring of points around (x,y), each slice of the fan a little lighter or darker, lit from the top left.
function facets(c                         ,x       ,y       ,r       ,n       ,seed       ,base         ,alpha       ,squash=1){
 const pts           =[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2+rnd(seed+i)*.4,rr=r*(.78+rnd(seed*3+i)*.34);pts.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr*squash]);}
 for(let i=0;i<n;i++){const j=(i+1)%n,mid=(i+.5)/n*Math.PI*2,lit=.78+.42*Math.max(0,-Math.cos(mid+.8));
  c.fillStyle=`rgba(${Math.min(255,base[0]*lit)|0},${Math.min(255,base[1]*lit)|0},${Math.min(255,base[2]*lit)|0},${alpha})`;c.beginPath();c.moveTo(x,y);c.lineTo(pts[i][0],pts[i][1]);c.lineTo(pts[j][0],pts[j][1]);c.closePath();c.fill();}
 c.strokeStyle=edge(alpha);c.lineWidth=Math.max(.8,r*.06);c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.stroke();}

// A shell burst: a spiky orange star with a yellow core, then a cluster of grey smoke facets rising and fading.
function burst(c                         ,x       ,y       ,u       ,ph       ,seed       ,big=1){
 if(ph<.16){const q=ph/.16,r=u*(.25+q*.55)*big,n=9;
  c.fillStyle=`rgba(230,96,40,${1-q*.6})`;c.beginPath();for(let i=0;i<n*2;i++){const a=i/(n*2)*Math.PI*2,rr=i%2?r*.55:r*(1+rnd(seed+i)*.35);i?c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr*.8):c.moveTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr*.8);}c.closePath();c.fill();c.strokeStyle=edge(1);c.lineWidth=Math.max(.8,u*.03);c.stroke();
  facets(c,x,y,r*.6,6,seed+5,[255,200,70],1-q*.5,.85);facets(c,x,y,r*.28,5,seed+9,[255,250,200],1-q*.3,.85);}
 const sm=Math.max(0,ph-.08);if(sm>0)for(let j=0;j<3;j++){const g=95+j*18;facets(c,x+(j-1)*u*.2*big*(1+sm),y-sm*u*1.3*big-j*u*.12,u*(.16+sm*.4)*big,6,seed+j*7,[g,g-4,g-10],.8*(1-sm));}}

// tx,ty: the town on screen; phi,r: the side and radius of the besiegers' half circle; u: a soldier's size; t: seconds;
// seed: the army's number; modern: an army with motors brings shells and a plane; color: the besiegers' side colour.
export function drawSiege(c                         ,tx       ,ty       ,phi       ,r       ,u       ,t       ,seed       ,modern        ,color='#888888',tilt=35){
 c.save();c.lineCap='round';
 // shots from the half circle toward the walls
 for(let k=0;k<6;k++){const per=.9+rnd(seed+k)*.8,ph=(t/per+rnd(seed*3+k))%1;if(ph>.35)continue;const p=ph/.35,
   th=phi+(rnd(seed+k*7)-.5)*2.7,sx=tx+Math.cos(th)*r,sy=ty+Math.sin(th)*r*.5-u*.6,ex=tx+(rnd(seed+k*13+Math.floor(t/per))-.5)*u*1.4,ey=ty-u*.2+(rnd(seed+k*17)-.5)*u*.6,
   x0=sx+(ex-sx)*p,y0=sy+(ey-sy)*p,x1=sx+(ex-sx)*Math.min(1,p+.18),y1=sy+(ey-sy)*Math.min(1,p+.18);
  c.strokeStyle=modern?'rgba(255,224,120,.95)':'rgba(70,50,30,.9)';c.lineWidth=modern?1.8:1.3;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();}
 // a barrage: shells landing among the houses, one after another
 for(let k=0;k<5;k++){const per=1.6+rnd(seed*5+k)*1.4,cyc=Math.floor(t/per+rnd(seed+k*3)),ph=(t/per+rnd(seed+k*3))%1;
  burst(c,tx+(rnd(cyc*31+k+seed)-.5)*u*2.2,ty-u*.1+(rnd(cyc*17+k+seed)-.5)*u*.9,u,ph,cyc*13+k);}
 // fires that keep burning: flickering faceted flames with a thread of smoke
 for(let k=0;k<2;k++){const x=tx+(rnd(seed*9+k)-.5)*u*1.6,y=ty+(rnd(seed*7+k)-.5)*u*.5,f=.75+.25*Math.sin(t*9+k*2),h=u*.5*f;
  for(const [dx,hh,col] of [[-.09,.75,[220,80,30]],[.08,.6,[235,110,35]],[0,1,[250,170,50]],[0,.55,[255,230,120]]]                              ){c.fillStyle=`rgb(${col.join(',')})`;c.beginPath();c.moveTo(x+dx*u-u*.09,y);c.lineTo(x+dx*u,y-h*hh);c.lineTo(x+dx*u+u*.09,y);c.closePath();c.fill();}
  c.strokeStyle=edge(1);c.lineWidth=Math.max(.8,u*.03);c.beginPath();c.moveTo(x-u*.18,y);c.lineTo(x,y-h);c.lineTo(x+u*.17,y);c.stroke();
  const sp=(t*.4+k*.5)%1;facets(c,x+Math.sin(t+k)*u*.1,y-u*.6-sp*u*.6,u*(.12+sp*.12),6,seed+k,[96,92,86],.6*(1-sp));}
 // a plane crosses every few seconds and drops a bomb on the town
 if(modern){const per=9,cyc=Math.floor((t+rnd(seed)*per)/per),ph=((t+rnd(seed)*per)%per)/per;if(ph<.5){const q=ph/.5,dir=rnd(seed*2+cyc)>.5?1:-1,span=u*9,
   px=tx-dir*span/2+dir*span*q,py=ty-u*1.6+Math.sin(q*3)*u*.15;
  c.fillStyle='rgba(0,0,0,.2)';c.beginPath();c.ellipse(px,ty+u*.3,u*.55,u*.12,0,0,7);c.fill(); // its shadow on the ground
  drawPlane(c,px,py,u,dir,color,tilt);
  const drop=(q-.42)/.16;if(drop>0&&drop<1){const by0=py-u*.9,by=by0+(ty-by0)*drop*drop;c.fillStyle='#3a3a36';c.strokeStyle=edge(1);c.lineWidth=1;c.beginPath();c.moveTo(tx,by-u*.14);c.lineTo(tx+u*.06,by);c.lineTo(tx,by+u*.1);c.lineTo(tx-u*.06,by);c.closePath();c.fill();c.stroke();}}
  const boom=(ph-.58)/.3;if(boom>0&&boom<1)burst(c,tx,ty-u*.1,u,boom*.6,cyc*7+seed,1.8);}
 c.restore();}
