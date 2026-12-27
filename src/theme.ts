// The look of the panels: a scorched, scratched steel plate with rust creeping in. Drawn here from noise and strokes at
// start-up, so there is no picture file to load.
import {rng} from './core.ts';
export function plateTexture(size=512){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d')!,im=g.createImageData(size,size),D=im.data,r=rng('plate');
 // tileable value noise
 const grid=(n:number)=>{const v=Array.from({length:n*n},()=>r());return (x:number,y:number)=>{const fx=x/size*n,fy=y/size*n,x0=Math.floor(fx),y0=Math.floor(fy),u=fx-x0,t=fy-y0,s=u*u*(3-2*u),k=t*t*(3-2*t),q=(a:number,b:number)=>v[(b%n)*n+a%n];return (q(x0,y0)*(1-s)+q(x0+1,y0)*s)*(1-k)+(q(x0,y0+1)*(1-s)+q(x0+1,y0+1)*s)*k;};};
 const big=grid(4),mid=grid(11),fine=grid(43),grit=grid(170),streak=grid(23);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,n=big(x,y)*.45+mid(x,y)*.33+fine(x,y)*.22,brushed=(grit((x*.12)%size,y)-.5)*7,rust=Math.max(0,(big(y,x)*.5+mid(x+99,y+31)*.3+fine(x,y)*.2)-.56)*3.4*(.55+streak(x,y*.25)*.8),base=30+n*17+brushed+(grit(x,y)-.5)*7,t=Math.min(.5,rust);
  D[i]=base*1.05*(1-t)+116*t;D[i+1]=base*.98*(1-t)+58*t;D[i+2]=base*.9*(1-t)+30*t;D[i+3]=255;}
 g.putImageData(im,0,0);
 // scratches, pits and old stains
 g.lineCap='round';for(let k=0;k<70;k++){const x=r()*size,y=r()*size,a=-.5+r()*.35+(r()<.2?1.4:0),l=12+r()*r()*150;g.strokeStyle=r()<.65?`rgba(214,198,172,${.03+r()*.07})`:`rgba(0,0,0,${.12+r()*.2})`;g.lineWidth=.5+r()*.9;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}
 for(let k=0;k<150;k++){const x=r()*size,y=r()*size,s=.5+r()*r()*2.6;g.fillStyle=r()<.5?`rgba(0,0,0,${.2+r()*.25})`:`rgba(150,78,40,${.12+r()*.22})`;g.beginPath();g.arc(x,y,s,0,7);g.fill();}
 return c.toDataURL('image/png');}
export function applyTheme(){document.documentElement.style.setProperty('--plate',`url(${plateTexture()})`);}
