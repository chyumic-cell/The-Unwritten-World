// What a person is made of, worked out through their parents: culture and ethnicity are half the father's and half the mother's,
// back through the family tree. Someone whose parents are unknown takes their culture from the two lines they carry (q.c) and their
// ethnicity from the people of the place they were born. Language is the main tongue of their birthplace, plus the one spoken where they live.
const top=(v:number[]|null|undefined)=>v?v.indexOf(Math.max(...v)):-1;
/* people born before births were recorded: their mother's home is the best guess */
export const birthplace=(q:any,sim?:any)=>q.bp??(sim&&q.mo>=0?sim.people[q.mo-1]?.p:undefined)??q.p;
const shares=(w:any,i:number,d:number)=>w.provinces[i]?.populationShares?.[d]||w.provinces[i]?.shares?.[d]||null;
function founder(w:any,q:any,d:number){const m=new Map<number,number>();if(d===0){m.set(q.c[0],(m.get(q.c[0])||0)+.5);m.set(q.c[1],(m.get(q.c[1])||0)+.5);return m;}
 const k=top(shares(w,birthplace(q,SIM),d));if(k>=0)m.set(k,1);return m;}
let SIM:any=null;
export function lineage(s:any,q:any,d:0|2,memo=new Map<number,Map<number,number>>(),depth=0):Map<number,number>{const sim=s.sim,w=s.world;SIM=sim;const hit=memo.get(q.id);if(hit)return hit;
 const fa=q.fa>=0?sim.people[q.fa-1]:null,mo=q.mo>=0?sim.people[q.mo-1]:null;let out:Map<number,number>;
 if((!fa&&!mo)||depth>12)out=founder(w,q,d);
 else{out=new Map();const half=(p:any)=>{const L=p?lineage(s,p,d,memo,depth+1):founder(w,q,d);for(const [k,v] of L)out.set(k,(out.get(k)||0)+v/2);};half(fa);half(mo);}
 memo.set(q.id,out);return out;}
export function tongues(s:any,q:any){const w=s.world,born=top(shares(w,birthplace(q,s.sim),1)),here=top(shares(w,q.p,1));return {native:born,also:here>=0&&here!==born?here:-1};}
