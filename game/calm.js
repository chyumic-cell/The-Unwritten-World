// Stability moves slowly. Something that happens is felt a little at once, and the rest works its way through the town over
// the next months, so there is time to see it coming and do something about it. What is still on its way can be read.
const clamp=(v       ,a       ,b       )=>Math.min(b,Math.max(a,v));
export const DRIFT=.08;
/** A blow or a blessing of d points. */
export function shift(g    ,i       ,d       ){if(!Number.isFinite(d)||!d)return;if(Math.abs(d)<1){g.stab[i]=clamp(g.stab[i]+d,0,100);return;}const now=Math.sign(d)*Math.max(1,Math.abs(d)*.25);g.stab[i]=clamp(g.stab[i]+now,0,100);const D=(g.calmDue??={});D[i]=clamp((D[i]||0)+d-now,-60,60);if(Math.abs(D[i])<.05)delete D[i];}
export const dueCalm=(g    ,i       )       =>g.calmDue?.[i]||0;
/** Where the town is heading once everything that has happened is felt. */
export const heading=(g    ,i       )=>clamp(g.stab[i]+dueCalm(g,i),0,100);
/** Each month a sixth of what is on its way arrives, at least a point. */
export function arriveCalm(g    ,i       ){const d=dueCalm(g,i);if(!d)return;const m=Math.sign(d)*Math.min(Math.abs(d),Math.max(1,Math.abs(d)/6));g.stab[i]=clamp(g.stab[i]+m,0,100);g.calmDue[i]=d-m;if(Math.abs(g.calmDue[i])<.05)delete g.calmDue[i];}
/** What order is worth: people who feel safe work, trade and pay; in a town in turmoil nearly half of it is lost. */
export const orderK=(v       )=>v>=55?1+(v-55)/45*.12:1-Math.pow((55-v)/55,1.2)*.5;
export const orderPct=(v       )=>Math.round((orderK(v)-1)*100);
/** A new beginning: the town is at v, and nothing older is still on its way. */
export function setCalm(g    ,i       ,v       ){g.stab[i]=v;if(g.calmDue)delete g.calmDue[i];}
