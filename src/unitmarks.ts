// Armies on the flat maps, drawn as military unit symbols: a frame with a sign inside that says how the host fights
// (an X for foot soldiers, an oval for tracks, a slash for riders, a dot for guns...), a size mark above it (I, II,
// III, X, XX as the host grows) and the true number below. Each map draws the same symbol its own way: inked on
// parchment for the medieval map, crisp for the modern one, and a plain numbered counter for the digital one.
export type Sign='inf'|'militia'|'dug'|'recon'|'light'|'motrecon'|'armcav'|'armour'|'motinf'|'mtn'|'ski'|'marine'|'eng'|'arty'|'scorch';
// One sign per way of war, in the order of WAYS.
export const SIGNS:Sign[]=['recon','inf','armcav','dug','recon','inf','militia','motrecon','eng','mtn','marine','inf','inf','scorch','motinf','light','ski','armour','inf','arty'];
export const SIGN_WORDS:Record<Sign,string>={inf:'foot soldiers',militia:'levied foot',dug:'dug-in foot',recon:'riders',light:'light skirmishers',motrecon:'fast riders on wheels',armcav:'armoured riders',armour:'armour',motinf:'foot on trucks',mtn:'mountain foot',ski:'snow foot',marine:'sea raiders',eng:'engineers',arty:'guns'};
export const echelon=(n:number)=>n<600?'•••':n<2500?'I':n<8000?'II':n<25000?'III':n<70000?'X':'XX';

type Opt={style:string;color:string;count:number;moving:boolean;dir:number;t:number;afloat:boolean;selected:boolean};
const rgb=(h:string)=>{const m=/^#?([0-9a-f]{6})$/i.exec(h);if(!m)return [200,200,200];const v=parseInt(m[1],16);return [v>>16&255,v>>8&255,v&255];};

// The sign inside a frame a wide and b high, centred on 0,0.
function sign(c:CanvasRenderingContext2D,s:Sign,a:number,b:number){const X=()=>{c.moveTo(-a,-b);c.lineTo(a,b);c.moveTo(a,-b);c.lineTo(-a,b);};c.beginPath();
 switch(s){
  case 'inf':case 'scorch':X();break;
  case 'militia':X();c.moveTo(-a*.35,-b*.55);c.lineTo(a*.35,-b*.55);break;
  case 'dug':X();c.moveTo(-a,b*.7);c.lineTo(a,b*.7);break;
  case 'recon':c.moveTo(-a,b);c.lineTo(a,-b);break;
  case 'light':c.moveTo(-a,b);c.lineTo(a,-b);c.moveTo(-a*.2,-b*.2);c.lineTo(a*.2,b*.2);break;
  case 'motrecon':c.moveTo(-a,b);c.lineTo(a,-b);c.moveTo(0,-b);c.lineTo(0,b);break;
  case 'armcav':c.ellipse(0,0,a*.62,b*.42,0,0,7);c.moveTo(-a,b);c.lineTo(a,-b);break;
  case 'armour':c.ellipse(0,0,a*.62,b*.42,0,0,7);break;
  case 'motinf':X();c.moveTo(0,-b);c.lineTo(0,b);break;
  case 'mtn':X();break;
  case 'ski':X();break;
  case 'marine':X();break;
  case 'eng':c.moveTo(-a*.6,b*.45);c.lineTo(-a*.6,-b*.4);c.lineTo(a*.6,-b*.4);c.lineTo(a*.6,b*.45);c.moveTo(0,-b*.4);c.lineTo(0,b*.45);break;
  case 'arty':break;}
 c.stroke();
 if(s==='arty'){c.beginPath();c.arc(0,0,Math.min(a,b)*.3,0,7);c.fill();}
 if(s==='mtn'){c.beginPath();c.moveTo(-a*.32,b);c.lineTo(0,b*.45);c.lineTo(a*.32,b);c.closePath();c.fill();}
 if(s==='ski'){c.beginPath();c.moveTo(-a*.7,b*.8);c.quadraticCurveTo(0,b*1.02,a*.8,b*.62);c.stroke();}
 if(s==='marine'){c.beginPath();c.moveTo(-a*.55,b*.45);c.lineTo(a*.55,b*.45);c.lineTo(a*.35,b*.85);c.lineTo(-a*.35,b*.85);c.closePath();c.fill();}
 if(s==='scorch'){c.beginPath();c.moveTo(0,-b*.75);c.quadraticCurveTo(a*.3,-b*.2,0,b*.05);c.quadraticCurveTo(-a*.3,-b*.2,0,-b*.75);c.fill();}}

// Draws one host's symbol; returns how far it reaches to each side, for tapping.
export function drawUnitMark(c:CanvasRenderingContext2D,x:number,y:number,size:number,way:number,o:Opt){
 const s=SIGNS[way]??'inf',a=size*.62,b=size*.42,[r,gn,bl]=rgb(o.color),label=o.count.toLocaleString(),ech=echelon(o.count),lw=Math.max(1.2,size*.075);
 c.save();c.translate(x,y-size*.55);c.lineJoin='round';c.lineCap='round';
 const wave=()=>{c.beginPath();for(let i=-1;i<=1;i+=.25){const wx=i*a*1.3,wy=b+size*.28+Math.sin(i*9+o.t*3)*size*.05;i===-1?c.moveTo(wx,wy):c.lineTo(wx,wy);}c.stroke();};
 const arrow=()=>{if(!o.moving)return;const d=o.dir>=0?1:-1;c.beginPath();c.moveTo(d*(a+size*.18),-b*.45);c.lineTo(d*(a+size*.45),0);c.lineTo(d*(a+size*.18),b*.45);c.stroke();};
 /* The digital map: a solid counter in its side's colour with the number of soldiers in it, and nothing to decode. */
 if(o.style==='digital'){const f=Math.max(11,Math.round(size*.56)),short=o.count>=10000?Math.round(o.count/1000)+'k':label;c.font=`800 ${f}px 'Segoe UI',Roboto,Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';const w=Math.max(f*2,c.measureText(short).width+f*.9)/2,h=f*.78;
  if(o.selected){c.strokeStyle='#fff';c.lineWidth=2;c.setLineDash([5,4]);c.lineDashOffset=-o.t*14;c.strokeRect(-w-6,-h-6,w*2+12,h*2+12);c.setLineDash([]);}
  c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=5;c.shadowOffsetY=2;c.fillStyle=o.color;c.beginPath();c.moveTo(-w,-h);c.lineTo(w,-h);c.lineTo(w,h);c.lineTo(f*.32,h);c.lineTo(0,h+f*.42);c.lineTo(-f*.32,h);c.lineTo(-w,h);c.closePath();c.fill();c.shadowBlur=0;c.shadowOffsetY=0;c.strokeStyle='#fff';c.lineWidth=1.8;c.stroke();
  c.fillStyle='#fff';c.fillText(short,0,f*.04);
  if(o.moving){const d=o.dir>=0?1:-1,x0=d*(w+4+((o.t*1.4)%1)*3);c.fillStyle='#fff';c.strokeStyle='#070c13';c.lineWidth=1.4;c.beginPath();c.moveTo(x0,-f*.45);c.lineTo(x0+d*f*.62,0);c.lineTo(x0,f*.45);c.closePath();c.stroke();c.fill();}
  if(o.afloat){c.strokeStyle='#cfe8f7';c.lineWidth=2;wave();}
  c.restore();return w+size*.2;}
 /* The medieval map: a painted wooden piece, a toy soldier with rifle and radio, in its side's colour on a round base. */
 if(o.style==='medieval'){const h=size*1.25,ink='#2a1a0e',lit=`rgb(${Math.min(255,r+70)},${Math.min(255,gn+70)},${Math.min(255,bl+70)})`;c.translate(0,size*.55);c.lineWidth=lw;c.strokeStyle=ink;
  if(o.selected){c.strokeStyle='#fff6d0';c.lineWidth=lw*2.4;c.beginPath();c.ellipse(0,0,size*.7,size*.26,0,0,7);c.stroke();c.strokeStyle=ink;c.lineWidth=lw;}
  c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.ellipse(size*.08,size*.04,size*.6,size*.2,0,0,7);c.fill();
  const g=c.createLinearGradient(-size*.5,0,size*.5,0);g.addColorStop(0,lit);g.addColorStop(.45,o.color);g.addColorStop(1,`rgb(${r*.55|0},${gn*.55|0},${bl*.55|0})`);c.fillStyle=g;
  c.beginPath();c.ellipse(0,0,size*.5,size*.17,0,0,7);c.fill();c.stroke(); /* base */
  c.beginPath();c.moveTo(-size*.42,-size*.04);c.lineTo(-size*.22,-h*.42);c.lineTo(-size*.3,-h*.5);c.lineTo(-size*.14,-h*.62);c.lineTo(size*.14,-h*.62);c.lineTo(size*.3,-h*.5);c.lineTo(size*.22,-h*.42);c.lineTo(size*.42,-size*.04);c.closePath();c.fill();c.stroke(); /* body and shoulders */
  c.beginPath();c.arc(0,-h*.75,size*.17,0,7);c.fill();c.stroke(); /* head */
  c.beginPath();c.moveTo(-size*.22,-h*.78);c.bezierCurveTo(-size*.22,-h*.98,size*.22,-h*.98,size*.22,-h*.78);c.closePath();c.fill();c.stroke(); /* helmet */
  const d=o.dir>=0?1:-1;c.beginPath();c.moveTo(d*size*.34,-size*.02);c.lineTo(d*size*.34,-h*1.08);c.stroke(); /* the whip of a radio, with the flag on it */
  c.save();c.strokeStyle='#1b1d20';c.lineCap='butt';c.lineWidth=lw*1.9;c.beginPath();c.moveTo(-d*size*.3,-h*.24);c.lineTo(d*size*.26,-h*.56);c.stroke();c.lineWidth=lw*1.2;c.beginPath();c.moveTo(d*size*.2,-h*.53);c.lineTo(d*size*.44,-h*.66);c.moveTo(0,-h*.4);c.lineTo(d*size*.06,-h*.28);c.stroke();c.restore(); /* a rifle across the chest */
  c.fillStyle=o.color;c.beginPath();c.moveTo(d*size*.34,-h*1.08);c.lineTo(d*size*.78,-h*.98);c.lineTo(d*size*.34,-h*.86);c.closePath();c.fill();c.stroke(); /* pennant */
  if(o.afloat){c.strokeStyle='#2d5a7a';c.beginPath();for(let i=-1;i<=1;i+=.25){const wx=i*size*.7,wy=size*.12+Math.sin(i*9+o.t*3)*size*.05;i===-1?c.moveTo(wx,wy):c.lineTo(wx,wy);}c.stroke();}
  c.font=`700 ${Math.round(size*.42)}px 'Palatino Linotype',Georgia,serif`;c.textAlign='center';c.textBaseline='middle';const tw=c.measureText(label).width+8,ty=size*.24;c.fillStyle='rgba(240,226,193,.94)';c.strokeStyle=ink;c.lineWidth=1;c.beginPath();c.rect(-tw/2,ty,tw,size*.5);c.fill();c.stroke();c.fillStyle=ink;c.fillText(label,0,ty+size*.26);
  c.restore();return Math.max(size*.6,tw/2)+size*.2;}
 const med=false,ink='#16222c';
 if(med){c.strokeStyle=ink;c.lineWidth=lw*.8;c.beginPath();c.moveTo(-a,b);c.lineTo(-a,-b-size*.75);c.stroke();c.fillStyle=o.color;c.beginPath();c.moveTo(-a,-b-size*.75);c.lineTo(-a+size*.55,-b-size*.6);c.lineTo(-a,-b-size*.45);c.closePath();c.fill();c.stroke();} // a pennant on a staff
 if(o.selected){c.strokeStyle=med?'#b8452f':'#ffffff';c.lineWidth=lw*2.6;c.strokeRect(-a-lw*1.5,-b-lw*1.5,(a+lw*1.5)*2,(b+lw*1.5)*2);}
 c.fillStyle=med?`rgb(${Math.round(232*.6+r*.4)},${Math.round(214*.6+gn*.4)},${Math.round(170*.6+bl*.4)})`:`rgb(${Math.round(255*.2+r*.8)},${Math.round(255*.2+gn*.8)},${Math.round(255*.2+bl*.8)})`;
 c.strokeStyle=ink;c.lineWidth=lw;c.beginPath();c.rect(-a,-b,a*2,b*2);c.fill();c.stroke();
 c.fillStyle=ink;sign(c,s,a,b);arrow();if(o.afloat){c.strokeStyle=med?'#2d5a7a':'#1a6fb0';wave();}
 c.font=med?`700 ${Math.round(size*.42)}px 'Palatino Linotype',Georgia,serif`:`700 ${Math.round(size*.4)}px 'Segoe UI',Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink;
 c.fillText(ech,0,-b-size*.3);
 const tw=c.measureText(label).width+8,ty=b+size*.22+(o.afloat?size*.2:0);c.fillStyle=med?'rgba(240,226,193,.92)':'rgba(255,255,255,.94)';c.strokeStyle=med?ink:'rgba(22,34,44,.6)';c.lineWidth=1;c.beginPath();c.rect(-tw/2,ty,tw,size*.5);c.fill();c.stroke();c.fillStyle=ink;c.fillText(label,0,ty+size*.26);
 c.restore();return Math.max(a,tw/2)+size*.2;}
