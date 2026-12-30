// Original editable XYZ geometry. One unit equals one world-map terrain sample.
// Ground anchor (0,0,0); orientation north; sunlight from northwest; no team paint
// in base materials. Static frame 0. Settlement footprint 3 x 2; tree cluster 2 x 2.
export type Mesh={vertices:number[][];faces:{v:number[];color:number[];mat?:number}[]};
// The wall material faces are being made of, while building walls; -1 for plain paint.
let MAT=-1;
// Set while building a run-down building: walls grimy and patchy, windows boarded or broken, lights out.
let WORN=0;
const GLASS=new Set(['44,52,60','236,188,96','52,48,44']);
function wornCol(c:number[],n:number){const h=((Math.imul(n+1,2654435761)>>>0)%1000)/1000;if(GLASS.has(c.join(',')))return h<.35?[104,78,50]:h<.6?[18,18,20]:[40,44,48];const k=.66+h*.22;return c.map((v,j)=>(v*.72+[96,88,72][j]*.28)*k);}
export function mesh():Mesh{return {vertices:[],faces:[]};}
export function face(m:Mesh,points:number[][],color:number[]){const start=m.vertices.length;m.vertices.push(...points);if(WORN)color=wornCol(color,m.faces.length);for(let i=1;i<points.length-1;i++)m.faces.push(MAT>=0?{v:[start,start+i,start+i+1],color,mat:MAT}:{v:[start,start+i,start+i+1],color});}
export function box(m:Mesh,x:number,y:number,z:number,w:number,d:number,h:number,c:number[]){const p=[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z],[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]];for(const f of [[0,3,2,1],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]])face(m,f.map(i=>p[i]),c);}
function house(m:Mesh,x:number,y:number,w:number,d:number,h:number){box(m,x,y,0,w,d,h,[201,184,145]);const a=[x-.1,y-.1,h],b=[x+w+.1,y-.1,h],c=[x+w+.1,y+d+.1,h],e=[x-.1,y+d+.1,h],f=[x+w/2,y-.1,h+.65],g=[x+w/2,y+d+.1,h+.65];face(m,[a,f,g,e],[125,93,71]);face(m,[f,b,c,g],[140,105,77]);face(m,[a,b,f],[181,156,118]);face(m,[e,g,c],[181,156,118]);box(m,x+w*.38,y-.012,.05,w*.22,.03,h*.55,[61,65,58]);}
// New buildings by people who have only just learned to build high again: plain poured frames, small dark windows, uneven
// floors, tin patches, water tanks and washing on the roof. Sound, crowded, and not pretty.
// Each of the twenty cultures builds in its own way: ten kinds of roof, each in two families of wall, trim and colour.
type Style={wall:number[];roof:number[];trim:number[];kind:number;tall:boolean;mat:number};
const WALLS=[[214,190,146],[176,108,82],[226,222,208],[132,150,152],[206,160,104],[150,132,170],[190,202,168],[120,96,84],[232,204,176],[142,166,130],[196,140,128],[108,118,134],[222,212,160],[168,120,60],[178,190,204],[158,84,72],[204,182,196],[124,134,96],[238,230,214],[150,112,104]];
const ROOFS=[[126,62,44],[72,96,84],[44,92,134],[158,60,48],[190,150,62],[70,64,82],[62,122,108],[182,112,58],[96,120,60],[134,46,66],[60,74,104],[176,162,130],[36,112,120],[206,122,46],[88,54,42],[52,58,60],[122,84,140],[150,138,88],[34,84,88],[186,86,70]];
// What each people builds its walls of. Every material goes with two different roofs, so no two peoples look alike.
const MATCOL=[[222,214,196],[228,208,162],[166,80,58],[232,224,204],[198,152,106],[152,144,130],[140,98,62],[152,160,162],[172,170,162],[152,112,74]];
const matOf=(c:number)=>(c*3+(c>=10?5:1))%10;
export const styleOf=(c:number):Style=>{const mat=matOf(c),k=mat===1||mat===2||mat===5?.82:.65;return {wall:MATCOL[mat].map((v,j)=>v*k+WALLS[c%20][j]*(1-k)),roof:ROOFS[(c*7+3)%20],trim:ROOFS[(c*3+11)%20],kind:c%10,tall:c>=10,mat};};
// The surface of a wall material at a point: how much lighter or darker it is there, or the colour of a beam across it.
const hsh=(a:number,b:number)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
const BEAM=[74,50,34],RUST=[150,88,52];
function surface(mat:number,s:number,z:number):[number,number[]|null]{s+=40;const fr=(v:number)=>v-Math.floor(v);
 switch(mat){
  case 1:{const row=Math.floor(z/.11),o=row%2?.13:0,col=Math.floor((s+o)/.26);return [fr(z/.11)<.09||fr((s+o)/.26)<.04?.72:.92+hsh(row,col)*.14,null];}
  case 2:{const row=Math.floor(z/.045),o=row%2?.055:0,col=Math.floor((s+o)/.11);return [fr(z/.045)<.18||fr((s+o)/.11)<.08?.66:.86+hsh(row,col)*.2,null];}
  case 3:{const fs=fr(s/.24),fz=fr(z/.4);if(fs<.13||fz<.09||fz>.94)return [1,BEAM];const d=Math.abs(fs-fz*.9-.05);return d<.06?[1,BEAM]:[.97+hsh(Math.floor(s*20),Math.floor(z*20))*.05,null];}
  case 4:return [.92+.06*Math.sin(s*9+Math.sin(z*7)*2)+.05*Math.sin(z*13+s*3)+(hsh(Math.floor(s*40),Math.floor(z*40))<.04?-.12:0),null];
  case 5:{const row=Math.floor(z/.085),len=.1+hsh(row,7)*.1,o=hsh(row,3)*.2,col=Math.floor((s+o)/len),fs=fr((s+o)/len),fz=fr(z/.085);return [fz<.16||fs<.1?.6:.8+hsh(row,col)*.32,null];}
  case 6:{const f=fr(z/.075);return [f<.1?.5:.72+.3*Math.sin(Math.PI*f)+(hsh(Math.floor(z/.075),Math.floor(s*4))-.5)*.08,null];}
  case 7:{const k=.88+.12*Math.sin(s*95);return hsh(Math.floor(s*5),Math.floor(z*4))<.18&&hsh(Math.floor(s*25),Math.floor(z*25))<.6?[k,RUST]:[k,null];}
  case 8:{const fs=fr(s/.34),fz=fr(z/.4);return [fs<.04||fz<.05?.7:.95-.08*hsh(Math.floor(s*24),0)*fr(-z*1.4)+hsh(Math.floor(s/.34),Math.floor(z/.4))*.06,null];}
  case 9:{const f=fr(s/.075);return [f<.12?.58:.88+hsh(Math.floor(s/.075),Math.floor(z*3))*.14,null];}
  case 10:{const row=Math.floor(z/.055),f=fr(z/.055),o=row%2?.04:0;return [(f<.2?.7:.9+f*.12)*(fr((s+o)/.08)<.1?.85:1)*(.94+hsh(row,Math.floor((s+o)/.08))*.1),null];}
  default:return [.95+hsh(Math.floor(s*12),Math.floor(z*12))*.07,null];}}
export function cone(m:Mesh,x:number,y:number,z:number,r:number,h:number,c:number[],n=8,top=0){for(let j=0;j<n;j++){const a=(j+.5)*Math.PI*2/n,b=(j+1.5)*Math.PI*2/n,p=[x+Math.cos(a)*r,y+Math.sin(a)*r,z],q=[x+Math.cos(b)*r,y+Math.sin(b)*r,z];if(top)face(m,[p,q,[x+Math.cos(b)*top,y+Math.sin(b)*top,z+h],[x+Math.cos(a)*top,y+Math.sin(a)*top,z+h]],c);else face(m,[p,q,[x,y,z+h]],c);}}
// The roof is what tells peoples apart from far off.
function crown(m:Mesh,x:number,y:number,z:number,w:number,d:number,s:Style){const X=x+w/2,Y=y+d/2,r=Math.min(w,d)/2,R=s.roof,e=.09;const hip=(z0:number,g:number,h:number,k=.0)=>{const a=[x-g,y-g,z0],b=[x+w+g,y-g,z0],c=[x+w+g,y+d+g,z0],f=[x-g,y+d+g,z0],i=w*k/2,l=d*k/2,A=[X-i,Y-l,z0+h],B=[X+i,Y-l,z0+h],C=[X+i,Y+l,z0+h],D=[X-i,Y+l,z0+h];face(m,[a,b,B,A],R);face(m,[b,c,C,B],R.map(v=>v*.92));face(m,[c,f,D,C],R.map(v=>v*1.08));face(m,[f,a,A,D],R);if(k)face(m,[A,B,C,D],R.map(v=>v*1.12));};
 switch(s.kind){
  case 0:{const a=[x-e,y-e,z],b=[x+w+e,y-e,z],c=[x+w+e,y+d+e,z],f=[x-e,y+d+e,z],p=[X,y-e,z+.6],q=[X,y+d+e,z+.6];face(m,[a,p,q,f],R);face(m,[p,b,c,q],R.map(v=>v*1.1));face(m,[a,b,p],s.wall);face(m,[f,q,c],s.wall);break;} // gable
  case 1:box(m,x-.04,y-.04,z,w+.08,d+.08,.09,s.trim);box(m,x+w*.1,y+d*.1,z+.09,w*.45,d*.45,.3,s.wall);box(m,x+w*.6,y+d*.5,z+.09,w*.3,d*.35,.07,R);break; // flat terraces and a roof room
  case 2:cone(m,X,Y,z,r*1.02,.2,R,10,r*.92);cone(m,X,Y,z+.2,r*.92,.24,R,10,r*.6);cone(m,X,Y,z+.44,r*.6,.14,R,10);box(m,X-.03,Y-.03,z+.55,.06,.06,.22,s.trim);break; // dome
  case 3:hip(z,.2,.26,.55);box(m,x+w*.24,y+d*.24,z+.24,w*.52,d*.52,.22,s.wall);{const a=x,b=y,ww=w,dd=d;x=a+ww*.24;y=b+dd*.24;w=ww*.52;d=dd*.52;hip(z+.46,.16,.36);x=a;y=b;w=ww;d=dd;}break; // stacked, wide-eaved roofs
  case 4:cone(m,X,Y,z,r*1.25,.85,R,9);break; // tall thatched cone
  case 5:hip(z,.03,.2,.6);cone(m,X,Y,z+.2,r*.5,1.05,R,6);break; // needle spire
  case 6:for(let j=0;j<6;j++){const a=Math.PI*j/6,b=Math.PI*(j+1)/6,x0=X-Math.cos(a)*w*.52,x1=X-Math.cos(b)*w*.52,z0=z+Math.sin(a)*.42,z1=z+Math.sin(b)*.42;face(m,[[x0,y-.03,z0],[x1,y-.03,z1],[x1,y+d+.03,z1],[x0,y+d+.03,z0]],R.map(v=>v*(.85+.06*j)));face(m,[[X,y+d+.02,z],[x0,y+d+.02,z0],[x1,y+d+.02,z1]],s.trim);}break; // barrel vault
  case 7:for(let j=0;j<4;j++)box(m,x+w*.11*j,y+d*.11*j,z+j*.17,w*(1-.22*j),d*(1-.22*j),.17,j%2?s.trim:R);break; // stepped
  case 8:face(m,[[x-e,y-e,z+.5],[x+w+e,y-e,z+.5],[x+w+e,y+d+e,z+.06],[x-e,y+d+e,z+.06]],R);face(m,[[x,y,z],[x,y,z+.5],[x,y+d,z+.06],[x,y+d,z]],s.wall);face(m,[[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+.06],[x+w,y,z+.5]],s.wall);box(m,x+w*.65,y+d*.1,z+.2,.12,.12,.55,s.trim);break; // lean-to with a chimney
  default:hip(z,.06,.55);for(const [a,b] of [[x,y+d-.1],[x+w-.1,y+d-.1]])box(m,a,b,z,.1,.1,.36,s.trim);}} // pyramid with corner posts
// A window on the front wall (facing +y) or the right wall (facing +x): a frame, dark glass, sometimes a lamp, and shutters.
function win(m:Mesh,x:number,y:number,z:number,w:number,h:number,s:Style,right=false,lit=false){const put=(a:number,b:number,c:number,ww:number,hh:number,col:number[],t=.03)=>right?box(m,x-t+.004,y+a,z+c,t,ww,hh,col):box(m,x+a,y-.004,z+c,ww,t,hh,col);
 put(-.02,0,-.02,w+.04,h+.04,s.trim,.025);put(0,0,0,w,h,lit?[236,188,96]:[44,52,60],.04);put(w/2-.008,0,0,.016,h,s.trim,.05);put(-.02,0,-.04,w+.04,.03,mul(s.wall,.8),.06);
 if(s.kind%3===0){put(-.07,0,0,.05,h,mul(s.roof,1.1),.03);put(w+.02,0,0,.05,h,mul(s.roof,1.1),.03);}}
const mul=(c:number[],k:number)=>c.map(v=>Math.max(0,Math.min(255,v*k)));
// `v`: which of a culture's houses this is. They share walls, trim and roof; the shape, the paint and the state of the roof differ.
const AGED=[1,.88,1.1,.95,1.04,.92],/* most roofs are the people's own; some were mended with what lay about: tin sheet, rusted iron, tarred board */MENDED:Record<number,[number[],number]>={2:[[134,138,138],.6],3:[[128,72,46],.62],5:[[78,76,74],.6]},shade=(s:Style,v:number):Style=>{const p=MENDED[v%6],R=mul(s.roof,AGED[v%6]),mend=(c:number[])=>p?c.map((q,i)=>q*(1-p[1])+p[0][i]*p[1]):c;return {...s,roof:mend(R),trim:s.kind===1?mend(s.trim):s.trim/* a flat roof shows its edge most */,wall:mul(s.wall,AGED[(v+2)%6])};};
function dwelling(m:Mesh,x:number,y:number,w:number,d:number,h:number,c:number,v=0){const s=shade(styleOf(c),v);if(s.tall)h*=1.35;const stone=[128,122,112],F=y+d,R=x+w;
 box(m,x-.03,y-.03,0,w+.06,d+.06,.09,stone);MAT=s.mat;box(m,x,y,.09,w,d,h-.09,s.wall);MAT=-1;
 for(const [a,b] of [[x-.015,F-.05],[R-.035,F-.05],[R-.035,y]])box(m,a,b,.09,.05,.065,h-.09,mul(s.trim,.95)); // corner posts
 box(m,x-.012,y-.012,h-.06,w+.024,d+.024,.06,s.trim); // eaves band
 // the door, with a step and a lintel, and a little roof over it on some houses
 const dx=x+w*.4,dw=Math.min(.2,w*.24);box(m,dx-.03,F-.01,0,dw+.06,.09,.05,stone);box(m,dx,F-.03,.05,dw,.05,h*.55,[72,50,36]);box(m,dx+dw*.72,F+.01,.05+h*.27,.025,.02,.025,[210,180,90]);box(m,dx-.03,F-.03,.05+h*.55,dw+.06,.06,.04,s.trim);
 if(c%2)box(m,dx-.06,F-.02,.08+h*.6,dw+.12,.16,.03,mul(s.roof,1.05));
 // windows on the front and the side
 const wh=Math.min(.18,h*.3),wz=Math.max(.2,h*.42);win(m,x+w*.1,F,wz,w*.2,wh,s,false,c%4===1);if(w>.6)win(m,x+w*.7,F,wz,w*.18,wh,s,false,c%5===2);
 win(m,R,y+d*.25,wz,d*.22,wh,s,true,c%3===2);if(d>.6)win(m,R,y+d*.62,wz,d*.2,wh,s,true);
 // a barrel and a crate by the wall
 if(c%3!==1){box(m,R+.02,F-.18,0,.1,.1,.12,[120,82,50]);box(m,R+.03,F-.17,.12,.08,.08,.012,[90,62,40]);}
 MAT=10;crown(m,x,y,h,w,d,s);MAT=-1;
 if(![2,4,5].includes(s.kind)){box(m,x+w*.14,y+d*.2,h+.05,.1,.1,.42,mul(stone,.9));box(m,x+w*.13,y+d*.19,h+.47,.12,.12,.04,[70,64,58]);}} // a chimney
const CONCRETE=[[190,178,156],[176,160,136],[198,184,152],[168,160,146]];
function tower(m:Mesh,x:number,y:number,w:number,d:number,floors:number,k=0,cult=0){const S=styleOf(cult),c=CONCRETE[k%4].map((v,j)=>v*.4+S.wall[j]*.6),F=.4;for(let f=0;f<floors;f++){const z=f*F,lean=f>floors*.6&&k%3===1?.1:0,x0=x+lean/2,ww=w-lean; // some step in towards the top
  box(m,x0+.05,y+.05,z,ww-.1,d-.1,.24,[52,48,44]);const n=Math.max(2,Math.round(ww/.24));for(let j=0;j<=n;j++)box(m,x0+j*(ww-.09)/n,y+d-.06,z,.09,.06,.24,c);const q=Math.max(2,Math.round(d/.26));for(let j=0;j<q;j++){box(m,x0+ww-.06,y+j*(d-.09)/q,z,.06,.09,.24,c);box(m,x0,y+j*(d-.09)/q,z,.06,.09,.24,c);}
  MAT=S.mat;box(m,x0,y,z+.24,ww,d,.16,S.wall.map(v=>v*(f%2?.96:1)));MAT=-1;if((f+k)%4===2)box(m,x0+ww*.15,y+d-.01,z+.2,ww*.35,.13,.05,S.trim);} // a balcony
 for(let f=1;f<floors;f+=3)box(m,x-.03,y-.03,f*F+.27,w+.06,d+.06,.1,S.trim);
 if(k%5===2)box(m,x+w*.6,y+d-.01,F*.6,w*.28,.05,F*.8,[134,84,54]); // a tin patch
 const z=floors*F;MAT=10;crown(m,x+w*.06,y+d*.06,z,w*.88,d*.88,S);MAT=-1;if(floors>5&&k%2){box(m,x+w*.72,y+d*.62,z,.05,.05,.3,[70,62,54]);box(m,x+w*.62,y+d*.52,z+.3,.26,.26,.24,[124,86,58]);}} // a water tank
// One building of a town: a house for a single floor, a block for more.
export function building(culture:number,floors:number,k:number,worn=0,turn=-1){const m=mesh();WORN=worn;try{built(m,culture,floors,k);if(worn)rubble(m,floors,k);return m;}finally{WORN=0;const t=turn<0?-.62:turn*Math.PI/8,c=Math.cos(t),s=Math.sin(t);m.vertices=m.vertices.map(([x,y,z])=>[x*c-y*s,x*s+y*c,z]);}}
// Rubble, a fallen beam and weeds at the foot of a run-down building; scaffolding on a tall one.
function rubble(m:Mesh,floors:number,k:number){const R=[[118,110,98],[96,90,82],[134,120,100]];for(let i=0;i<5;i++){const a=i*2.4+k,x=Math.cos(a)*.52,y=.5+Math.sin(a)*.08+i*.02;box(m,x-.05,y,0,.1+(i%2)*.06,.08,.05+(i%3)*.03,R[i%3]);}
 box(m,-.3,.52,0,.42,.04,.04,[86,62,40]);for(let i=0;i<4;i++)box(m,-.48+i*.3,.5+(i%2)*.04,0,.05,.05,.07,[78,104,58]);
 if(floors>=3){const H=Math.min(floors,6)*.4,c=[150,128,92];for(const x of [-.52,.4])box(m,x,.5,0,.03,.03,H,c);for(let z=.4;z<=H;z+=.4)box(m,-.52,.5,z,.95,.03,.03,c);}}
function built(m:Mesh,culture:number,floors:number,k:number){if(floors<2)home(m,culture,k);else block(m,culture,floors,k);return m;}
// Five houses for every culture, each in its own walls and under its own roof.
function home(m:Mesh,c:number,k:number){const S=shade(styleOf(c),k),shed=(x:number,y:number,w:number,d:number,h:number)=>{MAT=S.mat;box(m,x,y,0,w,d,h,mul(S.wall,.9));MAT=-1;const a=[x-.03,y-.03,h+.12],b=[x+w+.03,y-.03,h+.12],e=[x+w+.03,y+d+.03,h],f=[x-.03,y+d+.03,h];face(m,[a,b,e,f],mul(S.roof,.85));box(m,x+w*.25,y+d-.005,.02,w*.5,.02,h*.65,[84,66,50]);};
 switch(k%5){
  case 0:dwelling(m,-.42,-.36,.84,.72,.58,c,0);break; // the plain house
  case 1:dwelling(m,-.46,-.42,.5,.8,.66,c,1);dwelling(m,.02,-.4,.42,.42,.46,c,4);box(m,.06,.06,0,.36,.3,.015,[150,138,112]);break; // two wings round a yard
  case 2:dwelling(m,-.47,-.26,.94,.5,.46,c,2);for(const x of [-.4,-.1,.2,.42])box(m,x,.36,0,.03,.03,.32,S.trim);face(m,[[-.46,.22,.4],[.48,.22,.4],[.48,.42,.32],[-.46,.42,.32]],mul(S.roof,1.05));break; // long and low, with a porch
  case 3:dwelling(m,-.34,-.34,.56,.6,.98,c,3);shed(.24,-.24,.2,.44,.26);break; // tall and narrow, with a lean-to
  default:dwelling(m,-.44,-.34,.54,.58,.5,c,5);shed(.16,-.3,.28,.34,.3);box(m,.19,.12,.03,.13,.24,.08,[[150,60,48],[70,96,120],[170,160,140]][c%3]);box(m,.205,.18,.11,.1,.12,.05,[40,46,52]);}} // a cottage, a garage and a car
// Blocks and towers: one slab, two joined of unequal height, a broad low one, a stepped one, a pair with a court between.
function block(m:Mesh,c:number,f:number,k:number){switch(k%5){
  case 1:tower(m,-.5,-.44,.5,.84,f,k,c);tower(m,.02,-.3,.46,.62,Math.max(2,Math.round(f*.62)),k+1,c);break;
  case 2:tower(m,-.5,-.3,1,.6,Math.max(2,f-(f>8?2:0)),k,c);break;
  case 3:tower(m,-.5,-.46,.6,.58,f,k,c);tower(m,.12,-.42,.36,.8,Math.max(2,Math.round(f*.45)),k+1,c);tower(m,-.46,.14,.54,.32,Math.max(1,Math.round(f*.28)),k+2,c);break;
  case 4:tower(m,-.5,-.42,.4,.84,f,k,c);tower(m,.1,-.42,.4,.84,Math.max(2,f-1),k+2,c);box(m,-.1,-.42,0,.2,.84,.4,mul(styleOf(c).wall,.9));break;
  default:tower(m,-.48,-.44,.94-(f>8?.1:0),.88,f,k,c);}}
// Twelve kinds of shop, each with a shape and a trade of its own, all built the way the culture around them builds.
export function shopfront(c:number,k:number){const m=mesh(),t=k%12,v=Math.floor(k/12),S=shade(styleOf(c),v),wood=[124,92,60],iron=[104,104,104],R=mul(S.roof,.9),cloth=[S.trim,[166,142,98],[108,120,100],[150,92,70],[92,108,122]],put=(x:number,y:number,z:number,w:number,d:number,h:number,q:number[])=>box(m,x,y,z,w,d,h,q);
 const crates=(x:number,y:number,n:number,cols:number[][])=>{for(let i=0;i<n;i++){put(x+i%3*.13,y+Math.floor(i/3)*.12,0,.11,.1,.08,wood);put(x+.012+i%3*.13,y+.012+Math.floor(i/3)*.12,.08,.086,.076,.02,cols[i%cols.length]);}},barrel=(x:number,y:number)=>{cone(m,x,y,0,.055,.13,[118,82,50],8,.055);cone(m,x,y,.13,.055,.006,[90,64,42],8);},wall=(x:number,y:number,w:number,d:number,h:number)=>{MAT=S.mat;box(m,x,y,0,w,d,h,S.wall);MAT=-1;},awn=(x:number,w:number,y:number,z:number,q:number[],out=.2)=>{for(let i=0;i<5;i++)face(m,[[x+i*w/5,y,z],[x+(i+1)*w/5,y,z],[x+(i+1)*w/5,y+out,z-.1],[x+i*w/5,y+out,z-.1]],mul(q,i%2?1:.86));};
 switch(t){
  case 0:for(const [x,y,q] of [[-.46,-.4,0],[.04,-.36,1],[-.3,.1,2]]){const col=cloth[(q+v+c)%5];for(const [a,b] of [[0,0],[.4,0],[0,.32],[.4,.32]])put(x+a,y+b,0,.02,.02,.4,wood);face(m,[[x-.04,y-.04,.4],[x+.2,y-.04,.52],[x+.2,y+.38,.52],[x-.04,y+.38,.4]],col);face(m,[[x+.2,y-.04,.52],[x+.46,y-.04,.4],[x+.46,y+.38,.4],[x+.2,y+.38,.52]],mul(col,.88));put(x+.03,y+.2,.0,.34,.1,.14,wood);for(let i=0;i<4;i++)put(x+.05+i*.08,y+.21,.14,.065,.08,.03,[[176,84,56],[132,146,70],[196,158,76],[136,82,96]][(i+q)%4]);}crates(.24,.14,4,[[176,84,56],[132,146,70]]);break;
  case 1:wall(-.48,-.42,.9,.52,.42);put(-.52,-.46,.42,.98,.6,.05,R);for(const x of [-.42,-.04])put(x,.095,.02,.32,.02,.32,x<-.1?[60,58,56]:mul(iron,1.2));put(-.36,.12,.03,.18,.34,.09,cloth[(v+3)%5]);put(-.345,.2,.12,.15,.15,.06,[44,50,54]);for(let i=0;i<3;i++)cone(m,.34,.22,i*.05,.075,.05,[46,46,46],10,.075);put(.12,.3,0,.12,.12,.16,iron);put(.42,-.2,0,.03,.03,.7,iron);put(.3,-.205,.6,.24,.035,.14,S.trim);break;
  case 2:dwelling(m,-.44,-.42,.74,.56,.92,c,v+1);put(-.46,.14,.36,.8,.24,.03,wood);for(const x of [-.44,-.08,.28])put(x,.34,0,.03,.03,.38,wood);for(let i=0;i<9;i++)put(-.45+i*.095,.355,.39,.015,.015,.1,wood);put(-.45,.352,.49,.8,.02,.02,wood);for(const [x,y] of [[.4,-.1],[.42,.06],[.38,.2]])barrel(x,y);put(-.3,.2,0,.2,.12,.12,wood);break;
  case 3:dwelling(m,-.44,-.34,.56,.6,.54,c,v+2);cone(m,.3,-.14,0,.18,.16,[170,130,100],12,.17);cone(m,.3,-.14,.16,.17,.14,[150,112,86],12,.05);put(.26,-.18,.28,.08,.08,.5,[132,104,84]);put(.24,.03,.05,.12,.02,.1,[34,28,26]);awn(-.42,.52,.27,.42,cloth[(c+v)%5]);put(-.36,.4,0,.4,.1,.13,wood);for(let i=0;i<5;i++)put(-.34+i*.075,.415,.13,.055,.07,.04,[190,146,86]);break;
  case 4:wall(-.4,-.4,.8,.62,.5);put(-.44,-.44,.5,.88,.7,.06,mul(S.wall,.8));put(-.4,-.4,.56,.8,.04,.09,S.wall);put(-.12,.215,0,.2,.03,.34,[56,56,56]);for(const x of [-.32,.16])for(let i=0;i<4;i++)put(x+i*.045,.216,.18,.012,.02,.17,[40,42,44]);for(let i=0;i<6;i++)put(-.46+i*.1-(i>2?-.36:0),.32,0,.11,.08,.06,[148,136,102]);for(let i=0;i<2;i++)put(-.41+i*.1,.325,.06,.11,.07,.05,[138,126,94]);cone(m,.36,.36,0,.012,.3,wood,5,.012);put(.27,.35,.24,.2,.015,.2,[198,184,150]);put(.33,.366,.3,.08,.01,.08,[140,52,42]);break;
  case 5:face(m,[[-.48,-.44,.56],[.12,-.44,.56],[.12,.02,.36],[-.48,.02,.36]],mul(S.roof,.95));for(const [x,y,h] of [[-.46,-.42,.55],[.08,-.42,.55],[-.46,-.02,.36],[.08,-.02,.36]])put(x,y,0,.03,.03,h,wood);wall(-.46,-.42,.56,.04,.5);for(let i=0;i<14;i++){const a=i*2.4,r=.05+(i%5)*.045;put(.24+Math.cos(a)*r,-.16+Math.sin(a)*r,Math.max(0,.2-r)*(i%3)*.5,.09+(i%3)*.04,.07,.07,[[126,82,58],[108,110,108],[150,118,78],[84,92,98]][i%4]);}put(-.4,.16,.03,.2,.38,.09,[122,76,56]);put(-.38,.26,.12,.16,.16,.06,[62,58,54]);put(.02,.24,0,.05,.05,.8,iron);put(.02,.25,.76,.4,.03,.03,iron);put(.4,.255,.5,.01,.01,.27,iron);break;
  case 6:dwelling(m,-.44,-.36,.6,.58,.56,c,v+3);for(let i=0;i<4;i++)put(.26+i%2*.12,-.2+Math.floor(i/2)*.12,0,.018,.018,1.55,iron);for(let z=.25;z<1.5;z+=.25){put(.26,-.2,z,.138,.018,.018,iron);put(.26,-.08,z,.138,.018,.018,iron);put(.26,-.2,z,.018,.138,.018,iron);}put(.32,-.14,1.55,.015,.015,.3,iron);put(.24,-.13,1.4,.18,.02,.02,iron);cone(m,.2,.3,.16,.03,.1,[196,192,180],10,.14);put(.19,.29,0,.025,.025,.18,iron);break;
  case 7:dwelling(m,-.46,-.42,.62,.5,.5,c,v+4);for(const y of [.2,.38]){for(const x of [-.44,.02,.42])put(x,y,0,.02,.02,.36,wood);put(-.44,y,.35,.88,.012,.012,wood);for(let i=0;i<5;i++)put(-.4+i*.165,y+.002,.12+(i%2)*.04,.12,.012,.22-(i%2)*.04,cloth[(i+v+(y>.3?2:0))%5]);}for(let i=0;i<3;i++)cone(m,.32,-.32+i*.17,0,.065,.12,[96,90,84],8,.065);for(let i=0;i<3;i++)cone(m,.32,-.32+i*.17,.12,.055,.006,cloth[(i+v+1)%5],8);break;
  case 8:wall(-.46,-.44,.88,.56,.5);put(-.48,.1,0,.92,.05,.74,mul(S.wall,.94));put(-.36,.152,.52,.68,.015,.13,S.trim);put(-.5,-.47,.5,.96,.58,.05,R);awn(-.48,.92,.15,.42,S.roof,.24);for(const x of [-.46,.4])put(x,.36,0,.03,.03,.33,wood);put(-.38,.15,.08,.26,.015,.22,[52,58,62]);put(.1,.15,.08,.26,.015,.22,[52,58,62]);crates(-.42,.22,3,[[196,158,76],[150,140,120]]);barrel(.3,.28);cone(m,.18,-.2,.55,.12,.22,[112,96,76],10,.12);cone(m,.18,-.2,.77,.13,.07,R,10);break;
  case 9:for(let j=0;j<7;j++){const a=Math.PI*j/7,b=Math.PI*(j+1)/7,A=[-.02-Math.cos(a)*.2,.14+Math.sin(a)*.3],B=[-.02-Math.cos(b)*.2,.14+Math.sin(b)*.3];face(m,[[-.48,A[0],A[1]],[.44,A[0],A[1]],[.44,B[0],B[1]],[-.48,B[0],B[1]]],mul([164,166,162],.85+j*.05));}put(-.48,-.22,.06,.92,.4,.1,mul(S.trim,.9));for(const x of [-.32,.24])cone(m,x,.16,0,.05,.04,[48,48,48],8,.05);for(let i=0;i<4;i++)put(-.4+i*.2,.17,.2,.14,.02,.12,[206,176,116]);awn(-.44,.84,.2,.42,cloth[(v+c+3)%5],.16);for(let i=0;i<4;i++){cone(m,-.34+i*.2,.42,0,.01,.1,iron,5,.01);cone(m,-.34+i*.2,.42,.1,.035,.02,[150,70,56],8,.035);}put(-.2,-.1,.44,.1,.1,.22,iron);break;
  case 10:dwelling(m,-.46,-.4,.46,.6,.52,c,v);for(let i=0;i<4;i++){const y=-.38+i*.15;put(.06,y,0,.38,.012,.24,[136,140,130]);}face(m,[[.05,-.4,.24],[.25,-.4,.42],[.25,.1,.42],[.05,.1,.24]],[150,176,164]);face(m,[[.25,-.4,.42],[.45,-.4,.24],[.45,.1,.24],[.25,.1,.42]],[132,160,150]);face(m,[[.05,.1,0],[.45,.1,0],[.45,.1,.24],[.25,.1,.42],[.05,.1,.24]],[122,150,136]);awn(-.44,.42,.2,.4,[112,126,84]);crates(-.42,.26,6,[[176,84,56],[132,146,70],[196,158,76],[118,132,82]]);crates(.1,.24,5,[[132,146,70],[190,120,60]]);break;
  default:dwelling(m,-.12,-.4,.56,.6,.5,c,v+5);put(-.46,-.3,0,.26,.3,.62,[94,74,58]);face(m,[[-.48,-.32,.62],[-.18,-.32,.62],[-.18,-.15,.8],[-.48,-.15,.8]],R);face(m,[[-.48,.02,.62],[-.48,-.15,.8],[-.18,-.15,.8],[-.18,.02,.62]],mul(R,.88));put(-.38,-.2,.74,.08,.08,.24,[70,64,60]);for(let i=0;i<4;i++)put(-.46+i*.09,.3,0,.07,.2,.07+(i%2)*.06,[132,98,62]);put(-.02,.36,.0,.36,.09,.14,wood);put(.02,.37,.14,.12,.07,.03,[156,86,74]);put(.18,.37,.14,.12,.07,.03,[140,72,62]);}
 return m;}
export function settlement(){const m=mesh();house(m,-1.4,-.4,1.15,1.05,.8);house(m,.2,.3,.9,.9,.65);house(m,.15,-1.1,.65,.8,1.3);box(m,-.95,-.15,1.35,.16,.2,.45,[162,154,135]);return m;}
export function trees(){const m=mesh();for(const [x,y,s] of [[-.6,.1,1],[.55,.4,.85],[.05,-.65,1.15]]){box(m,x-.07,y-.07,0,.14,.14,.6,[95,78,56]);for(let tier=0;tier<3;tier++){const radius=(.57-tier*.12)*s,z=(.35+tier*.38)*s;for(let j=0;j<7;j++){const a=j*Math.PI*2/7,b=(j+1)*Math.PI*2/7;face(m,[[x+Math.cos(a)*radius,y+Math.sin(a)*radius,z],[x+Math.cos(b)*radius,y+Math.sin(b)*radius,z],[x,y,z+.85*s]],[54+tier*6,99+tier*6,72+tier*4]);}}}return m;}
// Single rounded broadleaf tree: lathe of five rings with a seeded irregular silhouette; unit = one terrain sample.
export function broadleaf(variant=0){const m=mesh(),tones=[[66,118,46],[82,132,50],[54,102,42],[92,128,56]],c=tones[(variant%tones.length+tones.length)%tones.length],R=.36+(variant%3)*.03,z0=.2,seg=9;
 box(m,-.04,-.04,0,.08,.08,z0+.1,[88,70,48]);
 const rings=[[0,.0],[.55,.55],[.95,1],[.9,.5],[0,0]].map(([a,b],k)=>({k}));void rings;
 const prof=[[.62,.0],[1,.38],[.95,.8],[.62,1.18],[.0,1.38]];
 const ring=(r:number,z:number,k:number)=>Array.from({length:seg},(_,j)=>{const a=j*Math.PI*2/seg,wob=1+.16*Math.sin(j*2.3+variant*1.7+k);return [Math.cos(a)*R*r*wob,Math.sin(a)*R*r*wob,z0+z*R];});
 let prev=ring(prof[0][0],prof[0][1],0);
 for(let k=1;k<prof.length;k++){const next=ring(prof[k][0],prof[k][1],k);for(let j=0;j<seg;j++){const j2=(j+1)%seg,shade=1+k*.04;face(m,[prev[j],prev[j2],next[j2],next[j]],c.map(n=>Math.min(255,n*shade)));}prev=next;}
 return m;}
export function conifer(){const m=mesh(),seg=7;box(m,-.04,-.04,0,.08,.08,.18,[84,66,46]);for(let tier=0;tier<4;tier++){const r=.34-tier*.065,z=.14+tier*.3;for(let j=0;j<seg;j++){const a=j*Math.PI*2/seg,b=(j+1)*Math.PI*2/seg;face(m,[[Math.cos(a)*r,Math.sin(a)*r,z],[Math.cos(b)*r,Math.sin(b)*r,z],[0,0,z+.5]],[44+tier*5,92+tier*6,66+tier*4]);}}return m;}
export function ruin(){const m=mesh();box(m,-.6,-.4,0,.25,1.2,.85,[131,147,143]);box(m,.4,-.4,0,.25,.5,1.5,[131,147,143]);box(m,-.6,-.4,.8,1.25,.2,.3,[147,155,143]);return m;}
export function projectXYZ(x:number,y:number,z:number,tilt:number){const t=tilt*Math.PI/180;return [x,y*Math.cos(t)-z*Math.sin(t),y*Math.sin(t)+z*Math.cos(t)];}
// Draws a model as a lit picture: rendered at twice the size and shrunk, so its edges are smooth; lit by a low sun from the
// north-west with a soft sky light, so every face has its own shade; and outlined where faces fold or the model meets the
// air, so it reads crisply on the map. A little grain keeps large walls from looking like plastic.
export function rasterModel(m:Mesh,tilt:number,pixels=18,size=128,opt:{outline?:number;shadow?:number}={}){
 const SS=2,S=size*SS,anchor=[size/2,size*.672],A=[anchor[0]*SS,anchor[1]*SS],px=pixels*SS,col=new Float32Array(S*S*3),depth=new Float32Array(S*S).fill(-Infinity),fid=new Int32Array(S*S).fill(-1),nz=new Float32Array(S*S);
 const projected=m.vertices.map(([x,y,z])=>{const p=projectXYZ(x,y,z,tilt);return [A[0]+p[0]*px,A[1]+p[1]*px,p[2]];});
 const L=[-.5,-.55,.67],Ll=Math.hypot(...L);
 // the shadow: every face pressed flat onto the ground along the line of the sun, so it has the model's own shape
 const shade=new Uint8Array(S*S),sk=opt.shadow??.42;if(sk>0){const g=m.vertices.map(([x,y,z])=>{const q=projectXYZ(x+z*.62,y+z*.5,0,tilt);return [A[0]+q[0]*px,A[1]+q[1]*px];});
  for(const f of m.faces){const [a,b,c]=f.v.map(i=>g[i]),area=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(area)<.0001)continue;
   for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));y<=Math.min(S-1,Math.ceil(Math.max(a[1],b[1],c[1])));y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));x<=Math.min(S-1,Math.ceil(Math.max(a[0],b[0],c[0])));x++){const aa=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/area,bb=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/area;if(aa>=-1e-6&&bb>=-1e-6&&aa+bb<=1+1e-6)shade[y*S+x]=1;}}}
 m.faces.forEach((f,fi)=>{const [a,b,c]=f.v.map(i=>projected[i]),[u,v,w]=f.v.map(i=>m.vertices[i]);const ab=v.map((q,i)=>q-u[i]),ac=w.map((q,i)=>q-u[i]);const n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]],len=Math.hypot(...n)||1;
  const d=(n[0]*L[0]+n[1]*L[1]+n[2]*L[2])/(len*Ll),sun=Math.max(0,d),back=Math.max(0,-d),sky=.5+.5*n[2]/len,light=.34+.62*sun+.2*sky-.08*back,spec=Math.pow(sun,12)*.18;
  const area=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(area)<.0001)return;const wall=f.mat!==undefined&&Math.abs(n[2])<len*(f.mat===10?.97:.5),th=Math.hypot(n[0],n[1])||1,tx=-n[1]/th,ty=n[0]/th;
  for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));y<=Math.min(S-1,Math.ceil(Math.max(a[1],b[1],c[1])));y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));x<=Math.min(S-1,Math.ceil(Math.max(a[0],b[0],c[0])));x++){
   const aa=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/area,bb=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/area,cc=1-aa-bb;if(aa<-1e-6||bb<-1e-6||cc<-1e-6)continue;const z=aa*a[2]+bb*b[2]+cc*c[2],i=y*S+x;
   if(z>depth[i]){depth[i]=z;fid[i]=fi;nz[i]=d;let base=f.color,grain=1+((((x*73856093)^(y*19349663)^(fi*83492791))>>>0)%1000/1000-.5)*.07;if(wall){const P=[0,1,2].map(k=>u[k]*aa+v[k]*bb+w[k]*cc),[k2,over]=surface(f.mat!,P[0]*tx+P[1]*ty,P[2]);grain=k2;if(over)base=over;}for(let k=0;k<3;k++)col[i*3+k]=Math.min(255,base[k]*light*grain+255*spec);}}});
 // outline: where the model meets the air, and where it folds into a face turned another way or lying in front
 const ink=opt.outline??.42,out=new Float32Array(S*S*3);out.set(col);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x;if(fid[i]<0)continue;let edge=0;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=S||Y>=S){edge=1;break;}const j=Y*S+X;if(fid[j]<0){edge=1;break;}if(fid[j]!==fid[i]&&(Math.abs(nz[j]-nz[i])>.25||depth[j]-depth[i]>.06*px)){edge=Math.max(edge,.6);}}
  if(edge)for(let k=0;k<3;k++)out[i*3+k]=col[i*3+k]*(1-ink*edge)+18*ink*edge;}
 const rgba=new Uint8ClampedArray(size*size*4),dep=new Float32Array(size*size).fill(-Infinity);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){let r=0,g=0,b=0,n=0,ns=0,dz=-Infinity;for(let sy=0;sy<SS;sy++)for(let sx=0;sx<SS;sx++){const i=(y*SS+sy)*S+x*SS+sx;if(fid[i]<0){ns+=shade[i];continue;}r+=out[i*3];g+=out[i*3+1];b+=out[i*3+2];n++;dz=Math.max(dz,depth[i]);}
  const wgt=n+ns*sk;if(!wgt)continue;const o=(y*size+x)*4;rgba[o]=r/wgt;rgba[o+1]=g/wgt;rgba[o+2]=b/wgt;rgba[o+3]=Math.round(255*wgt/(SS*SS));if(n)dep[y*size+x]=dz/SS;}
 return {size,anchor,rgba,depth:dep};
}

