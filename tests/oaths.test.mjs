import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';
import {initGame,startCampaign,playerRoot,sovereign,validateGame,resolve} from '../src/game.ts';
import {declareWar,atWar,ensureWar,neighboursOfRealm} from '../src/war.ts';import {opinion} from '../src/events.ts';
import {credibility,ensureOaths,oathRefusal} from '../src/oaths.ts';
const make=(seed='oaths')=>{const s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);return s;};
const roots=w=>[...new Set(w.provinces.map((_,i)=>sovereign(w,i)))];
// an attacker a, its neighbour b, and two others c and d (d a neighbour of c), none of them the same
const four=(s,skip=[])=>{const R=roots(s.world).filter(r=>!skip.includes(r));for(const a of R)for(const b of neighboursOfRealm(s.world,a)){if(skip.includes(b))continue;for(const c of R){if([a,b].includes(c))continue;const d=neighboursOfRealm(s.world,c).find(x=>![a,b,c,...skip].includes(x));if(d)return [a,b,c,d];}}throw Error('no four realms');};
const swear=(s,a,b)=>(s.sim.game.guards??=[]).push({a,b,until:s.sim.day+3600});
test('an AI defender who can help comes at once, and the oath is counted as kept',()=>{const s=make(),[a,b,c]=four(s);swear(s,b,c);
 const gs=s.sim.game;const pw=gs.war;// make the defenders strong enough: the attacker has no soldiers and the others are whole realms
 declareWar(s,a,b,'border');assert.ok(atWar(gs,c,a),'the sworn defender is at war with the attacker');assert.equal(ensureOaths(gs)[c].kept,1);assert.ok(credibility(gs,c)>2/3);void pw;});
test('a defender too busy to come breaks its word: remembered, hated, pact void, and courts will not swear to it',()=>{const s=make('oaths2'),[a,b,c,d]=four(s),g=s.sim.game;swear(s,b,c);
 declareWar(s,c,d,'border');const before=opinion(g,b,c);declareWar(s,a,b,'border');
 assert.ok(!atWar(g,c,a),'the busy defender did not come');assert.equal(ensureOaths(g)[c].broke,1);assert.ok(opinion(g,b,c)<before-30,'the abandoned realm hates it');
 assert.ok(!(g.guards||[]).some(x=>[x.a,x.b].includes(c)&&[x.a,x.b].includes(b)),'the pact is void');
 ensureOaths(g)[c].broke=3;assert.ok(credibility(g,c)<.45);assert.match(oathRefusal(g,c)||'',/broken/);assert.deepEqual(validateGame(s.world,s.sim),[]);});
test('when the player is sworn, the player is brought into the war at once and told urgently',()=>{const s=make('oaths3');startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});const g=s.sim.game,pr=playerRoot(s.world,g);
 const [a,b]=four(s,[pr]);swear(s,pr,b);declareWar(s,a,b,'border');
 assert.ok(atWar(g,pr,a),'the player joined the defence');const call=g.decisions.find(x=>x.status==='open'&&x.evId==='pactCall');assert.ok(call,'the ally asks the player to honour the pact');
 resolve(s,call.id,'honour');assert.equal(ensureOaths(g)[pr].kept,1);
 assert.ok(ensureWar(g).wars.some(x=>x.open&&[x.a,x.b].includes(pr)));});
import {pactNote} from '../src/oaths.ts';
test('before you sign you hear whether they would really come, and an excused ally is explained',()=>{const s=make('oaths5');startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});const g=s.sim.game,me=playerRoot(s.world,g),[foe]=neighboursOfRealm(s.world,me),ally=roots(s.world).find(r=>r!==me&&r!==foe&&!neighboursOfRealm(s.world,me).includes(r));
 const calm=pactNote(s,ally,me);(g.aside??=[]).push({rt:ally,foe:me,until:s.sim.day+3600});assert(pactNote(s,ally,me).some(x=>/stay out/.test(x)),JSON.stringify(calm));assert(!/undefined|NaN/.test(pactNote(s,ally,me).join()));swear(s,ally,me);
 if(!atWar(g,foe,me))declareWar(s,foe,me,'conquest');const n=g.notices.find(n=>/will not come this time/.test(n.text));assert(n&&/still stands/.test(n.text)&&n.urgent,g.notices.slice(-3).map(n=>n.text).join('|'));assert(!atWar(g,ally,foe));
 const other=neighboursOfRealm(s.world,ally).find(r=>r!==me&&r!==foe);declareWar(s,ally,other,'conquest');assert(pactNote(s,ally,me).some(x=>/fighting a war now/.test(x)));});
