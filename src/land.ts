// How land is made. A continent is not an oval: it has a spine, a broad end and a narrow one, and limbs that reach out
// into the sea. Under it lie plates of crust, whose edges give straight and angular stretches of coast and raise the
// mountain ranges. On top comes roughness at every size, strong on some shores and weak on others, so one coast is
// smooth and the next is torn into gulfs, capes and islands. Sea level is then set so the world has the land it should.
// All positions here are in map heights: x runs 0 to 1.5, y runs 0 to 1.
import {rng,noise,clamp,lerp,gridFor} from './core.ts';
import {CLIMATE,AGES} from './maps.ts';
type R=()=>number;
type Limb=[number,number,number,number,number,number];     // from x, y, width; to x, y, width
export type Plan={limbs:Limb[];share:number;good:(lands:number[])=>number;rough?:number;seas?:number;hole?:[number,number,number,number]};
// One continent inside the box of half-size a by b round x, y.
function mass(r:R,x:number,y:number,a:number,b:number,limbs=4):Limb[]{const out:Limb[]=[],s=Math.min(a,b),long=a>b?0:Math.PI/2,style=r();
 const ang=long+(r()-.5)*(style<.75?.9:2.2),reach=Math.max(a,b)-s*.45,cx=Math.cos(ang)*reach,cy=Math.sin(ang)*reach,flip=r()<.5?-1:1;
 if(style<.42)out.push([x-cx*flip*.65,y-cy*flip*.65,s*.86,x+cx*flip,y+cy*flip,s*.2]);                       // a wedge: broad at one end, drawn to a point at the other
 else if(style<.72)out.push([x-cx*.8,y-cy*.8,s*.68,x+cx*.8,y+cy*.8,s*.62]);                                   // a slab
 else{const kx=(r()-.5)*s*.9,ky=(r()-.5)*s*.9;out.push([x-cx,y-cy,s*.45,x+kx,y+ky,s*.68],[x+kx,y+ky,s*.68,x+cx*.7-cy*.5,y+cy*.7+cx*.5,s*.34]);} // bent
 const turn=r()*6.28;for(let k=0;k<limbs;k++){const t=turn+(k+(r()-.5)*.8)/limbs*6.28,w=s*(.16+r()*.26),far=.75+r()*.5,bx=x+Math.cos(t)*a*.45,by=y+Math.sin(t)*b*.45,bend=t+(r()-.5)*1.5;
  const mx=x+Math.cos(t)*a*far*.85,my=y+Math.sin(t)*b*far*.85;out.push([bx,by,w*1.3,mx,my,w*.8]);if(r()<.6)out.push([mx,my,w*.8,mx+Math.cos(bend)*s*(.3+r()*.4),my+Math.sin(bend)*s*(.3+r()*.4),w*.35]);}
 return out;}
// A curved string of islands.
function arc(r:R,x:number,y:number,len:number,n:number,size:number):Limb[]{const out:Limb[]=[],a=r()*6.28,k=(r()-.5)*2.4;let px=x,py=y;for(let i=0;i<n;i++){const t=a+k*i/n,l=len/n*(.8+r()*.4),w=size*(.6+r()*.8),q=t+(r()-.5)*.8;out.push([px,py,w,px+Math.cos(q)*w*(.8+r()*1.8),py+Math.sin(q)*w*(.8+r()*1.8),w*(.4+r()*.5)]);px+=Math.cos(t)*l;py+=Math.sin(t)*l;}return out;}
// `lands` are the shares of all land held by each separate land, greatest first. `good` answers how far from the wanted
// kind a world is: 0 is right.
const over=(v:number,m:number)=>Math.max(0,v-m),under=(v:number,m:number)=>Math.max(0,m-v),big=(l:number[],m:number)=>l.filter(v=>v>=m).length;
export function plan(kind:string,r:R):Plan|null{const j=(v:number)=>(r()-.5)*v,few=(l:number[],lo:number,hi:number,m=.08)=>{const n=big(l,m);return (under(n,lo)+over(n,hi))*.3;};switch(kind){
 case 'Earth-like':return {share:.33,limbs:[...mass(r,.27,.28,.21,.17,5),[.36,.4,.05,.43,.53,.022],[.38,.56,.13,.45,.86,.03],[.5,.1,.06,.55,.17,.05],...mass(r,1.02,.28,.32,.16,7),[.83,.5,.13,.88,.82,.045],[.76,.46,.1,.86,.56,.12],[1.06,.36,.07,1.08,.56,.02],[1.2,.52,.03,1.3,.62,.025],...mass(r,1.3,.78,.1,.075,3)],good:l=>few(l,3,5,.07)+over(l[0],.62)};
 case 'Mixed continents':return {share:.35,limbs:[...mass(r,.33+j(.1),.34+j(.1),.25,.22,5),...mass(r,.52+j(.12),.78+j(.06),.14,.13,3),...mass(r,1.12+j(.1),.38+j(.12),.24,.25,5),...mass(r,1.2+j(.12),.82+j(.06),.12,.09,3),...arc(r,.75,.2+r()*.6,.3,5,.022)],good:l=>few(l,3,5,.07)+over(l[0],.55)};
 case 'Two continents':return {share:.38,limbs:[()=>{const m=j(.24);return [...mass(r,.37+m*.5,.5+j(.08),.25+m*.5,.37,6),...mass(r,1.13+m*.5,.5+j(.08),.25-m*.5,.35,6)];},()=>[...mass(r,.68+j(.2),.25,.5,.17,7),...mass(r,.78+j(.2),.77,.48,.16,7)],()=>[...mass(r,.42,.33,.3,.24,6),...mass(r,1.06,.68,.32,.24,6)]][Math.floor(r()*3)](),good:l=>under(l[1]||0,.3)+over(l[2]||0,.08)*3};
 case 'Three continents':return {share:.35,limbs:[()=>[...mass(r,.31,.36+j(.08),.2,.26,5),...mass(r,.77,.68+j(.06),.2,.2,5),...mass(r,1.2,.36+j(.08),.19,.27,5)],()=>[...mass(r,.27,.5+j(.1),.17,.36,5),...mass(r,.76,.5+j(.1),.16,.35,5),...mass(r,1.24,.5+j(.1),.16,.35,5)],()=>[...mass(r,.34,.5,.22,.34,6),...mass(r,1.02,.26,.32,.18,6),...mass(r,1.04,.76,.3,.16,6)]][Math.floor(r()*3)](),good:l=>under(l[2]||0,.2)*2+over(l[0],.48)+over(l[3]||0,.08)*3};
 case 'Many continents':return {share:.31,limbs:([[.24,.28],[.62,.72],[.68,.24],[1.02,.44],[1.3,.7],[.25,.74],[1.28,.22]] as number[][]).flatMap(([x,y])=>mass(r,x+j(.08),y+j(.07),.11+r()*.07,.11+r()*.07,4)),good:l=>few(l,5,8,.07)+over(l[0],.3)};
 case 'Supercontinent':return {share:.46,good:l=>under(l[0],.86),limbs:[
  ()=>[...mass(r,.62,.45+j(.08),.42,.33,7),...mass(r,1+j(.1),.58+j(.1),.26,.26,4)],                      // one broad land
  ()=>[...mass(r,.42,.5,.24,.36,5),...mass(r,.8,.24+j(.05),.3,.17,4),...mass(r,.82,.78+j(.05),.32,.16,4)],  // a great C round a gulf, like Pangaea
  ()=>[...mass(r,.42,.46+j(.12),.27,.31,6),...mass(r,1.08,.54+j(.12),.29,.32,6),[.42,.48,.14,1.08,.52,.14]] as Limb[], // two halves pressed together
  ()=>[...mass(r,.36,.28,.24,.2,4),...mass(r,.76,.5,.25,.22,5),...mass(r,1.14,.72,.25,.2,4)],              // long and slanting
  ()=>[...mass(r,.75,.3,.52,.2,6),...mass(r,.38,.66,.15,.24,3),...mass(r,.84,.7,.13,.22,3),...mass(r,1.2,.62,.14,.24,3)] // a northern belt with southern lands hanging from it
 ][Math.floor(r()*5)]()};
 case 'Inner sea':{const limbs:Limb[]=[],gap=r()*6.28,n=9;let last:number[]|null=null,first:number[]|null=null;for(let k=0;k<=n;k++){const t=gap+.35+k/n*(6.28-.7),q=[.75+(.47+j(.1))*Math.cos(t),.5+(.31+j(.06))*Math.sin(t),.075+r()*.075];if(last)limbs.push([last[0],last[1],last[2],q[0],q[1],q[2]]);else first=q;if(r()<.55)limbs.push([q[0],q[1],.05,q[0]+(.75-q[0])*(.35+r()*.2),q[1]+(.5-q[1])*(.35+r()*.2),.018]);last=q;}void first;limbs.push(...arc(r,.68+j(.1),.48+j(.1),.16,3,.022));return {share:.4,limbs,hole:[.75,.5,.27,.15],good:l=>under(l[0],.7)};}
 case 'Land bridges':{const A=[.28,.45+j(.12)],B=[.76,.52+j(.16)],C=[1.24,.48+j(.12)];return {share:.35,limbs:[...mass(r,A[0],A[1],.17,.28,5),...mass(r,B[0],B[1],.15,.27,5),...mass(r,C[0],C[1],.16,.28,5),[A[0],A[1],.06,B[0],B[1],.05],[B[0],B[1],.05,C[0],C[1],.06]],good:l=>under(l[0],.8)};}
 case 'Archipelago':return {share:.28,rough:1.3,limbs:Array.from({length:24},(_,k)=>mass(r,.17+((k%6)+.5+j(.7))*.195,.12+(Math.floor(k/6)+.5+j(.7))*.19,.03+r()*r()*.1,.03+r()*r()*.09,2)).flat(),good:l=>over(l[0],.18)*2+under(big(l,.02),14)*.1};
 case 'Island chains':return {share:.17,limbs:Array.from({length:8},(_,k)=>arc(r,.22+(k%4)*.33+j(.12),.25+Math.floor(k/4)*.45+j(.2),.4+r()*.25,6,.036)).flat(),good:l=>over(l[0],.2)*2+under(big(l,.015),13)*.1};
 case 'Water world':return {share:.17,limbs:[...mass(r,.35+j(.15),.36+j(.12),.13,.13,4),...mass(r,1.1+j(.15),.6+j(.14),.14,.12,4),...arc(r,.6,.75,.4,6,.028),...arc(r,.8,.2,.4,6,.028),...arc(r,.25,.7,.25,4,.026)],good:l=>over(l[0],.4)+under(big(l,.015),8)*.1};
 case 'Dry world':return {share:.6,seas:4,limbs:[...mass(r,.48,.5,.42,.4,5),...mass(r,1.04,.5,.4,.4,5)],good:l=>under(l[0],.9)};
 case 'Ice age':return {share:.42,limbs:[...mass(r,.32,.46,.23,.36,5),...mass(r,.82,.5,.23,.32,5),...mass(r,1.25,.5,.16,.3,4)],good:l=>few(l,2,5,.08)+over(l[0],.7)};
 case 'Hothouse':return {share:.25,rough:1.15,limbs:([[.28,.35],[.6,.68],[.9,.32],[1.24,.62]] as number[][]).flatMap(([x,y])=>mass(r,x+j(.08),y+j(.08),.15+r()*.05,.14+r()*.06,5)),good:l=>few(l,3,7,.07)+over(l[0],.45)};}
 return null;}
export type Field={land:(u:number,v:number)=>number;ridge:(u:number,v:number)=>number;soft:(u:number,v:number,f:number,o:number)=>number;seas?:number};
// The finished shape of a world, as functions of the place on the map (0 to 1 both ways). Several are drawn at low
// detail and the first that is truly of its kind is kept.
const done=<T>(it:Generator<void,T,void>):T=>{for(;;){const x=it.next();if(x.done)return x.value;}};
export const makeField=(kind:string,seed:string,set:any,fine:number):Field|null=>done(fieldSteps(kind,seed,set,fine));
function* fieldSteps(kind:string,seed:string,set:any,fine:number):Generator<void,Field|null,void>{let best:any=null,bestScore=1e9;
 for(let t=0;t<14&&bestScore>0;t++){const f:any=yield* draw(kind,seed+'/land/'+t,set,fine);if(!f)return null;if(f.score<bestScore){best=f;bestScore=f.score;}}
 // Each world gets its own lakes: none to four, from ponds to an inland sea, set well inside the land.
 const r=rng(seed+'/lakes'),many=best.seas??Math.floor(r()*5),lakes:number[][]=[],dry=best.land;for(let t=0;lakes.length<many&&t<400;t++){if(t%60===0)yield;const x=.08+r()*.84,y=.08+r()*.84,k=lakes.length;if(dry(x,y)<.09)continue;const big=best.seas?k<best.seas*.6:k===0&&r()<.4,a=big?.03+r()*.03:.008+r()*.016;lakes.push([x,y,a,a*(1.6+r()*2.2),r()*3.14,r()*100]);}
 best.land=(u:number,v:number)=>{let h=dry(u,v);if(h<=0)return h;for(const [lx,ly,la,lb,rot,sd] of lakes){const dx=u-lx,dy=v-ly;if(dx*dx+dy*dy>.09)continue;const c=Math.cos(rot),s=Math.sin(rot),d=Math.hypot((dx*c+dy*s)/la,(-dx*s+dy*c)/lb)*(1+1.3*best.soft(u+sd,v,9,5));if(d<1)h=Math.min(h,(d-1)*.25-.01);}return h;};
 return best;}
// Height, rain and warmth at a place. Wet at the equator and again toward the poles, dry in between, with chance on top;
// warmth falls toward the poles and with height.
export function weather(f:Field,set:any,u:number,v:number,land=f.land(u,v)){const old=AGES[set.age]||AGES.mature,sky=CLIMATE[set.pattern]||{warm:0,wet:0};
 const e=.014+clamp(land*5)*(.035+set.mountains*.35*old.peaks*f.ridge(u,v)+.05*clamp(f.soft(u,v,6,4)*2)*old.peaks+.10*clamp(land)),lat=Math.abs(v-.5)*2;
 return {e,rain:clamp(.5+.62*f.soft(u+3,v+1,3.6,5)+.1*Math.cos(lat*9.42)+.2*(set.climate-.5)+sky.wet-e*.5),temp:clamp(1.08-Math.pow(lat,1.3)*1.18-e*1.5+.12*(set.climate-.5)+.5*(set.warmth-.5)+sky.warm+.34*f.soft(u+5,v+6,2.4,5))};}
// 0 grass 1 forest 2 desert 3 highland 4 ice 5 tundra 6 taiga 7 steppe 8 badlands 9 jungle 10 savanna 11 marsh
export const biomeAt=(e:number,temp:number,rr:number)=>e>.27||temp<.1?4:temp<.3?(rr>.5?6:5):e>.17?3:rr<.31?(temp>.58?(e>.09?8:2):7):rr<.4&&temp>.6?10:rr<.44?7:(rr>.66&&temp>.7)?9:(rr>.6&&e<.045&&temp>.35)?11:rr>.55?1:0;
// A quick small picture of the world these settings would make: the same land, only coarser.
const TONE=[[150,172,82],[78,120,60],[212,186,110],[150,135,110],[238,242,245],[160,168,140],[70,105,90],[180,176,100],[172,118,84],[44,120,56],[196,178,92],[96,126,92]];
export const sketch=(set:any,w:number,h:number):Uint8ClampedArray|null=>done(sketchSteps(set,w,h));
/** The same picture a few rows at a time, so that the page never stands still while it is made. */
export function* sketchSteps(set:any,w:number,h:number):Generator<void,Uint8ClampedArray|null,void>{const f=yield* fieldSteps(set.pattern,set.seed,set,gridFor(set.count,set.pattern)[0]);if(!f)return null;const out=new Uint8ClampedArray(w*h*4),up=new Float32Array(w);
 for(let y=0;y<h;y++){yield;let left=0;for(let x=0;x<w;x++){const u=(x+.5)/w,v=(y+.5)/h,l=f.land(u,v),i=(y*w+x)*4;let c=[24,52+Math.max(0,.1+l)*260,82+Math.max(0,.1+l)*300],e=0;if(l>0){const q=weather(f,set,u,v,l);e=q.e;const k=clamp(1+(e-left)*3+(e-up[x])*4,.6,1.35);c=TONE[biomeAt(e,q.temp,q.rain)].map(z=>z*k);}left=up[x]=e;out[i]=c[0];out[i+1]=c[1];out[i+2]=c[2];out[i+3]=255;}}return out;}
function* draw(kind:string,seed:string,set:any,fine:number):Generator<void,any,void>{const r=rng(seed),p=plan(kind,r);if(!p)return null;const n=noise(seed+'/n');
 const mx=r()<.5,my=r()<.5,limbs=p.limbs.map(l=>[mx?1.5-l[0]:l[0],my?1-l[1]:l[1],l[2],mx?1.5-l[3]:l[3],my?1-l[4]:l[4],l[5]]);
 // The same plan can lie turned, sheared and stretched, so no two worlds of a kind share an outline.
 {const a=(r()-.5)*.6,c=Math.cos(a),s=Math.sin(a)*.8,sx=.93+r()*.12,sy=.93+r()*.12;for(const l of limbs)for(const k of [0,3]){const x=(l[k]-.75)*sx,y=(l[k+1]-.5)*sy;l[k]=.75+x*c-y*s;l[k+1]=.5+y*c+x*s*.8;}}
 for(let k=Math.round(1+set.islands*7);k>0;k--)limbs.push(...arc(r,.15+r()*1.2,.12+r()*.76,.1+r()*.22,2+Math.floor(r()*4),.013+r()*.016));
 // layered roughness; each layer is turned so the lattice of the noise never shows
 const fbm=(x:number,y:number,f:number,o:number,keep=.52)=>{let s=0,a=1,t=0;for(let k=0;k<o;k++){const c=Math.cos(k*1.1+.5),q=Math.sin(k*1.1+.5);s+=a*n((x*c-y*q)*f+k*17.3+90,(x*q+y*c)*f+k*9.7+90);t+=a;a*=keep;f*=2.03;}return s/t;};
 const plates=Array.from({length:46},(_,k)=>({x:((k%8)+.5+(r()-.5)*1.1)*1.5/8,y:(Math.floor(k/8)+.5+(r()-.5)*1.1)/6,c:0,m:r()}));
 const body=(x:number,y:number)=>{let v=-1.3;for(const [a,b,w,c,d,e] of limbs){const dx=c-a,dy=d-b,t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy+1e-9)),q=1-Math.hypot(x-a-dx*t,y-b-dy*t)/lerp(w,e,t);if(q>v)v=q;}return v;};
 for(const q of plates)q.c=clamp(body(q.x,q.y)*.9,-.7,.7)+(r()-.5)*.35;
 const amp=(.62+.5*set.fragmentation)*(p.rough||1),oct=Math.max(3,Math.min(8,Math.round(Math.log2(fine/7))));
 const near=(x:number,y:number)=>{let a=9,b=9,ka=0,kb=0;for(let k=0;k<plates.length;k++){const d=(x-plates[k].x)**2+(y-plates[k].y)**2;if(d<a){b=a;kb=ka;a=d;ka=k;}else if(d<b){b=d;kb=k;}}return [Math.sqrt(b)-Math.sqrt(a),ka,kb];};
 const bend=(x:number,y:number,s:number)=>[x+s*fbm(x,y,3.1,4),y+s*fbm(x+7.7,y+3.3,3.1,4)];
 const raw=(u:number,v:number)=>{const x0=u*1.5,y0=v,[x,y]=bend(x0,y0,.085),[gap,ka,kb]=near(x,y),w=clamp(gap/.05),pl=lerp((plates[ka].c+plates[kb].c)/2,plates[ka].c,w*w*(3-2*w));
  // torn coasts here, smooth ones there
  const torn=clamp(.62+1.15*n(x0*2.3+31,y0*2.3+57),.12,1.5),b=Math.max(-1.1,body(x,y)),wide=fbm(x0,y0,2.6,2),fineBit=fbm(x0+3,y0+5,7.5,oct,.6);
  // long narrow gulfs and capes
  const line=1-Math.abs(fbm(x+11,y+13,4.2,2))*3.2,cut=Math.max(0,line)**2*n(x0*3+71,y0*3+17);
  const edge=Math.min(x0,1.5-x0,y0,1-y0),rim=clamp((.085+.05*wide-edge)/.085);
  let f=b*.62+pl*.55+amp*(.46*wide+.86*torn*fineBit)+.5*cut-rim*rim*1.6;
  if(p.hole){const [hx,hy,ha,hb]=p.hole,d=((x-hx)/ha)**2+((y-hy)/hb)**2;if(d<1)f-=(1-d)*.9;}
  if(set.isolation>.65){const d=Math.abs(x-.78)/((set.isolation-.65)*.25+.03);if(d<1)f-=(1-d)*2.2;}
  return f;};
 // sea level
 const cw=120,ch=80,v:number[]=[];for(let y=0;y<ch;y++){yield;for(let x=0;x<cw;x++)v.push(raw((x+.5)/cw,(y+.5)/ch));}
 const want=clamp(p.share*(1.3-.6*set.ocean),.06,.72),level=v.slice().sort((a,b)=>b-a)[Math.floor(v.length*want)];
 const id=new Uint8Array(v.length),sizes:number[]=[];for(let i=0;i<v.length;i++){if(id[i]||v[i]<=level)continue;const q=[i];id[i]=1;for(let k=0;k<q.length;k++){const c=q[k],x=c%cw;for(const m of [x>0?c-1:-1,x<cw-1?c+1:-1,c-cw,c+cw])if(m>=0&&m<v.length&&!id[m]&&v[m]>level){id[m]=1;q.push(m);}}sizes.push(q.length);}
 // A few islands always stand clear of the great lands, in open water.
 const isles:Limb[]=[];for(let t=0,want=3+Math.round(set.islands*4);t<500&&isles.length<want;t++){if(t%12===0)yield;const x=.1+r()*1.3,y=.09+r()*.82,w=.02+r()*r()*.03,o=.07;if([[0,0],[o,0],[-o,0],[0,o],[0,-o]].some(([a,b])=>raw((x+a)/1.5,y+b)>level-.12)||isles.some(q=>Math.hypot(q[0]-x,q[1]-y)<.12))continue;const a=r()*6.28,l=w*(.6+r()*2);isles.push([x,y,w,x+Math.cos(a)*l,y+Math.sin(a)*l,w*(.35+r()*.5)]);}
 const isle=(u:number,v:number)=>{let h=-1;for(const [a,b,w,c,d,e] of isles){const x=u*1.5-a,y=v-b;if(x*x+y*y>.03)continue;const dx=c-a,dy=d-b,t=clamp((x*dx+y*dy)/(dx*dx+dy*dy)),q=1-Math.hypot(x-dx*t,y-dy*t)/lerp(w,e,t);h=Math.max(h,q*.07+.075*fbm(u*1.5+9,v+4,13,oct-1,.6));}return h;};
 const total=sizes.reduce((a,b)=>a+b,0)||1,lands=sizes.map(s=>s/total).sort((a,b)=>b-a);
 return {score:p.good(lands),seas:p.seas,soft:(u:number,vv:number,f:number,o:number)=>fbm(u*1.5+20,vv+20,f,o),land:(u:number,vv:number)=>{const e=Math.min(u,vv,1-u,1-vv);return e<.012?-.3:Math.max((raw(u,vv)-level)*.26,isle(u,vv));},
  // Ranges rise where two plates press together: long, fairly straight, broken by passes.
  ridge:(u:number,vv:number)=>{const [x,y]=bend(u*1.5,vv,.085),[gap,ka,kb]=near(x,y),press=((plates[ka].m*7.3+plates[kb].m*7.3)%1);if(press<.5)return 0;const wide=.022+.03*press,q=clamp(1-gap/wide);return q*q*(3-2*q)*(.45+.75*press)*clamp(.8+.7*fbm(u*1.5+2,vv+4,8,4));}};}
