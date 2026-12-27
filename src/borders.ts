export type BorderKind='country'|'l8'|'l7'|'l6'|'l5'|'l4'|'state'|'major'|'internal'|'province';
// From the finest line to the boldest, with the name each has in the key. Ten in all.
export const LADDER:[BorderKind,string][]=[['province','District'],['internal','Region'],['major','Province'],['state','State'],['l4','Territory'],['l5','Dominion'],['l6','Viceroyalty'],['l7','Federation'],['l8','Commonwealth'],['country','Country']];
export const isHigh=(k:BorderKind)=>/^l\d$/.test(k);
// The five levels above a state: longer and longer dashes, each with its own rhythm of dots.
const HIGH:Record<string,[number,number[]]>={l4:[1.12,[13,5,.1,5]],l5:[1.22,[13,5,.1,5,.1,5]],l6:[1.32,[20,5,5,5]],l7:[1.42,[28,5,.1,5,.1,5,.1,5]],l8:[1.52,[36,5]]};
export function styleFor(kind:BorderKind,own:any){if(!isHigh(kind))return own[kind]||borderStyles[kind];const base=own.state||borderStyles.state,[f,dash]=HIGH[kind];return {width:base.width*f,dash,color:base.color};}
// CSS-pixel sizes, independent of camera zoom. Round line caps turn short
// dashes into dots; major divisions have paired dots, counties single dots.
export const borderStyles:Record<string,{width:number;dash:number[];color:string}>={
 country:{width:2.4,dash:[],color:'#080b0d'},
 state:{width:2.3,dash:[15,6],color:'#0c0f10'},
 major:{width:2,dash:[8,5.5,.1,5.5],color:'#101416'},
 internal:{width:1.6,dash:[7,4],color:'rgba(240,232,210,.8)'},
 province:{width:1.2,dash:[4,3.5],color:'rgba(240,232,210,.7)'}
};
// Reassemble unordered shared-edge segments without redrawing a segment or
// resetting the dotted-line phase at every raster cell. Footprints stay exact.
export function stitchSegments(segments:number[][]):number[][][]{
 const adjacency=new Map<string,number[]>(),used=new Set<number>(),lines:number[][][]=[];
 const key=(x:number,y:number)=>`${x},${y}`;
 segments.forEach(([x,y,a,b],i)=>{for(const k of [key(x,y),key(a,b)]){if(!adjacency.has(k))adjacency.set(k,[]);adjacency.get(k)!.push(i);}});
 function walk(start:string,edge:number){const points=[start.split(',').map(Number)];let at=start,i=edge;
  while(!used.has(i)){used.add(i);const [x,y,a,b]=segments[i],first=key(x,y),next=at===first?key(a,b):first;points.push(next.split(',').map(Number));at=next;const candidates=adjacency.get(at)!.filter(j=>!used.has(j));if(!candidates.length)break;i=candidates[0];}
  // Remove only collinear vertices, preserving the exact shared-edge shape.
  const simple:number[][]=[];for(const p of points){while(simple.length>1){const a=simple.at(-2)!,b=simple.at(-1)!;if((b[0]-a[0])*(p[1]-b[1])!==(b[1]-a[1])*(p[0]-b[0]))break;simple.pop();}simple.push(p);}lines.push(simple);
 }
 for(const [vertex,edges]of adjacency)if(edges.length!==2)for(const i of edges)if(!used.has(i))walk(vertex,i);
 segments.forEach(([x,y],i)=>{if(!used.has(i))walk(key(x,y),i);});return lines;
}

// Corner-cutting (Chaikin) turns raster staircases into smooth curves for drawing only.
// Endpoints stay fixed so lines still meet at three-way junctions; stored geometry is untouched.
export function smoothLine(points:number[][],rounds=2):number[][]{
 if(points.length<3)return points;
 const closed=points[0][0]===points.at(-1)![0]&&points[0][1]===points.at(-1)![1];let p=points;
 for(let r=0;r<rounds;r++){const out:number[][]=closed?[]:[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];out.push([.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]],[.25*a[0]+.75*b[0],.25*a[1]+.75*b[1]]);}out.push(closed?out[0]:p.at(-1)!);p=out;}
 return p;
}

// Douglas-Peucker: drops wiggles smaller than `tol` (in the same units as the points). Used for level of detail,
// so zoomed-out maps show broad shapes and zooming in reveals every curve. Endpoints are always kept.
export function simplifyLine(points:number[][],tol:number):number[][]{
 if(points.length<3||tol<=0)return points;
 // a closed loop has no direction to measure from, so it is cut at the point furthest from its start
 if(points.length>4&&points[0][0]===points.at(-1)![0]&&points[0][1]===points.at(-1)![1]){let k=1,best=0;points.forEach((q,i)=>{const d=(q[0]-points[0][0])**2+(q[1]-points[0][1])**2;if(d>best){best=d;k=i;}});return [...simplifyLine(points.slice(0,k+1),tol),...simplifyLine(points.slice(k),tol).slice(1)];}
 const keep=new Uint8Array(points.length);keep[0]=keep[points.length-1]=1;const stack=[[0,points.length-1]];
 while(stack.length){const [a,b]=stack.pop()!;let far=-1,best=tol;const [ax,ay]=points[a],[bx,by]=points[b],dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)||1e-9;
  for(let i=a+1;i<b;i++){const d=Math.abs((points[i][0]-ax)*dy-(points[i][1]-ay)*dx)/len;if(d>best){best=d;far=i;}}
  if(far>=0){keep[far]=1;stack.push([a,far],[far,b]);}}
 return points.filter((_,i)=>keep[i]);}

// Relaxation: pulls each interior vertex toward its neighbours, removing raster zig-zags while keeping endpoints
// (three-way junctions) fixed. Drawing only; stored province geometry is untouched.
export function relaxLine(points:number[][],passes=3):number[][]{
 if(points.length<3)return points;const closed=points[0][0]===points.at(-1)![0]&&points[0][1]===points.at(-1)![1];let p=points.map(v=>[...v]);
 for(let k=0;k<passes;k++){const q=p.map(v=>[...v]);for(let i=1;i<p.length-1;i++){q[i][0]=(p[i-1][0]+2*p[i][0]+p[i+1][0])/4;q[i][1]=(p[i-1][1]+2*p[i][1]+p[i+1][1])/4;}
  if(closed&&p.length>3){const a=p.length-2;q[0][0]=q[p.length-1][0]=(p[a][0]+2*p[0][0]+p[1][0])/4;q[0][1]=q[p.length-1][1]=(p[a][1]+2*p[0][1]+p[1][1])/4;}p=q;}
 return p;}

// ---- one set of lines for everything --------------------------------------------------------------------------------
// Every stretch between two meeting points of districts (or a district and the sea) is smoothed once and shared by all
// borders, the gold rim of the player's land and the glow round a chosen district, so they can never disagree.
// `shore` gives the height above water at a spot; stretches along water are laid onto the shoreline that is painted.
export type Arc={a:number;b:number;from:string;to:string;points:number[][]};
export function sharedArcs(zones:ArrayLike<number>,W:number,H:number,shore:(x:number,y:number)=>number,slope=shore):Arc[]{
 const Z=(x:number,y:number)=>x<0||y<0||x>=W||y>=H?-1:Math.max(-1,zones[y*W+x]),sides=new Map<string,{a:number;b:number;seg:number[][]}>(),deg=new Map<string,Set<string>>(),count=new Map<string,number>();
 const add=(p:number,q:number,s:number[])=>{if(p===q)return;const a=Math.min(p,q),b=Math.max(p,q),k=a+':'+b;let e=sides.get(k);if(!e)sides.set(k,e={a,b,seg:[]});e.seg.push(s);for(const v of [s[0]+','+s[1],s[2]+','+s[3]]){let d=deg.get(v);if(!d)deg.set(v,d=new Set());d.add(k);count.set(v,(count.get(v)||0)+1);}};
 for(let y=0;y<=H;y++)for(let x=0;x<=W;x++){const z=Z(x,y);if(y<H)add(z,Z(x-1,y),[x-.5,y-.5,x-.5,y+.5]);if(x<W)add(z,Z(x,y-1),[x-.5,y-.5,x+.5,y-.5]);}
 const arcs:Arc[]=[];for(const {a,b,seg} of sides.values())for(const line of stitchAll(seg,v=>deg.get(v)!.size>1||count.get(v)!>2))arcs.push({a,b,from:line[0].join(),to:line.at(-1)!.join(),points:line});
 // walk straight downhill to the edge of the painted land (or back up to it, from a spot already in the water)
 const land=(x:number,y:number)=>{let gx=slope(x+.6,y)-slope(x-.6,y),gy=slope(x,y+.6)-slope(x,y-.6);const g=Math.hypot(gx,gy);if(g<1e-6)return [x,y];gx/=g;gy/=g;const dry=shore(x,y)>0,s=dry?-1:1;for(let d=.08;d<=2.6;d+=.08){const px=x+gx*d*s,py=y+gy*d*s;if(shore(px,py)>0!==dry)return [px,py];}return [x,y];};
 // a meeting point sits in the middle of the lines that run into it, not on a corner of the grid
 const pull=new Map<string,number[]>(),wet=new Set<string>();for(const r of arcs){if(r.a<0){wet.add(r.from);wet.add(r.to);}if(r.from===r.to)continue;const k=Math.min(3,r.points.length>>1);for(const [v,p] of [[r.from,r.points[k]],[r.to,r.points[r.points.length-1-k]]] as [string,number[]][]){const t=pull.get(v)||[0,0,0];t[0]+=p[0];t[1]+=p[1];t[2]++;pull.set(v,t);}}
 const spot=new Map<string,number[]>();for(const [v,[x,y,n]] of pull){const [ox,oy]=v.split(',').map(Number);let p=n>2?[ox*.35+x/n*.65,oy*.35+y/n*.65]:[ox,oy];if(wet.has(v))p=land(p[0],p[1]);spot.set(v,p);}
 for(const r of arcs){const L=r.points;if(r.from!==r.to){L[0]=spot.get(r.from)!;L[L.length-1]=spot.get(r.to)!;}let p=smoothLine(relaxLine(L,9),2);
  if(r.a<0){const closed=r.from===r.to;p=p.map((q,i)=>!closed&&(i===0||i===p.length-1)?q:land(q[0],q[1]));if(closed)p[p.length-1]=[...p[0]];p=relaxLine(p,4);}
  r.points=p;}
 return arcs;}
// Unit steps joined into lines that stop at every meeting point.
function stitchAll(segments:number[][],stop:(v:string)=>boolean):number[][][]{const at=new Map<string,number[]>(),used=new Uint8Array(segments.length),out:number[][][]=[];const ends=segments.map(s=>[s[0]+','+s[1],s[2]+','+s[3]]);ends.forEach((e,i)=>e.forEach(v=>{const l=at.get(v);if(l)l.push(i);else at.set(v,[i]);}));
 const walk=(v:string,i:number)=>{const line=[v.split(',').map(Number)];for(;;){used[i]=1;v=ends[i][0]===v?ends[i][1]:ends[i][0];line.push(v.split(',').map(Number));if(stop(v))break;const n=at.get(v)!.find(j=>!used[j]);if(n===undefined)break;i=n;}out.push(line);};
 for(const [v,l] of at)if(stop(v))for(const i of l)if(!used[i])walk(v,i);segments.forEach((_,i)=>{if(!used[i])walk(ends[i][0],i);});return out;}
// Closed loops round the districts for which `inside` is true, made of the shared lines.
export function loopsAround(arcs:Arc[],inside:(z:number)=>boolean):number[][][]{const use=arcs.filter(r=>(r.a>=0&&inside(r.a))!==(r.b>=0&&inside(r.b))),at=new Map<string,number[]>(),done=new Set<number>(),out:number[][][]=[];use.forEach((r,i)=>{for(const v of [r.from,r.to]){const l=at.get(v);if(l)l.push(i);else at.set(v,[i]);}});
 use.forEach((r,i)=>{if(done.has(i))return;done.add(i);const loop=[...r.points],start=r.from;let v=r.to;while(v!==start){const n=at.get(v)!.find(j=>!done.has(j));if(n===undefined)break;done.add(n);const s=use[n],on=s.from===v;loop.push(...(on?s.points:[...s.points].reverse()).slice(1));v=on?s.to:s.from;}out.push(loop);});return out;}
