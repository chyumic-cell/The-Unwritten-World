// Streets, pavements, parks, car parks and fields of the towns, and the quays by the sea, painted on the ground under the
// buildings. A picture only (see layout.ts).
import {inBlock,ALONG,DOWN,                              } from './layout.js';
                                      
const n01=(a       )=>{const v=Math.sin(a*12.9898)*43758.5453;return v-Math.floor(v);};
const CROPS=[['#b9ab5c','#a4954a'],['#8fa94e','#7a963f'],['#cfb96f','#bda55a'],['#6f9340','#5d8034'],['#a77f4c','#94703f']];
const CARS=['#b23a30','#3d6a96','#d8d4c8','#46484c','#c99a3a','#4f7a52'];
export function* drawStreets(g                         ,C     ,P   ,c       ,on                             ,solid       )                          {
 const p=C.plan,px=p.lot*c,all=C.blocks.filter(b=>{const [x,y]=P(b.x,b.y);return on(x,y);}),lone=(b      )=>b.use==='homes'&&(b.rough||b.hub>0&&b.homes<6),seen=all.filter(b=>!lone(b));g.save();g.lineCap='butt';g.lineJoin='miter';g.globalAlpha=1;
 const shape=(b      ,u0       ,v0       ,u1       ,v1       ,out=0)=>{g.beginPath();const Q=(u       ,v       )=>{const [x,y]=inBlock(p,b,u,v,out);return P(x,y);};const n=4;for(let i=0;i<=n;i++){const [x,y]=Q(u0+(u1-u0)*i/n,v0);i?g.lineTo(x,y):g.moveTo(x,y);}for(let i=n;i>=0;i--){const [x,y]=Q(u0+(u1-u0)*i/n,v1);g.lineTo(x,y);}g.closePath();};
 const line=(b      ,u0       ,v0       ,u1       ,v1       ,out=0)=>{const n=4;for(let i=0;i<=n;i++){const [x,y]=inBlock(p,b,u0+(u1-u0)*i/n,v0+(v1-v0)*i/n,out),[a,d]=P(x,y);i?g.lineTo(a,d):g.moveTo(a,d);}};
 const paved=(b      )=>b.hub===0&&C.plan.blocks[b.prov].length>3;let turn=0;const st=p.street;
 // fields first, so streets lie over their edges
 for(const b of seen)if(b.use==='field'){if(++turn%20===0)yield;const [a,d]=CROPS[b.v%CROPS.length],split=b.v%3?.5:1;g.globalAlpha=.9*solid;shape(b,0,0,1,1,st*.32);g.fillStyle='rgba(98,92,48,.55)';g.fill();shape(b,0,0,split,1,st*.2);g.fillStyle=a;g.fill();if(split<1){shape(b,.53,0,1,1,st*.2);g.fillStyle=CROPS[(b.v+2)%CROPS.length][0];g.fill();}
  if(px>7){g.strokeStyle=d;g.lineWidth=Math.max(.6,px*.07);g.beginPath();const rows=Math.round(9);for(let i=0;i<rows;i++)line(b,0,(i+.5)/rows,split,(i+.5)/rows,st*.1);g.stroke();if(split<1){g.strokeStyle=CROPS[(b.v+2)%CROPS.length][1];g.beginPath();for(let i=0;i<16;i++){const u=.55+i*.0285;line(b,u,0,u,1,st*.1);}g.stroke();}}}
 yield;g.globalAlpha=solid;
 // a few houses out in the country: a yard round each and a lane past their doors, no paving
 for(const b of all)if(lone(b)){for(let d=0;d<8;d++)if(b.lots&(1<<d)){const u=(d%4)/4,v=d<4?0:.5;shape(b,u,v,u+.25,v+.5,st*.1);g.fillStyle='rgba(92,84,48,.35)';g.fill();shape(b,u+.01,v+.02,u+.24,v+.48);g.fillStyle=b.v%2?'#8aa35c':'#7f9b55';g.fill();}}
 // the street round every block: neighbours share it, so the grid joins up by itself
 for(const [out,col,col2] of [[st*1.06,'rgba(60,56,46,.45)','rgba(110,92,60,.4)'],[st*.92,'#54565a','#a59878']]                            )for(const b of seen){if(b.use==='field')continue;if(++turn%40===0)yield;shape(b,0,0,1,1,out);g.fillStyle=paved(b)?col:col2;g.fill();}
 for(const b of seen){if(b.use==='field'||!paved(b))continue;if(++turn%30===0)yield;const m=st*.5;
  if(px>8){g.strokeStyle='rgba(240,238,226,.8)';g.lineWidth=Math.max(.5,px*.035);g.setLineDash([px*.16,px*.16]);g.beginPath();for(const v of [0,1])line(b,.02,v,.98,v,m*(v?1:1));for(const u of [0,1])line(b,u,.04,u,.96,m);g.stroke();g.setLineDash([]);}
  if(px>14){/* zebra stripes at the corners */g.strokeStyle='rgba(240,238,226,.75)';g.lineWidth=px*.05;g.beginPath();const w=st/(p.lot*4);for(const u of [-w*.05,1+w*.05])for(let k=0;k<4;k++){const v=-(st*.2+k*st*.17)/(p.lot*2);line(b,u-w*.12,v,u+w*.12,v);}g.stroke();}}
 // pavements, then what lies inside
 for(const b of seen){if(b.use==='field')continue;if(++turn%30===0)yield;const hard=paved(b);shape(b,0,0,1,1,st*.17);g.fillStyle=hard?'#bdb7a8':'#b3a47e';g.fill();shape(b,0,0,1,1,st*.03);
  g.fillStyle=b.use==='park'?'#6d9a4b':b.use==='homes'?(b.homes>6&&hard&&b.v%3===0?'#b0aa9a':b.v%2?'#8aa35c':'#7f9b55'):b.use==='work'||b.use==='shops'?'#8d8b84':'#a9a493';g.fill();
  if(b.use==='homes'&&px>9){g.strokeStyle='rgba(120,96,62,.55)';g.lineWidth=Math.max(.5,px*.03);g.beginPath();line(b,0,.5,1,.5);for(const u of [.25,.5,.75])line(b,u,0,u,1);g.stroke();}
  if(b.use==='shops'){shape(b,.01,.52,.99,.98);g.fillStyle='#606266';g.fill();if(px>7){g.strokeStyle='rgba(240,238,226,.8)';g.lineWidth=Math.max(.5,px*.03);g.beginPath();for(let i=0;i<=16;i++){line(b,.04+i*.0575,.56,.04+i*.0575,.7);line(b,.04+i*.0575,.82,.04+i*.0575,.96);}g.stroke();
    for(let i=0;i<16;i++)for(const v of [.565,.825])if(n01(b.v+i*3.1+v*40)<.5){shape(b,.052+i*.0575,v,.084+i*.0575,v+.125);g.fillStyle=CARS[Math.floor(n01(b.v*2.3+i+v)*CARS.length)];g.fill();shape(b,.056+i*.0575,v+.035,.08+i*.0575,v+.075);g.fillStyle='rgba(20,26,32,.7)';g.fill();}}}
  if(b.use==='park'){const [x,y]=P(...(inBlock(p,b,.5,.5)                   ));g.strokeStyle='#c9b78c';g.lineWidth=Math.max(.8,px*.11);g.beginPath();line(b,0,0,.38,.4);line(b,1,0,.62,.4);line(b,0,1,.38,.6);line(b,1,1,.62,.6);g.stroke();g.beginPath();g.ellipse(x,y,px*.62,px*.42,-.3,0,7);g.fillStyle='#c9b78c';g.fill();g.beginPath();g.ellipse(x,y,px*.46,px*.3,-.3,0,7);g.fillStyle=b.v%2?'#4f86a4':'#86a85a';g.fill();
   if(b.v%2&&px>8){g.beginPath();g.ellipse(x-px*.1,y-px*.06,px*.2,px*.08,-.3,0,7);g.fillStyle='rgba(220,236,240,.45)';g.fill();}}}
 g.globalAlpha=1;g.restore();}

// Quays and piers. Drawn after the roads, since the last road runs out onto them.
export function drawPorts(g                         ,C     ,P   ,c       ,on                                       ){const s=C.plan.size,px=s*c;g.save();g.lineCap='butt';
 C.plan.ports.forEach((o,i)=>{if(!o||!C.things.some(t=>t.at<0&&t.prov===i))return;const {q,big}=o,t=[-q.dy,q.dx],[sx,sy]=P(q.x,q.y);if(!on(sx,sy,px*6))return;const at=(a       ,d       )=>P(q.x+t[0]*a*s+q.dx*d*s,q.y+t[1]*a*s+q.dy*d*s);
  const quad=(a0       ,d0       ,a1       ,d1       ,col       ,drop=0)=>{const l=[at(a0,d0),at(a1,d0),at(a1,d1),at(a0,d1)];g.beginPath();l.forEach(([x,y],k)=>k?g.lineTo(x,y+drop):g.moveTo(x,y+drop));g.closePath();g.fillStyle=col;g.fill();};
  const wall=(a0       ,d0       ,a1       ,d1       ,h       ,col       )=>{for(let k=h;k>0;k-=Math.max(.8,h/6))quad(a0,d0,a1,d1,col,k);};
  if(big){wall(-3.1,-2.4,3.1,.72,px*.16,'#6d6a62');quad(-3.1,-2.4,3.1,.72,'#a7a498');quad(-3.0,-.35,3.0,-.28,'#d9b64a');for(const d of [.02,.56]){quad(-3.0,d,3.0,d+.04,'#55565a');}
   g.strokeStyle='rgba(80,78,70,.35)';g.lineWidth=Math.max(.5,px*.02);g.beginPath();for(let a=-2.6;a<3;a+=.65){const [x,y]=at(a,-2.4),[u,v]=at(a,.72);g.moveTo(x,y);g.lineTo(u,v);}g.stroke();for(let a=-2.9;a<3;a+=.55){const [x,y]=at(a,.68);g.fillStyle='#3a3b3e';g.fillRect(x-px*.03,y-px*.05,px*.06,px*.07);}}
  else{wall(-.13,-.3,.13,2.5,px*.1,'#4f3a28');wall(-.55,2.35,.55,2.62,px*.1,'#4f3a28');quad(-.13,-.5,.13,2.5,'#a5825a');quad(-.55,2.35,.55,2.62,'#a5825a');if(px>8){g.strokeStyle='rgba(70,48,30,.6)';g.lineWidth=Math.max(.5,px*.025);g.beginPath();for(let d=-.4;d<2.4;d+=.14){const [x,y]=at(-.13,d),[u,v]=at(.13,d);g.moveTo(x,y);g.lineTo(u,v);}for(let a=-.5;a<.55;a+=.14){const [x,y]=at(a,2.35),[u,v]=at(a,2.62);g.moveTo(x,y);g.lineTo(u,v);}g.stroke();}}
 });g.restore();}
void ALONG;void DOWN;
