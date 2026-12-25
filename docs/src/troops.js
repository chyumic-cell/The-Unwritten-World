// Soldiers on the map: a handful of figures stands for a whole host, drawn in the way its people fight. Each figure is a
// small 3D model, lit and outlined by the same renderer as the houses, posed in four steps of a walk. Each of the twenty
// ways has its own headgear, weapons, shields, vehicles and shape of the group on the march. Sizes are for watching, not
// to scale: the figures stand taller than the houses, and the true number is written under them.
                                    
import {mesh,box,cone,face,rasterModel,         } from './models.js';
                
const SKIN=[[230,191,152],[201,148,103],[168,116,74],[122,80,52]],BOOT=[46,40,36],DARK=[52,50,48],METAL=[176,184,190],WOOD=[122,84,50],CLOTH=[78,70,58];
const hexRgb=(h       )=>{const n=parseInt(h.slice(1),16);return [n>>16,n>>8&255,n&255];};
const mul=(c         ,k       )=>c.map(v=>Math.max(0,Math.min(255,v*k)));
const mix=(a         ,b         ,k       )=>a.map((v,i)=>v*(1-k)+b[i]*k);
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
// ---- building the models -------------------------------------------------------------------------------------------
// Applies f to every vertex added since `from`.
const xf=(m     ,from       ,f         )=>{for(let i=from;i<m.vertices.length;i++)m.vertices[i]=f(m.vertices[i]);};
// Turns points in the x–z plane about a pivot: a leg or an arm swinging.
const swing=(a       ,px       ,pz       )=>(p  )=>{const c=Math.cos(a),s=Math.sin(a),x=p[0]-px,z=p[2]-pz;return [px+x*c+z*s,p[1],pz-x*s+z*c];};
// A box centred on (x,y) across, standing from z, with optional turn.
const blk=(m     ,x       ,y       ,z       ,w       ,d       ,h       ,c         )=>box(m,x-w/2,y-d/2,z,w,d,h,c);
// A cylinder lying along y (a wheel) or standing along z.
function drum(m     ,x       ,y       ,z       ,r       ,len       ,c         ,lying=true,n=10){const from=m.vertices.length;cone(m,0,0,-len/2,r,len,c,n,r);const ring=(zz       )=>Array.from({length:n},(_,j)=>{const a=(j+.5)*Math.PI*2/n;return [Math.cos(a)*r,Math.sin(a)*r,zz];});face(m,ring(len/2),mul(c,1.1));face(m,ring(-len/2).reverse(),mul(c,.9));
 xf(m,from,p=>lying?[x+p[0],y+p[2],z+p[1]]:[x+p[0],y+p[1],z+p[2]+len/2]);}
const ball=(m     ,x       ,y       ,z       ,r       ,c         ,squash=1)=>{const n=8;cone(m,x,y,z,r*.75,r*.55*squash,c,n,r);cone(m,x,y,z+r*.55*squash,r,r*.55*squash,c,n,r*.7);cone(m,x,y,z+r*1.1*squash,r*.7,r*.35*squash,c,n,.001);};
// One soldier, facing +x, feet at the origin, one unit tall. `step` is the walk phase; 0 is standing.
const GUNS=['rifle','longrifle','scope','smg'];
function soldierMesh(m     ,L     ,col         ,step       ,seated=false,aim=false){aim=aim&&GUNS.includes(L.arm);const dark=mul(col,.55),pants=L.cloak?mul(hexRgb(L.cloak),.8):mul(col,.42),skin=SKIN[L.skin]||SKIN[0],sw=Math.sin(step)*.42;
 if(!seated)for(const [y,s] of [[-.055,sw],[.055,-sw]]){const f=m.vertices.length;blk(m,0,y,.06,.085,.085,.38,pants);blk(m,.02,y,0,.13,.09,.07,BOOT);xf(m,f,swing(s,0,.44));}
 else for(const y of [-.06,.06]){blk(m,.1,y,.36,.22,.09,.08,pants);blk(m,.2,y,.12,.08,.09,.26,pants);}
 const z0=seated?.4:.44;
 if(L.cloak){blk(m,-.08,0,z0-.1,.05,.22,.42,hexRgb(L.cloak));}
 blk(m,0,0,z0,.15,.21,.32,col);blk(m,0,0,z0-.02,.16,.22,.05,dark);blk(m,.075,0,z0+.06,.02,.12,.18,mul(col,1.15)); // torso, belt, chest
 for(const [y,s] of aim?[[-.13,-1.25],[.13,-1.45]]:[[-.13,-sw*.7],[.13,sw*.7]]){const f=m.vertices.length;blk(m,0,y,z0+.04,.07,.06,.27,mul(col,.9));blk(m,0,y,z0+.0,.065,.055,.05,skin);xf(m,f,swing(s,0,z0+.3));}
 blk(m,0,0,z0+.32,.07,.08,.04,skin);ball(m,.0,0,z0+.34,.095,skin);
 const hz=z0+.33;hat(m,L.head,col,hz);
 if(aim){const f=m.vertices.length;blk(m,0,.04,0,.045,.045,.5,[58,58,58]);blk(m,0,.04,-.12,.06,.06,.16,WOOD);xf(m,f,p=>[-.06+p[2],p[1],z0+.27+p[0]]);} // the rifle levelled at the shoulder
 else weaponMesh(m,L.arm,col,z0,step);}
function hat(m     ,h       ,col         ,z       ){const H=(c         ,r=.112,t=.09)=>{cone(m,0,0,z+.1,r,t,c,9,r*.6);cone(m,0,0,z+.1+t,r*.6,.04,c,9,.001);};
 switch(h){
  case 'goggles':H([92,74,56]);blk(m,.09,0,z+.1,.03,.16,.045,[140,220,255]);break;
  case 'crest':H([150,160,166]);blk(m,0,0,z+.2,.2,.03,.08,[194,58,48]);break;
  case 'visor':{const st=[126,134,140];cone(m,0,0,z+.0,.125,.15,st,10,.122);cone(m,0,0,z+.15,.122,.06,st,10,.085);cone(m,0,0,z+.21,.085,.035,mul(st,1.08),10,.001); /* a rounded steel helmet */
   ext(m,.1,.135,[[-.1,z+.03],[-.11,z+.1],[-.08,z+.16],[.08,z+.16],[.11,z+.1],[.1,z+.03]],mul(st,.9)); /* face plate with cut corners */blk(m,.137,0,z+.105,.008,.15,.025,[20,20,20]); /* visor slit */break;}
  case 'brodie':cone(m,0,0,z+.15,.2,.02,[110,118,80],10,.2);H([110,118,80],.11,.06);break;
  case 'hood':cone(m,-.01,0,z+.02,.14,.24,[61,74,50],8,.04);break;
  case 'cap':blk(m,0,0,z+.15,.21,.21,.07,mul(col,.6));blk(m,.12,0,z+.15,.07,.15,.015,[24,24,24]);break;
  case 'rag':H([184,70,47],.11,.05);blk(m,-.13,0,z+.12,.06,.03,.08,[184,70,47]);break;
  case 'wrap':cone(m,0,0,z+.06,.125,.16,[230,220,196],9,.09);blk(m,.08,0,z+.06,.04,.18,.06,[230,220,196]);break;
  case 'hardhat':cone(m,0,0,z+.14,.16,.015,[242,194,48],10,.16);H([242,194,48],.11,.08);break;
  case 'fur':cone(m,0,0,z+.1,.13,.15,[138,106,72],9,.11);break;
  case 'horns':H([106,127,154]);for(const y of [-1,1]){const f=m.vertices.length;cone(m,0,0,0,.03,.14,[239,230,207],6);xf(m,f,p=>[p[0],y*.1+y*p[2]*.35,z+.17+p[2]*.7]);}break;
  case 'skull':ball(m,.005,0,z-.005,.112,[238,232,216]);blk(m,.1,-.035,z+.1,.02,.03,.03,[20,20,20]);blk(m,.1,.035,z+.1,.02,.03,.03,[20,20,20]);blk(m,-.05,0,z+.2,.06,.03,.1,[176,42,42]);break;
  case 'beret':cone(m,.02,0,z+.15,.13,.04,[122,42,58],9,.12);break;
  case 'ushanka':blk(m,0,0,z+.13,.23,.24,.1,[107,84,64]);blk(m,0,-.12,z+.03,.1,.03,.12,[107,84,64]);blk(m,0,.12,z+.03,.1,.03,.12,[107,84,64]);break;
  case 'cap2':H([77,93,106]);blk(m,.1,0,z+.17,.02,.14,.04,[255,207,90]);break;
  case 'boonie':cone(m,0,0,z+.15,.21,.02,[106,115,70],10,.21);H([106,115,70],.1,.06);break;
  case 'whitehood':cone(m,-.01,0,z+.02,.14,.24,[238,243,246],8,.04);break;
  case 'tanker':H([62,58,50],.118,.08);blk(m,.08,0,z+.17,.03,.16,.04,[140,220,255]);break;
  case 'plume':H([196,64,58],.11,.04);{const f=m.vertices.length;cone(m,0,0,0,.035,.24,[243,236,216],6);xf(m,f,p=>[p[0]-p[2]*.2,p[1],z+.16+p[2]]);}break;
  case 'kepi':blk(m,0,0,z+.14,.19,.19,.13,mul(col,.6));blk(m,.11,0,z+.14,.07,.14,.015,[24,24,24]);break;}}
function weaponMesh(m     ,a       ,col         ,z0       ,step       ){const bob=Math.sin(step)*.02,y=.17;
 const stick=(x0       ,z1       ,x1       ,z2       ,w       ,c         ,yy=y)=>{const len=Math.hypot(x1-x0,z2-z1),f=m.vertices.length;blk(m,0,yy,0,w,w,len,c);const ang=Math.atan2(x1-x0,z2-z1);xf(m,f,p=>{const c2=Math.cos(ang),s=Math.sin(ang);return [x0+p[0]*c2+p[2]*s,p[1],z1-p[0]*s+p[2]*c2];});};
 switch(a){
  case 'pike':stick(.05,.1,.16,1.55+bob,.03,WOOD);stick(.16,1.4+bob,.18,1.62+bob,.05,METAL);blk(m,.13,-.02,z0-.22,.03,.24,.5,[43,79,115]);blk(m,.145,-.02,z0+.1,.01,.14,.06,[190,227,245]);break;
  case 'rifle':stick(-.06,z0,.2,z0+.4,.045,[58,58,58]);stick(-.07,z0-.02,.0,z0+.1,.06,WOOD);break;
  case 'longrifle':stick(-.12,z0-.05,.26,z0+.55,.04,[58,58,58]);break;
  case 'scope':stick(-.06,z0+.02,.24,z0+.36,.045,[58,58,58]);blk(m,.08,y,z0+.2,.1,.05,.04,[24,24,24]);break;
  case 'smg':blk(m,.12,y-.04,z0+.1,.22,.05,.07,[58,58,58]);break;
  case 'blade':stick(.08,z0+.02,.24,z0+.42+bob,.04,METAL);break;
  case 'greatblade':stick(.04,z0+.0,.28,z0+.78+bob,.06,METAL);blk(m,.06,y,z0+.06,.12,.04,.03,WOOD);break;
  case 'lance':stick(0,z0+.12,.7,z0+.0,.035,WOOD);break;
  case 'bow':for(let k=0;k<5;k++){const a0=-.9+k*.36,a1=a0+.36;stick(.1+Math.cos(a0)*.25,z0+.18+Math.sin(a0)*.3,.1+Math.cos(a1)*.25,z0+.18+Math.sin(a1)*.3,.035,WOOD);}break;
  case 'tool':stick(.06,.15,.16,z0+.65,.035,WOOD);blk(m,.2,y,z0+.62,.16,.04,.04,METAL);break;
  case 'pick':stick(.06,.2,.18,z0+.55,.035,WOOD);stick(.08,z0+.52,.32,z0+.6,.045,METAL);break;
  case 'crossbow':blk(m,.14,y-.06,z0+.14,.3,.05,.05,WOOD);blk(m,.26,y-.06,z0+.06,.03,.2,.2,[90,90,90]);break;
  case 'axe':stick(.06,.2,.2,z0+.55,.035,WOOD);blk(m,.22,y,z0+.46,.12,.03,.14,METAL);{const f=m.vertices.length;drum(m,0,0,0,.15,.03,mul(col,.78),true,10);xf(m,f,p=>[p[1]+.1,-.16+p[0]*.1,z0+.16+p[2]]);}break;
  case 'torch':stick(.08,.2,.16,z0+.52,.035,WOOD);ball(m,.17,y,z0+.5+bob,.055,[255,170,50],1.4);break;
  case 'spear':stick(.06,.1,.16,1.3+bob,.03,WOOD);stick(.16,1.22+bob,.17,1.38+bob,.05,METAL);{const f=m.vertices.length;ball(m,0,0,0,.14,[239,227,200],2.6);xf(m,f,p=>[.12+p[1]*.25,-.05+p[0]*.2,z0-.24+p[2]]);}break;
  case 'tube':stick(-.14,z0+.28,.3,z0+.38,.09,[85,96,74]);break;}}
// Vehicles, one unit being a soldier's height: a plated war-truck, a tank, an armoured bus, a sand-sailer, a gun, a motorbike.
// A solid stretched along x from x0 to x1 with a given cross-section (points [y,z], clockwise seen from the front):
// how the vehicles get their cut corners, sloped hoods and arched canvas instead of plain boxes.
function ext(m     ,x0       ,x1       ,sec           ,c         ,sec1            ){const b=sec1||sec,n=sec.length;
 for(let i=0;i<n;i++){const j=(i+1)%n;face(m,[[x0,sec[i][0],sec[i][1]],[x1,b[i][0],b[i][1]],[x1,b[j][0],b[j][1]],[x0,sec[j][0],sec[j][1]]],mul(c,sec[i][0]+sec[j][0]>.01?1:sec[i][0]+sec[j][0]<-.01?.82:sec[i][1]+sec[j][1]>0?1.12:.7));}
 face(m,b.map(q=>[x1,q[0],q[1]]).reverse(),mul(c,.95));face(m,sec.map(q=>[x0,q[0],q[1]]),mul(c,.88));}
// a solid whose outline in x–z (points [x,z], clockwise seen from +y) is pushed across from y0 to y1: a track or a fin
function side(m     ,y0       ,y1       ,poly           ,c         ){const n=poly.length;
 face(m,poly.map(q=>[q[0],y1,q[1]]),mul(c,1.05));face(m,poly.map(q=>[q[0],y0,q[1]]).reverse(),mul(c,.85));
 for(let i=0;i<n;i++){const j=(i+1)%n;face(m,[[poly[i][0],y0,poly[i][1]],[poly[j][0],y0,poly[j][1]],[poly[j][0],y1,poly[j][1]],[poly[i][0],y1,poly[i][1]]],mul(c,poly[i][1]+poly[j][1]>.3?1.15:.8));}}
// a box with its top edges cut off at 45 degrees
const cut=(w       ,z0       ,h       ,k       )=>[[-w/2,z0],[-w/2,z0+h-k],[-w/2+k,z0+h],[w/2-k,z0+h],[w/2,z0+h-k],[w/2,z0]];
const OLIVE=[96,106,70];
function vehicleMesh(m     ,kind       ,col         ){const body=mul(col,.9),dark=mul(col,.55),tyre=[34,34,34];
 switch(kind){
  case 'truck':{/* a troop lorry: cab with a sloped hood, a canvas tilt over ribs on the back, in the side's colour */
   const paint=mix(col,OLIVE,.35),canvas=mix(col,[196,182,140],.5),cabC=mul(paint,.85);
   blk(m,-.05,0,.12,1.22,.4,.08,[40,40,38]); /* chassis */
   ext(m,.28,.5,cut(.46,.18,.38,.09),cabC); /* cab */
   ext(m,.5,.72,[[-.22,.18],[-.22,.36],[-.18,.42],[.18,.42],[.22,.36],[.22,.18]],paint,[[-.2,.18],[-.2,.3],[-.16,.33],[.16,.33],[.2,.3],[.2,.18]]); /* hood, sloping down to the grille */
   face(m,[[.5,-.17,.5],[.5,.17,.5],[.42,.17,.54],[.42,-.17,.54]],[150,205,228]); /* windscreen */
   blk(m,.73,0,.18,.04,.42,.1,[60,62,58]); /* grille and bumper */for(const y of [-.15,.15])blk(m,.745,y,.27,.02,.07,.05,[250,236,170]); /* headlamps */
   blk(m,.39,0,.56,.12,.18,.03,mul(cabC,.8)); /* roof hatch */
   const arch=(w       ,z0       ,h       )=>{const r=[[-w/2,z0]];for(let i=0;i<=6;i++){const a=Math.PI-i*Math.PI/6;r.push([Math.cos(a)*w/2,z0+h-w/2*.32+Math.sin(a)*w/2*.32]);}r.push([w/2,z0]);return r;};
   ext(m,-.62,.26,arch(.5,.18,.5),canvas); /* the canvas tilt */
   for(const x of [-.5,-.2,.1])ext(m,x,x+.03,arch(.51,.18,.503),mul(canvas,.86)); /* ribs showing through */
   blk(m,-.18,.255,.2,.84,.02,.07,mul(paint,.9));blk(m,-.18,-.255,.2,.84,.02,.07,mul(paint,.9)); /* tailboard sides */
   drum(m,-.64,0,.36,.12,.05,tyre,false,8); /* spare wheel on the back */blk(m,.3,.25,.22,.08,.04,.12,[70,80,50]); /* jerrycan */
   for(const x of [-.42,-.16,.5])for(const y of [-.23,.23])drum(m,x,y,.14,.14,.09,tyre,true,8);break;}
  case 'tank':{const paint=mix(col,OLIVE,.3),dk=mul(paint,.72),steel=[66,68,64],rub=[38,38,36];
   for(const s of [-1,1]){const y=s*.3;
    side(m,y-.075,y+.075,[[-.66,.12],[-.7,.2],[-.62,.27],[.64,.27],[.72,.19],[.66,.08],[.56,.03],[-.56,.03]],rub); /* the track, sloped at both ends */
    for(let i=0;i<5;i++)drum(m,-.44+i*.22,y+s*.08,.11,.095,.04,[92,94,88],true,8); /* road wheels */
    drum(m,.6,y+s*.08,.17,.075,.04,steel,true,8);drum(m,-.62,y+s*.08,.17,.07,.04,steel,true,8); /* drive sprocket and idler */
    blk(m,0,y,.27,1.34,.19,.025,dk); /* track guard */}
   ext(m,-.6,.42,cut(.6,.27,.17,.06),paint);ext(m,.42,.66,cut(.6,.27,.17,.06),mul(paint,.95),cut(.44,.27,.07,.03)); /* hull with a sloped glacis */
   blk(m,.62,-.2,.33,.04,.08,.04,[250,236,170]);blk(m,.62,.2,.33,.04,.08,.04,[250,236,170]); /* headlamps */
   for(const y of [-.18,.18])drum(m,-.63,y,.36,.035,.08,[50,48,44],true,6); /* exhausts */
   ext(m,-.3,.16,cut(.44,.44,.17,.08),mul(paint,.86),cut(.38,.44,.15,.07)); /* turret */
   blk(m,-.34,0,.48,.12,.4,.12,mul(paint,.78)); /* stowage bin on the back */
   blk(m,.2,0,.47,.1,.2,.12,dk); /* gun mantlet */
   {const f=m.vertices.length;drum(m,0,0,0,.04,.66,mul(paint,.6),false,8);xf(m,f,p=>[.24+p[2],p[1],.53+p[0]]);}drum(m,.92,0,.53,.06,.08,mul(paint,.55),true,8); /* gun and muzzle brake */
   drum(m,-.1,.1,.61,.075,.05,dk,false,8);drum(m,-.1,.1,.66,.05,.02,mul(dk,.8),false,8); /* commander's cupola and hatch */
   blk(m,-.24,.15,.61,.015,.015,.4,[30,30,30]); /* aerial */
   break;}
  case 'wagon':blk(m,0,0,.18,1.24,.5,.56,body);blk(m,0,0,.74,1.2,.46,.05,dark);for(let i=0;i<4;i++)blk(m,-.42+i*.28,.255,.5,.14,.02,.08,[20,20,20]);blk(m,0,0,.38,1.26,.52,.06,[140,150,156]);for(const x of [-.4,.4])for(const y of [-.26,.26])drum(m,x,y,.15,.15,.08,tyre);break;
  case 'sail':blk(m,0,0,.1,.7,.3,.08,dark);for(const x of [-.32,.34])for(const y of [-.16,.16])drum(m,x,y,.08,.08,.05,tyre);blk(m,-.02,0,.18,.04,.04,1.1,WOOD);face(m,[[0,0,1.26],[0,.42,.42],[0,0,.38]],[238,228,198]);face(m,[[0,0,1.26],[0,0,.38],[0,.42,.42]],[226,214,184]);blk(m,.0,.16,.8,.02,.1,.1,col);break;
  case 'gun':for(const y of [-.18,.18])drum(m,-.12,y,.18,.18,.05,[70,60,50]);blk(m,-.3,0,.12,.4,.1,.06,WOOD);{const f=m.vertices.length;drum(m,0,0,0,.075,.7,[85,96,74],false,9);xf(m,f,p=>{const q=swing(1.0,0,0)(p);return [q[0]-.05,q[1],q[2]+.26];});}blk(m,-.2,0,.28,.24,.2,.12,col);break;
  case 'bike':for(const x of [-.3,.32])drum(m,x,0,.14,.14,.06,tyre);blk(m,0,0,.24,.5,.08,.1,body);blk(m,.26,0,.28,.06,.06,.24,[60,60,60]);blk(m,.26,0,.5,.04,.26,.03,[60,60,60]);blk(m,-.08,0,.32,.26,.12,.06,dark);break;}}
// Boats for crossing water, bow towards +x: a fast open skiff for the sea raiders, a landing craft for peoples who
// ride machines, and a patched motor launch for everyone else. Built like the trucks: hull sections with their bottom
// corners cut, tapering to the bow, so no edge is a plain box corner.
function boatMesh(m     ,L     ,col         ){const kind=L.head==='horns'?'long':['truck','tank','wagon','gun','sail'].includes(L.ride)?'craft':'launch';
 const hull=kind==='long'?[206,204,192]/* sun-faded fibreglass */:kind==='craft'?mix(col,OLIVE,.55):[164,152,128],dk=mul(hull,.7),h=.26;
 // a hull cross-section of half-width w, bottom at z0, chamfer k: clockwise from the front, like cut()
 const sec=(w       ,z0       ,k       )=>[[-w+k,z0],[-w,z0+k],[-w,h],[w,h],[w,z0+k],[w-k,z0]];
 if(kind==='craft'){/* flat, square-ended, with a ramp at the bow and armour plates on the sides */
  ext(m,-.85,.55,sec(.3,0,.08),hull);ext(m,.55,.8,sec(.3,0,.08),mul(hull,.95),sec(.3,.14,.04)); /* hull, its bow rising */
  {const f=m.vertices.length;ext(m,0,.06,[[-.27,0],[-.27,.3],[.27,.3],[.27,0]],mul(hull,.85));xf(m,f,p=>[.8+p[0]*.6-p[2]*.35,p[1],h+p[0]*.4+p[2]*.6]);} /* the ramp, leaning forward */
  for(const s of [-1,1])blk(m,-.05,s*.305,h-.02,1.3,.02,.14,mul(hull,.82)); /* side armour */
  for(const y of [-.1,.1])blk(m,-.15,y,h,1.38,.008,.004,mul(hull,.62));for(const x of [-.4,0,.35])blk(m,x,0,h,.008,.58,.004,mul(hull,.62)); /* seams between the deck sheets */
  ext(m,-.82,-.42,cut(.42,h,.34,.08),mul(hull,.9)); /* wheelhouse */face(m,[[-.42,-.15,h+.26],[-.42,.15,h+.26],[-.42,.15,h+.18],[-.42,-.15,h+.18]],[150,215,240]); /* its windows */
  blk(m,-.62,0,h+.34,.05,.05,.22,[50,52,48]);blk(m,-.62,0,h+.56,.18,.02,.02,[50,52,48]); /* mast and yard */
  blk(m,.3,0,h,.12,.12,.1,[60,62,58]);{const f=m.vertices.length;drum(m,0,0,0,.025,.32,[56,58,54],false,6);xf(m,f,p=>[.36+p[2],p[1],h+.1+p[0]]);} /* a gun on a post */
  for(const s of [-1,1])drum(m,-.1,s*.32,h-.08,.05,.04,[40,40,38],true,6); /* fenders */
 }else if(kind==='long'){/* the sea raiders' boat, half pirate skiff and half raider longship: a fast open skiff of sun-faded fibreglass with a sharp bow, two big
   outboard engines, fuel drums and jerrycans, and a boarding ladder with hooks lying along the side; long, to carry many */
  const from=m.vertices.length;
  ext(m,-.85,.4,sec(.24,0,.12),hull);ext(m,.4,.92,sec(.24,0,.12),mul(hull,.96),sec(.02,.14,.01)); /* hull, sharpening to the bow */
  blk(m,-.2,0,h-.02,1.15,.38,.02,[92,98,104]); /* the open well inside */
  for(const s of [-1,1])blk(m,-.05,s*.242,h-.07,1.35,.012,.05,mul(col,.9)); /* a stripe of the side's colour */
  for(const x of [-.55,-.15,.2])blk(m,x,0,h-.01,.05,.4,.05,mul(hull,.85)); /* thwarts */
  for(const y of [-.1,.1]){blk(m,-.92,y,h-.24,.08,.09,.26,[46,46,46]);blk(m,-.9,y,h+.02,.16,.13,.12,[230,230,226]);blk(m,-.83,y,h+.08,.02,.13,.02,[200,40,36]);} /* two outboard engines */
  drum(m,-.62,.08,h-.02,.09,.2,[50,82,128],false,9);drum(m,-.62,-.12,h-.02,.09,.2,[176,64,40],false,9); /* fuel drums */
  for(const x of [.05,.15])blk(m,x,-.13,h-.02,.08,.06,.12,[204,170,40]); /* jerrycans */
  {const f=m.vertices.length;for(const y of [-.035,.035])blk(m,0,y,0,.9,.012,.012,[190,194,196]);for(let k=0;k<7;k++)blk(m,-.4+k*.13,0,0,.012,.08,.012,[190,194,196]);xf(m,f,p=>[p[0]+.1,p[1]+.16,p[2]+h+.03]);
   for(const y of [.125,.195])blk(m,.58,y,h+.03,.03,.012,.08,[150,150,150]);} /* the boarding ladder and its hooks */
  side(m,-.025,.025,[[.86,h-.02],[.98,h+.16],[.97,h+.34],[.9,h+.4],[.86,h+.33],[.92,h+.26],[.9,h+.12],[.8,h+.02]],[84,80,76]); /* a raised prow of welded plate, like a raider's figurehead */
  for(const s of [-1,1]){const f=m.vertices.length;drum(m,0,0,0,.016,.2,[150,140,120],false,6);xf(m,f,p=>[.94-p[2]*.2,s*(.02+p[2]*.45),h+.36+p[2]*.55+p[0]]);} /* horns of bent pipe on it */
  xf(m,from,p=>[p[0]*1.35,p[1],p[2]]); /* a third longer than the other boats: room for five */
 }else{/* a motor launch: a rounded hull, a cabin with windows, rails, a funnel, fenders and a life ring */
  ext(m,-.85,.35,sec(.28,0,.1),hull);ext(m,.35,.62,sec(.28,0,.1),mul(hull,.97),sec(.18,.05,.07));ext(m,.62,.88,sec(.18,.05,.07),mul(hull,.94),sec(.03,.16,.02));
  blk(m,-.05,0,h-.03,1.5,.5,.03,[126,110,86]); /* deck */for(const s of [-1,1])blk(m,0,s*.285,h-.06,1.5,.015,.05,mul(col,.9)); /* a stripe of the owner's colour */
  ext(m,-.7,-.12,cut(.4,h,.28,.07),[214,204,176]);ext(m,-.7,-.12,cut(.44,h+.28,.04,.015),mul(hull,.75)); /* cabin and its roof */
  for(const s of [-1,1])for(const x of [-.6,-.42,-.24])face(m,s<0?[[x,-.201,h+.2],[x+.12,-.201,h+.2],[x+.12,-.201,h+.12],[x,-.201,h+.12]]:[[x,.201,h+.12],[x+.12,.201,h+.12],[x+.12,.201,h+.2],[x,.201,h+.2]],[150,215,240]); /* windows */
  face(m,[[-.12,-.16,h+.22],[-.12,.16,h+.22],[-.12,.16,h+.12],[-.12,-.16,h+.12]],[150,215,240]); /* windscreen */
  drum(m,-.5,0,h+.4,.05,.18,mul(col,.7),false,8);drum(m,-.5,0,h+.5,.055,.02,[40,40,40],false,8); /* funnel */
  for(const s of [-1,1]){blk(m,.3,s*.25,h+.08,.6,.012,.012,[200,200,196]);for(const x of [.05,.3,.55])blk(m,x,s*.25,h,.012,.012,.09,[200,200,196]);} /* rails */
  for(const s of [-1,1])for(const x of [-.5,0])drum(m,x,s*.3,h-.1,.045,.035,[40,40,38],true,6); /* fenders */
  drum(m,-.86,0,h-.02,.07,.025,[232,90,60],true,8); /* life ring on the stern */
  blk(m,-.92,0,h-.22,.08,.1,.22,[60,60,60]); /* outboard motor */}}
// Sandbags before a dug-in line.
function sandbagMesh(m     ,w       ){for(let i=0;i<Math.ceil(w/.26);i++)for(let j=0;j<2;j++)blk(m,.0,-w/2+i*.26+(j?.13:0),j*.11,.16,.24,.12,j?[185,167,125]:[168,150,107]);}
// ---- sprites ------------------------------------------------------------------------------------------------------------
// The view tilts the models a little down, and turns them a third of the way towards the viewer.
let renderTilt=35;const TURN=-.55;
const turn=(m     )=>{const c=Math.cos(TURN),s=Math.sin(TURN);m.vertices=m.vertices.map(([x,y,z])=>[x*c-y*s,x*s+y*c,z]);return m;};
                                                                                    
// Making a figure takes a moment, so the map allows only so much of it in one drawing: a figure not ready yet is shown
// in another size, or comes with the next drawing.
export const figureTime={left:Infinity,late:false};const latest=new Map               ();
const cache=new Map               ();
function sprite(key       ,px       ,build               ,shadow        )            {if(typeof document==='undefined')return null;const k=key+':'+px+':'+renderTilt;let s=cache.get(k);if(s){cache.delete(k);cache.set(k,s);}/* recently used move to the back, so the oldest go first */;if(s)return s;
 if(figureTime.left<=0){figureTime.late=true;const o=latest.get(key+':'+renderTilt);return o?{...o,f:o.px /px}:null;}const t0=performance.now();
 const m=mesh();build(m);turn(m);const size=Math.ceil(px*2.6),r=rasterModel(m,renderTilt,px,size,{outline:.55,shadow}),cv=document.createElement('canvas');cv.width=cv.height=size;
 // a pale rim around the figure itself (not its shadow), so a host stands out on any ground
 const rim=new Uint8ClampedArray(r.rgba.length),R=Math.max(1,Math.round(px/22)),solid=(i       )=>r.rgba[i*4+3]>60&&r.rgba[i*4]+r.rgba[i*4+1]+r.rgba[i*4+2]>30;
 // spread sideways, then up and down: the same rim as looking at every neighbour of every point, for a fraction of the work
 const wide=new Uint8Array(size*size),full=new Uint8Array(size*size),body=new Uint8Array(size*size);for(let i=0;i<body.length;i++)if(solid(i)){body[i]=1;const y=i/size|0,x=i-y*size;for(let X=Math.max(0,x-R);X<=Math.min(size-1,x+R);X++)wide[y*size+X]=1;}
 for(let i=0;i<wide.length;i++)if(wide[i]){const y=i/size|0,x=i-y*size;for(let Y=Math.max(0,y-R);Y<=Math.min(size-1,y+R);Y++)full[Y*size+x]=1;}
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=y*size+x;if(body[i])continue;if(full[i]){rim[i*4]=240;rim[i*4+1]=232;rim[i*4+2]=208;rim[i*4+3]=110;}}
 const g=cv.getContext('2d') ,tmp=document.createElement('canvas');tmp.width=tmp.height=size;tmp.getContext('2d') .putImageData(new ImageData(r.rgba       ,size,size),0,0);g.putImageData(new ImageData(rim,size,size),0,0);g.drawImage(tmp,0,0);
 s={c:cv,ax:r.anchor[0],ay:r.anchor[1],s:size,px};if(latest.size>1200)latest.clear();latest.set(key+':'+renderTilt,s);figureTime.left-=performance.now()-t0;if(cache.size>2400){let n=600;for(const old of cache.keys()){cache.delete(old);if(--n<=0)break;}}cache.set(k,s);return s;}
const put=(c                         ,s            ,x       ,y       ,dir       ,scale       )=>{if(!s)return;scale*=s.f||1;c.save();c.translate(x,y);c.scale(dir/scale,1/scale);c.drawImage(s.c,-s.ax,-s.ay);c.restore();};
                                                                                                                                                                                                                               
// Draws a host standing or marching with its feet around (x,y). u is a figure's height in pixels. Returns its half-width.
export function drawHost(c                         ,x       ,y       ,u       ,L     ,color       ,o         ){
 renderTilt=Math.round((o.tilt??35)/3)*3;
 const spots=formation(L.form,o.n,o.seed).map(([fx,fy],i)=>({fx,fy,i})).sort((a,b)=>a.fy-b.fy);let half=.3;for(const s of spots)half=Math.max(half,Math.abs(s.fx)+.35);
 const dpr=(typeof window!=='undefined'&&window.devicePixelRatio)||1,px=Math.max(8,Math.round(u*1.18*Math.min(2,dpr)/2)*2),k=px/(u*1.18),col=hexRgb(color),ck=color+JSON.stringify(L);
 // on water the host goes in boats, three soldiers to a boat, in a column with wakes behind them
 if(o.sea){const raid=L.head==='horns',seats=raid?[-.85,-.45,-.05,.35,.72]:[-.45,0,.4],boats=1/* one boat for the whole army: only a picture */,bp=Math.round(px*1.35),bs=sprite('b'+ck,bp,m=>{boatMesh(m,L,col);for(const bx of seats){const f=m.vertices.length;soldierMesh(m,{...L,ride:''},col,0);xf(m,f,p=>[p[0]*.85+bx,p[1]*.85,p[2]*.85+.22]);}});
  for(let i=boats-1;i>=0;i--){const gap=raid?2.9:1.7,bx=x+(-i*gap+(boats-1)*gap/2)*o.dir*u,by=y+(i%2?.42:-.05)*u;
   if(o.moving){c.save();c.strokeStyle='rgba(235,245,250,.75)';c.lineWidth=Math.max(1,u*.05);const sw=Math.sin(o.t*6+i)*u*.04;c.beginPath();const st=raid?1.05:.75;c.moveTo(bx-o.dir*u*st,by-u*.02);c.lineTo(bx-o.dir*u*(st+.85),by-u*.2+sw);c.moveTo(bx-o.dir*u*st,by+u*.06);c.lineTo(bx-o.dir*u*(st+.85),by+u*.26-sw);c.stroke();c.restore();}
   put(c,bs,bx,by+Math.sin(o.t*2.2+i)*u*.025,o.dir,bp/(u*1.9));}
  return Math.max(half,boats*(raid?1.45:.85)+.9)*u;}
 const wheeled=o.motor||['truck','tank','wagon','sail','gun'].includes(L.ride),vk=L.ride==='bike'||L.ride==='skis'||L.ride==='sandbags'||!L.ride?(o.motor?'truck':''):L.ride;
 if(L.ride==='sandbags'&&!o.moving&&!o.sea)put(c,sprite('bags'+half.toFixed(1),px,m=>sandbagMesh(m,half*1.7)),x+.45*u*o.dir,y,o.dir,k);
 // the banner, carried at the head of the host
 if(!o.ring){const lead=spots.reduce((a,b)=>Math.abs(b.fy)<Math.abs(a.fy)||Math.abs(b.fy)===Math.abs(a.fy)&&b.fx*o.dir<a.fx*o.dir?b:a,spots[0]),bx=x+(lead.fx*o.dir-.16*o.dir)*u,by=y+lead.fy*u;c.save();c.translate(bx,by);c.scale(u,u);c.strokeStyle='#0b1c24';c.lineWidth=.07;c.beginPath();c.moveTo(0,-.2);c.lineTo(0,-1.62);c.stroke();c.strokeStyle='#d8c79a';c.lineWidth=.035;c.stroke();
  const wave=o.moving?Math.sin(o.t*5)*.05:0,d=o.dir;c.fillStyle=color;c.strokeStyle='#0b1c24';c.lineWidth=.05;c.beginPath();c.moveTo(0,-1.62);c.quadraticCurveTo(-.25*d,-1.62+wave,-.5*d,-1.58);c.lineTo(-.44*d,-1.4);c.lineTo(-.5*d,-1.24);c.quadraticCurveTo(-.25*d,-1.28-wave,0,-1.26);c.closePath();c.fill();c.stroke();c.restore();}
 // In battle every figure fights: each fires in its own time (a blast at the muzzle, a kick back, a puff of smoke), and
 // the men the host has really lost lie where they fell.
 const gun=GUNS.includes(L.arm),hash=(k       )=>{const v=Math.sin(o.seed*78.233+k*12.9898)*43758.5453;return v-Math.floor(v);};
 /* A siege: the host's own soldiers spread in a half circle around the town, each facing it, and its vehicles stand
    in a wider ring behind them. */
 const O=o,R=o.ring,at=new Map                                     ();
 if(R){const isCar=(i       )=>wheeled&&!!vk&&(L.form==='guns'?i%2===0:i%3===0),foot=spots.filter(s=>!isCar(s.i)),cars=spots.filter(s=>isCar(s.i));
  const lay=(list      ,r       ,spread       )=>list.forEach((s,j)=>{const th=R.phi+(list.length<2?0:(-spread+2*spread*j/(list.length-1))),px2=R.x+Math.cos(th)*r,py2=R.y+Math.sin(th)*r*.5;at.set(s.i,{x:px2,y:py2,d:Math.cos(th)>0?-1:1});});
  lay(foot,R.r,1.35);lay(cars,R.r*1.55,1.1);spots.sort((a,b)=>at.get(a.i) .y-at.get(b.i) .y);}
 for(const s of spots){const q=at.get(s.i),o=q?{...O,dir:q.d}:O,frame=o.moving?Math.floor((o.t*9+s.i*1.3)%8):-1,step=frame<0?0:Math.sin(frame*Math.PI/4)*.8,car=wheeled&&vk&&(L.form==='guns'?s.i%2===0:s.i%3===0);let sx=q?q.x:x+s.fx*o.dir*u,sy=q?q.y:y+s.fy*u;
  if(o.fight&&!car){const cyc=(o.t*(gun?1.1:1.3)+hash(s.i))%1;
   // the last `dead` figures stand for the men this host has lost in this battle: they fall and stay down. A host wiped out
   // (o.since given) loses them one after another on the spot instead of vanishing.
   const lost=(o.dead||0)>0&&s.i>=o.n-(o.dead||0),fall=!lost?0:o.since===undefined?1:Math.max(0,Math.min(1,(o.since-(o.n-1-s.i)*.45)*3));
   if(fall>0){const sp=sprite('s'+ck+'-1',px,m=>soldierMesh(m,L,col,0));if(sp){c.save();c.translate(sx,sy);c.rotate(-o.dir*fall*1.4);c.scale(o.dir/k/(sp.f||1),1/k/(sp.f||1));c.drawImage(sp.c,-sp.ax,-sp.ay);c.restore();}
    if(fall<1){c.save();c.fillStyle=`rgba(150,120,90,${.6*(1-fall)})`;c.beginPath();c.ellipse(sx-o.dir*u*.2,sy-u*.1,u*(.25-fall*.1),u*.12,0,0,7);c.fill();c.restore();}continue;}
   if(gun){const kick=cyc<.1?(1-cyc/.1)*u*.06:0;sx-=o.dir*kick;put(c,sprite('a'+ck,px,m=>soldierMesh(m,L,col,0,false,true)),sx,sy,o.dir,k);
    const mx=sx+o.dir*u*.42,my=sy-u*.66;
    if(cyc<.14){const f=1-cyc/.14;c.save();c.globalCompositeOperation='lighter';c.fillStyle=`rgba(255,170,60,${.85*f})`;c.beginPath();c.moveTo(mx,my-u*.13);c.lineTo(mx+o.dir*u*.55,my);c.lineTo(mx,my+u*.13);c.closePath();c.fill();c.fillStyle=`rgba(255,250,215,${f})`;c.beginPath();c.arc(mx+o.dir*u*.06,my,u*.12,0,7);c.fill();c.restore();}
    else if(cyc<.6){const q=(cyc-.14)/.46;c.save();c.fillStyle=`rgba(232,230,222,${.5*(1-q)})`;c.beginPath();c.ellipse(mx+o.dir*u*(.08+q*.2),my-q*u*.35,u*(.06+q*.2),u*(.05+q*.14),0,0,7);c.fill();c.restore();}
    continue;}
   sx+=o.dir*Math.max(0,Math.sin(o.t*7+s.i*1.7))*u*.12;} // hand to hand: they surge forward and back

  if(car)put(c,sprite('v'+vk+color,px,m=>vehicleMesh(m,vk,col)),sx,sy,o.dir,k);
  else if(L.ride==='bike'&&s.i%2===0)put(c,sprite('r'+ck,px,m=>{vehicleMesh(m,'bike',col);const f=m.vertices.length;soldierMesh(m,L,col,0,true);xf(m,f,p=>[p[0]-.04,p[1],p[2]+.06]);}),sx,sy,o.dir,k);
  else put(c,sprite('s'+ck+frame,px,m=>{soldierMesh(m,L,col,step);if(L.ride==='skis')for(const yy of [-.06,.06])blk(m,.04,yy,0,.7,.05,.02,[107,74,42]);}),sx,sy,o.dir,k);}
 return half*u;}
// A jet for the siege show, nose towards +x: a long body tapering to a point, swept wings, intakes at the sides, a
// glass canopy, a tail fin and a glowing exhaust, in the besieger's colour like its soldiers.
function planeMesh(m     ,col         ){const paint=mix(col,[120,124,120],.3),dk=mul(paint,.68),Z=.6;
 const sec=(w       ,h       )=>[[-w,Z-h*.6],[-w*1.15,Z],[-w*.7,Z+h*.7],[w*.7,Z+h*.7],[w*1.15,Z],[w,Z-h*.6]];
 ext(m,-.62,.1,sec(.08,.09),paint,sec(.1,.11)); /* rear body */
 ext(m,.1,.5,sec(.1,.11),paint,sec(.055,.07)); /* front body */
 ext(m,.5,.78,sec(.055,.07),mul(paint,1.05),sec(.008,.012)); /* pointed nose */
 ext(m,.08,.36,cut(.11,Z+.06,.07,.035),[150,205,228],cut(.06,Z+.06,.04,.02)); /* canopy */
 for(const s of [-1,1]){face(m,s>0?[[.1,.1,Z],[-.3,.62,Z],[-.42,.62,Z],[-.34,.1,Z]]:[[-.34,-.1,Z],[-.42,-.62,Z],[-.3,-.62,Z],[.1,-.1,Z]],paint); /* swept wing, top */
  face(m,s>0?[[-.34,.1,Z-.02],[-.42,.62,Z-.02],[-.3,.62,Z-.02],[.1,.1,Z-.02]]:[[.1,-.1,Z-.02],[-.3,-.62,Z-.02],[-.42,-.62,Z-.02],[-.34,-.1,Z-.02]],dk);
  face(m,s>0?[[.1,.1,Z-.02],[-.3,.62,Z-.02],[-.3,.62,Z],[.1,.1,Z]]:[[.1,-.1,Z],[-.3,-.62,Z],[-.3,-.62,Z-.02],[.1,-.1,Z-.02]],mul(paint,1.1)); /* leading edge */
  ext(m,.0,.28,[[s*.1-.03,Z-.07],[s*.1-.04,Z+.02],[s*.1+.04,Z+.02],[s*.1+.03,Z-.07]],dk); /* air intake */
  face(m,[[.28,s*.1-.03,Z-.06],[.28,s*.1-.03,Z+.015],[.28,s*.1+.03,Z+.015],[.28,s*.1+.03,Z-.06]].map(q=>q),[30,30,30]);
  face(m,s>0?[[-.5,.08,Z+.02],[-.68,.3,Z+.02],[-.74,.3,Z+.02],[-.66,.08,Z+.02]]:[[-.66,-.08,Z+.02],[-.74,-.3,Z+.02],[-.68,-.3,Z+.02],[-.5,-.08,Z+.02]],paint); /* tailplane */
  blk(m,-.05,s*.38,Z-.06,.22,.04,.04,[70,72,68]);} /* missiles under the wings */
 side(m,-.012,.012,[[-.48,Z+.06],[-.62,Z+.34],[-.68,Z+.34],[-.66,Z+.06]],dk); /* tail fin */
 drum(m,-.64,0,Z,.075,.05,[50,50,48],true,8);{const f=m.vertices.length;drum(m,0,0,0,.06,.04,[255,150,60],false,8);xf(m,f,p=>[-.66-p[2],p[1],Z+p[0]]);} /* exhaust nozzle and its glow */}
export function drawPlane(c                         ,x       ,y       ,u       ,dir       ,color       ,tilt=35){renderTilt=Math.round(tilt/3)*3;
 const dpr=(typeof window!=='undefined'&&window.devicePixelRatio)||1,px=Math.max(10,Math.round(u*1.6*Math.min(2,dpr)/2)*2);put(c,sprite('plane'+color,px,m=>{planeMesh(m,hexRgb(color));const k=Math.cos(-TURN),s=Math.sin(-TURN);m.vertices=m.vertices.map(([x,y,z])=>[x*k-y*s,x*s+y*k,z]);/* undo the soldiers' quarter turn: the nose points the way it flies */},0),x,y,dir,px/(u*1.6)); /* no shadow of its own: it is in the air */}
// A small picture of a way's soldiers, for the cards.
const pics=new Map               ();
export function hostPicture(L     ,color       ,w=120,h=64){const k=JSON.stringify(L)+color+w;let u=pics.get(k);if(u)return u;if(typeof document==='undefined')return '';const q=document.createElement('canvas');q.width=w*2;q.height=h*2;const c=q.getContext('2d') ;c.scale(2,2);
 drawHost(c,w/2,h-8,h*.52,L,color,{n:5,moving:false,t:0,dir:1,seed:3});u=q.toDataURL();pics.set(k,u);return u;}
