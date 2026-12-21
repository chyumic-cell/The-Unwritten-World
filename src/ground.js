import {W,H} from './core.js';
// The ground as it is drawn. The real heights are untouched; for the eye, land slopes down to a beach and the sea floor
// falls away from it, measured from a shoreline smoothed so that no steps of the map grid show.
const groundCache=new WeakMap                     ();
export function ground(w    )             {let g=groundCache.get(w.height);if(g&&g.length===W*H)return g;const hh=w.height                ,n=W*H,D=new Float32Array(n).fill(99);
 const relax=(i       ,j       ,c       )=>{const v=(hh[i]>0)!==(hh[j]>0)?c*.5:D[j]+c;if(v<D[i])D[i]=v;};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(x)relax(i,i-1,1);if(y){relax(i,i-W,1);if(x)relax(i,i-W-1,1.41);if(x<W-1)relax(i,i-W+1,1.41);}}
 for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x;if(x<W-1)relax(i,i+1,1);if(y<H-1){relax(i,i+W,1);if(x)relax(i,i+W-1,1.41);if(x<W-1)relax(i,i+W+1,1.41);}}
 let s=new Float32Array(n);for(let i=0;i<n;i++)s[i]=hh[i]>0?D[i]:-D[i];
 for(let k=0;k<3;k++){const o=s.slice();for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;o[i]=(s[i]*4+(s[i-1]+s[i+1]+s[i-W]+s[i+W])*2+s[i-W-1]+s[i-W+1]+s[i+W-1]+s[i+W+1])/16;}s=o;}
 g=new Float32Array(n);for(let i=0;i<n;i++){const d=Math.abs(s[i]),u=Math.min(1,d/10),k=u*u*(3-2*u);g[i]=s[i]*(s[i]>0?.006:.008)+((hh[i]>0)===(s[i]>0)?hh[i]*k:0);}
 groundCache.set(w.height,g);return g;}
