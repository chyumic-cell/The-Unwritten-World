// A siege as a show on the map: the besiegers fire at the town, shells burst among its houses and smoke drifts up, and
// now and then a plane crosses and drops a bomb. Only pictures: none of it changes the siege itself.
const rnd=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};

// tx,ty: the town on screen; ax,ay: the besieging army; u: the size of a soldier; t: seconds; seed: the army's number.
export function drawSiege(c:CanvasRenderingContext2D,tx:number,ty:number,ax:number,ay:number,u:number,t:number,seed:number,modern:boolean){
 c.save();c.lineCap='round';
 // shots from the lines: short bright streaks from where the soldiers lie toward the walls
 for(let k=0;k<6;k++){const per=.9+rnd(seed+k)*.8,ph=(t/per+rnd(seed*3+k))%1;if(ph>.35)continue;const p=ph/.35,
   sx=ax-u*.3+(rnd(seed+k*7)-.5)*u*1.6,sy=ay-u*.15+(rnd(seed+k*11)-.5)*u*.5,ex=tx+(rnd(seed+k*13+Math.floor(t/per))-.5)*u*1.4,ey=ty-u*.2+(rnd(seed+k*17)-.5)*u*.6,
   x0=sx+(ex-sx)*p,y0=sy+(ey-sy)*p,x1=sx+(ex-sx)*Math.min(1,p+.18),y1=sy+(ey-sy)*Math.min(1,p+.18);
  c.strokeStyle=modern?'rgba(255,230,140,.95)':'rgba(70,50,30,.9)';c.lineWidth=modern?1.6:1.2;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
  if(p<.15){c.fillStyle='rgba(255,220,120,.9)';c.beginPath();c.arc(sx,sy,u*.07,0,7);c.fill();}} // muzzle flash
 // bursts in the town: a flash, a ball of fire, then grey smoke rising and spreading
 for(let k=0;k<5;k++){const per=1.6+rnd(seed*5+k)*1.4,cyc=Math.floor(t/per+rnd(seed+k*3)),ph=(t/per+rnd(seed+k*3))%1,
   x=tx+(rnd(cyc*31+k+seed)-.5)*u*2.2,y=ty-u*.1+(rnd(cyc*17+k+seed)-.5)*u*.9;
  if(ph<.14){const r=u*(.25+ph*4.5);c.fillStyle=`rgba(255,${200-ph*600|0},60,${1-ph*4})`;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.fillStyle='rgba(255,255,220,.9)';c.beginPath();c.arc(x,y,r*.45,0,7);c.fill();}
  const sm=Math.max(0,ph-.05);if(sm>0){c.fillStyle=`rgba(45,42,38,${.7*(1-sm)})`;for(let j=0;j<3;j++){c.beginPath();c.arc(x+(j-1)*u*.18*(1+sm),y-sm*u*1.3-j*u*.1,u*(.18+sm*.45),0,7);c.fill();}}}
 // fires that keep burning in a town under siege
 for(let k=0;k<2;k++){const x=tx+(rnd(seed*9+k)-.5)*u*1.6,y=ty+(rnd(seed*7+k)-.5)*u*.5,f=.7+.3*Math.sin(t*9+k*2);
  c.fillStyle=`rgba(255,140,30,${.75*f})`;c.beginPath();c.moveTo(x-u*.1,y);c.quadraticCurveTo(x,y-u*.42*f,x+u*.1,y);c.fill();c.fillStyle=`rgba(60,56,52,.35)`;c.beginPath();c.arc(x+Math.sin(t+k)*u*.1,y-u*.6-((t*.4+k*.5)%1)*u*.5,u*.16,0,7);c.fill();}
 // a plane crosses every few seconds and drops a bomb on the town
 if(modern){const per=9,ph=((t+rnd(seed)*per)%per)/per;if(ph<.5){const q=ph/.5,dir=rnd(seed*2+Math.floor((t+rnd(seed)*per)/per))>.5?1:-1,span=u*9,
   px=tx-dir*span/2+dir*span*q,py=ty-u*3.2+Math.sin(q*3)*u*.2;
  c.save();c.translate(px,py);c.scale(dir,1);c.fillStyle='#2b2f33';c.strokeStyle='#111';c.lineWidth=.8;
  c.beginPath();c.ellipse(0,0,u*.55,u*.09,0,0,7);c.fill(); // body
  c.beginPath();c.moveTo(u*.05,0);c.lineTo(-u*.15,-u*.42);c.lineTo(-u*.28,-u*.42);c.lineTo(-u*.12,0);c.lineTo(-u*.28,u*.42);c.lineTo(-u*.15,u*.42);c.closePath();c.fill(); // wings
  c.beginPath();c.moveTo(-u*.42,0);c.lineTo(-u*.55,-u*.18);c.lineTo(-u*.6,-u*.18);c.lineTo(-u*.52,0);c.closePath();c.fill();c.restore(); // tail
  c.fillStyle='rgba(0,0,0,.18)';c.beginPath();c.ellipse(px,ty+u*.3,u*.4,u*.08,0,0,7);c.fill(); // its shadow on the ground
  // the bomb leaves the plane over the town and falls
  const drop=(q-.42)/.16;if(drop>0&&drop<1){c.fillStyle='#1b1b1b';c.beginPath();c.ellipse(tx,py+(ty-py)*drop*drop,u*.06,u*.1,0,0,7);c.fill();}}
  const boom=(ph-.58)/.14;if(boom>0&&boom<1){const r=u*(.3+boom*1.1);c.fillStyle=`rgba(255,${180-boom*120|0},50,${.95*(1-boom)})`;c.beginPath();c.arc(tx,ty-u*.1,r,0,7);c.fill();c.fillStyle=`rgba(255,250,210,${1-boom*1.5})`;c.beginPath();c.arc(tx,ty-u*.1,r*.45,0,7);c.fill();
   c.fillStyle=`rgba(60,56,52,${.5*(1-boom)})`;c.beginPath();c.arc(tx,ty-u*.1-boom*u*1.2,r*.8,0,7);c.fill();}}
 c.restore();}
