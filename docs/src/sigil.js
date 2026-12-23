// Religious symbols, drawn from a short list of parts. Every original religion gets a family style (angular or curved) and two or
// three core parts; each denomination that breaks away copies its parent's parts and changes one thing (a line, a shape, a ring,
// dots, a border, a curve, a turn, a change of symmetry, or a part taken away). At most six parts are kept, so a symbol many
// generations down is still simple, and the oldest core part is never removed, so a family stays recognisable.
// The parts are chosen to avoid real religious symbols: no crossing bars, no five- or six-pointed stars, no paired triangles, no
// eight-spoked wheels, no crescents (arcs are kept under half a circle), no hooked arms.
import {rng} from './core.js';

                                                       
                                                                         

const POLY=[3,4,6,7,8],TICKS=[5,7,9,10,12],DOTS=[1,2,3,4,5,7],PETALS=[3,4,5,7];
const pick=   (r           ,a    )=>a[Math.floor(r()*a.length)];
function part(r           ,style       ,used       )     {
 const angular=['poly','bar','chev','tick','frame','dot','tri','step'],curved=['circ','ring','arc','wave','lens','dot','petal','orb'];
 for(let k=0;k<20;k++){const t=pick(r,style==='angular'?(r()<.8?angular:curved):(r()<.8?curved:angular));
  const p     ={t,a:0,b:0,c:0};
  if(t==='poly'){p.a=pick(r,POLY);p.b=14+Math.floor(r()*26);p.c=Math.floor(r()*4)*15;}
  else if(t==='bar'){p.a=pick(r,[-28,-18,-12,12,18,28]);p.b=10+Math.floor(r()*18);}
  else if(t==='chev'){p.a=pick(r,[-26,-14,14,26]);p.b=r()<.5?1:-1;p.c=10+Math.floor(r()*12);}
  else if(t==='tick'){p.a=pick(r,TICKS);p.b=30+Math.floor(r()*12);}
  else if(t==='frame'){p.a=r()<.5?0:45;p.b=40+Math.floor(r()*6);}
  else if(t==='dot'){p.a=pick(r,DOTS);p.b=p.a===1?0:12+Math.floor(r()*26);p.c=Math.floor(r()*3);}
  else if(t==='tri'){p.a=pick(r,[-24,-10,10,24]);p.b=r()<.5?1:-1;p.c=8+Math.floor(r()*8);}
  else if(t==='step'){p.a=pick(r,[2,3]);p.b=pick(r,[-20,20]);}
  else if(t==='circ'){p.a=10+Math.floor(r()*32);}
  else if(t==='ring'){p.a=24+Math.floor(r()*18);p.b=5+Math.floor(r()*5);}
  else if(t==='arc'){p.a=18+Math.floor(r()*24);p.b=Math.floor(r()*12)*30;p.c=60+Math.floor(r()*10)*10;}
  else if(t==='wave'){p.a=pick(r,[-24,-12,12,24]);p.b=pick(r,[1,2,3]);}
  else if(t==='lens'){p.a=10+Math.floor(r()*14);p.b=r()<.5?0:90;p.c=24+Math.floor(r()*16);}
  else if(t==='petal'){p.a=pick(r,PETALS);p.b=16+Math.floor(r()*14);}
  else if(t==='orb'){p.a=pick(r,[-30,-22,22,30]);p.b=5+Math.floor(r()*5);}
  // one triangle at most, and never two polygons of the same kind (no stars made of overlapping shapes)
  if(t==='tri'&&used.some(q=>q.t==='tri'))continue;if(t==='poly'&&used.some(q=>q.t==='poly'&&(q.a===p.a||q.a===3||p.a===3)))continue;
  if(t==='tick'&&used.some(q=>q.t==='tick'))continue;if(t==='petal'&&used.some(q=>q.t==='petal'))continue;
  return p;}
 return {t:'circ',a:12+Math.floor(r()*20),b:0,c:0};}

export function rootSigil(seed       )      {const r=rng('sigil/'+seed),s=r()<.5?'angular':'curved',e       =[];const n=2+(r()<.45?1:0);for(let k=0;k<n;k++)e.push(part(r,s,e));return {s,rot:Math.floor(r()*4)*15,mir:false,e};}

export const CHANGES=['line','shape','ring','dots','border','curve','turn','symmetry','remove'];
export function childSigil(parent      ,seed       )                          {const r=rng('sigil/child/'+seed),sig      =JSON.parse(JSON.stringify(parent));
 let change=pick(r,CHANGES);if(change==='remove'&&sig.e.length<=2)change='dots';
 const add=(p     )=>{sig.e.push(p);if(sig.e.length>6)sig.e.splice(1,1);};
 if(change==='line')add(r()<.5?{t:'bar',a:pick(r,[-30,-20,20,30]),b:10+Math.floor(r()*16),c:0}:{t:'chev',a:pick(r,[-30,-16,16,30]),b:r()<.5?1:-1,c:10+Math.floor(r()*10)});
 else if(change==='shape')add(part(r,sig.s==='angular'?'angular':'curved',sig.e.filter(p=>p.t!=='circ')));
 else if(change==='ring')add({t:'ring',a:36+Math.floor(r()*8),b:5,c:0});
 else if(change==='dots')add({t:'dot',a:pick(r,[1,2,3,5]),b:pick(r,[0,20,30,38]),c:Math.floor(r()*3)});
 else if(change==='border')add(sig.s==='angular'?{t:'frame',a:r()<.5?0:45,b:44,c:0}:{t:'circ',a:46,b:0,c:0});
 else if(change==='curve')add({t:'arc',a:20+Math.floor(r()*22),b:Math.floor(r()*12)*30,c:60+Math.floor(r()*10)*10});
 else if(change==='turn')sig.rot=(sig.rot+pick(r,[15,30,45,90]))%180;
 else if(change==='symmetry'){sig.mir=!sig.mir;const t=sig.e.find(p=>p.t==='tick'||p.t==='petal'||p.t==='dot'&&p.a>1);if(t){const L=t.t==='tick'?TICKS:t.t==='petal'?PETALS:DOTS;t.a=L[(L.indexOf(t.a)+1)%L.length]||L[0];}}
 else if(change==='remove')sig.e.splice(1+Math.floor(r()*(sig.e.length-1)),1);
 return {sig,change};}

const f1=(n       )=>Math.round(n*10)/10;
function drawPart(p     )       {const deg=Math.PI/180;
 switch(p.t){
  case 'poly':{const pts=[];for(let k=0;k<p.a;k++){const an=(p.c+k*360/p.a-90)*deg;pts.push(f1(Math.cos(an)*p.b)+','+f1(Math.sin(an)*p.b));}return `<polygon points="${pts.join(' ')}"/>`;}
  case 'bar':return `<line x1="${-p.b}" y1="${p.a}" x2="${p.b}" y2="${p.a}"/>`;
  case 'chev':return `<polyline points="${-p.c},${p.a} 0,${p.a-p.b*p.c*.7} ${p.c},${p.a}"/>`;
  case 'tick':{let s='';for(let k=0;k<p.a;k++){const an=(k*360/p.a-90)*deg,c=Math.cos(an),d=Math.sin(an);s+=`<line x1="${f1(c*p.b)}" y1="${f1(d*p.b)}" x2="${f1(c*(p.b+8))}" y2="${f1(d*(p.b+8))}"/>`;}return s;}
  case 'frame':return `<rect x="${-p.b*.72}" y="${-p.b*.72}" width="${p.b*1.44}" height="${p.b*1.44}" transform="rotate(${p.a})"/>`;
  case 'dot':{if(p.a===1)return `<circle class="f" cx="0" cy="${[0,-p.b,p.b][p.c]||0}" r="5"/>`;let s='';for(let k=0;k<p.a;k++){const an=((p.c*20)+k*360/p.a-90)*deg;s+=`<circle class="f" cx="${f1(Math.cos(an)*p.b)}" cy="${f1(Math.sin(an)*p.b)}" r="4"/>`;}return s;}
  case 'tri':return `<polygon points="${-p.c},${p.a} ${p.c},${p.a} 0,${p.a-p.b*p.c*1.4}"/>`;
  case 'step':{let s='';for(let k=0;k<p.a;k++)s+=`<line x1="${-8-k*7}" y1="${p.b+(p.b>0?k*7:-k*7)}" x2="${8+k*7}" y2="${p.b+(p.b>0?k*7:-k*7)}"/>`;return s;}
  case 'circ':return `<circle cx="0" cy="0" r="${p.a}"/>`;
  case 'ring':return `<circle cx="0" cy="0" r="${p.a}"/><circle cx="0" cy="0" r="${p.a-p.b}"/>`;
  case 'arc':{const a0=(p.b-90)*deg,a1=(p.b+Math.min(160,p.c)-90)*deg;return `<path d="M${f1(Math.cos(a0)*p.a)},${f1(Math.sin(a0)*p.a)} A${p.a},${p.a} 0 0 1 ${f1(Math.cos(a1)*p.a)},${f1(Math.sin(a1)*p.a)}"/>`;}
  case 'wave':{const w=30/p.b;let d=`M-30,${p.a}`;for(let k=0;k<p.b*2;k++)d+=` q${f1(w/2)},${k%2?7:-7} ${f1(w)},0`;return `<path d="${d}"/>`;}
  case 'lens':return `<path d="M0,${-p.c} Q${p.a*1.6},0 0,${p.c} Q${-p.a*1.6},0 0,${-p.c}Z" transform="rotate(${p.b})"/>`;
  case 'petal':{let s='';for(let k=0;k<p.a;k++)s+=`<path d="M0,0 Q${f1(p.b*.45)},${f1(-p.b*.55)} 0,${-p.b} Q${f1(-p.b*.45)},${f1(-p.b*.55)} 0,0Z" transform="rotate(${f1(k*360/p.a)})"/>`;return s;}
  case 'orb':return `<circle cx="0" cy="${p.a}" r="${p.b}"/>`;}
 return '';}
export function sigilSvg(sig                ,size=28,color='currentColor',dim=false)       {if(!sig)return '';const body=sig.e.map(drawPart).join('');
 return `<svg class="sigil" width="${size}" height="${size}" viewBox="-52 -52 104 104" aria-hidden="true" style="flex:none"><g fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="${dim?.4:1}" transform="rotate(${sig.rot})${sig.mir?' scale(-1,1)':''}">${body}</g><style>.sigil .f{fill:${color};stroke:none}</style></svg>`;}
// How many different symbols one family can produce in a single generation (for the test and the guide).
export function variety(sig      ,n=400)       {const seen=new Set        ();for(let k=0;k<n;k++)seen.add(JSON.stringify(childSigil(sig,'v'+k).sig));return seen.size;}
