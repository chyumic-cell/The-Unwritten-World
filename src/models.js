// Original editable XYZ geometry. One unit equals one world-map terrain sample.
// Ground anchor (0,0,0); orientation north; sunlight from northwest; no team paint
// in base materials. Static frame 0. Settlement footprint 3 x 2; tree cluster 2 x 2.
                                                                           
export function mesh()     {return {vertices:[],faces:[]};}
function face(m     ,points           ,color         ){const start=m.vertices.length;m.vertices.push(...points);for(let i=1;i<points.length-1;i++)m.faces.push({v:[start,start+i,start+i+1],color});}
function box(m     ,x       ,y       ,z       ,w       ,d       ,h       ,c         ){const p=[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z],[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]];for(const f of [[0,3,2,1],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]])face(m,f.map(i=>p[i]),c);}
function house(m     ,x       ,y       ,w       ,d       ,h       ){box(m,x,y,0,w,d,h,[201,184,145]);const a=[x-.1,y-.1,h],b=[x+w+.1,y-.1,h],c=[x+w+.1,y+d+.1,h],e=[x-.1,y+d+.1,h],f=[x+w/2,y-.1,h+.65],g=[x+w/2,y+d+.1,h+.65];face(m,[a,f,g,e],[125,93,71]);face(m,[f,b,c,g],[140,105,77]);face(m,[a,b,f],[181,156,118]);face(m,[e,g,c],[181,156,118]);box(m,x+w*.38,y-.012,.05,w*.22,.03,h*.55,[61,65,58]);}
// New buildings by people who have only just learned to build high again: plain poured frames, small dark windows, uneven
// floors, tin patches, water tanks and washing on the roof. Sound, crowded, and not pretty.
// Each of the twenty cultures builds in its own way: ten kinds of roof, each in two families of wall, trim and colour.
                                                                                
const WALLS=[[214,190,146],[176,108,82],[226,222,208],[132,150,152],[206,160,104],[150,132,170],[190,202,168],[120,96,84],[232,204,176],[142,166,130],[196,140,128],[108,118,134],[222,212,160],[168,120,60],[178,190,204],[158,84,72],[204,182,196],[124,134,96],[238,230,214],[150,112,104]];
const ROOFS=[[126,62,44],[72,96,84],[44,92,134],[158,60,48],[190,150,62],[70,64,82],[62,122,108],[182,112,58],[96,120,60],[134,46,66],[60,74,104],[176,162,130],[36,112,120],[206,122,46],[88,54,42],[52,58,60],[122,84,140],[150,138,88],[34,84,88],[186,86,70]];
export const styleOf=(c       )      =>({wall:WALLS[c%20],roof:ROOFS[(c*7+3)%20],trim:ROOFS[(c*3+11)%20],kind:c%10,tall:c>=10});
function cone(m     ,x       ,y       ,z       ,r       ,h       ,c         ,n=8,top=0){for(let j=0;j<n;j++){const a=(j+.5)*Math.PI*2/n,b=(j+1.5)*Math.PI*2/n,p=[x+Math.cos(a)*r,y+Math.sin(a)*r,z],q=[x+Math.cos(b)*r,y+Math.sin(b)*r,z];if(top)face(m,[p,q,[x+Math.cos(b)*top,y+Math.sin(b)*top,z+h],[x+Math.cos(a)*top,y+Math.sin(a)*top,z+h]],c);else face(m,[p,q,[x,y,z+h]],c);}}
// The roof is what tells peoples apart from far off.
function crown(m     ,x       ,y       ,z       ,w       ,d       ,s      ){const X=x+w/2,Y=y+d/2,r=Math.min(w,d)/2,R=s.roof,e=.09;const hip=(z0       ,g       ,h       ,k=.0)=>{const a=[x-g,y-g,z0],b=[x+w+g,y-g,z0],c=[x+w+g,y+d+g,z0],f=[x-g,y+d+g,z0],i=w*k/2,l=d*k/2,A=[X-i,Y-l,z0+h],B=[X+i,Y-l,z0+h],C=[X+i,Y+l,z0+h],D=[X-i,Y+l,z0+h];face(m,[a,b,B,A],R);face(m,[b,c,C,B],R.map(v=>v*.92));face(m,[c,f,D,C],R.map(v=>v*1.08));face(m,[f,a,A,D],R);if(k)face(m,[A,B,C,D],R.map(v=>v*1.12));};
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
function dwelling(m     ,x       ,y       ,w       ,d       ,h       ,c       ){const s=styleOf(c);if(s.tall)h*=1.35;box(m,x,y,0,w,d,h,s.wall);box(m,x-.012,y-.012,0,w+.024,d+.024,.1,s.trim);box(m,x+w*.4,y+d-.02,.04,w*.2,.035,h*.6,[48,44,40]);if(h>.7)for(const q of [.12,.7])box(m,x+w*q,y+d-.02,h*.6,w*.16,.035,h*.22,[52,48,44]);crown(m,x,y,h,w,d,s);}
const CONCRETE=[[190,178,156],[176,160,136],[198,184,152],[168,160,146]];
function tower(m     ,x       ,y       ,w       ,d       ,floors       ,k=0,cult=0){const S=styleOf(cult),c=CONCRETE[k%4].map((v,j)=>v*.4+S.wall[j]*.6),F=.4;for(let f=0;f<floors;f++){const z=f*F,lean=f>floors*.6&&k%3===1?.1:0,x0=x+lean/2,ww=w-lean; // some step in towards the top
  box(m,x0+.05,y+.05,z,ww-.1,d-.1,.24,[52,48,44]);const n=Math.max(2,Math.round(ww/.24));for(let j=0;j<=n;j++)box(m,x0+j*(ww-.09)/n,y+d-.06,z,.09,.06,.24,c);const q=Math.max(2,Math.round(d/.26));for(let j=0;j<q;j++){box(m,x0+ww-.06,y+j*(d-.09)/q,z,.06,.09,.24,c);box(m,x0,y+j*(d-.09)/q,z,.06,.09,.24,c);}
  box(m,x0,y,z+.24,ww,d,.16,c.map(v=>v*(f%2?.96:1)));if((f+k)%4===2)box(m,x0+ww*.15,y+d-.01,z+.2,ww*.35,.13,.05,S.trim);} // a balcony
 for(let f=1;f<floors;f+=3)box(m,x-.03,y-.03,f*F+.27,w+.06,d+.06,.1,S.trim);
 if(k%5===2)box(m,x+w*.6,y+d-.01,F*.6,w*.28,.05,F*.8,[134,84,54]); // a tin patch
 const z=floors*F;crown(m,x+w*.06,y+d*.06,z,w*.88,d*.88,S);if(floors>5&&k%2){box(m,x+w*.72,y+d*.62,z,.05,.05,.3,[70,62,54]);box(m,x+w*.62,y+d*.52,z+.3,.26,.26,.24,[124,86,58]);}} // a water tank
// One building of a town: a house for a single floor, a block for more.
export function building(culture       ,floors       ,k       ){const m=mesh();if(floors<2)dwelling(m,-.45,-.42,.9,.84,.58+k*.07,culture);else tower(m,-.5,-.46,1-(floors>8?.08:0),.92,floors,k,culture);return m;}
export function settlement(){const m=mesh();house(m,-1.4,-.4,1.15,1.05,.8);house(m,.2,.3,.9,.9,.65);house(m,.15,-1.1,.65,.8,1.3);box(m,-.95,-.15,1.35,.16,.2,.45,[162,154,135]);return m;}
export function trees(){const m=mesh();for(const [x,y,s] of [[-.6,.1,1],[.55,.4,.85],[.05,-.65,1.15]]){box(m,x-.07,y-.07,0,.14,.14,.6,[95,78,56]);for(let tier=0;tier<3;tier++){const radius=(.57-tier*.12)*s,z=(.35+tier*.38)*s;for(let j=0;j<7;j++){const a=j*Math.PI*2/7,b=(j+1)*Math.PI*2/7;face(m,[[x+Math.cos(a)*radius,y+Math.sin(a)*radius,z],[x+Math.cos(b)*radius,y+Math.sin(b)*radius,z],[x,y,z+.85*s]],[54+tier*6,99+tier*6,72+tier*4]);}}}return m;}
// Single rounded broadleaf tree: lathe of five rings with a seeded irregular silhouette; unit = one terrain sample.
export function broadleaf(variant=0){const m=mesh(),tones=[[66,118,46],[82,132,50],[54,102,42],[92,128,56]],c=tones[variant%tones.length],R=.36+(variant%3)*.03,z0=.2,seg=9;
 box(m,-.04,-.04,0,.08,.08,z0+.1,[88,70,48]);
 const rings=[[0,.0],[.55,.55],[.95,1],[.9,.5],[0,0]].map(([a,b],k)=>({k}));void rings;
 const prof=[[.62,.0],[1,.38],[.95,.8],[.62,1.18],[.0,1.38]];
 const ring=(r       ,z       ,k       )=>Array.from({length:seg},(_,j)=>{const a=j*Math.PI*2/seg,wob=1+.16*Math.sin(j*2.3+variant*1.7+k);return [Math.cos(a)*R*r*wob,Math.sin(a)*R*r*wob,z0+z*R];});
 let prev=ring(prof[0][0],prof[0][1],0);
 for(let k=1;k<prof.length;k++){const next=ring(prof[k][0],prof[k][1],k);for(let j=0;j<seg;j++){const j2=(j+1)%seg,shade=1+k*.04;face(m,[prev[j],prev[j2],next[j2],next[j]],c.map(n=>Math.min(255,n*shade)));}prev=next;}
 return m;}
export function conifer(){const m=mesh(),seg=7;box(m,-.04,-.04,0,.08,.08,.18,[84,66,46]);for(let tier=0;tier<4;tier++){const r=.34-tier*.065,z=.14+tier*.3;for(let j=0;j<seg;j++){const a=j*Math.PI*2/seg,b=(j+1)*Math.PI*2/seg;face(m,[[Math.cos(a)*r,Math.sin(a)*r,z],[Math.cos(b)*r,Math.sin(b)*r,z],[0,0,z+.5]],[44+tier*5,92+tier*6,66+tier*4]);}}return m;}
export function ruin(){const m=mesh();box(m,-.6,-.4,0,.25,1.2,.85,[131,147,143]);box(m,.4,-.4,0,.25,.5,1.5,[131,147,143]);box(m,-.6,-.4,.8,1.25,.2,.3,[147,155,143]);return m;}
export function projectXYZ(x       ,y       ,z       ,tilt       ){const t=tilt*Math.PI/180;return [x,y*Math.cos(t)-z*Math.sin(t),y*Math.sin(t)+z*Math.cos(t)];}
export function rasterModel(m     ,tilt       ,pixels=18,size=128){
 const anchor=[size/2,size*.672],rgba=new Uint8ClampedArray(size*size*4),depth=new Float32Array(size*size).fill(-Infinity);
 const projected=m.vertices.map(([x,y,z])=>{const p=projectXYZ(x,y,z,tilt);return [anchor[0]+p[0]*pixels,anchor[1]+p[1]*pixels,p[2]];});
 for(const f of m.faces){const [a,b,c]=f.v.map(i=>projected[i]),[u,v,w]=f.v.map(i=>m.vertices[i]);const ab=v.map((q,i)=>q-u[i]),ac=w.map((q,i)=>q-u[i]);const normal=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]],length=Math.hypot(...normal)||1;const light=.64+.36*Math.max(0,(-normal[0]*.45-normal[1]*.5+normal[2]*.74)/length);
  const area=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(area)<.0001)continue;
  for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));y<=Math.min(size-1,Math.ceil(Math.max(a[1],b[1],c[1])));y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));x<=Math.min(size-1,Math.ceil(Math.max(a[0],b[0],c[0])));x++){
   const aa=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/area,bb=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/area,cc=1-aa-bb;if(aa<0||bb<0||cc<0)continue;const z=aa*a[2]+bb*b[2]+cc*c[2],i=y*size+x;if(z>depth[i]){depth[i]=z;for(let k=0;k<3;k++)rgba[i*4+k]=f.color[k]*light;rgba[i*4+3]=255;}
  }
 }return {size,anchor,rgba,depth};
}
