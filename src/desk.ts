// The front desk: things many parts of the game ask for again and again, looked up once and handed out ready. Nothing here
// is saved or decides anything; it only spares every country from walking through the whole store for one small answer.
type War=any;
const OPEN=new WeakMap<any[],{n:number;last:any;list:War[]}>(),NONE:War[]=[];
// The wars being fought now, out of every war there has ever been. The pile of finished wars is only read again when a war begins or ends.
export function openOf(wars:War[]|undefined):War[]{if(!wars||!wars.length)return NONE;const n=wars.length,last=wars[n-1],m=OPEN.get(wars);
 if(m&&m.n===n&&m.last===last){let ok=true;for(const x of m.list)if(!x.open){ok=false;break;}if(ok)return m.list;}
 const list=wars.filter(x=>x.open);OPEN.set(wars,{n,last,list});return list;}
// Everyone alive today, and who lives where, read from the register of all the people there have ever been once a day.
const LIVING=new WeakMap<any,{day:number;n:number;l:any[];at?:Map<number,any[]>}>();
export function livingNow(sim:any):any[]{let m=LIVING.get(sim);if(!m||m.day!==sim.day||m.n!==sim.people.length)LIVING.set(sim,m={day:sim.day,n:sim.people.length,l:sim.people.filter((q:any)=>q.d===null&&!q.x)});return m.l;}
export function livingIn(sim:any,i:number):any[]{livingNow(sim);const m=LIVING.get(sim)!;if(!m.at){m.at=new Map();for(const q of m.l){const l=m.at.get(q.p);if(l)l.push(q);else m.at.set(q.p,[q]);}}return m.at.get(i)||[];}
// Words on the screen never carry a long tail of decimals: -21.84337787415485 is read as -22. Short ones (2.5, 0.25) stay.
export const wholeNumbers=(t:string)=>t.replace(/(?<![\w.])-?\d+\.\d{3,}(?:e-?\d+)?(?![\w.]*\d)/g,m=>String(Math.round(Number(m))));
