// Citizenship belongs to people, not only to places. A district's share of citizens starts from its standing (a conquered district
// holds subjects, any other holds citizens), and people who move inside a realm keep what they were: citizens moved into a district
// of subjects stay citizens, and subjects moved into a citizens' town stay subjects. Granting citizenship to a district, or taking it
// away, applies to everyone living there at that moment. Moving into another realm, people take its standing.
import {sovereign} from './game.js';
import {moveHooks} from './sim.js';
const isSubject=(w    ,g    ,i       )=>{const x=g.subject?.[i];return !!(x&&x.of===sovereign(w,i));};
export function citShare(w    ,g    ,i       ){const o=g.citMix?.[i];if(o&&o.of===sovereign(w,i))return o.v;return isSubject(w,g,i)?0:1;}
export function carryStanding(w    ,g    ,i       ,j       ,n       ){if(!g||!(n>0)||i===j)return;const rt=sovereign(w,j);if(sovereign(w,i)!==rt)return;
 const P=w.provinces,a=citShare(w,g,i),b=citShare(w,g,j);if(Math.abs(a-b)<1e-6)return;const v=(b*P[j].population+a*n)/(P[j].population+n),base=isSubject(w,g,j)?0:1;
 if(Math.abs(v-base)<.002){if(g.citMix)delete g.citMix[j];return;}(g.citMix??={})[j]={of:rt,v};}
export function resetStanding(g    ,i       ){if(g.citMix)delete g.citMix[i];}
moveHooks.standing=carryStanding;
