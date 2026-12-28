// Portraits: original painted digital-art busts built as vector shapes from a person's record. No outlines: form comes
// from light and shadow planes (key light from one side, cool shadows, warm rim light), hair painted as many tapered locks.
// Every face is assembled from parts: one of eight face shapes, and separately chosen eyes, nose, lips, brows, hair,
// facial hair and accessories, coloured by heritage (continuous skin tones, mixed ancestry blended). Nothing is copied
// from any picture; all shapes are generated here.
import {hairParts,facePaint,fashion,boldFashion,HIGH,NEW_STYLES,MEN_WILD} from './hairstyles.ts';
const SKIN=[['#f8dfc9','#eabb9a','#b98068'],['#f1cba6','#dca27b','#a9715a'],['#deaa7d','#c2865c','#8e5a40'],['#c98f60','#a87046','#74462e'],['#ab7148','#8a5634','#5a3420'],['#8c5836','#6c4026','#432516'],['#6a4229','#51301c','#311b10']];
const HAIR=[['#3e2b22','#1d1310','#74563f'],['#6e4a2c','#3a2412','#a87e54'],['#a27c42','#664a20','#d6b472'],['#d4ae6a','#9a7a3a','#f3dca0'],['#24242a','#0b0b0f','#545462'],['#8e3c22','#541c0c','#c86a40'],['#b44c2c','#6a220e','#e6844e'],['#504238','#2a201a','#82705f']];
const EYE=['#6a4222','#4a7a9a','#5a7e3e','#8a6428','#4a5464','#3a2418','#7a8a5a'];
const CLOTH=['#2c3036','#3a2a2e','#2e3a3a','#3a3428','#2a3044','#4a2a2a','#33402e','#4a4036','#5a4a3a','#2a2a2a'];
const BG=['#cfc9c2','#bfc7cb','#cbbfb2','#c2c8bf','#c9c1c6','#b9bdc6','#c6bfae'];
// Face shapes: temple, cheekbone and jaw half-widths, jaw-corner height, chin half-width, chin bottom.
const SHAPES:{[k:string]:number[]}={oval:[41,44,34,138,10,160],round:[44,47,41,134,15,155],square:[44,45,44,142,18,160],heart:[46,45,30,136,7,158],long:[39,41,34,146,11,168],diamond:[36,47,32,138,8,161],pear:[38,43,43,140,16,160],broad:[47,49,45,140,17,162]};
const SHAPE_KEYS=Object.keys(SHAPES);
// What suits each face shape: hairstyles for men (m) and women (f), and glasses frames (g). Curly and coily hair keep
// their texture styles on any face.
const FIT:{[k:string]:{m:string[];f:string[];g:string[]}}={
 oval:{m:['crop','side','quiff','slick','undercut','buzz','long'],f:['long','wavy','bob','bun','ponytail','pixie','braids','scarf'],g:['round','square','half']},
 round:{m:['quiff','side','undercut','crop'],f:['long','wavy','bun','ponytail','scarf'],g:['square']},
 square:{m:['crop','side','buzz','slick'],f:['wavy','long','bob','braids'],g:['round','half']},
 heart:{m:['side','crop','slick'],f:['bob','wavy','long','ponytail','pixie'],g:['round','half']},
 long:{m:['crop','side','buzz'],f:['bob','wavy','long','braids'],g:['square','round']},
 diamond:{m:['side','quiff','crop'],f:['bob','pixie','wavy','long','bun'],g:['half','round']},
 pear:{m:['quiff','side','undercut'],f:['long','wavy','bun'],g:['half','square']},
 broad:{m:['crop','buzz','side','slick'],f:['long','wavy','bob'],g:['square']}};
function skinAt(t:number){const x=Math.max(0,Math.min(.999,t))*(SKIN.length-1),i=Math.floor(x),k=x-i;return [0,1,2].map(j=>mix(SKIN[i][j],SKIN[i+1][j],k));}
function profile(culture:number){const r=lcg((culture+3)*7919+13),tone=r(),epi=r()<.3?1:0,nose=.85+r()*.45,lip=.75+r()*.55,u=r(),ht=tone>.65?(u<.6?3:2):tone>.4?(u<.35?1:u<.7?2:0):(u<.45?0:u<.8?1:2),shape=Math.floor(r()*SHAPE_KEYS.length);return {tone,epi,nose,lip,ht,shape};}
function heritage(person:any,r:()=>number){const c=person.c||[0,0],a=profile(c[0]),b=profile(c[1]),mixed=c[0]!==c[1],w=mixed?.3+.4*r():.5,L=(x:number,y:number)=>x+(y-x)*(mixed?w:0);
 const tone=Math.max(0,Math.min(1,L(a.tone,b.tone)+(r()-.5)*.12)),pick=(x:any,y:any)=>mixed&&r()<w?y:x,epi=pick(a.epi,b.epi),ht=pick(a.ht,b.ht),dark=tone>.5;
 return {sk:skinAt(tone),tone,nose:L(a.nose,b.nose),lip:L(a.lip,b.lip),epi,ht,shape:r()<.45?pick(a.shape,b.shape):Math.floor(r()*SHAPE_KEYS.length),hairIdx:dark?[0,4,0,4,7,0,1][Math.floor(r()*7)]:Math.floor(r()*8),eyeIdx:dark?[0,5,0,3,5][Math.floor(r()*5)]:Math.floor(r()*7)};}
function hairAt(b:string[],years:number){const t=Math.max(0,Math.min(1,(years-36)/46)),G=['#8a8682','#5e5c58','#bab6b0'],W=['#e6e4e0','#b6b4ae','#ffffff'];return b.map((c,i)=>t<.5?mix(c,G[i],t*2*.9):mix(mix(c,G[i],.9),W[i],(t-.5)*2));}
function lifeK(years:number){return years<2?[.62,1.12,.96]:years<5?[.72,1.1,.95]:years<9?[.82,1.07,.95]:years<14?[.9,1.05,.96]:years<18?[.97,1,1]:null;}
function lcg(seed:number){let s=seed>>>0||1;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
const mix=(a:string,b:string,t:number)=>{const p=(x:string)=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),A=p(a),B=p(b);return '#'+A.map((v,i)=>Math.max(0,Math.min(255,Math.round(v+(B[i]-v)*t))).toString(16).padStart(2,'0')).join('');};
const f=(n:number)=>Math.round(n*10)/10;
// A tapered lock of hair from root (x0,y0) to tip (x1,y1), bent sideways by `bend`.
function lock(x0:number,y0:number,x1:number,y1:number,w:number,bend:number,col:string,op=1){const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,cx=(x0+x1)/2+nx*bend,cy=(y0+y1)/2+ny*bend;
 let o=`<path d="M${f(x0+nx*w/2)} ${f(y0+ny*w/2)}Q${f(cx+nx*w*.32)} ${f(cy+ny*w*.32)} ${f(x1)} ${f(y1)}Q${f(cx-nx*w*.32)} ${f(cy-ny*w*.32)} ${f(x0-nx*w/2)} ${f(y0-ny*w/2)}Z" fill="${col}"${op<1?` opacity="${op}"`:''}/>`;
 if(w<5)return o;
 // individual hairs: each one its own thin curve from root to tip, spread across the lock and converging at the tip
 const hr=lcg(Math.round(x0*131+y0*977+x1*31+y1*7)),n=Math.round(Math.min(26,w*1.3)),lt=mix(col,'#ffffff',.18),dk=mix(col,'#000000',.22);let hs='';
 for(let q=0;q<n;q++){const t=(q+.5)/n-.5,sp=t*w*(.8+hr()*.25),tipSp=t*w*.12,j=(hr()-.5)*2.2,len=.82+hr()*.2,ex2=x0+(x1-x0)*len+nx*tipSp,ey2=y0+(y1-y0)*len+ny*tipSp;
  const c=hr(),colr=c<.28?lt:c<.6?dk:mix(col,c<.8?'#ffffff':'#000000',.15);
  hs+=`<path d="M${f(x0+nx*sp)} ${f(y0+ny*sp)}Q${f(cx+nx*(sp*.55+j))} ${f(cy+ny*(sp*.55+j))} ${f(ex2)} ${f(ey2)}" stroke="${colr}" stroke-width="${f((.35+hr()*.45)*10)/10}" opacity=".7"/>`;}
 for(let q=0;q<2;q++){const sp=(hr()-.5)*w*1.1;hs+=`<path d="M${f(x0+nx*sp)} ${f(y0+ny*sp)}Q${f(cx+nx*(sp+w*.6))} ${f(cy+ny*(sp+w*.6))} ${f(x1+nx*(sp+3))} ${f(y1+ny*(sp+3))}" stroke="${col}" stroke-width=".45"/>`;}
 return o+`<g fill="none" stroke-linecap="round"${op<1?` opacity="${op}"`:''}>${hs}</g>`;}

// A portrait depends only on who the person is, their age in whole years and how it is framed, so each is drawn once and
// kept: the side panels redraw several times a second and drawing faces and hair again each time made the game stutter.
const faces=new Map<string,string>();
export function faceSvg(person:any,years:number,opts:{crown?:boolean;helm?:boolean;dead?:boolean;bg?:string;medal?:boolean;size?:number}={}){const key=[person.id,person.s,(person.c||[]).join('.'),(person.sk||[]).join('.'),(person.tr||[]).join('.'),Math.floor(years),opts.crown?1:0,opts.helm?1:0,opts.dead?1:0,opts.bg||'',opts.medal?1:0,opts.size||0].join('|');let v=faces.get(key);if(v===undefined){v=faceSvg0(person,years,opts);if(faces.size>2500)faces.clear();faces.set(key,v);}return v;}
// The same portrait as one finished picture. Drawn into the page itself, each face is hundreds of shapes the browser has to
// look through again whenever anything on the page changes.
const pics=new Map<string,string>();
export function facePic(person:any,years:number,opts:Parameters<typeof faceSvg>[2]={}){const {size:_,...rest}=opts,svg=faceSvg(person,years,rest);let v=pics.get(svg);if(v===undefined){if(pics.size>1200)pics.clear();pics.set(svg,v=`<img class="mug"${person.id?` data-pid="${person.id}"`:''} alt="" decoding="sync" draggable="false" src="data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g,'%27')}">`);}return v;}
function faceSvg0(person:any,years:number,opts:{crown?:boolean;helm?:boolean;dead?:boolean;bg?:string;medal?:boolean;size?:number}={}){
 const r=lcg((person.id||1)*2654435761+7),uid='p'+(person.id||0)+'x'+Math.floor(r()*1e6),D=(k:string)=>k+uid,U=(k:string)=>`url(#${D(k)})`;
 const male=person.s===1,child=years<13,teen=years<18,baby=years<3,adult=!teen;
 const old=Math.max(0,Math.min(1,(years-35)/40));
 const H=heritage(person,r),hair=hairAt(HAIR[H.hairIdx],years),eyeC=EYE[H.eyeIdx];
 const tr:number[]=person.tr||[],ruthless=tr.includes(3),kind=tr.includes(1)||tr.includes(9),bold=tr.includes(7),cautious=tr.includes(8);
 const T=ruthless?1:bold?.5:cautious?-.6:kind?-.4:(r()-.5)*.6,mood=kind?.8:ruthless?-.7:(r()-.45)*.6;
 const skill=person.sk||[],helmRoll=r(),soldier=male&&adult&&!!opts.helm;
 // ---- the face shape
 const FEM=['oval','heart','diamond','oval','heart','round','long'],MAS=['square','broad','oval','square','long','pear','broad','round'],shapeKey=child?'round':male?MAS[H.shape%MAS.length]:FEM[H.shape%FEM.length],sh=SHAPES[shapeKey],fit=FIT[shapeKey],sc=(male&&!child?1.03:.92)*(.97+r()*.06),Wt=sh[0]*sc,Wc=sh[1]*sc,Wj=sh[2]*sc*(male?1:.82),Yj=sh[3]-(male?0:4),Wch=sh[4]*(male?1:.62),C=sh[5]-(child?6:0)-(male?0:2),F=38;
 const sk=H.sk,base=mix(sk[0],sk[1],.38),lite=mix(sk[0],'#fff5ec',.3),shad=mix(mix(sk[2],'#4a2440',.28),sk[1],.12),deep=mix(shad,'#1a0c14',.32),rim=mix(sk[0],'#ffab62',.55);
 // ---- features, each chosen separately
 const eyeType=H.epi?5:Math.floor(r()*5),es=(.95+r()*.3)*(baby?1.35:child?1.2:1)*(male?(adult?.88:.95):(adult?1.14:1.06)),ex=f(17.5+r()*4.5),EY=100;
 const noseType=Math.floor(r()*5),nl=(.9+r()*.22)*(child?.82:1)*(male&&adult?1.06:!male?.93:1)*(noseType===4?1.12:noseType===2?.86:1),NT=f(EY+22*nl),nw=f(6.6*H.nose*(male?1.2:.76)*(noseType===3?1.25:noseType===4?.85:1));
 const MY=f(NT+15+(male?1.5:0)),mw=f((male?11.5+r()*4:10+r()*3.5)*(child?.8:1)),lipK=H.lip*(male?.62:1.18)*(child?.7:1)*(.85+r()*.3),cupid=1+r()*1.5;
 const browT=male?3.6+r()*2:1.5+r()*1,arch=male?r()*2.5:7+r()*4,browStraight=male&&r()<.6,highCheek=r()<.4,cleft=male&&r()<.15,dimple=!male&&r()<.15;
 const freckles=H.tone<.35&&r()<.3,moles=r()<.2?Math.floor(1+r()*2):0;
 // ---- hair, facial hair, accessories
 const curly=H.ht>=2,coily=H.ht===3;
 const M_STYLES=['crop','crop','side','side','quiff','buzz','slick','curls','undercut','crop','side','bald','long'],F_STYLES=['long','long','wavy','wavy','bob','bun','ponytail','curls','braids','pixie','long','scarf','afro'];
 const pool=(male?M_STYLES:F_STYLES).filter(x=>(male?fit.m:fit.f).includes(x));let style=baby?'baby':pool.length?pool[Math.floor(r()*pool.length)]:(male?'crop':'long');if(male&&r()<.1&&years>28)style='bald';
 if(!baby&&curly&&r()<.55)style=male?(coily?(r()<.6?'buzz':'afro'):'curls'):(coily?(r()<.5?'afro':'braids'):(r()<.5?'curls':'wavy'));
 if(male&&style==='balding'&&years<35)style='crop';if(male&&style==='bald'&&years<35&&r()<.75)style=r()<.5?'crop':'side';if(male&&years>55&&r()<.3)style=r()<.5?'bald':'balding';if(child&&['bald','balding','undercut','scarf'].includes(style))style=male?'crop':'long';
 // the fashions of this person's people: drawn from their own dice so the rest of the face is unchanged
 const h2=lcg((person.id||1)*48271+991),fa=fashion((person.c||[0,0])[h2()<.75?0:1]),fighter=(skill[2]||0)>=6,wild=h2()<fa.wild+(fighter?.25:0)-(years>60?.15:0),keepsOld=['bald','balding'].includes(style)||style==='scarf'&&h2()<.5||(['afro','curls'].includes(style)&&h2()<.45);
 if(!baby&&!keepsOld&&years>=6){const l=male?(wild&&!child?fa.menWild:fa.men):(wild&&!child?fa.womenWild:fa.women);style=l[Math.floor(h2()*l.length)];if((opts.crown)&&['mohawk','pouf','dreads'].includes(style))style=male?'topbraids':'warbraids';if(child&&style==='lineup')style='fringe';if(male&&years>55&&['spiky','mullet'].includes(style))style='sweep';}
 // the bolder cuts, dyes and paints, from dice of their own: nobody who is not dealt one looks any different
 const h3=lcg((person.id||1)*69621+313),bf=boldFashion((person.c||[0,0])[h3()<.75?0:1]),bold1=h3()<bf.share+(fighter?.06:0)-(years>60?.12:0),boldPick=h3(),dyeRoll=h3(),paintRoll=h3();let dye:string|undefined;
 if(bold1&&!keepsOld&&years>=14){const l=(male?bf.men:bf.women).filter(x=>!(opts.crown&&HIGH.includes(x))&&!(coily&&['bluntbob','bladebob','shag','bowl','flicked'].includes(x)));if(l.length){style=l[Math.floor(boldPick*l.length)];if(dyeRoll<bf.dyed&&years<60)dye=bf.dye;}}
 let paint=adult&&h2()<fa.painted+(fighter?.3:0)?fa.paint[Math.floor(h2()*fa.paint.length)]:'',paintCol=fa.colour;void helmRoll;
 if(adult&&(style==='coiltail'?paintRoll<.6:paint&&paintRoll<.35)){paint=bf.paint;paintCol=bf.metal;}
 if(soldier)style='helmet';
 const part=(r()-.5)*24,HL=f(69+r()*5+(style==='balding'?10:0));
 const FH=['stubble','moustache','handlebar','goatee','chinstrap','short','full','long','chops','soul'];
 let fh=male&&adult&&r()>.3?FH[Math.floor(r()*FH.length)]:'';
 if(male&&adult&&years>=22&&NEW_STYLES.includes(style)&&h2()<.75){const l=MEN_WILD.includes(style)?['full','long','braided','full','short']:['stubble','short','short','full'];fh=l[Math.floor(h2()*l.length)];}
 const lipstick=!male&&adult&&r()<.3,liner=!male&&years>=15&&r()<.65;
 const glasses=adult&&!soldier&&r()<(years>45?.3:.12)?fit.g[Math.floor(r()*fit.g.length)]:'';
 const scar=adult&&r()<(male?.1:.04),patch=adult&&male&&!glasses&&r()<.04,warpaint=adult&&r()<0;
 const earring=years>=8&&!(style==='scarf')?(!male?(r()<.75?['hoop','stud','bar'][Math.floor(r()*3)]:''):(r()<0?'':'')):'';
 const noseRing=adult&&!male&&r()<.08,choker=!male&&adult&&r()<.15,band=!male&&!opts.crown&&!['scarf','afro'].includes(style)&&r()<.14,circlet=!opts.crown&&adult&&!male&&r()<.05;
 const cloth=CLOTH[Math.floor(r()*CLOTH.length)],bg=BG[Math.floor(r()*BG.length)],flip=r()<.5;
 // ---- defs
 let s=`<svg data-pid="${person.id||''}" data-style="${style}" xmlns="http://www.w3.org/2000/svg" viewBox="11 4 178 178" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><defs>`;
 s+=`<filter id="${D('b1')}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2"/></filter><filter id="${D('b2')}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3.4"/></filter><filter id="${D('b0')}"><feGaussianBlur stdDeviation=".55"/></filter>`;
 s+=`<radialGradient id="${D('bg')}" cx=".42" cy=".38" r=".8"><stop offset="0" stop-color="${mix(bg,'#ffffff',.35)}"/><stop offset=".55" stop-color="${bg}"/><stop offset="1" stop-color="${mix(bg,'#4a4a52',.35)}"/></radialGradient>`;
 s+=`<linearGradient id="${D('sk')}" x1="0" y1="0" x2="1" y2=".2"><stop offset="0" stop-color="${lite}"/><stop offset=".42" stop-color="${base}"/><stop offset="1" stop-color="${mix(base,shad,.45)}"/></linearGradient>`;
 s+=`<linearGradient id="${D('cl')}" x1="0" y1="0" x2="1" y2=".3"><stop offset="0" stop-color="${mix(cloth,'#ffffff',.22)}"/><stop offset=".6" stop-color="${cloth}"/><stop offset="1" stop-color="${mix(cloth,'#000000',.45)}"/></linearGradient>`;
 s+=`<linearGradient id="${D('hr')}" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="${mix(hair[0],hair[2],.3)}"/><stop offset=".5" stop-color="${hair[0]}"/><stop offset="1" stop-color="${hair[1]}"/></linearGradient><linearGradient id="${D('fd')}" gradientUnits="userSpaceOnUse" x1="0" y1="40" x2="0" y2="97"><stop offset="0" stop-color="${hair[1]}"/><stop offset=".45" stop-color="${hair[1]}" stop-opacity=".8"/><stop offset="1" stop-color="${hair[1]}" stop-opacity="0"/></linearGradient>`;
 s+=`<radialGradient id="${D('ir')}" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="${mix(eyeC,'#ffffff',.28)}"/><stop offset=".7" stop-color="${eyeC}"/><stop offset="1" stop-color="${mix(eyeC,'#000000',.55)}"/></radialGradient>`;
 const X=(d:number)=>f(100+d),half=(sg:number)=>`C${X(sg*Wt*.72)} ${F} ${X(sg*Wt)} ${F+12} ${X(sg*Wt)} 70C${X(sg*Wt)} 84 ${X(sg*Wc)} 90 ${X(sg*Wc)} 102C${X(sg*Wc)} 116 ${X(sg*(Wj+2))} ${f(Yj-8)} ${X(sg*Wj)} ${Yj}C${X(sg*(Wj-3))} ${f(Yj+10)} ${X(sg*(Wch+5))} ${f(C-3)} ${X(sg*Wch)} ${f(C-1)}`;
 const faceP=`M100 ${F}${half(1)}Q100 ${f(C+1.5)} ${X(-Wch)} ${f(C-1)}C${X(-(Wch+5))} ${f(C-3)} ${X(-(Wj-3))} ${f(Yj+10)} ${X(-Wj)} ${Yj}C${X(-(Wj+2))} ${f(Yj-8)} ${X(-Wc)} 116 ${X(-Wc)} 102C${X(-Wc)} 90 ${X(-Wt)} 84 ${X(-Wt)} 70C${X(-Wt)} ${F+12} ${X(-Wt*.72)} ${F} 100 ${F}Z`;
 s+=`<clipPath id="${D('fc')}"><path d="${faceP}"/></clipPath></defs>`;
 s+=`<rect width="200" height="200" fill="${U('bg')}"/><ellipse cx="${flip?128:72}" cy="70" rx="60" ry="50" fill="#ffffff" opacity=".12" filter="${U('b2')}"/>`;
 const k=lifeK(years);s+=k?`<g transform="translate(100 186) scale(${f(k[0]*k[1]*100)/100} ${f(k[0]*k[2]*100)/100}) translate(-100 -186)">`:'';
 s+=flip?'<g transform="translate(200 0) scale(-1 1)">':'<g>';
 const nkH=male&&adult?Math.min(Wj,Wc*.68):Math.min(Wj,Wc*.5)*.86,HP=NEW_STYLES.includes(style)||style==='balding'||(style==='bald'&&years>40)?hairParts({style:['bald','balding'].includes(style)?'horseshoe':style,nk:nkH,Wt,Wc,HL,C,hair,base,shad,lite,r:h2,sd:part<0?-1:1,clip:U('fc'),blur:U('b1'),accent:mix(cloth,['#b0863c','#8e2f2a','#cfc4ae'][Math.floor(h2()*3)],.8),tattoo:adult&&h2()<fa.tattoo,dye,fade:U('fd'),mix,lock}):null,curlTop=male&&adult&&['curls','afro'].includes(style);
 s+=HP?HP.back:hairBack();
 // ---- shoulders, neck, clothes
 const nkW=male&&adult?Math.min(Wj,Wc*.68):Math.min(Wj,Wc*.5)*.86;
 s+=male?`<path d="M2 200C4 ${f(C+14)} 44 ${f(C+8)} ${X(-nkW-2)} ${f(C+6)}L${X(nkW+2)} ${f(C+6)}C156 ${f(C+8)} 196 ${f(C+14)} 198 200Z" fill="${U('cl')}"/>`
  :`<path d="M22 200C26 ${f(C+30)} 56 ${f(C+20)} ${X(-nkW-2)} ${f(C+12)}L${X(nkW+2)} ${f(C+12)}C144 ${f(C+20)} 174 ${f(C+30)} 178 200Z" fill="${U('cl')}"/><path d="M${X(-nkW-18)} ${f(C+17)}Q100 ${f(C+44)} ${X(nkW+18)} ${f(C+17)}L${X(nkW+2)} ${f(C+12)}L${X(-nkW-2)} ${f(C+12)}Z" fill="${base}"/><path d="M${X(nkW*.2)} ${f(C+14)}Q${X(nkW+10)} ${f(C+22)} ${X(nkW+18)} ${f(C+17)}Q100 ${f(C+44)} ${X(nkW*.2)} ${f(C+30)}Z" fill="${shad}" opacity=".45" filter="${U('b1')}"/>`;
 if(soldier)s+=`<path d="M10 200C16 ${f(C+22)} 40 ${f(C+14)} ${X(-nkW-8)} ${f(C+12)}L${X(-nkW-4)} ${f(C+26)}L30 200Z M190 200C184 ${f(C+22)} 160 ${f(C+14)} ${X(nkW+8)} ${f(C+12)}L${X(nkW+4)} ${f(C+26)}L170 200Z" fill="${mix('#5b6b4a',cloth,.3)}" opacity=".9"/>`;
 s+=`<path d="M${X(-nkW)} ${f(C-24)}L${X(-nkW-1)} ${f(C+14)}Q100 ${f(C+30)} ${X(nkW+1)} ${f(C+14)}L${X(nkW)} ${f(C-24)}Z" fill="${base}"/>`;
 s+=`<path d="M${X(nkW*.35)} ${f(C-20)}L${X(nkW)} ${f(C-24)}L${X(nkW+1)} ${f(C+14)}Q${X(nkW*.5)} ${f(C+22)} ${X(nkW*.2)} ${f(C+22)}Z" fill="${shad}" opacity=".8" filter="${U('b1')}"/>`;
 s+=`<path d="M${X(-nkW-1)} ${f(C-14)}Q100 ${f(C+14)} ${X(nkW+1)} ${f(C-14)}L${X(nkW+1)} ${f(C+2)}Q100 ${f(C+16)} ${X(-nkW-1)} ${f(C+4)}Z" fill="${deep}" opacity=".6" filter="${U('b0')}"/>`;
 if(male&&adult)s+=`<ellipse cx="101" cy="${f(C+8)}" rx="3.4" ry="4.6" fill="${lite}" opacity=".35" filter="${U('b0')}"/><path d="M98 ${f(C+12)}Q101 ${f(C+14)} 104 ${f(C+12)}" fill="none" stroke="${shad}" stroke-width="1.2" opacity=".5"/>`;
 if(adult)s+=`<path d="M${X(-nkW*.6)} ${f(C+2)}Q${X(-nkW*.3)} ${f(C+14)} 96 ${f(C+22)}M${X(nkW*.6)} ${f(C+2)}Q${X(nkW*.3)} ${f(C+14)} 104 ${f(C+22)}" fill="none" stroke="${shad}" stroke-width="1.6" opacity=".35" filter="${U('b0')}"/>`;
 s+=male?`<path d="M${X(-nkW-6)} ${f(C+10)}Q100 ${f(C+24)} ${X(nkW+6)} ${f(C+10)}L${X(nkW+10)} ${f(C+16)}Q100 ${f(C+30)} ${X(-nkW-10)} ${f(C+16)}Z" fill="${mix(cloth,'#000000',.3)}"/>`
  :`<path d="M${X(-nkW-14)} ${f(C+14)}Q100 ${f(C+34)} ${X(nkW+14)} ${f(C+14)}" fill="none" stroke="${mix(cloth,'#ffffff',.15)}" stroke-width="2.5" opacity=".6"/>`;
 if(choker)s+=`<path d="M${X(-nkW)} ${f(C+4)}Q100 ${f(C+12)} ${X(nkW)} ${f(C+4)}" fill="none" stroke="#1a1a1e" stroke-width="3.4"/>`;
 if(!male&&adult&&r()<.25)s+=`<path d="M${X(-nkW-6)} ${f(C+14)}Q100 ${f(C+30)} ${X(nkW+6)} ${f(C+14)}" fill="none" stroke="#d6b25e" stroke-width="1.2"/><circle cx="100" cy="${f(C+23)}" r="2.6" fill="${['#b0283a','#2f6fb0','#2f8a5a','#d6b25e'][Math.floor(r()*4)]}"/>`;
 s+=HP?HP.mid:'';
 // ---- ears
 const earS=.9+r()*.25;
 for(const sd of [-1,1]){const x=100+sd*(Wc-1.5);s+=`<ellipse cx="${f(x+sd*2)}" cy="105" rx="${f(6.2*earS)}" ry="${f(11.5*earS)}" fill="${sd>0?mix(base,shad,.55):base}"/><path d="M${f(x+sd*4)} 98Q${f(x+sd*6)} 105 ${f(x+sd*3)} 112" fill="none" stroke="${shad}" stroke-width="2" opacity=".55"/>`;
  if(earring)s+=earring==='hoop'?`<circle cx="${f(x+sd*3)}" cy="121" r="4.4" fill="none" stroke="#d6b25e" stroke-width="1.6"/>`:earring==='bar'?`<rect x="${f(x+sd*3-1.2)}" y="116" width="2.4" height="12" rx="1" fill="#d6b25e"/>`:`<circle cx="${f(x+sd*3)}" cy="116" r="1.9" fill="#e8e0d0"/>`;}
 // ---- the face and its light
 s+=`<path d="${faceP}" fill="${U('sk')}"/><g clip-path="${U('fc')}">`;
 s+=`<path d="M${X(Wt*.3)} 30L${X(Wt*.6)} 76Q${X(Wc*.8)} 98 ${X(Wc*.62)} 112Q${X(Wc*.4)} 124 ${X(Wj*.5)} ${f(C-18)}L${X(Wch*.3)} ${f(C+8)}L210 210L210 30Z" fill="${shad}" opacity=".86" filter="${U('b1')}"/>`;
 s+=`<path d="M${X(-Wc*.85)} 110Q${X(-Wc*.6)} ${highCheek?120:124} ${X(-Wc*.5)} 134L${X(-Wc*.78)} 130Z" fill="${shad}" opacity="${highCheek?.45:.25}" filter="${U('b2')}"/>`;
 if(highCheek)s+=`<ellipse cx="${X(-Wc*.55)}" cy="106" rx="9" ry="4" fill="${lite}" opacity=".55" filter="${U('b1')}"/>`;
 for(const sd of [-1,1])s+=`<ellipse cx="${X(sd*ex)}" cy="${EY-5}" rx="14" ry="8" fill="${shad}" opacity="${(sd>0?.25:.32)*(male&&adult?1.5:1)}" filter="${U('b2')}"/>`;
 if(male&&adult)s+=`<path d="M${X(-ex-14)} ${EY-15}Q100 ${EY-19} ${X(ex+14)} ${EY-15}" fill="none" stroke="${lite}" stroke-width="3" opacity=".35" filter="${U('b1')}"/>`;
 s+=`<ellipse cx="${X(-Wt*.35)}" cy="62" rx="${f(Wt*.45)}" ry="14" fill="${lite}" opacity=".55" filter="${U('b2')}"/><ellipse cx="${X(-Wc*.48)}" cy="113" rx="10" ry="8" fill="${lite}" opacity=".5" filter="${U('b2')}"/><ellipse cx="98" cy="${f(C-9)}" rx="${f(Wch*.7+2)}" ry="4" fill="${lite}" opacity=".45" filter="${U('b2')}"/>`;
 s+=`<path d="M${X(Wc-1)} 88C${X(Wc-1)} 112 ${X(Wj)} ${f(Yj-6)} ${X(Wch+2)} ${f(C-5)}" fill="none" stroke="${rim}" stroke-width="3" opacity=".35" filter="${U('b1')}"/>`;
 if(!['bald','baby','helmet','buzz','lineup'].includes(style)&&!opts.crown)s+=`<path d="M40 ${f(HL-4)}Q100 ${f(HL-10)} 160 ${f(HL-4)}L160 ${f(HL+7)}Q100 ${f(HL+3)} 40 ${f(HL+7)}Z" fill="${deep}" opacity=".35" filter="${U('b2')}"/>`;
 if(['stubble','short','full','long','braided','chinstrap','chops'].includes(fh)||(male&&adult&&!fh&&r()<.3))s+=`<path d="M${X(-Wc)} 112Q${X(-Wj)} ${f(C-6)} 100 ${f(C+4)}Q${X(Wj)} ${f(C-6)} ${X(Wc)} 112L${X(Wc*.62)} 124Q100 ${f(NT+10)} ${X(-Wc*.62)} 124Z" fill="${hair[1]}" opacity="${fh==='stubble'?.3:.22}" filter="${U('b1')}"/>`;
 if(old>0){const o=f(old*.5);s+=`<g fill="none" stroke="${shad}" stroke-linecap="round" filter="${U('b0')}" opacity="${o}"><path d="M78 56Q100 52 122 56M82 63Q100 59 118 63" stroke-width="1.6"/><path d="M${X(-nw-2)} ${f(NT+3)}Q${X(-mw-4)} ${f(MY-4)} ${X(-mw-3)} ${f(MY+6)}M${X(nw+2)} ${f(NT+3)}Q${X(mw+4)} ${f(MY-4)} ${X(mw+3)} ${f(MY+6)}" stroke-width="2"/><path d="M${X(-ex-15)} ${EY-2}l-6 -3M${X(-ex-15)} ${EY+2}l-6 3M${X(ex+15)} ${EY-2}l6 -3M${X(ex+15)} ${EY+2}l6 3" stroke-width="1.2"/><path d="M${X(-ex-8)} ${EY+8}Q${X(-ex)} ${EY+13} ${X(-ex+8)} ${EY+8}M${X(ex-8)} ${EY+8}Q${X(ex)} ${EY+13} ${X(ex+8)} ${EY+8}" stroke-width="1.4"/></g>`;}
 if(freckles){let o='';for(let q=0;q<26;q++){const sd=q%2?1:-1,x=100+sd*(8+r()*22),y=NT-12+r()*14;o+=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(.5+r()*.6)}"/>`;}s+=`<g fill="${mix(sk[2],'#6a3a20',.3)}" opacity=".5">${o}</g>`;}
 for(let q=0;q<moles;q++)s+=`<circle cx="${X((r()-.5)*Wc*1.2)}" cy="${f(NT-6+r()*30)}" r="1" fill="${deep}" opacity=".7"/>`;
 if(cleft)s+=`<path d="M100 ${f(C-8)}L100 ${f(C-2)}" stroke="${shad}" stroke-width="1.4" opacity=".5"/>`;
 if(dimple)s+=`<path d="M${X(-mw-4)} ${f(MY-1)}q-1 3 0 5M${X(mw+4)} ${f(MY-1)}q1 3 0 5" fill="none" stroke="${shad}" stroke-width="1" opacity=".45"/>`;
 if(warpaint)s+=`<g fill="${['#8a1e2a','#2a4a7a','#e8e0d0','#1a1a1e'][Math.floor(r()*4)]}" opacity=".75"><path d="M${X(-ex-10)} ${EY+8}L${X(-ex+6)} ${EY+6}L${X(-ex+4)} ${EY+10}L${X(-ex-10)} ${EY+13}Z"/><path d="M${X(ex+10)} ${EY+8}L${X(ex-6)} ${EY+6}L${X(ex-4)} ${EY+10}L${X(ex+10)} ${EY+13}Z"/></g>`;
 if(paint)s+=facePaint(paint,paintCol,{ex,EY,Wt,Wc,NT,MY,C,HL,r:h2,b0:U('b0'),b1:U('b1'),sd:part<0?-1:1,mix});
 if(!male&&adult&&!paint&&h2()<.45)for(const sd of [-1,1])s+=`<ellipse cx="${X(sd*ex)}" cy="${EY-2}" rx="14" ry="8" fill="#1a1216" opacity=".5" filter="${U('b1')}"/>`;
 if(scar)s+=`<path d="M${X(ex+2)} ${EY-16}L${X(ex+10)} ${EY+16}" stroke="${mix(base,'#b0505a',.5)}" stroke-width="2.4" stroke-linecap="round" opacity=".8"/><path d="M${X(ex+1)} ${EY-15}L${X(ex+9)} ${EY+15}" stroke="${lite}" stroke-width=".8" opacity=".7"/>`;
 s+='</g>';
 // ---- eyes
 const eyePath=eyeType===1?'M-10.5 0Q-1 -8.5 10.5 -1Q1 6.5 -10.5 0Z':eyeType===2?'M-11 0Q-1 -5.5 11 -.5Q1 5.5 -11 0Z':eyeType===5?'M-11 0Q-1 -5 11 -1Q1 4 -11 0Z':'M-11.5 0Q-2 -7 11.5 -1.2Q2 5.5 -11.5 0Z';
 const tilt=eyeType===3?-6:eyeType===4?6:H.epi?-5:0;
 for(const sd of [-1,1]){const x=X(sd*ex),lit=sd<0;
  s+=`<g transform="translate(${x} ${EY}) scale(${f(sd*es*100)/100} ${f(es*100)/100}) rotate(${tilt})">`;
  s+=`<path d="${eyePath}" fill="${mix('#efe7e0',shad,lit?.12:.32)}"/><clipPath id="${D('e'+sd)}"><path d="${eyePath}"/></clipPath><g clip-path="${U('e'+sd)}"><circle cx="-.4" cy="-.6" r="${eyeType===5?4.6:5.4}" fill="${U('ir')}"/><circle cx="-.4" cy="-.6" r="2.3" fill="#120a0a"/><circle cx="-2.3" cy="-2.6" r="1.25" fill="#ffffff" opacity=".9"/><path d="M-12 -8Q0 -11 12 -7L12 ${eyeType===2?1:-1}Q2 ${eyeType===2?-3:-6} -12 0Z" fill="${deep}" opacity="${eyeType===2?.5:.35}"/></g>`;
  const top=eyeType===1?'M-11 .3Q-1 -9 11 -1':eyeType===2?'M-11.5 .3Q-1 -6 11.5 -.6':eyeType===5?'M-11.5 .3Q-1 -5.5 11.5 -1':'M-12 .3Q-2 -7.6 12 -1.3';
  s+=`<path d="${top}" fill="none" stroke="${mix(hair[1],'#140808',.5)}" stroke-width="${!male&&adult?2.8:2.2}" stroke-linecap="round"/>`;
  if(!male&&years>=12)for(let q=0;q<4;q++){const t=.55+q*.13,lx=-12+t*24,ly=-7*Math.sin(Math.PI*t)+.3-t*1.4;s+=`<path d="M${f(lx)} ${f(ly)}q${f(.6+t)} -.6 ${f(1+t*1.6)} ${f(-1.4-t*.6)}" fill="none" stroke="#140808" stroke-width=".6" stroke-linecap="round"/>`;}
  if(liner)s+=`<path d="M11 -1.4L15.5 -4.4" stroke="#140808" stroke-width="2" stroke-linecap="round"/>`;
  if(eyeType!==5)s+=`<path d="M-9 ${eyeType===2?-3.6:-5}Q0 ${eyeType===2?-8:-10.5} 10 ${eyeType===2?-3.4:-5}" fill="none" stroke="${shad}" stroke-width="${eyeType===2?1.8:1.3}" opacity=".6"/>`;
  s+=`<path d="M-9 2.4Q1 6.2 10 1" fill="none" stroke="${lite}" stroke-width="1" opacity=".5"/></g>`;
  const by=EY-(male?10.5:14.5),inner=by+T*2.4*(male?1:.7),th=browT*(old>.6&&male?1.25:1),mid=browStraight?by-1:by-arch*.7,bc=mix(hair[1],sk[2],baby?.6:.15);
  s+=`<path d="M${X(sd*(ex-11))} ${f(inner)}Q${X(sd*(ex+1))} ${f(mid)} ${X(sd*(ex+13))} ${f(by+1.5)}L${X(sd*(ex+12))} ${f(by+2.6)}Q${X(sd*(ex+1))} ${f(mid+th)} ${X(sd*(ex-11))} ${f(inner+th)}Z" fill="${bc}" opacity="${baby?.4:.6}"/>`;
  if(!baby){let bh='';const nb=male?34:18;for(let q=0;q<nb;q++){const t=q/(nb-1),x=ex-11+t*24,y0=inner+(mid-inner)*Math.min(1,t*1.8)*(t<.55?1:1-(t-.55)*.9)+(t>.55?(by+1.5-mid)*(t-.55)*2:0)+th*(.25+r()*.6);bh+=`<path d="M${X(sd*x)} ${f(y0+1)}l${f(sd*(2+t*2.5))} ${f(-1.4+t*1.6+(r()-.5))}" stroke="${r()<.3?mix(bc,'#000000',.3):bc}" stroke-width="${male?.55:.4}" stroke-linecap="round"/>`;}s+=bh;}
  if(!baby)s+=`<path d="M${X(sd*(ex-8))} ${f(inner+th*.4)}L${X(sd*(ex-5))} ${f(inner-1)}M${X(sd*(ex-3))} ${f(mid+th*.6)}L${X(sd*ex)} ${f(mid-.6)}" stroke="${bc}" stroke-width="1" opacity=".7"/>`;}
 if(patch)s+=`<ellipse cx="${X(ex)}" cy="${EY}" rx="13" ry="10.5" fill="#1d1a1c"/><path d="M${X(ex-12)} ${EY-4}L${X(-Wt)} 84M${X(ex+12)} ${EY-4}L${X(Wt)} 88" stroke="#1d1a1c" stroke-width="2.4"/>`;
 // ---- nose
 const bump=noseType===1?3:0,tipW=noseType===2?3.6:3;
 s+=`<g opacity="${baby?.6:1}"><path d="M101.5 ${EY}L${f(104+bump*.4)} ${f(EY+10)}L104 ${f(NT-6)}L${X(nw+1.5)} ${f(NT+1)}L101 ${f(NT+2.5)}Z" fill="${shad}" opacity=".62" filter="${U('b0')}"/>`;
 s+=`<path d="M97.6 ${EY+1}Q${f(97.4-bump)} ${f(EY+10)} 97.8 ${f(NT-6)}" fill="none" stroke="${lite}" stroke-width="2.6" opacity=".55" stroke-linecap="round" filter="${U('b0')}"/><ellipse cx="98.6" cy="${f(NT-1.5+(noseType===1?1:0))}" rx="${tipW}" ry="2.5" fill="${lite}" opacity=".7"/>`;
 s+=`<path d="M${X(-nw)} ${f(NT+1)}Q${X(-nw-1.5)} ${f(NT+5)} ${X(-nw*.4)} ${f(NT+5)}M${X(nw)} ${f(NT+1)}Q${X(nw+1.5)} ${f(NT+5)} ${X(nw*.4)} ${f(NT+5)}" fill="none" stroke="${shad}" stroke-width="1.6" opacity=".7"/>`;
 s+=`<ellipse cx="${X(-nw*.45)}" cy="${f(NT+4.6)}" rx="2" ry="1.2" fill="${deep}" opacity=".75"/><ellipse cx="${X(nw*.45)}" cy="${f(NT+4.6)}" rx="2" ry="1.2" fill="${deep}" opacity=".8"/>`;
 s+=`<ellipse cx="101" cy="${f(NT+8)}" rx="${f(nw*.8)}" ry="2.2" fill="${shad}" opacity=".45" filter="${U('b1')}"/></g>`;
 if(noseRing)s+=`<path d="M${X(-nw*.6)} ${f(NT+4)}q-2 4 1 5" fill="none" stroke="#d6b25e" stroke-width="1.3"/>`;
 // ---- mouth
 const lipM=lipstick?['#8a1e2a','#6a1018','#c4505a','#9a4a5a'][Math.floor(r()*4)]:mix(mix(sk[1],'#b05058',male?.1:.5),shad,male?.25:.08),lipD=mix(lipM,'#2a0a10',.4),lipL=mix(lipM,'#ffffff',.3),up=f(mood*2.2);
 const lw=lipK*(male?3.2:4.2),ll=lipK*(male?5.5:7);
 s+=`<path d="M${X(-mw)} ${f(MY-up)}Q${X(-mw*.5)} ${f(MY-lw)} 98 ${f(MY-lw*.9)}Q100 ${f(MY-lw*.9+cupid)} 102 ${f(MY-lw*.9)}Q${X(mw*.5)} ${f(MY-lw)} ${X(mw)} ${f(MY-up)}Q100 ${f(MY+1.4)} ${X(-mw)} ${f(MY-up)}Z" fill="${lipD}"/>`;
 s+=`<path d="M${X(-mw+1)} ${f(MY-up+.4)}Q100 ${f(MY+1.6)} ${X(mw-1)} ${f(MY-up+.4)}Q${X(mw*.55)} ${f(MY+ll)} 100 ${f(MY+ll+.4)}Q${X(-mw*.55)} ${f(MY+ll)} ${X(-mw+1)} ${f(MY-up+.4)}Z" fill="${lipM}"/>`;
 s+=`<path d="M${X(mw*.15)} ${f(MY+ll*.4)}Q${X(mw*.6)} ${f(MY+ll*.6)} ${X(mw-1)} ${f(MY-up+.4)}L${X(mw*.2)} ${f(MY+ll+.4)}Z" fill="${lipD}" opacity=".35"/><ellipse cx="${X(-mw*.3)}" cy="${f(MY+ll*.45)}" rx="${f(mw*.32)}" ry="${f(ll*.18+.4)}" fill="${lipL}" opacity="${lipstick?.6:.45}"/>`;
 s+=`<path d="M${X(-mw)} ${f(MY-up)}Q100 ${f(MY+1.2)} ${X(mw)} ${f(MY-up)}" fill="none" stroke="${mix(lipD,'#100406',.5)}" stroke-width="1.2" stroke-linecap="round"/>`;
 s+=`<ellipse cx="100" cy="${f(MY+ll+5)}" rx="7" ry="2.6" fill="${shad}" opacity=".35" filter="${U('b1')}"/><path d="M98 ${f(NT+8)}L98.5 ${f(MY-lw-1)}M102 ${f(NT+8)}L101.5 ${f(MY-lw-1)}" stroke="${shad}" stroke-width="1" opacity=".3"/>`;
 s+=facialHair();
 s+=HP?HP.front+HP.over:curlTop?hairParts({style:'fade',nk:nkH,Wt,Wc,HL,C,hair,base,shad,lite,r:h2,sd:1,clip:U('fc'),blur:U('b1'),accent:cloth,tattoo:false,fade:U('fd'),mix,lock}).front+curlCluster(100,48,Wt*.98,21,46,7.5):hairFront();
 if(glasses){const g=glasses==='half'?'#b8a070':'#2a2622',lr=Math.min(13.5,Math.max(10,ex-6.5)),L=(x:string)=>glasses==='round'?`<circle cx="${x}" cy="${EY}" r="${f(lr)}"/>`:glasses==='square'?`<rect x="${f(Number(x)-lr-1.5)}" y="${EY-9}" width="${f(lr*2+3)}" height="${f(lr*1.3)}" rx="3"/>`:`<path d="M${f(Number(x)-lr-1)} ${EY}Q${f(Number(x)-lr-1)} ${EY+9} ${x} ${EY+9}Q${f(Number(x)+lr+1)} ${EY+9} ${f(Number(x)+lr+1)} ${EY}"/>`;
  s+=`<g fill="#e8f2f4" fill-opacity=".12" stroke="${g}" stroke-width="1.8">${L(X(-ex))}${L(X(ex))}</g><path d="M${X(-ex+lr)} ${EY-2}Q100 ${EY-6} ${X(ex-lr)} ${EY-2}M${X(-ex-lr)} ${EY-3}L${X(-Wc+.5)} ${EY-6}M${X(ex+lr)} ${EY-3}L${X(Wc-.5)} ${EY-6}" fill="none" stroke="${g}" stroke-width="1.6"/><path d="M${X(-ex-7)} ${EY-6}l5 -3M${X(ex-7)} ${EY-6}l5 -3" stroke="#ffffff" stroke-width="1.4" opacity=".55"/>`;}
 if(soldier)s+=helmet();
 if(opts.crown)s+=crown();else if(circlet)s+=`<path d="M${X(-Wt-1)} 74Q100 62 ${X(Wt+1)} 74" fill="none" stroke="#d6b25e" stroke-width="2.4"/><circle cx="100" cy="66" r="2.6" fill="#2f6fb0"/>`;
 if(opts.medal)s+=`<circle cx="${X(nkW+20)}" cy="${f(C+24)}" r="5" fill="#d8b04a"/><circle cx="${X(nkW+19)}" cy="${f(C+23)}" r="1.8" fill="#fff3c0" opacity=".7"/>`;
 s+='</g>'+(k?'</g>':'');
 if(opts.dead)s+=`<rect width="200" height="200" fill="#28262a" opacity=".5"/><rect width="200" height="200" fill="#9a9a9a" opacity=".25" style="mix-blend-mode:saturation"/>`;
 return s+'</svg>';

 // ---------------------------------------------------------------------------------------------------------------
 // hairline points from left temple over the forehead to the right temple
 function hairline(n:number,hl=HL){const pts:number[][]=[];for(let q=0;q<n;q++){const t=q/(n-1),a=Math.PI*(1-t),x=100+Math.cos(a)*(Wt+2),y=hl+(1-Math.sin(a))*(96-hl)*.9;pts.push([x,y]);}return pts;}
 function scalpHairs(n:number,lenK:number){let o='';for(let q=0;q<n;q++){const x=100+(r()*2-1)*(Wt-1),k2=(x-100)/(Wt+1),y=34+(1-Math.sqrt(Math.max(0,1-k2*k2)))*50+r()*(HL-34);if(y>96)continue;if(y>HL+6&&Math.abs(x-100)<Wt*.8)continue;const dx=(x-100-part*.4)*.08*lenK,lit=x<100;o+=`<path d="M${f(x)} ${f(y)}l${f(dx+(r()-.5)*lenK)} ${f(lenK*(1.2+r()))}" stroke="${lit&&r()<.4?hair[2]:r()<.5?hair[1]:hair[0]}" stroke-width=".5"/>`;}return `<g stroke-linecap="round" opacity=".85">${o}</g>`;}
 function capBase(extra=0){return `<path d="M${X(-Wt-3)} ${90+extra}C${X(-Wt-6)} 50 ${X(-Wt*.55)} 25 100 25C${X(Wt*.55)} 25 ${X(Wt+6)} 50 ${X(Wt+3)} ${90+extra}L${X(Wt)} 90C${X(Wt)} 80 ${X(Wt*.8)} ${f(HL-2)} 100 ${f(HL-2)}C${X(-Wt*.8)} ${f(HL-2)} ${X(-Wt)} 80 ${X(-Wt)} 90Z" fill="${hair[1]}"/>`;}
 // locks radiating from the parting to the hairline, shaded light-to-dark across the head
 function topLocks(n0:number,len=0,vol=0,fringe=0){return dome(n0*16,len,vol,fringe);}
 function dome(n:number,len:number,vol:number,fringe:number){if(fringe<8)return swept(n,len,vol);let base='',o='';const px=100+part,top=27-vol;
  for(let q=0;q<n;q++){const t=r(),a=Math.PI*(1-t),ex2=100+Math.cos(a)*(Wt+1.5),hy=HL+(1-Math.sin(a))*(94-HL)*.92,cen=1-Math.abs(ex2-100)/Wt;
   const dir=ex2<px?-1:1,ry=top+r()*Math.max(2,(HL-12-top))*(.2+.8*(1-cen))*.5,rx=px+dir*(.5+r()*2);
   const ey=hy+len+(fringe?fringe*cen*cen:0)+(r()-.5)*2.5,exx=ex2+(r()-.5)*2;
   const bul=4+vol*.5,c1x=rx+dir*Math.abs(exx-rx)*.55,c1y=ry-bul*.6,c2x=exx+dir*bul*(1-cen*.8),c2y=ey-(ey-ry)*.45;
   const lit=(exx<100?1:0)*(1-Math.abs(t-.25)*1.6),pick=r(),col=pick<.18+lit*.3?mix(hair[0],hair[2],.4+r()*.3):pick<.5?hair[0]:pick<.8?mix(hair[0],hair[1],.5):hair[1];
   o+=`<path d="M${f(rx)} ${f(ry)}C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(exx)} ${f(ey)}" stroke="${col}" stroke-width="${f(.4+r()*.6)}"/>`;
   if(q%6===0)base+=`<path d="M${f(rx)} ${f(ry)}C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(exx)} ${f(ey-2)}" stroke="${mix(hair[0],hair[1],.4)}" stroke-width="5"/>`;}
  return `<g fill="none" stroke-linecap="round">${base}${o}</g>`;}
 // hair parted and swept to the sides: rooted along the parting from crown to forehead, the front strands curving
 // round the temples, the crown strands falling over the sides; the forehead below the hairline stays open
 function swept(n:number,len:number,vol:number,pAt=male?(part<0?-1:1)*Wt*.5:part,spread=1){let base='',o='';const px=100+pAt,top=27-vol,front=HL-1;
  for(let q=0;q<n;q++){const u=Math.pow(r(),.8),dir=r()<(.5+pAt/60)?-1:1,rx=px+dir*(.4+r()*1.5),ry=top+u*(front-top);
   const sideX=100+dir*(Wt+1.5)*spread,ey=(u>.75?HL+6+(1-u)*40:HL+12+(1-u)*22)+len*(1-u*.6)+(r()-.5)*4,ex2=sideX-dir*(u>.75?(u-.75)*14:0);
   const c1x=rx+dir*Math.abs(ex2-rx)*.6,c1y=ry-(4+vol*.4)*(1-u)+u*2,c2x=ex2+dir*3*(1-u),c2y=ry+(ey-ry)*.35;
   const lit=dir<0?1:0,pick=r(),col=pick<.15+lit*.25?mix(hair[0],hair[2],.4+r()*.3):pick<.5?hair[0]:pick<.8?mix(hair[0],hair[1],.5):hair[1];
   o+=`<path d="M${f(rx)} ${f(ry)}C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(ex2)} ${f(ey)}" stroke="${col}" stroke-width="${f(.4+r()*.6)}"/>`;
   if(q%6===0)base+=`<path d="M${f(rx)} ${f(ry)}C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(ex2)} ${f(ey-2)}" stroke="${mix(hair[0],hair[1],.4)}" stroke-width="5"/>`;}
  return `<g fill="none" stroke-linecap="round">${base}${o}</g>`;}
 function crop(n:number,len:number,up=0){let o='',base='';for(let q=0;q<n;q++){const yTop=30-up*.6,x=100+(r()*2-1)*(Wt-1),k2=(x-100)/(Wt+3),sk2=yTop+4+(1-Math.sqrt(Math.max(0,1-k2*k2)))*46,y=sk2+r()*Math.max(1,(Math.abs(x-100)>Wt*.8?94:HL+3)-sk2);
   const vx=(x-100)*.7,vy=y-(yTop-30),vl=Math.hypot(vx,vy)||1,L=len*(.7+r()*.6),dx=vx/vl*L,dy=(vy/vl*L)-(up&&y<HL&&Math.abs(vx)<Wt*.6?up*.5:0),bx=(r()-.5)*2.4;
   const lit=x<100,pick=r(),col=lit&&pick<.35?mix(hair[0],hair[2],.4):pick<.6?hair[0]:pick<.85?mix(hair[0],hair[1],.5):hair[1];
   o+=`<path d="M${f(x)} ${f(y)}q${f(dx*.5+bx)} ${f(dy*.5)} ${f(dx)} ${f(dy)}" stroke="${col}" stroke-width="${f(.5+r()*.5)}"/>`;if(q%5===0)base+=`<path d="M${f(x)} ${f(y)}l${f(dx)} ${f(dy)}" stroke="${mix(hair[0],hair[1],.5)}" stroke-width="3.5"/>`;}
  return `<g fill="none" stroke-linecap="round">${base}${o}</g>`;}
 function topLocksOld(n:number,len=0,vol=0,fringe=0){let o='';const pts=hairline(n),px=100+part,py=26-vol;
  for(let q=0;q<n;q++){const [x,y]=pts[q],t=q/(n-1),col=t<.35?mix(hair[0],hair[2],.25):t>.7?mix(hair[0],hair[1],.5):hair[0],dir=x<px?-1:1;
   o+=lock(px+(r()-.5)*6,py+r()*4,x+(r()-.5)*3,y+len+(fringe&&Math.abs(x-100)<Wt*.6?fringe*(1-Math.abs(x-100)/Wt):0),15+r()*5,dir*(6+vol*.4)+(r()-.5)*4,col);}
  for(let q=0;q<4;q++){const t=.1+q*.12,[x,y]=pts[Math.floor(t*(n-1))];o+=lock(px-4+r()*4,py+4,x+4,y-6,3.4,-5,hair[2],.55);}
  return o;}
 function sideLocks(endY:number,n0:number,flare=6){let o='',base='';for(const sd of [-1,1])for(let q=0;q<n0*28;q++){const t=r(),x0=100+sd*(Wt-4+t*6),y0=62+t*22,x1=100+sd*(Wc+flare*(.5+t*.7)+(r()-.5)*5),y1=endY-(1-t)*16+(r()-.5)*10,cx1=x0+sd*(4+r()*4),cy1=y0+(y1-y0)*.3,cx2=x1+sd*(r()-.3)*6,cy2=y1-(y1-y0)*.35;
   const pick=r(),col=sd<0?(pick<.35?mix(hair[0],hair[2],.35):pick<.75?hair[0]:hair[1]):(pick<.15?hair[0]:pick<.6?mix(hair[0],hair[1],.5):hair[1]);
   if(q%5===0)base+=`<path d="M${f(x0)} ${f(y0)}C${f(cx1)} ${f(cy1)} ${f(cx2)} ${f(cy2)} ${f(x1)} ${f(y1-3)}" stroke="${mix(hair[0],hair[1],.5)}" stroke-width="5"/>`;
   o+=`<path d="M${f(x0)} ${f(y0)}C${f(cx1)} ${f(cy1)} ${f(cx2)} ${f(cy2)} ${f(x1)} ${f(y1)}" stroke="${col}" stroke-width="${f(.4+r()*.6)}"/>`;}
  return `<g fill="none" stroke-linecap="round">${base}${o}</g>`;}
 function sideLocksOld(endY:number,n:number,flare=6){let o='';for(const sd of [-1,1])for(let q=0;q<n;q++){const t=q/(n-1),x0=100+sd*(Wt-2+t*4),y0=62+t*14,x1=100+sd*(Wc+flare*(.6+t*.6)+(r()-.5)*4),y1=endY-(1-t)*14+(r()-.5)*8;
   o+=lock(x0,y0,x1,y1,14+r()*4,sd*(4+r()*4),sd<0?(q%2?hair[0]:mix(hair[0],hair[2],.2)):(q%2?mix(hair[0],hair[1],.4):hair[1]));}
  return o;}
 function curlCluster(cx:number,cy:number,rx:number,ry:number,n0:number,rr0:number){let o=`<ellipse cx="${cx}" cy="${cy}" rx="${f(rx*.96)}" ry="${f(ry*.96)}" fill="${mix(hair[0],hair[1],.5)}"/>`;const n=n0*3,rr=rr0*.5;for(let q=0;q<n;q++){const a=r()*Math.PI*2,d=Math.sqrt(r()),x=cx+Math.cos(a)*rx*d,y=cy+Math.sin(a)*ry*d,lit=x<100;
   const col=lit?(r()<.35?mix(hair[0],hair[2],.35):hair[0]):(r()<.5?hair[1]:mix(hair[0],hair[1],.4));const R=rr*(.7+r()*.5);o+=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(R*.8)}" fill="${col}"/>`;
   for(let h=0;h<2;h++){const a0=r()*6.28,rad=R*(.7+h*.4),sw=lit&&h>1?mix(hair[0],hair[2],.5):h%2?hair[1]:col;let d=`M${f(x+Math.cos(a0)*rad*.3)} ${f(y+Math.sin(a0)*rad*.3)}`;for(let st=1;st<=6;st++){const a=a0+st*.95,rd=rad*(.3+st*.13);d+=`L${f(x+Math.cos(a)*rd+(r()-.5)*.6)} ${f(y+Math.sin(a)*rd+(r()-.5)*.6)}`;}o+=`<path d="${d}" fill="none" stroke="${sw}" stroke-width=".55" stroke-linejoin="round"/>`;}}return o;}
 function braid(x0:number,y0:number,x1:number,y1:number,w:number){let o='';const n=Math.floor(Math.hypot(x1-x0,y1-y0)/(w*.9));for(let q=0;q<n;q++){const t=q/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;o+=`<ellipse cx="${f(x+(q%2?1.5:-1.5))}" cy="${f(y)}" rx="${f(w*.6)}" ry="${f(w*.55)}" fill="${q%2?hair[0]:mix(hair[0],hair[2],.2)}" transform="rotate(${q%2?20:-20} ${f(x)} ${f(y)})"/>`;}return o;}
 function hairBack(){if(style==='baby'||style==='bald'||style==='helmet')return '';
  const back=(endY:number,wide=10)=>`<path d="M${X(-Wt*.6)} 40C${X(-Wt-wide)} 46 ${X(-Wt-wide)} 60 ${X(-Wt-wide)} 70C${X(-Wt-wide-6)} 120 ${X(-Wt-wide-2)} ${endY-20} ${X(-Wt-wide+8)} ${endY}L${X(Wt+wide-8)} ${endY}C${X(Wt+wide+2)} ${endY-20} ${X(Wt+wide+6)} 120 ${X(Wt+wide)} 70C${X(Wt+wide)} 60 ${X(Wt+wide)} 46 ${X(Wt*.6)} 40Z" fill="${hair[1]}"/>`;
  if(male&&(style==='long'||style==='shoulder'))return back(style==='long'?184:160,5);
  if(style==='long'||style==='wavy')return back(200,12)+sideLocks(196,4,14);
  if(style==='braids')return back(200,10)+braid(X(-Wt-8),110,X(-Wt-4),198,7)+braid(X(Wt+8),110,X(Wt+4),198,7);
  if(style==='shoulder')return back(178,8);
  if(style==='bob')return back(150,12);
  if(style==='ponytail'||(style==='long'&&male))return lock(X(Wt*.4),50,X(Wt+16),178,22,10,hair[1]);
  if(style==='afro')return male?'':curlCluster(100,70,Wt+24,46,90,9);
  if(style==='curls'&&!male)return curlCluster(100,96,Wt+18,56,70,8);
  if(style==='scarf')return `<path d="M${X(-Wt-10)} 60C${X(-Wt-16)} 120 ${X(-Wt-8)} 170 ${X(-Wt+6)} 196L${X(Wt-6)} 196C${X(Wt+8)} 170 ${X(Wt+16)} 120 ${X(Wt+10)} 60Z" fill="${mix(cloth,'#7a4a8a',.5)}"/>`;
  return '';}
 // Men's short hair: a full mass with volume on top, an M-shaped hairline with receding temples, faded sides,
 // and the hair laid in clumps (each made of single hairs) whose ragged tips cross the hairline.
 function maleHair(kind:string){const sd=part<0?-1:1,vol=kind==='quiff'?12:kind==='slick'?3:7,rec=years>30?3+old*8:2,top=24-vol,hl=HL+1;
  const tL=X(-Wt*.62),tR=X(Wt*.62);
  let o=`<path d="M${X(-Wt-1)} 96C${X(-Wt-5)} 70 ${X(-Wt-6)} 46 ${X(-Wt*.6)} ${f(top+10)}C${X(-Wt*.3)} ${f(top)} ${X(Wt*.3)} ${f(top)} ${X(Wt*.6)} ${f(top+10)}C${X(Wt+6)} 46 ${X(Wt+5)} 70 ${X(Wt+1)} 96L${X(Wt-1)} 96L${X(Wt-2)} ${f(hl+10)}Q${X(Wt*.8)} ${f(hl-rec-2)} ${tR} ${f(hl-rec-3)}Q${X(Wt*.3)} ${f(hl-4)} 100 ${f(hl-4)}Q${X(-Wt*.3)} ${f(hl-4)} ${tL} ${f(hl-rec-3)}Q${X(-Wt*.8)} ${f(hl-rec)} ${X(-Wt+2)} ${f(hl+10)}L${X(-Wt+1)} 96Z" fill="${U('hr')}"/>`;
  // faded sides: short hairs thinning towards the ears
  for(let q=0;q<160;q++){const s2=q%2?1:-1,y=hl+4+r()*26,x=100+s2*(Wt-1-r()*4);o+=`<path d="M${f(x)} ${f(y)}l${f(-s2*.3)} 1.4" stroke="${hair[1]}" stroke-width=".5" opacity="${f(.75-(y-hl)/40)}"/>`;}
  o+=`<path d="M${X(Wt*.15)} ${f(top+2)}C${X(Wt+4)} 30 ${X(Wt+6)} 60 ${X(Wt)} 92L${X(Wt*.6)} 70Z" fill="${hair[1]}" opacity=".45" filter="${U('b1')}"/>`;
  const clumps:number[][]=[];
  if(kind==='slick'){for(let q=0;q<11;q++){const t=q/10,x=100+(t*2-1)*(Wt-3);clumps.push([x,hl-(Math.abs(t*2-1)>.6?rec+2:0)-1,100+(x-100)*.75,top+6+Math.abs(t*2-1)*14,17,(x-100)*.22]);}}
  else if(kind==='side'){const px=100+sd*Wt*.42;
   for(let q=0;q<12;q++){const u=q/11,ry=top+8+u*(hl-top-14),tx=100-sd*(Wt*(.25+u*.75)+(u>.8?-6:3)),ty0=ry+10+u*18+(1-u)*24,ty=Math.abs(tx-100)<Wt*.8?Math.min(ty0,hl-1):Math.min(ty0,hl+12);clumps.push([px+sd*1.5,ry,tx,ty,15+r()*4,-sd*(6+r()*5)]);}
   for(let q=0;q<5;q++){const u=q/4,ry=top+10+u*(hl-top-16);clumps.push([px+sd*1.5,ry,100+sd*(Wt+2),ry+14+u*14,12,sd*4]);}
   clumps.push([px,hl-14,100-sd*Wt*.1,hl-1,14,-sd*6]);for(let q=0;q<3;q++)clumps.push([px+sd*5,top+10+q*9,px-sd*10,top+22+q*10,12,-sd*3]);}
  else if(kind==='crop'){// rows of short clumps all brushed the same way, so there is no seam or parting
   for(let row=0;row<3;row++){const n=7-row%2,y0=top+5+row*11,dy=hl-4-y0;for(let q=0;q<n;q++){const t=Math.min(1,(q+(row%2?.5:0))/(n-1)),xr=100+(t*2-1)*Wt*(.5+row*.15),k3=(xr-100)/(Wt+2),y0r=Math.max(y0,top+6+(1-Math.sqrt(Math.max(0,1-k3*k3)))*44),x0=xr,len=row<2?18+row*4:Math.max(10,dy),x1=Math.max(100-Wt,Math.min(100+Wt,x0+sd*(5+r()*4)+(x0-100)*.15)),y1=Math.min(hl-3+r()*5,y0r+len+r()*4);
     clumps.push([x0,y0r,x1,y1,15+r()*3,-sd*(2+r()*4)]);}}
   for(const s2 of [-1,1])for(let q=0;q<3;q++)clumps.push([100+s2*Wt*(.6+q*.1),top+18+q*8,100+s2*(Wt+1),hl+4+q*6,11,s2*2]);}
  else {const cx=100+part*.3,cy=top+16;
   for(let q=0;q<13;q++){const t=q/12,x=100+(t*2-1)*(Wt*.9)+sd*4,edge=Math.abs(t*2-1)>.65,ty=edge?hl-rec+4+Math.abs(t*2-1)*8:hl-5+r()*6;
    if(kind==='quiff'&&!edge)clumps.push([x,hl+2,cx+(x-100)*.4,top-2,16,(r()-.5)*8]);else clumps.push([cx+(x-100)*.35+(r()-.5)*6,cy+(r()-.5)*8,x+sd*3+(r()-.5)*3,ty,13+r()*4,-sd*(3+r()*6)]);}
   for(let q=0;q<8;q++){const a=Math.PI*(1.1+q/7*.8);clumps.push([cx,cy,100+Math.cos(a)*(Wt+2),top+14+Math.sin(a+Math.PI)*-1+(1-Math.abs(Math.cos(a)))*0+Math.abs(Math.cos(a))*40,14,Math.cos(a)*4]);}}
  // draw back-to-front: crown clumps first, the ones nearest the face last
  clumps.sort((a,b)=>a[3]-b[3]);
  for(const [x0,y0,x1,y1,w,b] of clumps){const lit=(x0+x1)/2<100+Wt*.2,col=lit?(r()<.5?mix(hair[0],hair[2],.25):hair[0]):(r()<.5?mix(hair[0],hair[1],.45):hair[1]);o+=lock(x0,y0,x1,y1,w,b,col);}
  // highlight sheen across the top where the light hits
  o+=`<path d="M${X(-Wt*.7)} ${f(top+18)}Q${X(-Wt*.3)} ${f(top+6)} ${X(Wt*.1)} ${f(top+7)}" fill="none" stroke="${hair[2]}" stroke-width="4" opacity=".3" filter="${U('b1')}"/>`;
  return o;}
 function hairFront(){let o='';if(male&&['crop','quiff','slick','undercut','shoulder','long'].indexOf(style)<0&&!['baby','bald','balding','buzz','curls','afro','helmet'].includes(style))return maleHair('side');
  if(male&&style==='side')return maleHair('side');
  if(male&&(style==='crop'||style==='quiff'||style==='slick'))return maleHair(style==='crop'?(r()<.5?'crop':'side'):style);
  if(male&&(style==='long'||style==='shoulder'))return maleHair('side');
  if(style==='helmet')return '';
  if(style==='baby')return lock(100,40,X(-12),58,16,-4,hair[0],.5)+lock(100,40,X(10),56,14,4,hair[0],.5);
  if(style==='bald')return (years>40&&r()<.7?lock(X(-Wt),70,X(-Wt+2),98,10,-2,hair[0],.8)+lock(X(Wt),70,X(Wt-2),98,10,2,hair[1],.8):'')+`<ellipse cx="${X(-Wt*.3)}" cy="50" rx="${f(Wt*.4)}" ry="10" fill="#ffffff" opacity=".25" filter="${U('b2')}"/>`;
  if(style==='balding'){o+=lock(X(-Wt-1),64,X(-Wt+2),100,12,-3,hair[0])+lock(X(Wt+1),64,X(Wt-2),100,12,3,hair[1]);o+=`<path d="M${X(-Wt*.5)} 50Q100 40 ${X(Wt*.5)} 50" fill="none" stroke="${hair[0]}" stroke-width="3" opacity=".35"/>`;return o+`<ellipse cx="${X(-Wt*.3)}" cy="48" rx="${f(Wt*.4)}" ry="9" fill="#ffffff" opacity=".2" filter="${U('b2')}"/>`;}
  if(style==='buzz')return scalpHairs(260,1.6)+`<path d="M${X(-Wt-1)} 96C${X(-Wt-4)} 48 ${X(-Wt*.55)} 30 100 30C${X(Wt*.55)} 30 ${X(Wt+4)} 48 ${X(Wt+1)} 96L${X(Wt)} 92C${X(Wt)} 80 ${X(Wt*.7)} ${HL} 100 ${f(HL+1)}C${X(-Wt*.7)} ${HL} ${X(-Wt)} 80 ${X(-Wt)} 92Z" fill="${mix(hair[1],base,.4)}" opacity=".4"/>`;
  if(style==='scarf'){const sc2=mix(cloth,'#7a4a8a',.5);return `<path d="M${X(-Wt-6)} 104C${X(-Wt-10)} 40 ${X(-Wt*.6)} 22 100 22C${X(Wt*.6)} 22 ${X(Wt+10)} 40 ${X(Wt+6)} 104L${X(Wt-2)} 100C${X(Wt-2)} 78 ${X(Wt*.6)} ${f(HL-4)} 100 ${f(HL-4)}C${X(-Wt*.6)} ${f(HL-4)} ${X(-Wt+2)} 78 ${X(-Wt+2)} 100Z" fill="${sc2}"/><path d="M100 22C${X(Wt*.6)} 22 ${X(Wt+10)} 40 ${X(Wt+6)} 104L${X(Wt-2)} 100C${X(Wt-2)} 78 ${X(Wt*.6)} 60 ${X(Wt*.3)} 30Z" fill="${mix(sc2,'#000000',.35)}" opacity=".6"/><path d="M${X(-Wt*.7)} 40Q${X(-Wt*.2)} 26 ${X(Wt*.2)} 28" fill="none" stroke="${mix(sc2,'#ffffff',.3)}" stroke-width="3" opacity=".5"/>`;}
  if(style==='afro')return male?curlCluster(100,54,Wt+6,22,50,7.5):curlCluster(100,56,Wt+16,28,60,8.5);
  if(style==='curls'){o+=capBase();o+=curlCluster(100,50,Wt+8,24,46,7.5);if(!male)o+=curlCluster(X(-Wt-6),100,10,30,14,7)+curlCluster(X(Wt+6),100,10,30,14,7);return o;}
  o+=capBase(style==='crop'||style==='quiff'||style==='slick'||style==='undercut'?0:6);
  if(style==='undercut'){const sd=part<0?-1:1;return `<path d="M${X(-Wt-1)} 96C${X(-Wt-4)} 52 ${X(-Wt*.55)} 32 100 32C${X(Wt*.55)} 32 ${X(Wt+4)} 52 ${X(Wt+1)} 96L${X(Wt)} 92C${X(Wt)} 80 ${X(Wt*.7)} ${HL} 100 ${f(HL+1)}C${X(-Wt*.7)} ${HL} ${X(-Wt)} 80 ${X(-Wt)} 92Z" fill="${hair[0]}" opacity=".35"/>`+scalpHairs(200,1.3)+swept(220,male?-6:30,8,-sd*Wt*.35,1.04);}
  if(style==='undercutOld'){o=`<path d="M${X(-Wt-1)} 96C${X(-Wt-4)} 60 ${X(-Wt*.6)} 40 100 40L100 50C${X(-Wt*.6)} 54 ${X(-Wt)} 70 ${X(-Wt)} 92Z" fill="${hair[0]}" opacity=".5"/>`;
   for(let q=0;q<9;q++){const t=q/8;o+=lock(X(-Wt*.6+t*Wt*.4),36+t*4,X(Wt*.2+t*(Wt+4)),60+t*36+(male?-20:20),16,10,t<.3?mix(hair[0],hair[2],.25):t>.7?hair[1]:hair[0]);}
   o+=lock(X(-Wt*.3),34,X(Wt*.9),70,3.5,8,hair[2],.5);return o;}
  if(style==='slick')return o+swept(230,-4,1,0,1)+`<path d="M${X(-Wt*.6)} 46Q100 36 ${X(Wt*.4)} 44" fill="none" stroke="${hair[2]}" stroke-width="3" opacity=".35" filter="${U('b0')}"/>`;
  if(style==='slickOld'){for(let q=0;q<11;q++){const [x,y]=hairline(11)[q];o+=lock(x,y-1,100+part*.3+(x-100)*.3,24,13,(x<100?1:-1)*4,q<4?mix(hair[0],hair[2],.25):q>7?hair[1]:hair[0]);}o+=lock(X(-Wt*.4),HL,X(-6),26,3,2,hair[2],.5);return o;}
  if(style==='quiff')return o+crop(420,7,10);
  if(style==='crop')return o+(male?crop(480,6.5):topLocks(12,1,2,5));
  if(style==='pixie')return o+topLocks(12,4,4,16)+lock(X(-Wt-2),70,X(-Wt+2),94,10,-2,hair[0])+lock(X(Wt+2),70,X(Wt-2),94,10,2,hair[1]);
  if(style==='bun'){o+=topLocks(11,0,0,0);o+=`<circle cx="${X(Wt*.15)}" cy="26" r="15" fill="${U('hr')}"/>`+lock(X(Wt*.15-12),26,X(Wt*.15+10),20,6,-8,hair[2],.45);if(r()<.5)o+=lock(X(-Wt*.5),70,X(-Wt*.3),104,4,-4,hair[0]);return o;}
  if(style==='ponytail')return o+topLocks(11,0,0,0)+`<rect x="${X(Wt*.3)}" y="44" width="8" height="5" rx="2" fill="${mix(cloth,'#5a8aa0',.6)}" transform="rotate(30 ${X(Wt*.3)} 44)"/>`;
  if(style==='bob')return o+topLocks(12,2,4,r()<.35?18:0)+sideLocks(146,3,12);
  if(style==='shoulder')return o+topLocks(12,2,2,6)+sideLocks(170,3,10);
  if(style==='long'||style==='wavy'||style==='braids'){o+=topLocks(12,2,2,style==='braids'?0:r()<.2?14:0);if(style!=='braids')o+=sideLocks(style==='wavy'?178:186,3,style==='wavy'?14:8);
   if(style==='wavy')for(let q=0;q<4;q++){const sd=q%2?1:-1;o+=`<path d="M${X(sd*(Wc+4))} ${110+q*12}q${sd*6} 8 0 16q${sd*-6} 8 0 16" fill="none" stroke="${sd<0?hair[2]:hair[1]}" stroke-width="2.4" opacity=".5"/>`;}
   if(band)o+=`<path d="M${X(-Wt-1)} 80C${X(-Wt*.6)} 46 ${X(Wt*.6)} 46 ${X(Wt+1)} 80" fill="none" stroke="${mix(cloth,'#c0503a',.6)}" stroke-width="5" stroke-linecap="round"/>`;return o;}
  return o+topLocks(12,1,2,4);}
 function facialHair(){if(!fh)return '';if(fh==='stubble'){let o='';for(let q=0;q<320;q++){const x=100+(r()-.5)*Wc*2,y=NT+6+r()*(C-NT);{const hw=y<Yj?Wc-3:Wj-3-(y-Yj)/Math.max(1,C-Yj)*(Wj-Wch-2);if(Math.abs(x-100)>hw)continue;}if(y<MY+lipK*6&&y>MY-5&&Math.abs(x-100)<mw+1)continue;o+=`<path d="M${f(x)} ${f(y)}l${f((r()-.5)*.6)} 1" stroke="${hair[1]}" stroke-width=".45" opacity=".55"/>`;}return `<g>${o}</g>`;}let o='';const hc=hair[0],tex=(pts:number[][],col:string,op:number)=>pts.map(([x,y])=>`<path d="M${f(x)} ${f(y)}q${f((x-100)*.04+(r()-.5)*1.5)} ${f(1.5)} ${f((x-100)*.06+(r()-.5)*2)} ${f(2.5+r()*2.5)}" fill="none" stroke="${col}" stroke-width=".5" opacity="${op}"/>`).join('');
  const mus=(w2:number,drop:number)=>`<path d="M${X(-mw-w2)} ${f(MY+drop)}Q${X(-mw*.6)} ${f(NT+6)} 100 ${f(NT+8)}Q${X(mw*.6)} ${f(NT+6)} ${X(mw+w2)} ${f(MY+drop)}Q${X(mw*.5)} ${f(MY-2)} 100 ${f(MY-3)}Q${X(-mw*.5)} ${f(MY-2)} ${X(-mw-w2)} ${f(MY+drop)}Z" fill="${hc}"/>`;
  const chin=(wd:number,len:number)=>`<path d="M${X(-wd)} ${f(MY+lipK*5+2)}Q100 ${f(MY+lipK*5)} ${X(wd)} ${f(MY+lipK*5+2)}Q${X(wd*.8)} ${f(C+len*.5)} 100 ${f(C+len)}Q${X(-wd*.8)} ${f(C+len*.5)} ${X(-wd)} ${f(MY+lipK*5+2)}Z" fill="${hc}"/>`;
  const full=(len:number,cheek:number)=>{const g=1.6,e=(k:number)=>(d:number)=>X(k*(d+g)),L=e(-1),R=e(1),y0=92+cheek;return `<path d="M${X(-Wc+.5)} ${y0}L${L(Wc)} 102C${L(Wc)} 116 ${L(Wj+2)} ${f(Yj-8)} ${L(Wj)} ${Yj}C${L(Wj-2)} ${f(Yj+12)} ${L(Wch+6)} ${f(C+len*.45)} ${L(Wch)} ${f(C+len*.75)}Q100 ${f(C+len+2)} ${R(Wch)} ${f(C+len*.75)}C${R(Wch+6)} ${f(C+len*.45)} ${R(Wj-2)} ${f(Yj+12)} ${R(Wj)} ${Yj}C${R(Wj+2)} ${f(Yj-8)} ${R(Wc)} 116 ${R(Wc)} 102L${X(Wc-.5)} ${y0}L${X(Wc-5)} ${y0+2}C${X(Wc-6)} 116 ${X(Wc*.72)} ${f(MY-6)} ${X(mw+4)} ${f(MY+3)}Q100 ${f(MY+lipK*6+4)} ${X(-mw-4)} ${f(MY+3)}C${X(-Wc*.72)} ${f(MY-6)} ${X(-Wc+6)} 116 ${X(-Wc+5)} ${y0+2}Z" fill="${U('hr')}"/>`;};
  const grain=(y0:number,y1:number,n0:number)=>{const n=n0*6;const pts:number[][]=[];for(let q=0;q<n;q++){const y=y0+r()*(y1-y0),hw=y<Yj?Wc-3:y<C?Wj-3-(y-Yj)/(C-Yj)*(Wj-Wch-2):Math.max(2,Wch-(y-C)*.5);pts.push([100+(r()-.5)*2*hw,y]);}return tex(pts.filter(([x])=>x<100),hair[2],.35)+tex(pts.filter(([x])=>x>=100),hair[1],.5)+tex(pts.filter(()=>r()<.4),hc,.8);};
  if(fh==='moustache')return mus(3,1)+grain(NT+6,MY-1,8);
  if(fh==='handlebar')return mus(2,-1)+`<path d="M${X(-mw-2)} ${f(MY-1)}q-6 -1 -7 -7M${X(mw+2)} ${f(MY-1)}q6 -1 7 -7" fill="none" stroke="${hc}" stroke-width="2.6" stroke-linecap="round"/>`;
  if(fh==='goatee')return mus(1,1)+chin(mw*.75,8)+`<path d="M${X(-mw-1)} ${f(MY+1)}L${X(-mw*.75)} ${f(MY+lipK*5+3)}M${X(mw+1)} ${f(MY+1)}L${X(mw*.75)} ${f(MY+lipK*5+3)}" stroke="${hc}" stroke-width="2.4"/>`+grain(MY+6,C+6,14);
  if(fh==='soul')return `<path d="M98 ${f(MY+lipK*5+2)}L102 ${f(MY+lipK*5+2)}L100 ${f(MY+lipK*5+9)}Z" fill="${hc}"/>`;
  if(fh==='chinstrap')return grain(Yj-14,C+3,34)+`<path opacity=".7" d="M${X(-Wc)} 98C${X(-Wc)} 116 ${X(-Wj-2)} ${f(Yj-8)} ${X(-Wj)} ${Yj}C${X(-Wj+3)} ${f(Yj+10)} ${X(-Wch-5)} ${f(C-3)} ${X(-Wch)} ${f(C)}Q100 ${f(C+3)} ${X(Wch)} ${f(C)}C${X(Wch+5)} ${f(C-3)} ${X(Wj-3)} ${f(Yj+10)} ${X(Wj)} ${Yj}C${X(Wj+2)} ${f(Yj-8)} ${X(Wc)} 116 ${X(Wc)} 98" fill="none" stroke="${hc}" stroke-width="5"/>`;
  if(fh==='chops'){let o2='';for(let q=0;q<170;q++){const sd=q%2?1:-1,y=98+r()*(MY+4-98),x=100+sd*(Wc-2-r()*Math.min(12,(y-98)*.35+4));o2+=`<path d="M${f(x)} ${f(y)}q${f(-sd*.6)} 1.5 ${f(-sd*(.8+r()))} ${f(3+r()*2)}" fill="none" stroke="${r()<.3?hair[2]:r()<.6?hair[1]:hc}" stroke-width=".55"/>`;}return o2+mus(3,1);}
  if(fh==='chopsOld')return `<path d="M${X(-Wc+1)} 98L${X(-Wc+1)} 128Q${X(-Wc*.7)} 136 ${X(-mw-4)} ${f(MY+2)}Q${X(-Wc*.75)} 120 ${X(-Wc+7)} 100Z M${X(Wc-1)} 98L${X(Wc-1)} 128Q${X(Wc*.7)} 136 ${X(mw+4)} ${f(MY+2)}Q${X(Wc*.75)} 120 ${X(Wc-7)} 100Z" fill="${hc}"/>`+mus(3,1);
  const len=fh==='short'?3:fh==='full'?12:fh==='braided'?16:28;o+=full(len,fh==='short'?8:2)+mus(3,1)+grain(MY,C+len,fh==='long'?50:30);if(fh==='braided'){o+=braid(100,C+4,100,C+19,9)+`<rect x="95" y="${f(C+16)}" width="10" height="4.5" rx="1.5" fill="#a8803c"/>`+lock(100,C+19,100,C+32,9,2,hair[0]);}
  if(fh==='long')o+=lock(X(-8),C,X(-2),C+len+4,10,-3,mix(hair[0],hair[2],.2))+lock(X(6),C,X(3),C+len+2,10,3,hair[1]);
  return o;}
 function helmet(){const pal=['#5b6b4a','#a8996f','#6b7078','#34373c','#6f6a4c'],hc=pal[Math.floor(r()*pal.length)],hd=mix(hc,'#000000',.4),hl=mix(hc,'#ffffff',.35);
  let o=`<path d="M${X(-Wt-5)} 92C${X(-Wt-9)} 36 ${X(-Wt*.5)} 14 100 14C${X(Wt*.5)} 14 ${X(Wt+9)} 36 ${X(Wt+5)} 92C${X(Wt-2)} 84 ${X(Wt*.6)} 76 100 76C${X(-Wt*.6)} 76 ${X(-Wt+2)} 84 ${X(-Wt-5)} 92Z" fill="${hc}"/>`;
  o+=`<path d="M100 14C${X(Wt*.5)} 14 ${X(Wt+9)} 36 ${X(Wt+5)} 92C${X(Wt-2)} 84 ${X(Wt*.7)} 78 ${X(Wt*.4)} 77C${X(Wt*.5)} 50 ${X(Wt*.3)} 26 100 14Z" fill="${hd}" opacity=".55" filter="${U('b1')}"/>`;
  o+=`<path d="M${X(-Wt*.75)} 52C${X(-Wt*.6)} 32 ${X(-Wt*.3)} 22 ${X(-Wt*.05)} 19" fill="none" stroke="${hl}" stroke-width="5" stroke-linecap="round" opacity=".55" filter="${U('b0')}"/>`;
  if(r()<.6)o+=`<g fill="${hd}" opacity=".45"><path d="M${X(-Wt*.6)} 50c8 -6 18 -4 20 4c-8 6 -18 4 -20 -4Z"/><path d="M${X(Wt*.1)} 28c14 -2 26 6 26 16c-12 2 -24 -6 -26 -16Z"/><path d="M${X(Wt*.3)} 62c12 -4 20 2 22 10c-12 6 -20 0 -22 -10Z"/></g>`;
  o+=`<path d="M90 24L110 24L107 36L93 36Z" fill="#23262a"/><path d="M${X(-Wt-3)} 84L${X(-Wt+6)} 82L${X(-Wt+7)} 96L${X(-Wt-1)} 98ZM${X(Wt+3)} 84L${X(Wt-6)} 82L${X(Wt-7)} 96L${X(Wt+1)} 98Z" fill="#26292d"/>`;
  o+=`<path d="M${X(-Wt+3)} 98L${X(-Wc*.72)} 130C${X(-Wj*.6)} ${f(C-14)} ${X(-Wch-4)} ${f(C-2)} 100 ${f(C+2)}C${X(Wch+4)} ${f(C-2)} ${X(Wj*.6)} ${f(C-14)} ${X(Wc*.72)} 130L${X(Wt-3)} 98" fill="none" stroke="#1d1f22" stroke-width="3.6" stroke-linecap="round"/>`;
  return o;}
 /* a ruler wears no gold: road goggles pushed up on the forehead, on a worn leather strap */
 function crown(){const L='#4a3322',D='#24170e',M='#8b8f8c',ML='#d5d8d2';let o=`<path d="M${X(-Wt)} 47Q100 34 ${X(Wt)} 47L${X(Wt)} 60Q100 47 ${X(-Wt)} 60Z" fill="${L}"/><path d="M${X(-Wt)} 59Q100 46 ${X(Wt)} 59" fill="none" stroke="${D}" stroke-width="1.6"/><path d="M${X(-Wt)} 48.5Q100 35.5 ${X(Wt)} 48.5" fill="none" stroke="#8a6646" stroke-width="1" stroke-dasharray="3 2.4"/><path d="M92 48L108 48" stroke="${D}" stroke-width="5"/>`;
  for(const s of [-1,1]){const x=100+s*19;o+=`<ellipse cx="${x}" cy="49" rx="15.5" ry="12.5" fill="${D}"/><ellipse cx="${x}" cy="48.5" rx="14" ry="11" fill="${M}"/><ellipse cx="${x}" cy="48.5" rx="11" ry="8.4" fill="#2b1c10"/><ellipse cx="${x}" cy="48.5" rx="10.4" ry="7.8" fill="#b8651f"/><path d="M${x-9} 50Q${x-5} 41.5 ${x+5} 42" fill="none" stroke="#ffd9a0" stroke-width="2.4" stroke-linecap="round" opacity=".85"/><path d="M${x-13} 45Q${x-8} 38 ${x+3} 38" fill="none" stroke="${ML}" stroke-width="1.3" opacity=".8"/>`;}
  return o;}
}
