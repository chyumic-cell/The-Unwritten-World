// Soldiers on the map: a handful of figures stands for a whole host, drawn in the way its people fight. Each of the twenty
// ways has its own headgear, weapons, vehicles and shape of the group on the march. Sizes are for watching, not to scale:
// the figures stand taller than the houses, and the true number is written under them.
                                    
const INK='#0b1c24',SKIN=['#e6bf98','#c99467','#a8744a','#7a5034'];
const shade=(hex       ,k       )=>{const n=parseInt(hex.slice(1),16),f=(v       )=>Math.max(0,Math.min(255,Math.round(v*k)));return `rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`;};
// How many figures stand for a host: a few for a band, never more than nine for the greatest army.
export const figuresFor=(n       )=>n<100?3:n<400?4:n<1500?5:n<5000?6:n<15000?7:n<50000?8:9;
// Where each figure stands in the group, in figure heights; x forward, y down the screen.
function formation(form       ,n       ,seed       )           {const out           =[],r=(k       )=>{const v=Math.sin(seed*91.7+k*12.9898)*43758.5453;return v-Math.floor(v);};
 const grid=(cols       ,dx       ,dy       ,skew=0)=>{const rows=Math.ceil(n/cols);for(let i=0;i<n;i++){const row=Math.floor(i/cols),col=i%cols,inRow=Math.min(cols,n-row*cols);out.push([(col-(inRow-1)/2)*dx+row*skew,(row-(rows-1)/2)*dy]);}};
 switch(form){
  case 'block':grid(3,.36,.2);break;
  case 'ranks':grid(Math.ceil(n/2),.42,.24);break;
  case 'line':grid(n,.44,0);break;
  case 'squares':for(let i=0;i<n;i++){const sq=i%2,k=Math.floor(i/2);out.push([(sq?.55:-.55)+(k%2-.5)*.3,(Math.floor(k/2)-.5)*.2]);}break;
  case 'wedge':for(let i=0;i<n;i++){const row=Math.floor((Math.sqrt(8*i+1)-1)/2),k=i-row*(row+1)/2;out.push([-row*.34,(k-row/2)*.3]);}break;
  case 'column':for(let i=0;i<n;i++)out.push([-Math.floor(i/2)*.42,(i%2-.5)*.24]);break;
  case 'crescent':for(let i=0;i<n;i++){const t=n>1?i/(n-1)*2-1:0;out.push([t*t*.7-.3,t*.42]);}break;
  case 'ring':for(let i=0;i<n;i++){const a=i/n*Math.PI*2;out.push([Math.cos(a)*.62,Math.sin(a)*.3]);}break;
  case 'stagger':for(let i=0;i<n;i++)out.push([(i-(n-1)/2)*.4,(i%2?.16:-.1)]);break;
  case 'pairs':for(let i=0;i<n;i++){const k=Math.floor(i/2);out.push([(k-(Math.ceil(n/2)-1)/2)*.8+(i%2)*.2,(i%2?.14:-.08)+(r(i)-.5)*.2]);}break;
  case 'guns':grid(Math.ceil(n/2),.6,.26);break;
  case 'crowd':for(let i=0;i<n;i++)out.push([(r(i)-.5)*(.9+n*.12),(r(i+40)-.5)*.42]);break;
  case 'scatter':for(let i=0;i<n;i++)out.push([(r(i)-.5)*(1.2+n*.16),(r(i+40)-.5)*.55]);break;
  default:for(let i=0;i<n;i++)out.push([(r(i)-.5)*(1+n*.14),(r(i+40)-.5)*.5]);} // swarm
 return out.map(([x,y])=>[x*1.45,y*1.2]);}
// One soldier, feet at the origin, facing right, one unit tall.
function soldier(c                         ,L     ,color       ,step       ,u       ){const lw=Math.max(.06,1.1/u);c.lineWidth=lw;c.strokeStyle=INK;c.lineJoin='round';c.lineCap='round';
 const sw=Math.sin(step)*.13,dark=shade(color,.55);
 // legs
 c.strokeStyle=INK;c.lineWidth=.13;for(const s of [sw,-sw]){c.beginPath();c.moveTo(0,-.4);c.lineTo(s,0);c.stroke();}c.strokeStyle=dark;c.lineWidth=.08;for(const s of [sw,-sw]){c.beginPath();c.moveTo(0,-.4);c.lineTo(s,-.02);c.stroke();}
 if(L.ride==='skis'){c.strokeStyle='#6b4a2a';c.lineWidth=.06;c.beginPath();c.moveTo(-.32,.01);c.lineTo(.36,.01);c.quadraticCurveTo(.44,.01,.46,-.06);c.stroke();}
 c.lineWidth=lw;c.strokeStyle=INK;
 if(L.cloak){c.fillStyle=L.cloak;c.beginPath();c.moveTo(-.04,-.78);c.lineTo(-.24,-.3);c.lineTo(.12,-.32);c.closePath();c.fill();c.stroke();}
 // body
 c.fillStyle=color;c.beginPath();c.roundRect(-.14,-.8,.28,.44,.07);c.fill();c.stroke();
 c.fillStyle=dark;c.fillRect(-.13,-.42,.26,.06);
 // head
 const skin=SKIN[L.skin]||SKIN[0];c.fillStyle=skin;c.beginPath();c.arc(.01,-.9,.11,0,7);c.fill();c.stroke();
 hat(c,L.head,color);
 weapon(c,L.arm,color,step);}
function hat(c                         ,h       ,color       ){c.save();const f=(fill       ,draw         )=>{c.fillStyle=fill;c.beginPath();draw();c.fill();c.stroke();};
 switch(h){
  case 'goggles':f('#5a4a38',()=>c.arc(.01,-.93,.12,Math.PI,0));f('#9fe0ff',()=>c.roundRect(.02,-.94,.1,.05,.02));c.strokeStyle='#d8c08a';c.lineWidth=.05;c.beginPath();c.moveTo(-.08,-.83);c.lineTo(-.25,-.86);c.stroke();break;
  case 'crest':f('#9aa3a8',()=>c.arc(.01,-.92,.125,Math.PI,0));f('#c23b30',()=>{c.moveTo(-.12,-1.03);c.quadraticCurveTo(.02,-1.17,.14,-1.02);c.lineTo(.08,-1.0);c.quadraticCurveTo(.0,-1.08,-.08,-1.0);});break;
  case 'visor':f('#7d868c',()=>c.roundRect(-.12,-1.04,.25,.22,.06));c.fillStyle=INK;c.fillRect(.02,-.95,.11,.03);break;
  case 'brodie':f('#6e7650',()=>c.ellipse(.01,-.97,.2,.05,0,0,7));f('#6e7650',()=>c.arc(.01,-.97,.11,Math.PI,0));break;
  case 'hood':f('#3d4a32',()=>{c.moveTo(-.14,-.82);c.quadraticCurveTo(-.15,-1.08,.04,-1.06);c.quadraticCurveTo(.16,-1.0,.13,-.88);c.lineTo(.08,-.92);c.quadraticCurveTo(.02,-.99,-.06,-.86);});break;
  case 'cap':f(shade(color,.6),()=>c.roundRect(-.1,-1.03,.21,.09,.03));f(INK,()=>c.roundRect(.05,-.95,.12,.025,.01));break;
  case 'rag':f('#b8462f',()=>{c.moveTo(-.11,-.92);c.quadraticCurveTo(.01,-1.06,.12,-.93);c.lineTo(-.11,-.92);});c.strokeStyle='#b8462f';c.lineWidth=.04;c.beginPath();c.moveTo(-.1,-.93);c.lineTo(-.2,-.86);c.stroke();break;
  case 'wrap':f('#e6dcc4',()=>c.arc(.01,-.93,.13,Math.PI*.95,Math.PI*.05));f('#e6dcc4',()=>c.roundRect(-.02,-.88,.14,.07,.02));break;
  case 'hardhat':f('#f2c230',()=>c.arc(.01,-.93,.13,Math.PI,0));f('#f2c230',()=>c.roundRect(-.15,-.94,.31,.03,.01));break;
  case 'fur':f('#8a6a48',()=>c.roundRect(-.12,-1.06,.25,.13,.06));break;
  case 'horns':f('#6a7f9a',()=>c.arc(.01,-.93,.12,Math.PI,0));f('#efe6cf',()=>{c.moveTo(-.1,-.98);c.quadraticCurveTo(-.2,-1.04,-.18,-1.14);c.quadraticCurveTo(-.12,-1.06,-.06,-1.02);});f('#efe6cf',()=>{c.moveTo(.11,-.98);c.quadraticCurveTo(.21,-1.04,.19,-1.14);c.quadraticCurveTo(.13,-1.06,.07,-1.02);});break;
  case 'skull':f('#eee8d8',()=>c.arc(.01,-.9,.115,0,7));c.fillStyle=INK;c.fillRect(.02,-.93,.04,.04);c.fillRect(.08,-.93,.03,.04);f('#b02a2a',()=>{c.moveTo(-.12,-.98);c.lineTo(-.2,-1.12);c.lineTo(-.04,-1.0);});break;
  case 'beret':f('#7a2a3a',()=>c.ellipse(-.01,-.99,.14,.05,-.2,0,7));break;
  case 'ushanka':f('#6b5440',()=>c.roundRect(-.13,-1.04,.27,.12,.05));f('#6b5440',()=>c.roundRect(-.15,-.96,.07,.13,.03));break;
  case 'cap2':f('#4d5d6a',()=>c.arc(.01,-.93,.12,Math.PI,0));f('#ffcf5a',()=>c.roundRect(-.02,-.99,.1,.045,.02));break;
  case 'boonie':f('#6a7346',()=>c.ellipse(.01,-.96,.21,.045,0,0,7));f('#6a7346',()=>c.arc(.01,-.96,.1,Math.PI,0));break;
  case 'whitehood':f('#eef3f6',()=>{c.moveTo(-.14,-.82);c.quadraticCurveTo(-.15,-1.08,.04,-1.06);c.quadraticCurveTo(.16,-1.0,.13,-.88);c.lineTo(.08,-.92);c.quadraticCurveTo(.02,-.99,-.06,-.86);});break;
  case 'tanker':f('#3e3a32',()=>c.arc(.01,-.92,.125,Math.PI*.9,Math.PI*.1));f('#9fe0ff',()=>c.roundRect(-.06,-1.02,.16,.04,.02));break;
  case 'plume':c.strokeStyle='#f3ecd8';c.lineWidth=.07;c.beginPath();c.moveTo(-.02,-1.0);c.quadraticCurveTo(-.06,-1.14,.04,-1.2);c.stroke();c.strokeStyle='#c4403a';c.lineWidth=.05;c.beginPath();c.moveTo(-.1,-.96);c.lineTo(.12,-.96);c.stroke();break;
  case 'kepi':f(shade(color,.6),()=>c.roundRect(-.1,-1.06,.2,.14,.02));f(INK,()=>c.roundRect(.04,-.95,.12,.025,.01));break;}
 c.restore();}
function weapon(c                         ,a       ,color       ,step       ){c.save();c.strokeStyle=INK;const line=(w       ,col       ,pts         )=>{c.lineWidth=w+.05;c.strokeStyle=INK;c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.stroke();c.lineWidth=w;c.strokeStyle=col;c.stroke();};
 const metal='#c9d2d6',wood='#7a5230',bob=Math.sin(step)*.02;
 switch(a){
  case 'pike':line(.035,wood,[.12,-.2+bob,.2,-1.55+bob]);c.fillStyle=metal;c.beginPath();c.moveTo(.2,-1.55+bob);c.lineTo(.26,-1.4);c.lineTo(.15,-1.42);c.closePath();c.fill();c.lineWidth=.03;c.strokeStyle=INK;c.stroke();
   c.fillStyle='#2b4f73';c.beginPath();c.roundRect(.08,-.82,.16,.56,.04);c.fill();c.stroke();c.fillStyle='#bfe3f5';c.fillRect(.11,-.78,.1,.05);break;
  case 'rifle':line(.045,'#3a3a3a',[-.12,-.42,.26,-.92]);break;
  case 'longrifle':line(.04,'#3a3a3a',[-.18,-.38,.34,-1.0]);break;
  case 'scope':line(.045,'#3a3a3a',[-.12,-.42,.3,-.84]);c.fillStyle='#222';c.fillRect(.04,-.72,.1,.04);break;
  case 'smg':line(.06,'#3a3a3a',[.04,-.55,.24,-.6]);break;
  case 'blade':line(.04,metal,[.12,-.56,.32,-.92+bob]);break;
  case 'greatblade':line(.06,metal,[.1,-.5,.36,-1.24+bob]);line(.05,wood,[.03,-.47,.17,-.56]);break;
  case 'lance':line(.04,wood,[0,-.55,.62,-.86]);c.fillStyle=color;c.beginPath();c.moveTo(.3,-.72);c.lineTo(.46,-.8);c.lineTo(.3,-.86);c.fill();break;
  case 'bow':c.lineWidth=.05;c.strokeStyle=wood;c.beginPath();c.arc(.1,-.62,.28,-1.2,1.2);c.stroke();c.lineWidth=.015;c.strokeStyle='#ddd';c.beginPath();c.moveTo(.2,-.88);c.lineTo(.2,-.36);c.stroke();break;
  case 'tool':line(.04,wood,[.1,-.3,.22,-1.15]);line(.05,metal,[.12,-1.15,.32,-1.1]);break;
  case 'pick':line(.04,wood,[.08,-.4,.24,-1.0]);line(.05,metal,[.08,-1.0,.24,-1.0,.38,-.9]);break;
  case 'crossbow':line(.045,wood,[-.02,-.58,.3,-.62]);c.lineWidth=.04;c.strokeStyle='#555';c.beginPath();c.moveTo(.26,-.76);c.quadraticCurveTo(.34,-.62,.26,-.48);c.stroke();break;
  case 'axe':line(.04,wood,[.08,-.4,.26,-1.0]);c.fillStyle=metal;c.beginPath();c.moveTo(.24,-.98);c.lineTo(.4,-1.04);c.lineTo(.36,-.84);c.closePath();c.fill();c.lineWidth=.03;c.strokeStyle=INK;c.stroke();
   c.fillStyle=shade(color,.75);c.beginPath();c.arc(-.1,-.6,.16,0,7);c.fill();c.stroke();c.fillStyle='#d8b54a';c.beginPath();c.arc(-.1,-.6,.04,0,7);c.fill();break;
  case 'torch':line(.04,wood,[.12,-.4,.22,-.98]);c.fillStyle='#ffb43a';c.beginPath();c.ellipse(.23,-1.06+bob,.06,.1,0,0,7);c.fill();c.fillStyle='#fff2a0';c.beginPath();c.ellipse(.23,-1.04+bob,.03,.05,0,0,7);c.fill();break;
  case 'spear':line(.035,wood,[.1,-.2,.22,-1.3+bob]);c.fillStyle=metal;c.beginPath();c.moveTo(.22,-1.38+bob);c.lineTo(.26,-1.24);c.lineTo(.18,-1.25);c.closePath();c.fill();
   c.fillStyle='#efe3c8';c.beginPath();c.ellipse(.16,-.58,.12,.28,0,0,7);c.fill();c.lineWidth=.03;c.strokeStyle=INK;c.stroke();c.fillStyle=INK;c.beginPath();c.ellipse(.16,-.62,.05,.1,0,0,7);c.fill();break;
  case 'tube':line(.09,'#55604a',[-.14,-.84,.32,-.98]);break;}
 c.restore();}
// Vehicles: a plated war-truck, a tank, an armoured bus, a sand-sailer, a gun on a cart, a motorbike. One unit is a figure's height.
function vehicle(c                         ,kind       ,color       ,step       ){c.save();c.strokeStyle=INK;c.lineWidth=.06;c.lineJoin='round';const body=shade(color,.85),dark=shade(color,.5),wheel=(x       ,r       )=>{c.fillStyle='#222';c.beginPath();c.arc(x,-r,r,0,7);c.fill();c.stroke();c.fillStyle='#777';c.beginPath();c.arc(x,-r,r*.35,0,7);c.fill();};
 const box=(x       ,y       ,w       ,h       ,fill       ,r=.04)=>{c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();c.stroke();};
 switch(kind){
  case 'truck':box(-.6,-.62,.8,.42,body);box(.2,-.55,.34,.35,dark);c.fillStyle='#9fe0ff';c.fillRect(.32,-.5,.15,.1);c.fillStyle='#8d969c';for(let i=0;i<3;i++){c.beginPath();c.roundRect(-.55+i*.25,-.58,.2,.3,.03);c.fill();c.stroke();}c.fillStyle='#aaa';c.beginPath();c.moveTo(.54,-.25);c.lineTo(.7,-.2);c.lineTo(.54,-.4);c.fill();c.stroke();wheel(-.38,.14);wheel(.32,.14);break;
  case 'tank':c.fillStyle='#333';c.beginPath();c.roundRect(-.62,-.28,1.2,.28,.14);c.fill();c.stroke();for(let i=0;i<5;i++){c.fillStyle='#666';c.beginPath();c.arc(-.48+i*.24,-.14,.08,0,7);c.fill();}
   box(-.56,-.5,1.08,.24,body,.05);box(-.28,-.72,.52,.24,dark,.1);c.lineWidth=.1;c.strokeStyle=INK;c.beginPath();c.moveTo(.2,-.62);c.lineTo(.86,-.66);c.stroke();c.lineWidth=.06;c.strokeStyle=dark;c.stroke();break;
  case 'wagon':box(-.62,-.74,1.22,.56,body,.08);c.fillStyle=INK;for(let i=0;i<4;i++)c.fillRect(-.5+i*.28,-.6,.14,.06);c.fillStyle='#8d969c';c.fillRect(-.62,-.4,1.22,.07);wheel(-.4,.14);wheel(.38,.14);break;
  case 'sail':c.strokeStyle=INK;c.lineWidth=.05;c.beginPath();c.moveTo(-.4,-.18);c.lineTo(.45,-.18);c.stroke();box(-.3,-.32,.6,.14,dark);c.lineWidth=.04;c.beginPath();c.moveTo(-.02,-.32);c.lineTo(-.02,-1.3);c.stroke();
   c.fillStyle='#efe4c6';c.beginPath();c.moveTo(0,-1.28);c.quadraticCurveTo(.5,-.9,.42,-.4);c.lineTo(0,-.4);c.closePath();c.fill();c.stroke();c.fillStyle=color;c.fillRect(.06,-.9,.24,.12);wheel(-.36,.09);wheel(.4,.09);break;
  case 'gun':wheel(-.18,.18);line2(c,[-.22,-.2,-.55,-.04],.08);c.fillStyle='#55604a';c.beginPath();c.save();c.translate(-.1,-.34);c.rotate(-.55);c.roundRect(-.08,-.08,.7,.16,.05);c.restore();c.fill();c.stroke();c.fillStyle=color;c.fillRect(-.3,-.44,.26,.14);break;
  case 'bike':wheel(-.3,.14);wheel(.32,.14);c.lineWidth=.07;c.strokeStyle=INK;c.beginPath();c.moveTo(-.3,-.14);c.lineTo(-.02,-.36);c.lineTo(.26,-.36);c.lineTo(.32,-.14);c.moveTo(.22,-.36);c.lineTo(.18,-.52);c.stroke();c.lineWidth=.04;c.strokeStyle=body;c.stroke();box(-.14,-.42,.3,.1,body);break;}
 c.restore();void step;}
function line2(c                         ,p         ,w       ){c.lineWidth=w;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(p[2],p[3]);c.stroke();}
// A rider: legs astride, the rest of the soldier drawn above the seat.
function rider(c                         ,L     ,color       ,step       ,u       ){vehicle(c,'bike',color,step);c.save();c.translate(.02,-.1);soldier(c,{...L,ride:''},color,0,u);c.restore();}
// Sandbags before a dug-in line.
function sandbags(c                         ,w       ){c.save();c.strokeStyle=INK;c.lineWidth=.04;for(let i=0;i<Math.ceil(w/.26);i++)for(let j=0;j<2;j++){c.fillStyle=j?'#b9a77d':'#a8966b';c.beginPath();c.ellipse(-w/2+i*.26+(j?.13:0),-.08-j*.13,.14,.08,0,0,7);c.fill();c.stroke();}c.restore();}
                                                                                                                          
// Draws a host standing or marching with its feet around (x,y). u is a figure's height in pixels. Returns its half-width.
export function drawHost(c                         ,x       ,y       ,u       ,L     ,color       ,o         ){
 const spots=formation(L.form,o.n,o.seed).map(([fx,fy],i)=>({fx,fy,i})).sort((a,b)=>a.fy-b.fy);let half=.3;for(const s of spots)half=Math.max(half,Math.abs(s.fx)+.35);
 c.save();c.translate(x,y);c.scale(u,u);
 c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.ellipse(0,.02,half+.1,.22+Math.max(...spots.map(s=>Math.abs(s.fy))),0,0,7);c.fill();
 if(o.sea){c.fillStyle='#6b4a2a';c.strokeStyle=INK;c.lineWidth=.06;c.beginPath();c.moveTo(-half-.2,-.25);c.lineTo(half+.25,-.25);c.lineTo(half-.05,.12);c.lineTo(-half,.12);c.closePath();c.fill();c.stroke();c.fillStyle='rgba(160,210,240,.6)';c.fillRect(-half-.3,.08,half*2+.6,.05);}
 const wheeled=o.motor||['truck','tank','wagon','sail','gun'].includes(L.ride),vk=L.ride==='bike'||L.ride==='skis'||L.ride==='sandbags'||!L.ride?(o.motor?'truck':''):L.ride;
 if(L.ride==='sandbags'&&!o.moving&&!o.sea){c.save();c.translate(.45*o.dir,0);sandbags(c,half*1.6);c.restore();}
 {const lead=spots.reduce((a,b)=>Math.abs(b.fy)<Math.abs(a.fy)||Math.abs(b.fy)===Math.abs(a.fy)&&b.fx*o.dir<a.fx*o.dir?b:a,spots[0]),bx=lead.fx*o.dir-.16*o.dir,by=lead.fy;c.save();c.strokeStyle=INK;c.lineWidth=.07;c.beginPath();c.moveTo(bx,by-.2);c.lineTo(bx,by-1.62);c.stroke();c.strokeStyle='#d8c79a';c.lineWidth=.035;c.stroke();
  const wave=o.moving?Math.sin(o.t*5)*.05:0;c.fillStyle=color;c.strokeStyle=INK;c.lineWidth=.05;c.beginPath();c.moveTo(bx,by-1.62);c.quadraticCurveTo(bx-.25*o.dir,by-1.62+wave,bx-.5*o.dir,by-1.58);c.lineTo(bx-.44*o.dir,by-1.4);c.lineTo(bx-.5*o.dir,by-1.24);c.quadraticCurveTo(bx-.25*o.dir,by-1.28-wave,bx,by-1.26);c.closePath();c.fill();c.stroke();c.restore();}
 spots.forEach(s=>{c.save();c.translate(s.fx*o.dir,s.fy);c.scale(o.dir,1);const step=o.moving?o.t*9+s.i*1.7:0;
  // every third place in a mounted or motorised host is a vehicle; a gun line is half guns
  const car=wheeled&&vk&&(L.form==='guns'?s.i%2===0:s.i%3===0);
  if(car){c.scale(1.05,1.05);vehicle(c,vk,color,step);}
  else if(L.ride==='bike'&&s.i%2===0)rider(c,L,color,step,u);
  else soldier(c,L,color,step,u);
  c.restore();});
 c.restore();return half*u;}
// A small picture of a way's soldiers, for the cards.
const pics=new Map               ();
export function hostPicture(L     ,color       ,w=120,h=64){const k=JSON.stringify(L)+color+w;let u=pics.get(k);if(u)return u;if(typeof document==='undefined')return '';const q=document.createElement('canvas');q.width=w*2;q.height=h*2;const c=q.getContext('2d') ;c.scale(2,2);
 drawHost(c,w/2,h-8,h*.5,L,color,{n:5,moving:false,t:0,dir:1,seed:3});u=q.toDataURL();pics.set(k,u);return u;}
