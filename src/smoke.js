import {encode,decode} from './persistence.js';
import {dims,hash} from './core.js';
import {validate} from './politics.js';
export async function browserSmoke(renderer    ){
 const state=renderer.state,saved=encode(state),results      =[],times      =[];
 const immutable=()=>{let value=2166136261;for(const array of [state.world.height,state.world.zones,...state.world.fields]){if(!array)continue;const bytes=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);for(let i=0;i<bytes.length;i++)value=Math.imul(value^bytes[i],16777619);}return (value>>>0)+':'+hash(JSON.stringify({towns:state.world.provinces.map((p    )=>[p.id,p.x,p.y,p.shares]),day:state.world.day}));};
 const before=immutable();
 const check=(name       ,ok        ,detail='')=>{results.push({name,passed:ok,detail});};
 try{
  for(const mode of ['Terrain','Political','Provinces','Administration',...dims,'Connections']){state.view.mode=mode;const t=performance.now();renderer.rebuild();times.push({mode,rebuildMs:performance.now()-t});check(mode+' preserves world and clock',immutable()===before);await new Promise(r=>setTimeout(r,0));}
  for(const tilt of [0,60])for(const zoom of [.65,1,2.5]){state.camera={zoom,tilt,relief:1,panX:0,panY:0};renderer.rebuild();let hits=0,visible=0;for(const p of state.world.provinces){const [x,y]=renderer.screen(p.x,p.y);if(x<0||y<0||x>renderer.canvas.clientWidth||y>renderer.canvas.clientHeight)continue;visible++;if(renderer.hit(x,y)?.province.id===p.id)hits++;}check(`Projection/picking at tilt ${tilt}, zoom ${zoom}`,visible>0&&hits===visible,`${hits}/${visible} visible anchors agree`);}
  check('Political tree valid',validate(state.world));const roundtrip=decode(saved);check('Full save roundtrip exact',encode(roundtrip)===saved);check('Source geometry cache contains town and tree sprites',!!renderer.models.town&&!!renderer.models.trees);
 }finally{const restored=decode(saved);for(const key of Object.keys(state))delete state[key];Object.assign(state,restored);renderer.state=state;renderer.rebuild();}
 return {date:new Date().toISOString(),viewport:{width:innerWidth,height:innerHeight},seed:state.world.settings.seed,passed:results.filter(r=>r.passed).length,total:results.length,results,times};
}
