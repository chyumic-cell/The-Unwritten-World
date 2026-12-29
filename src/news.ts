// What the History window shows. Everything that happens is recorded; most readers want what changed the world, or what
// happened at home. Births, small moves and everyday trade stay one choice away.
export type Scope='big'|'mine'|'place'|'all';
export const SCOPES:[Scope,string][]=[['big','Important'],['mine','My country'],['place','Selected place'],['all','Everything']];
const BIG=new Set(['war','peace','siege','union','secession','revolt','coup','dominion','treaty','pact','sanction','capital','gameover','epidemic','famine','colony','claim','succession','razed','faction','arrest']);
const SMALL=new Set(['birth','migration','army']);
/** Did it change the world? */
export const isBig=(e:{kind:string;text:string})=>BIG.has(e.kind)||/\bLeague\b|condemned/.test(e.text);
/** The newest first, at most so many. */
export function newsList(events:any[],scope:Scope,mine:Set<number>,place:number,seen:(e:any)=>boolean,most=70):any[]{const out:any[]=[];
 for(let k=events.length-1;k>=0&&out.length<most;k--){const e=events[k],home=mine.has(e.province);if(scope==='big'?!(isBig(e)||home&&!SMALL.has(e.kind)):scope==='mine'?!home:scope==='place'?e.province!==place:false)continue;if(seen(e))out.push(e);}return out;}
