// Religion. Every town holds followers of several denominations at once (shares of its people); whoever follows no organised
// faith keeps the old folk ways. Denominations form family trees without limit: each keeps its parent and its original religion
// forever, even after it dies out. How two denominations see each other comes from that tree (how far back they share an
// ancestor, how long ago they parted) and from their doctrines, and it is one-sided: a parent often calls a fresh offshoot heresy
// while the offshoot still calls itself a branch of the same faith. Rivalry for the leadership of one community is separate.
// Faith spreads by itself (neighbours, family and marriage, migrants, pilgrims, holy places, state promotion) and by missions that
// any court can send to any town, its own or foreign. Governments choose a state religion and the legal standing of every faith,
// language and culture; bans work slowly and cost goodwill. Disputes grow into schisms through the choices of every court involved;
// religious heads are characters who age, sour and die. Computer courts do all of this too.
import {openOf} from './desk.js';
import {clamp,rng,gap,wdx,hash} from './core.js';
import {adjacency,nameBank,moveHooks} from './sim.js';
import {sovereign,realm,capitalOf,playerRoot,realmName,notify,bigNotice} from './game.js';
import {addOpinion,opinion} from './events.js';
import {newFaithName,identityNames} from './naming.js';
import {neighboursOfRealm,ensureWar} from './war.js';
import {rootSigil,childSigil} from './sigil.js';

const MONTH=30,YEAR=360;
export const DOCTRINES=[
 {k:'authority',hi:'one head over all the faithful',lo:'every congregation its own master',up:'Hierarchic',down:'Free'},
 {k:'ritual',hi:'great rites and holy days',lo:'plain worship without ceremony',up:'Liturgical',down:'Plain'},
 {k:'mystic',hi:'visions and the inner light',lo:'the written law and its scholars',up:'Mystic',down:'Lawful'},
 {k:'austere',hi:'fasting and self-denial',lo:'joy in the good things of the world',up:'Ascetic',down:'Joyful'},
 {k:'open',hi:'patience with other faiths',lo:'a duty to correct unbelievers',up:'Open',down:'Pure'}];
export const STRUCTS                                                   ={
 supreme:{label:'A supreme religious leader',c:1,text:'One head appoints every priest. Missions are strong and disciplined; a disputed succession can tear the faith apart.'},
 hierarchy:{label:'A centralised hierarchy',c:.8,text:'Ranks of clergy answer to one seat. Well coordinated, but quarrels at the top travel far.'},
 council:{label:'A council of religious leaders',c:.6,text:'Elders meet at one seat and choose a first among them. Steady, slower to act.'},
 national:{label:'Autonomous national churches',c:.35,text:'Each country\'s clergy govern themselves. Hard to split, hard to unite behind one cause.'},
 regional:{label:'Independent regional authorities',c:.2,text:'Each region keeps its own teachers. Resilient, but doctrine drifts apart.'},
 local:{label:'Decentralised local clergy',c:.1,text:'Village priests answer to nobody. Almost impossible to destroy, almost impossible to direct.'},
 independent:{label:'Independent religious communities',c:0,text:'Every congregation is its own church. Adapts to anything; never acts as one.'}};
export const seatful=(f    )=>!!f&&!f.extinct&&(STRUCTS[f.struct]?.c??0)>=.55;
export const MODES                      ={none:'No official religion',neutral:'Religious neutrality',multi:'Several officially recognised religions',preferred:'One preferred religion',official:'One official religion, with freedom of worship',exclusive:'One exclusive state religion'};
export const STATUSES=['official','recognized','tolerated','restricted','illegal'];
export const STATUS_TEXT                      ={official:'Official',recognized:'Recognised',tolerated:'Tolerated',restricted:'Restricted',illegal:'Illegal'};
export const ID_STATUSES=['permitted','restricted','illegal'];
export const REGS                                                        ={
 worship:{label:'Worship',opts:['free','regulated','state'],text:'Regulated or state-run worship slowly wears down every faith but the official one, and angers its followers.'},
 inst:{label:'Religious institutions',opts:['free','regulated','state'],text:'State control keeps foreign heads from meddling and halves foreign missions\' reach, at some cost to devotion.'},
 build:{label:'Religious building',opts:['free','regulated','state'],text:'Regulated: only recognised faiths may build. State: only the official faith.'},
 edu:{label:'Religious education',opts:['free','regulated','state'],text:'State schools teach the official faith: more devotion to it and more converts.'},
 fund:{label:'Religious funding',opts:['free','regulated','state'],text:'State funding of the official faith costs coin every month and makes it spread faster.'},
 appoint:{label:'Religious appointments',opts:['free','regulated','state'],text:'The government names the clergy. Fewer schisms at home, but a foreign head of the faith may object.'},
 domestic:{label:'Missions at home',opts:['free','licensed','banned'],text:'Licensed halves the work of missions for unofficial faiths; banned stops them.'}};
export const POLICIES                      ={welcome:'Welcome',tolerate:'Tolerate',restrict:'Restrict',expel:'Expel',prohibit:'Prohibit all'};
export const KINDS                                                                                                                                                                         ={
 missionaries:{label:'Send missionaries',text:'Preachers go from house to house. The quickest way to win converts.',conv:1,keep:.2,dev:0,infra:0,cost:1,opin:-1,prest:0,staff:true},
 mission:{label:'Establish a religious mission',text:'A mission house that stays: fewer converts each month, but the community it founds keeps growing.',conv:.75,keep:.5,dev:0,infra:.05,cost:1.6,opin:-1.2,prest:0,staff:true},
 schools:{label:'Sponsor religious education',text:'Schools raise children in the faith: slow, lasting, and they deepen devotion.',conv:.55,keep:.7,dev:.003,infra:.02,cost:1.2,opin:-.6,prest:.05,staff:true},
 communities:{label:'Finance local religious communities',text:'Coin for believers already there: they hold on and grow by themselves.',conv:.35,keep:1,dev:.003,infra:.04,cost:1,opin:-.5,prest:0,staff:false},
 institutions:{label:'Build religious institutions',text:'A temple or shrine. Only where the government permits building; it keeps drawing people for decades.',conv:.4,keep:.6,dev:.002,infra:.12,cost:2.5,opin:-1,prest:.1,staff:false,perm:true},
 scholars:{label:'Sponsor religious scholars',text:'Learned teachers raise the faith\'s standing everywhere, and win a few minds here.',conv:.2,keep:.3,dev:0,infra:0,cost:1,opin:0,prest:.4,staff:true},
 charity:{label:'Finance religious charities',text:'Bread and healing in the faith\'s name. The town grows calmer and its rulers think better of you.',conv:.6,keep:.4,dev:0,infra:.01,cost:1.2,opin:.4,prest:.05,staff:false},
 pilgrimage:{label:'Sponsor pilgrimages',text:'Journeys to holy places deepen devotion and spread the faith\'s fame.',conv:.2,keep:.5,dev:.004,infra:0,cost:1,opin:0,prest:.25,staff:false},
 minorities:{label:'Support religious minorities',text:'Protection and coin for believers who are few: they are not worn away, though few new ones join.',conv:.15,keep:1.4,dev:.002,infra:.02,cost:.8,opin:-1.5,prest:0,staff:false},
 teachers:{label:'Invite foreign religious teachers',text:'Teachers of another faith or denomination invited into your own town.',conv:.9,keep:.3,dev:0,infra:.02,cost:.9,opin:0,prest:0,staff:true,home:true}};
const PRACTICES=['Fasting','Silent','Pilgrim','Penitent','Lamplit','Covenant','Old-Rite','Wayfaring','Sunrise','Hearth'];
export const CAUSE_TEXT                      ={succession:'a disputed succession',doctrine:'a quarrel over doctrine',reform:'calls for reform',corruption:'corruption in the clergy',interference:'a government meddling in the faith',seat:'where the seat of the faith should be',central:'how far the faith\'s head should rule',regional:'a regional movement going its own way',challenge:'a challenge to the head of the faith',claim:'a claim to lead the faithful',national:'a declaration of religious independence'};

const cap1=(s       )=>s.charAt(0).toUpperCase()+s.slice(1);
const sum=(o                      )=>{let t=0;for(const k in o)t+=o[k];return t;};
const km=(w    ,i       ,j       )=>{const a=w.provinces[i],b=w.provinces[j];return gap(a.x,a.y,b.x,b.y)*10;};
const traits=(p    )=>p?.tr||[];
export const fkey=(a       ,b       )=>a<b?a+'-'+b:b+'-'+a;

// ---- the record ------------------------------------------------------------------------------------------------------------
export function ensureRel(s    ){const w=s.world,g=s.sim.game,n=w.provinces.length;g.faiths??=[];g.faith??=new Array(n).fill(-1);g.devout??=new Array(n).fill(0);g.opin??={};g.bonds??=[];g.cool2??={};
 if(g.rel?.v===1){g.rel.day=s.sim.day;return g.rel;}
 const R    ={v:1,day:s.sim.day,f:Array.from({length:n},()=>({})),law:{},pers:{},m:[],nm:1,disp:[],nd:1,log:[],stand:{},back:{},backC:{},seatBack:{},inst:{},feud:{},tot:{},prev:{},ver:0,heretic:{},cool:{},asked:{},press:null,demands:[],auto:{},pilg:{}};g.rel=R;
 // an older save: its faiths become denominations with the same numbers; "Parent · Place" names find their parent
 for(const f of g.faiths)if(f.parent===undefined&&typeof f.name==='string'&&f.name.includes(' · ')){const pre=f.name.split(' · ')[0],par=g.faiths.find((x    )=>x.name===pre&&x.id<f.id);if(par)f.parent=par.id;}
 for(const f of g.faiths)upgrade(s,f,true);
 for(let i=0;i<n;i++){const d=g.faith[i];if(d>=0&&g.faiths[d])R.f[i][d]=clamp(.4+.5*(g.devout[i]||0),.3,.92);}
 return R;}
// the fields a denomination needs; an old faith gets them from its own number, so an old save always converts the same way
function upgrade(s    ,f    ,legacy=false){const w=s.world,g=s.sim.game,par=f.parent!==undefined&&f.parent!==null&&f.parent>=0?g.faiths[f.parent]:null,r=rng(w.settings.seed+'/denom/'+f.id);
 if(par){f.root=par.root??par.id;f.gen=(par.gen??0)+1;}else{f.root=f.id;f.gen=0;delete f.parent;}
 f.doc??=par?shiftDoc(par.doc,r,1):DOCTRINES.map(()=>Math.round((r()*2-1)*100)/100);
 if(!f.sym){if(par){const c=childSigil(par.sym||rootSigil(w.settings.seed+'/'+par.id),w.settings.seed+'/'+f.id);f.sym=c.sig;f.change=c.change;}else f.sym=rootSigil(w.settings.seed+'/'+f.id);}
 f.struct??=par?(STRUCTS[par.struct]&&r()<.6?par.struct:pickStruct(r,par.struct)):pickStruct(r);
 f.seat??=-1;f.leader??=null;f.legit??=par?40:55;f.prestige??=10;f.desc??=[];f.base??=par?(g.faiths[rootOf(g,par.id)].base||g.faiths[rootOf(g,par.id)].name):f.name;
 if(legacy&&par&&f.name.includes(' · ')){f.aka=f.name;const nm=nameFor(s,par,f.home??0,'regional',f.founder||'',f.id);f.name=nm.name;f.desc=nm.desc;}
 f.color??=f.id%20;}
function pickStruct(r           ,from        ){const keys=Object.keys(STRUCTS);if(!from){const x=r();return x<.18?'supreme':x<.4?'hierarchy':x<.58?'council':x<.72?'regional':x<.88?'local':'independent';}
 const at=keys.indexOf(from);return keys[clamp(at+(r()<.7?1:-1),0,keys.length-1)];}
function shiftDoc(doc         ,r           ,n=1,axis=-1){const d=doc.slice();for(let k=0;k<n;k++){const a=axis>=0&&k===0?axis:Math.floor(r()*d.length);const dir=d[a]>.4?-1:d[a]<-.4?1:(r()<.5?-1:1);d[a]=Math.round(clamp(d[a]+dir*(.2+r()*.25),-1,1)*100)/100;}return d;}

// ---- names -------------------------------------------------------------------------------------------------------------------
export function adjective(name       ){const word=(String(name).split(/[ '-]/).filter(x=>x.length>=3).sort((a,b)=>b.length-a.length)[0]||String(name)).replace(/[^A-Za-zÀ-ÿ]/g,'');let b=word.replace(/[aeiouyAEIOUY]+$/,'');if(b.length<3)b=word;b=b.slice(0,9);
 const suf=/[nrl]$/.test(b)?'ian':/[szx]$/.test(b)?'ian':/[tdkgcpb]$/.test(b)?'ic':/[mvfh]$/.test(b)?'ite':'an';return cap1((b+suf).toLowerCase());}
function activeNames(g    ,skip=-1){return new Set(g.faiths.filter((x    )=>!x.extinct&&x.id!==skip).map((x    )=>x.name));}
// The original religion's name stays; at most two words go before it, one of them a place. The first splits of a religion are
// Eastern and Western; later ones take the name of a town or land of the world. A child does not carry its parent's words.
export function nameFor(s    ,par    ,home       ,cause       ,founder       ,id       ){const w=s.world,g=s.sim.game,root=g.faiths[rootOf(g,par.id)],base=root.base||root.name,r=rng(w.settings.seed+'/dname/'+id);
 const used=new Set        (g.faiths.filter((x    )=>x.id!==id).map((x    )=>x.name)) /* dead faiths keep their names in the chronicles too */,family=g.faiths.filter((x    )=>rootOf(g,x.id)===root.id&&!x.extinct);
 const geos         =[];
 if(par.id===root.id){const at=root.seat>=0?root.seat:(root.home??home),dx=wdx(w.provinces[home].x-w.provinces[at].x),dir=dx>=0?'Eastern':'Western';if(!family.some((x    )=>x.desc?.[0]===dir))geos.push(dir);}
 const keepGeo=par.desc?.[0]&&!['Eastern','Western'].includes(par.desc[0])&&km(w,home,par.home??home)<900;
 const seconds         =[];
 if(cause==='reform')seconds.push('Reformed');
 if(cause==='doctrine'||cause==='reform'){const k=DOCTRINES.findIndex((_,a)=>Math.abs(((g.faiths[id]?.doc)||par.doc)[a]-par.doc[a])>.3);if(k>=0)seconds.push(((g.faiths[id]?.doc)||par.doc)[k]>par.doc[k]?DOCTRINES[k].up:DOCTRINES[k].down);}
 if(cause==='succession'||cause==='challenge')seconds.push('Orthodox');
 if(cause==='corruption'||cause==='interference')seconds.push(r()<.5?'Free':'Pure');
 if(founder&&!/a |an |the /i.test(founder)&&r()<.4)seconds.push(adjective(founder.split(' ')[0]));
 seconds.push(PRACTICES[Math.floor(r()*PRACTICES.length)]);
 if(keepGeo&&seconds.length)geos.unshift(par.desc[0]);
 const p=w.provinces[home];geos.push(adjective(p.name));
 for(const j of adjacency(w)[home]||[])geos.push(adjective(w.provinces[j].name));
 const wantSecond=['reform','doctrine','succession','challenge','corruption','interference'].includes(cause)||r()<.25;
 for(const geo of geos){if(family.some((x    )=>x.id!==id&&x.desc?.[0]===geo&&!x.desc?.[1]&&!wantSecond&&geo!==par.desc?.[0]))continue;
  const tries=wantSecond?[...seconds,'']:['',...seconds];for(const sec of tries){const name=[sec,geo,base].filter(Boolean).join(' ');if(!used.has(name)&&!(sec===''&&geo===par.desc?.[0]))return {name,desc:[geo,sec].filter(Boolean)};}}
 let k=2;while(used.has('New '+adjective(p.name)+' '+base+(k>2?' '+k:'')))k++;return {name:'New '+adjective(p.name)+' '+base+(k>2?' '+k:''),desc:['New '+adjective(p.name)]};}

// ---- the family tree and how denominations see each other ----------------------------------------------------------------
// The religion a denomination belongs to now: its original religion, unless it (or an ancestor below that religion) has drifted so far that it became a religion of its own. Ancestry (f.root, f.parent) never changes.
export function rootOf(g    ,d       ){let x=g.faiths[d];for(let n=0;x&&n<300;n++){if(x.own||x.parent===undefined||x.root===x.id)return x.id;x=g.faiths[x.parent];}return g.faiths[d]?.root??d;}
export const originOf=(g    ,d       )=>g.faiths[d]?.root??d;
// Every faith holds that it is the true one; the others strayed. Plain words for its card.
export function trueClaim(g    ,d       ){const f=g.faiths[d];if(!f)return '';const o=g.faiths[f.root??d],r=g.faiths[rootOf(g,d)],sib=g.faiths.filter((x    )=>!x.extinct&&x.id!==d&&rootOf(g,x.id)===r.id).length;
 if(f.root===f.id)return sib?`Its clergy teach that it is the true faith and that its ${sib} branch${sib>1?'es':''} strayed from it.`:'Its clergy teach that it is the true faith.';
 if(f.own)return `It calls itself the true heir of ${o.name}; the faiths of ${o.name} see another religion.`;
 return `It teaches that it alone keeps the true ${r.base||r.name}, and that the rest${f.parent!==undefined&&g.faiths[f.parent]&&!g.faiths[f.parent].extinct?', '+g.faiths[f.parent].name+' among them,':''} have strayed.`;}
// A branch becomes a religion of its own once it and the main body of its religion both see the other as another religion.
export const APART=.3;
export function separateYear(s    ,C    ){const g=s.sim.game,w=s.world,R=g.rel;
 for(const f of g.faiths){if(f.extinct||f.own||f.parent===undefined||f.root===f.id)continue;const r0=rootOf(g,f.id);if(r0===f.id)continue;
  // the main body: the largest living denomination of the same religion that is not this branch or one of its own descendants
  let main=-1,best=-1;for(const x of g.faiths){if(x.extinct||x.id===f.id||rootOf(g,x.id)!==r0||isAncestor(g,f.id,x.id))continue;const n=C.tot[x.id]||0;if(n>best){best=n;main=x.id;}}
  if(main<0)continue;if(Math.max(perceive(g,f.id,main),perceive(g,main,f.id))>=APART)continue;
  const old=f.name,from=g.faiths[r0].name;let nm=newFaithName(w,f.home??0,f.id+7919),k=0;while(g.faiths.some((x    )=>x.name===nm||x.base===nm))nm=newFaithName(w,f.home??0,f.id+7919+(++k)*997);
  f.own=true;f.ownDay=s.sim.day;f.from=r0;f.aka=f.aka?f.aka+' · '+old:old;f.name=nm;f.base=nm;f.desc=[];R.ver=(R.ver||0)+1;
  log(s,f.id,`${old} has drifted so far from ${from} that neither still sees the other as the same religion. It is now a religion of its own, ${nm}. Its ancestry is not forgotten.`);
  if(g.player&&!g.player.over&&(C.by.get(playerRoot(w,g))?.get(f.id)||0)>0)notify(g,s.sim,'faith',f.home??0,`${old} is now a religion of its own, called ${nm}.`);}}
export function chain(g    ,d       ){const out         =[];let x=d,guard=0;while(x!==undefined&&x!==null&&x>=0&&guard++<200){out.push(x);x=g.faiths[x]?.parent;}return out;}
export const isAncestor=(g    ,a       ,b       )=>a!==b&&chain(g,b).includes(a);
const docDiff=(a         ,b         )=>Math.sqrt(a.reduce((t,v,k)=>t+(v-b[k])**2,0)/a.length)/2;
export function kin(g    ,a       ,b       ){const fa=g.faiths[a],fb=g.faiths[b];if(!fa||!fb)return {common:-1,ga:99,gb:99,close:0,deg:99};if(a===b)return {common:a,ga:0,gb:0,close:1,deg:-2};
 const A=chain(g,a),B=chain(g,b),c=A.find(x=>B.includes(x)),dd=docDiff(fa.doc,fb.doc);
 if(c===undefined)return {common:-1,ga:99,gb:99,close:clamp(.12-dd*.3,0,.12),deg:99};
 const ga=A.indexOf(c),gb=B.indexOf(c),heads=[A[ga-1],B[gb-1]].filter(x=>x!==undefined),split=heads.length?Math.max(...heads.map(h=>g.faiths[h].day||0)):0,years=Math.max(0,((g.rel?.day??0)-split)/YEAR);
 // steps through the tree, up, down or sideways: parent or sibling 1, first cousin 2, second cousin 3; each 'removed' adds one. Around six steps faiths begin to see another religion.
 const steps=Math.min(ga,gb)===0?Math.max(ga,gb):Math.min(ga,gb)+Math.abs(ga-gb);
 return {common:c,ga,gb,steps,deg:Math.min(ga,gb)-1,close:clamp(1-.09*steps-.6*dd-.0015*years,0,1)};}
// How denomination a sees denomination b (0 strangers … 1 the same faith).
const PM=new WeakMap                                         ();
export function perceive(g    ,a       ,b       ){if(a===b)return 1;if(a<0||b<0)return 0;const R=g.rel,stamp=R?R.day+'|'+g.faiths.length+'|'+R.ver:'';let c=PM.get(g);if(!c||c.stamp!==stamp){c={stamp,m:new Map()};PM.set(g,c);}const key=a*65536+b,hit=c.m.get(key);if(hit!==undefined)return hit;const v=perceiveRaw(g,a,b);c.m.set(key,v);return v;}
function perceiveRaw(g    ,a       ,b       ){const fa=g.faiths[a],k=kin(g,a,b);if(k.common<0)return k.close;let p=k.close;
 if(isAncestor(g,a,b))p-=.35*Math.exp(-Math.max(0,((g.rel?.day??0)-(g.faiths[b].day||0))/YEAR)/80);else if(isAncestor(g,b,a))p+=.05;
 p-=.08*(STRUCTS[fa.struct]?.c??.5);p+=.1*(fa.doc?.[4]??0);p+=((Math.imul(fa.id+1,2654435761)>>>0)%1000/1000-.5)*.16;/* each faith its own tolerance */if(g.rel?.heretic?.[b]&&!isAncestor(g,b,a))p-=.15;return clamp(p,0,1);}
export const seenAs=(p       ,sameFamily        )=>!sameFamily?'another religion':p>=.75?'the same faith':p>=.5?'a branch of the same religion':p>=APART?'heretics':'another religion';
export function hostility(g    ,a       ,b       ){if(a===b||a<0||b<0)return 0;const R=g.rel,k=kin(g,a,b);let h=0;
 if(k.common>=0&&k.close>=.3){const fa=g.faiths[a],fb=g.faiths[b],young=(isAncestor(g,a,b)||isAncestor(g,b,a))&&((R?.day??0)-Math.max(fa.day||0,fb.day||0))/YEAR<60;if(seatful(fa)&&seatful(fb)||young)h=.25+.4*k.close;}
 return clamp(h+(R?.feud?.[fkey(a,b)]||0));}

// ---- shares in towns -------------------------------------------------------------------------------------------------------
export const townShares=(g    ,i       )                      =>g.rel?.f?.[i]||{};
export function topFaith(g    ,i       ){const F=townShares(g,i);let best=-1,v=0;for(const k in F)if(F[k]>v){v=F[k];best=+k;}return {d:best,share:v};}
function sync(g    ,i       ){const t=topFaith(g,i);g.faith[i]=t.share>=.25?t.d:-1;}
// Move up to amt of a town's people into d, taken from everyone else as they are willing: folk believers most easily, then
// those who see d as their own faith, strangers least. Returns the share actually moved.
export function convert(s    ,i       ,d       ,amt       ){const g=s.sim.game,F=g.rel.f[i];if(!(amt>0)||!g.faiths[d]||g.faiths[d].extinct)return 0;
 const folk=Math.max(0,1-sum(F)),groups                         =[[-1,folk,1.4]];for(const k in F)if(+k!==d)groups.push([+k,F[k],.25+.9*perceive(g,+k,d)]);
 const tot=groups.reduce((t,x)=>t+x[1]*x[2],0);if(tot<=1e-9)return 0;const avail=groups.reduce((t,x)=>t+x[1],0);amt=Math.min(amt,avail);let moved=0;
 for(const [k,v,wt] of groups){const take=Math.min(v,amt*v*wt/tot);if(take<=0)continue;moved+=take;if(k>=0){F[k]-=take;if(F[k]<1e-7)delete F[k];}}
 F[d]=(F[d]||0)+moved;const t=sum(F);if(t>1)for(const k in F)F[k]/=t;return moved;}
function moveShare(g    ,i       ,from       ,to       ,amt       ){const F=g.rel.f[i];const v=Math.min(amt,F[from]||0);if(v<=0)return 0;F[from]-=v;if(F[from]<1e-7)delete F[from];if(to>=0)F[to]=(F[to]||0)+v;return v;}
// people who move carry their faith with them (called with the other identities)
export function carryFaith(w    ,g    ,i       ,j       ,n       ){const R=g.rel;if(!R?.f?.[i]||!R.f[j])return;const P=w.provinces,f=n/(P[j].population+n),A=R.f[i],B=R.f[j];const keys=new Set([...Object.keys(A),...Object.keys(B)]);
 for(const k of keys){const v=(B[k]||0)+((A[k]||0)-(B[k]||0))*f;if(v>1e-7)B[k]=v;else delete B[k];}}

moveHooks.faith=carryFaith;
// ---- realms, laws and rulers ------------------------------------------------------------------------------------------------
export function defaultLaw(){return {mode:'none',off:-1,fam:false,many:[]            ,st:{}                         ,regs:{worship:'free',inst:'free',build:'free',edu:'free',fund:'free',appoint:'free',domestic:'free'}                         ,foreign:'tolerate',per:{}                         ,lang:{}                         ,cult:{}                         };}
export function lawOf(g    ,rt       ){const R=g.rel;return R.law[rt]??=defaultLaw();}
const peekLaw=(g    ,rt       )=>g.rel?.law?.[rt]||null;
export function isOfficial(g    ,law    ,d       ){if(!law||d<0)return false;if(law.mode==='multi')return law.many.some((x       )=>law.fam?rootOf(g,x)===rootOf(g,d):x===d);return law.off>=0&&(law.fam?rootOf(g,law.off)===rootOf(g,d):law.off===d);}
export function statusOf(g    ,rt       ,d       ){const law=peekLaw(g,rt);if(!law)return 'tolerated';if(isOfficial(g,law,d))return 'official';if(law.st[d]&&law.st[d]!=='official')return law.st[d];
 switch(law.mode){case 'neutral':return 'recognized';case 'multi':return 'recognized';case 'official':return law.off>=0&&rootOf(g,law.off)===rootOf(g,d)?'recognized':'tolerated';
  case 'exclusive':return law.off>=0&&perceive(g,law.off,d)>=.5?'tolerated':'restricted';default:return 'tolerated';}}
const STF                      ={official:1.3,recognized:1,tolerated:.85,restricted:.4,illegal:.1};
export function rulerOf(s    ,rt       ){const w=s.world,sim=s.sim,l=sim.leaders[w.provinces[capitalOf(w,s.sim.game,rt)].id];return l?sim.people[l.id-1]:null;}
// The ruler's own faith: kept until the ruler changes; a new ruler takes the state religion or the capital's faith.
function freshRulerFaith(s    ,rt       ){const g=s.sim.game,R=g.rel,ru=rulerOf(s,rt),id=ru?.id??0,law=peekLaw(g,rt),P=R.pers[rt];
 if(P&&P.id===id&&!(P.d>=0&&g.faiths[P.d]?.extinct))return {id,d:P.d,kept:true};const cap=capitalOf(s.world,g,rt),top=topFaith(g,cap).d;return {id,d:law&&law.off>=0?(law.fam&&top>=0&&rootOf(g,top)===rootOf(g,law.off)?top:law.off):top,kept:false};}
export function rulerFaith(s    ,rt       ){return freshRulerFaith(s,rt).d;}
function refreshRulers(s    ,C    ){const R=s.sim.game.rel;for(const rt of C.pop.keys()){const x=freshRulerFaith(s,rt);if(!x.kept)R.pers[rt]={id:x.id,d:x.d};}}
// The faith a court acts for abroad: its state religion, else its ruler's.
export function realmFaith(s    ,rt       ){const law=peekLaw(s.sim.game,rt);return law&&law.off>=0?law.off:rulerFaith(s,rt);}
// One pass over the world: people per realm, and followers of each denomination per realm and in all.
export function census(s    ){const w=s.world,g=s.sim.game,R=g.rel,pop=new Map               (),by=new Map                           (),tot                      ={},fam                      ={},owner         =[];let world=0;
 for(let i=0;i<w.provinces.length;i++){const rt=sovereign(w,i),p=w.provinces[i].population;owner.push(rt);world+=p;pop.set(rt,(pop.get(rt)||0)+p);let m=by.get(rt);if(!m)by.set(rt,m=new Map());
  const F=R.f[i];for(const k in F){const n=F[k]*p;tot[k]=(tot[k]||0)+n;const r0=rootOf(g,+k);fam[r0]=(fam[r0]||0)+n;m.set(+k,(m.get(+k)||0)+n);}}
 return {pop,by,tot,fam,world,owner};}
const power=(C    ,rt       )=>Math.pow(C.pop.get(rt)||0,.85);

// ---- missions ------------------------------------------------------------------------------------------------------------------
const MISSIONARY_SKILL=[3,4,5,5,6,6,7,7,8,9];
function makeMissionary(s    ,rt       ,seed       ){const w=s.world,r=rng(w.settings.seed+'/missionary/'+seed),cap=capitalOf(w,s.sim.game,rt),p=w.provinces[cap],c=p.shares[0].indexOf(Math.max(...p.shares[0])),b=nameBank(w.settings.seed,c);
 return {n:`${b.given[Math.floor(r()*b.given.length)]} ${b.family[Math.floor(r()*b.family.length)]}`,sk:MISSIONARY_SKILL[Math.floor(r()*10)],since:s.sim.day};}
export function missionCost(s    ,m    ){const p=s.world.provinces[m.at]?.population||0;return Math.round(KINDS[m.kind].cost*m.fund*(8+p*.004)+(m.staff?.length||0)*3);}
// How a foreign court treats missions sent by another: its general rule, or a rule kept for that one court.
export function policyFor(g    ,owner       ,by       ){if(owner===by)return 'welcome';const law=peekLaw(g,owner);return law?.per?.[by]||law?.foreign||'tolerate';}
const POLF                      ={welcome:1.25,tolerate:1,restrict:.45,expel:0,prohibit:0};
// Every reason a mission does well or badly, as factors, so the screen can show them.
export function missionEffect(s    ,m    ){const w=s.world,g=s.sim.game,R=g.rel,i=m.at,p=w.provinces[i],owner=sovereign(w,i),K=KINDS[m.kind],F=R.f[i],d=m.d;
 const f                  =[];const share=F[d]||0;
 f.push(['Funding',Math.pow(m.fund/2,.6)]);
 if(K.staff){const sk=(m.staff||[]).reduce((t       ,x    )=>t+x.sk,0);f.push(['Missionaries',sk?Math.pow(sk/6,.55):.25]);}
 f.push(['Local devotion',1.2-(g.devout[i]||0)*.7]);
 {let a=0,b=0;const folk=Math.max(0,1-sum(F));a+=folk*1.4;b+=folk;for(const k in F)if(+k!==d){a+=F[k]*(.25+.9*perceive(g,+k,d));b+=F[k];}f.push(['How close the local faiths are',b>0?a/b:1]);}
 const top=topFaith(g,i),stateRel=realmFaith(s,owner);let opp=0;if(top.d>=0&&top.d!==d)opp+=top.share*(g.devout[i]||0)*(1+.6*(top.d===stateRel?1:0))*(1-perceive(g,top.d,d)*.6);
 const rivals=R.m.filter((x    )=>x.status==='active'&&x.at===i&&x.d!==d);for(const x of rivals)opp+=.15*x.fund*(1-perceive(g,x.d,d));
 f.push(['Local opposition',1/(1+opp)]);
 let gov=STF[statusOf(g,owner,d)]??1;if(owner!==m.by)gov*=POLF[policyFor(g,owner,m.by)]??1;const law=peekLaw(g,owner);if(law){if(law.regs.domestic==='licensed'&&owner===m.by&&!isOfficial(g,law,d))gov*=.5;if(law.regs.domestic==='banned'&&owner===m.by&&!isOfficial(g,law,d))gov=0;if(law.regs.inst==='state'&&owner!==m.by)gov*=.5;}
 f.push(['The government here',gov]);
 const inst=R.inst[i+':'+d]||0,near=(adjacency(w)[i]||[]).reduce((t       ,j       )=>t+(R.f[j][d]||0),0)/Math.max(1,(adjacency(w)[i]||[]).length),seatNear=g.faiths[d]?.seat===i||(adjacency(w)[i]||[]).includes(g.faiths[d]?.seat)?.3:0;
 f.push(['Temples and believers nearby',1+.4*Math.min(2,inst)+.5*near+seatNear]);
 const home=capitalOf(w,g,m.by),dist=owner===m.by?0:km(w,home,i);f.push(['Distance',owner===m.by?1:clamp(1/(1+dist/2600)+(p.harbor?.1:0),.35,1)]);
 f.push(['Standing of the faith',.6+.8*clamp((g.faiths[d]?.legit??50)/100)]);
 f.push(['Competing missions',1/(1+.35*rivals.length)]);
 if(owner!==m.by)f.push(['Relations with the rulers',1+clamp(opinion(g,owner,m.by)/200,-.3,.3)]);
 let rate=.0045*K.conv;for(const x of f)rate*=x[1];rate=Math.min(.03,rate);
 const attr=share>0?.004*opp*(1-Math.min(1,K.keep*.6)):0;
 return {rate,attr,factors:f,opp,cost:missionCost(s,m),share,gainEst:rate*(1-share)*p.population};}
function payCoin(s    ,rt       ,sum0       ){const w=s.world,g=s.sim.game;let due=sum0;for(const j of [capitalOf(w,g,rt),...realm(w,rt).slice().sort((a       ,b       )=>g.treasury[b]-g.treasury[a])]){const t=Math.min(due,Math.max(0,g.treasury[j]));g.treasury[j]-=t;due-=t;if(due<=0)break;}return sum0-due;}
const purse=(s    ,rt       )=>realm(s.world,rt).reduce((t       ,i       )=>t+Math.max(0,s.sim.game.treasury[i]),0);
export function startMission(s    ,by       ,d       ,at       ,kind='missionaries',fund=2,staff=1){const w=s.world,g=s.sim.game,R=ensureRel(s),K=KINDS[kind],owner=sovereign(w,at);
 if(!K)throw Error('Unknown kind of mission');if(!g.faiths[d]||g.faiths[d].extinct)throw Error('That faith has no living followers to send.');if(at<0||at>=w.provinces.length)throw Error('No such town');
 if(K.home&&owner!==by)throw Error('Teachers can only be invited into your own towns.');
 const pol=policyFor(g,owner,by);if(owner!==by&&(pol==='expel'||pol==='prohibit'))throw Error(`${realmName(w,g,owner)} does not let your missionaries in. Ask for permission first, or improve relations.`);
 if(K.perm){const law=peekLaw(g,owner),st=statusOf(g,owner,d);if(st==='illegal'||st==='restricted'||law&&(law.regs.build==='state'&&!isOfficial(g,law,d)||law.regs.build==='regulated'&&!['official','recognized'].includes(st)))throw Error('The rulers there do not permit building for that faith.');if(owner!==by&&pol!=='welcome')throw Error('Building abroad needs the rulers to welcome your missions. Ask for permission first.');}
 if(R.m.some((x    )=>x.status==='active'&&x.by===by&&x.at===at&&x.d===d&&x.kind===kind))throw Error('You already run that work there.');
 const m    ={id:R.nm++,by,d,at,kind,fund:clamp(Math.round(fund),1,5),staff:[],since:s.sim.day,status:'active',gain:0,lost:0,hist:[],last:null,why:''};
 if(K.staff)for(let k=0;k<clamp(staff,1,5);k++)m.staff.push(makeMissionary(s,by,m.id+'/'+k));
 const first=missionCost(s,m);if(purse(s,by)<first)throw Error(`It costs about ${first} coin a month and your treasuries cannot pay it.`);
 R.m.push(m);if(owner!==by)R.seen=(R.seen||0)+1;return m;}
export function missionAction(s    ,id       ,act       ,arg     ){const w=s.world,g=s.sim.game,R=ensureRel(s),m=R.m.find((x    )=>x.id===id);if(!m)throw Error('No such mission');const K=KINDS[m.kind];
 switch(act){
  case 'more':m.fund=Math.min(5,m.fund+1);return `Funding raised to ${m.fund} of 5: about ${missionCost(s,m)} coin a month.`;
  case 'less':m.fund=Math.max(1,m.fund-1);return `Funding lowered to ${m.fund} of 5: about ${missionCost(s,m)} coin a month.`;
  case 'staff':if(!K.staff)throw Error('This work needs no missionaries.');if(m.staff.length>=5)throw Error('Five missionaries is the most one mission can use.');m.staff.push(makeMissionary(s,m.by,m.id+'/'+s.sim.day+'/'+m.staff.length));return `${m.staff.at(-1).n} joins the mission.`;
  case 'replace':{const k=Number(arg)||0;if(!m.staff[k])throw Error('No such missionary');const old=m.staff[k].n;m.staff[k]=makeMissionary(s,m.by,m.id+'/r/'+s.sim.day+'/'+k);return `${old} is called home; ${m.staff[k].n} (skill ${m.staff[k].sk}) takes over.`;}
  case 'retarget':{const j=Number(arg);if(!(j>=0&&j<w.provinces.length))throw Error('Choose a town on the map first.');const owner=sovereign(w,j),pol=policyFor(g,owner,m.by);if(owner!==m.by&&(pol==='expel'||pol==='prohibit'))throw Error(`${realmName(w,g,owner)} does not let your missionaries in.`);m.at=j;m.hist=[];return `The mission moves to ${w.provinces[j].name}.`;}
  case 'suspend':m.status='suspended';return 'The mission is suspended. It costs nothing until resumed.';
  case 'resume':{const owner=sovereign(w,m.at),pol=policyFor(g,owner,m.by);if(owner!==m.by&&(pol==='expel'||pol==='prohibit'))throw Error('They will not let it back in.');m.status='active';return 'The mission resumes.';}
  case 'recall':m.status='ended';m.end=s.sim.day;m.why='recalled';return 'The missionaries are called home. The believers they won stay.';
  case 'end':R.m=R.m.filter((x    )=>x!==m);return 'The mission is closed and its record cleared.';}
 throw Error('Unknown order');}
// Missions to many towns at once: a land of your realm, all of it, or a whole foreign country.
export function scopeTowns(s    ,by       ,scope       ,at       ){const w=s.world;const owner=sovereign(w,at);
 if(scope==='town')return [at];if(scope==='country')return realm(w,owner).slice();if(scope==='mine')return realm(w,by).slice();
 if(scope==='land'){const p=w.provinces[at],parent=p.parent;return realm(w,owner).filter((i       )=>w.provinces[i].parent===parent);}return [at];}
export function startMissions(s    ,by       ,d       ,towns         ,kind       ,fund       ,staff       ){const ok         =[],bad         =[];
 for(const i of towns){try{startMission(s,by,d,i,kind,fund,staff);ok.push(s.world.provinces[i].name);}catch(e    ){bad.push(s.world.provinces[i].name+': '+e.message);}}
 return {ok,bad,text:`${ok.length?`Work begun in ${ok.length} town${ok.length===1?'':'s'}${ok.length<=4?' ('+ok.join(', ')+')':''}.`:'Nothing could be started.'}${bad.length?` ${bad.length} refused: ${bad.slice(0,2).join('; ')}${bad.length>2?'…':''}`:''}`};}
// Ask a court to welcome your missions (or a foreign faith's teachers ask you).
export function askPermission(s    ,by       ,owner       ){const w=s.world,g=s.sim.game,R=ensureRel(s),law=lawOf(g,owner),key=owner+'>'+by;if(R.asked[key]&&s.sim.day-R.asked[key]<YEAR)throw Error('You asked less than a year ago.');R.asked[key]=s.sim.day;
 const mine=realmFaith(s,by),theirs=realmFaith(s,owner),p=perceive(g,theirs,mine),ru=rulerOf(s,owner),devout=traits(ru).includes(5),r=rng(w.settings.seed+'/permit/'+key+'/'+s.sim.day)();
 const score=.25+opinion(g,owner,by)/100+(theirs<0?.3:p*.5)-(devout?.25:0)-hostility(g,theirs,mine);
 if(r<score){law.per[by]='welcome';addOpinion(g,owner,by,2);return `${realmName(w,g,owner)} welcomes your missions${theirs>=0&&mine!==theirs?`, though its own faith is ${g.faiths[theirs].name}`:''}.`;}
 if(law.per[by]!=='expel')law.per[by]=r<score+.35?'tolerate':'restrict';return `${realmName(w,g,owner)} refuses. Your missions there are ${POLICIES[law.per[by]].toLowerCase()}d.`;}
export function setPolicy(s    ,rt       ,by            ,pol       ){const g=s.sim.game,law=lawOf(g,rt);if(!POLICIES[pol])throw Error('Unknown policy');if(by)law.per[by]=pol;else law.foreign=pol;
 if(pol==='expel'||pol==='prohibit')for(const m of g.rel.m)if(m.status==='active'&&sovereign(s.world,m.at)===rt&&m.by!==rt&&(!by||m.by===by)){m.status='expelled';m.end=s.sim.day;m.why='expelled';if(m.by!==rt)addOpinion(g,m.by,rt,-3);}
 return by?`Missions from ${realmName(s.world,g,by)}: ${POLICIES[pol].toLowerCase()}.`:`Foreign missions: ${POLICIES[pol].toLowerCase()}.`;}

// ---- laws --------------------------------------------------------------------------------------------------------------------
export function setStateReligion(s    ,rt       ,mode       ,off       ,fam=false,many         =[]){const g=s.sim.game,R=ensureRel(s),law=lawOf(g,rt);if(!MODES[mode])throw Error('Unknown arrangement');
 if(['preferred','official','exclusive'].includes(mode)&&!(off>=0&&g.faiths[off]&&!g.faiths[off].extinct))throw Error('Choose the faith first.');
 const was=law.off;law.mode=mode;law.off=['preferred','official','exclusive'].includes(mode)?off:-1;law.fam=fam&&law.off>=0;law.many=mode==='multi'?many.filter(x=>g.faiths[x]&&!g.faiths[x].extinct):[];
 if(law.off>=0&&law.st[law.off]&&law.st[law.off]!=='official')delete law.st[law.off];
 if(was!==law.off){R.ver++;log(s,law.off>=0?law.off:was,`${realmName(s.world,g,rt)} ${law.off>=0?`made ${g.faiths[law.off].name}${law.fam?' and all its branches':''} its state religion`:'gave up its state religion'}.`);}
 return law.off>=0?`${MODES[mode]}: ${g.faiths[law.off].name}${law.fam?' (the whole family of the faith)':''}.`:MODES[mode]+'.';}
export function setStatus(s    ,rt       ,d       ,st       ){const g=s.sim.game,law=lawOf(g,rt);if(!STATUSES.includes(st))throw Error('Unknown status');if(st==='official'&&!isOfficial(g,law,d))throw Error('Make it the state religion to make it official.');
 if(isOfficial(g,law,d)&&st!=='official')throw Error('The state religion cannot be restricted. Change the state religion first.');if(st==='official')delete law.st[d];else law.st[d]=st;g.rel.ver++;
 if(st==='illegal'||st==='restricted')for(const rt2 of new Set(s.world.provinces.map((_    ,i       )=>sovereign(s.world,i)))               )if(rt2!==rt&&realmFaith(s,rt2)===d)addOpinion(g,rt2,rt,st==='illegal'?-15:-5);
 return `${g.faiths[d].name} is now ${STATUS_TEXT[st].toLowerCase()} in your country.${st==='illegal'?' Its followers will not vanish: some convert, some hide their faith, some resist.':''}`;}
export function setReg(s    ,rt       ,k       ,v       ){const law=lawOf(s.sim.game,rt);if(!REGS[k]||!REGS[k].opts.includes(v))throw Error('Unknown rule');law.regs[k]=v;return `${REGS[k].label}: ${v}.`;}
export function setIdentityLaw(s    ,rt       ,dim       ,k       ,st       ){if(dim!==0&&dim!==1)throw Error("Only language and culture have identity laws.");
 if(!Number.isInteger(k)||k<0||k>=20)throw Error("Unknown group.");
 const law=lawOf(s.sim.game,rt);if(!ID_STATUSES.includes(st))throw Error('Unknown status');const L=dim===1?law.lang:law.cult;if(st==='permitted')delete L[k];else L[k]=st;
 const nm=identityNames(s.world,dim)[k];return `The ${nm} ${dim===1?'language':'culture'} is now ${st} in your country.${st==='illegal'?' It will fade slowly, and its people resent it.':''}`;}
export function convertRuler(s    ,rt       ,d       ){const g=s.sim.game,R=ensureRel(s);if(!g.faiths[d]||g.faiths[d].extinct)throw Error('No such faith');R.pers[rt]={id:rulerOf(s,rt)?.id??0,d};R.ver++;log(s,d,`The ruler of ${realmName(s.world,g,rt)} took up ${g.faiths[d].name}.`);return `You now follow ${g.faiths[d].name}. Your state religion and your people are unchanged.`;}

// ---- the record of events -------------------------------------------------------------------------------------------------
function log(s    ,d       ,text       ){const R=s.sim.game.rel;R.log.push({day:s.sim.day,d,text});if(R.log.length>400)R.log.splice(0,R.log.length-400);}

// ---- new denominations ------------------------------------------------------------------------------------------------------
export function foundReligion(s    ,i       ,founder       ){const w=s.world,g=s.sim.game,R=ensureRel(s),id=g.faiths.length,r2=rng(w.settings.seed+'/faith/'+id+s.sim.day);
 const TEN=['Harvest','Trade','Charity','Valour','Learning'],tenets=TEN.slice().sort(()=>r2()-.5).slice(0,2);
 const f    ={id,name:'',founder,home:i,day:s.sim.day,tenets,color:id%20};let nm=newFaithName(w,i,id),k=0;while(g.faiths.some((x    )=>x.name===nm))nm=newFaithName(w,i,id+(++k)*997);f.name=nm;f.base=nm;g.faiths.push(f);upgrade(s,f);
 convert(s,i,id,.3);g.devout[i]=Math.max(g.devout[i],.45);sync(g,i);log(s,id,`${f.name} was founded in ${w.provinces[i].name} by ${founder}.`);return f;}
export function splitDenomination(s    ,par       ,home       ,cause       ,founder       ,opts    ={}){const w=s.world,g=s.sim.game,R=ensureRel(s),P=g.faiths[par],id=g.faiths.length,r=rng(w.settings.seed+'/split/'+id+'/'+s.sim.day);
 const axis=cause==='reform'?1:cause==='central'?0:cause==='corruption'?3:cause==='doctrine'?Math.floor(r()*5):-1;
 const f    ={id,parent:par,name:'',founder,home,day:s.sim.day,tenets:[P.tenets?.[0]||'Charity',['Harvest','Trade','Charity','Valour','Learning'][Math.floor(r()*5)]],color:P.color,cause};
 f.doc=shiftDoc(P.doc,r,cause==='succession'||cause==='seat'||cause==='challenge'||cause==='claim'?1:2,axis);
 f.struct=opts.struct||(cause==='national'?'national':cause==='regional'||cause==='reform'?pickStruct(r,P.struct):P.struct);
 g.faiths.push(f);upgrade(s,f);const nm=nameFor(s,P,home,cause,founder,id);f.name=nm.name;f.desc=nm.desc;f.legit=opts.legit??40;f.prestige=Math.max(5,(P.prestige||10)*.5);
 R.feud[fkey(par,id)]=clamp((R.feud[fkey(par,id)]||0)+.45);
 if(seatful(f)){f.seat=home;f.leader=opts.leader||makeLeader(s,sovereign(w,home),id+'/first',f);}
 R.cool[par]=s.sim.day;log(s,id,`${f.name} broke away from ${P.name} over ${CAUSE_TEXT[cause]||cause}, led by ${founder}.`);return f;}
// Followers go over town by town: many near the new seat and in realms that sided with it, few elsewhere; never everyone.
function shareOut(s    ,from       ,to       ,home       ,sides                      ,seed       ){const w=s.world,g=s.sim.game,R=g.rel,r=rng(w.settings.seed+'/shareout/'+seed);let moved=0;
 for(let i=0;i<w.provinces.length;i++){const v=R.f[i][from];if(!v)continue;const side=sides[sovereign(w,i)];
  const frac=clamp(.04+(side==='new'?.42:side==='neutral'?.14:.02)+.38*Math.exp(-km(w,i,home)/650)+(r()-.5)*.16,0,.88);moved+=moveShare(g,i,from,to,v*frac)*w.provinces[i].population;sync(g,i);}
 return moved;}

// ---- heads of the faith ---------------------------------------------------------------------------------------------------
function makeLeader(s    ,rt       ,seed       ,f    ){const w=s.world,r=rng(w.settings.seed+'/leader/'+seed),cap=capitalOf(w,s.sim.game,rt),p=w.provinces[cap],c=p.shares[0].indexOf(Math.max(...p.shares[0])),b=nameBank(w.settings.seed,c);
 return {n:`${b.given[Math.floor(r()*b.given.length)]} ${b.family[Math.floor(r()*b.family.length)]}`,born:s.sim.day-Math.round((42+r()*22)*YEAR),since:s.sim.day,corrupt:Math.round(r()*30)/100,legit:Math.round(55+r()*25),from:rt};}
export const leaderAge=(s    ,L    )=>Math.floor((s.sim.day-L.born)/YEAR);
function candidates(s    ,d       ,C    ){const g=s.sim.game,R=g.rel,f=g.faiths[d],host=f.seat>=0?sovereign(s.world,f.seat):null,list      =[];
 for(const [rt,m] of C.by                                  ){const n=m.get(d)||0;if(n<=0)continue;list.push({rt,score:Math.sqrt(n)*(rt===host?1.6:1)*(1+(R.backC[d]?.[rt]||0)/100)});}
 return list.sort((a,b)=>b.score-a.score).slice(0,3);}
function succession(s    ,d       ,C    ,why       ){const w=s.world,g=s.sim.game,R=g.rel,f=g.faiths[d],r=rng(w.settings.seed+'/succ/'+d+'/'+s.sim.day),cs=candidates(s,d,C);if(!cs.length){f.leader=null;return;}
 const tot=cs.reduce((t,x)=>t+x.score,0);let x=r()*tot,win=cs[0];for(const c of cs){x-=c.score;if(x<=0){win=c;break;}}
 const old=f.leader;f.leader=makeLeader(s,win.rt,d+'/'+s.sim.day,f);delete R.backC[d];
 log(s,d,`${old?old.n+' '+why+'. ':''}${f.leader.n} of ${realmName(w,g,win.rt)} now leads ${f.name}.`);
 const second=cs.find(c=>c!==win);if(second&&second.score>=win.score*.75&&r()<.35)startDispute(s,d,'succession',{rt:second.rt,home:capitalOf(w,g,second.rt),n:makeLeader(s,second.rt,d+'/rival/'+s.sim.day,f).n},'authority',{force:true});}
function leadersMonth(s    ,C    ){const w=s.world,g=s.sim.game,R=g.rel;
 for(const f of g.faiths){if(f.extinct||!(C.tot[f.id]>0))continue;
  if(!seatful(f)){f.leader=null;f.seat=-1;continue;}
  const host=f.seat>=0?sovereign(w,f.seat):null;
  // the seat moves away from a host that persecutes the faith or calls it heresy; conquest does not carry the authority with it
  const bad=host&&(['restricted','illegal'].includes(statusOf(g,host,f.id))||realmFaith(s,host)>=0&&perceive(g,realmFaith(s,host),f.id)<.45&&!isOfficial(g,peekLaw(g,host),f.id));
  if(f.seat<0||bad||(C.by.get(host)?.get(f.id)||0)<=0){let best            =null,bv=0;for(const [rt,m] of C.by                                  ){const n=m.get(f.id)||0;if(n<=0||['restricted','illegal'].includes(statusOf(g,rt,f.id)))continue;const v=n*(isOfficial(g,peekLaw(g,rt),f.id)?2:1);if(v>bv){bv=v;best=rt;}}
   if(best){const was=f.seat;f.seat=capitalOf(w,g,best);if(was>=0&&was!==f.seat){f.legit=Math.max(0,f.legit-8);log(s,f.id,`The seat of ${f.name} moved from ${w.provinces[was].name} to ${w.provinces[f.seat].name}${bad?', away from rulers who turned against it':''}.`);
     const pr=g.player&&!g.player.over?playerRoot(w,g):null;if(pr&&(pr===host||pr===best))notify(g,s.sim,'faith',f.seat,`The seat of ${f.name} has moved to ${w.provinces[f.seat].name}${pr===best?', in your country':''}.`);}}}
  if(!f.leader){succession(s,f.id,C,'');continue;}
  const L=f.leader,age=leaderAge(s,L),r=rng(w.settings.seed+'/lead/'+f.id+'/'+s.sim.day)();
  L.corrupt=Math.round(clamp(L.corrupt+.0015+(r-.5)*.004)*1000)/1000;
  const target=30+45*(1-L.corrupt)+(host&&isOfficial(g,peekLaw(g,host),f.id)?10:0)-(R.heretic[f.id]?20:0);L.legit=Math.round((L.legit+(target-L.legit)*.05)*10)/10;
  f.legit=Math.round((f.legit+((L.legit+(f.prestige||0)*.3)-f.legit)*.04)*10)/10;
  const die=age<50?.0008:.0008+(age-50)*.0009,quit=.0005+(L.corrupt>.75?.004:0)+(L.legit<20?.006:0);
  if(r<die)succession(s,f.id,C,'died');else if(r<die+quit)succession(s,f.id,C,L.legit<20?'was forced out':'resigned');
  // pilgrims bring coin to the town of the seat
  if(f.seat>=0){const coin=Math.round((C.tot[f.id]||0)*.0005*(.5+(g.devout[f.seat]||0)));g.treasury[f.seat]+=coin;R.pilg[f.id]=coin;}}}

// ---- disputes and schisms ------------------------------------------------------------------------------------------------
// Courts that have a say: the faith is their state religion, or many of their people follow it, or they hold many of its faithful.
export function involved(s    ,d       ,C    ){const g=s.sim.game,out         =[];for(const [rt,m] of C.by                                  ){const n=m.get(d)||0,p=C.pop.get(rt)||1;if(isOfficial(g,peekLaw(g,rt),d)&&n>0||n>=p*.2||n>=(C.tot[d]||1)*.12)out.push(rt);}return out;}
// How a computer court leans in a quarrel within its faith.
function aiSide(s    ,d       ,rt       ,claim    ,aim       ){const w=s.world,g=s.sim.game,R=g.rel,f=g.faiths[d],host=f.seat>=0?sovereign(w,f.seat):null,ru=rulerOf(s,rt),tr=traits(ru),r=rng(w.settings.seed+'/side/'+d+'/'+rt+'/'+(claim.home??0))();
 if(claim.rt===rt)return 'new';if(host===rt&&aim!=='reform')return 'old';
 let v=(sovereign(w,claim.home)===rt?(claim.rt?2:1.2):0)+1.2*Math.exp(-km(w,capitalOf(w,g,rt),claim.home)/900)+(host?-opinion(g,rt,host)/40:0)+(claim.rt?opinion(g,rt,claim.rt)/40:0)+(f.leader?f.leader.corrupt*1.5:0)+(aim==='reform'&&tr.includes(4)?.8:0)-(tr.includes(5)?.6:0)-(tr.includes(2)?.4:0)+(R.back[d]?.[rt]==='yes'?2.5:R.back[d]?.[rt]==='no'?-2:0)+(r-.5);
 return v>1.4?'new':v<.5?'old':'neutral';}
function weigh(s    ,D    ,C    ){const g=s.sim.game,R=g.rel,f=g.faiths[D.d];let old=0,nw=0,neu=0,all=0;
 for(const rt of Object.keys(D.sides)){const pw=power(C,rt)*(D.mod?.[rt]??1)*(.5+.5*((C.by.get(rt)?.get(D.d)||0)/Math.max(1,C.pop.get(rt)||1)));all+=pw;const sd=D.sides[rt];if(sd==='new')nw+=pw;else if(sd==='old')old+=pw;else neu+=pw;}
 let near=0,tot=0;{const w=s.world;for(let i=0;i<w.provinces.length;i++){const v=(R.f[i][D.d]||0)*w.provinces[i].population;if(!v)continue;tot+=v;if(km(w,i,D.claim.home)<700)near+=v;}}
 const inst=.3*Math.max(all,1);nw+=inst*(tot?near/tot:0)*.7;old+=inst*clamp((f.legit||50)/100)*(D.aim==='reform'?.5:1);nw+=inst*((f.leader?.corrupt||0)*.8+(D.claim.rt?clamp((R.stand[D.claim.rt+'|'+D.d]||0)/100):0));
 const share=nw/Math.max(1e-9,nw+old);return {old,nw,neu,share};}
const NEED                      ={split:.33,authority:.55,reform:.45,autonomy:.3,structure:.5,national:.2};
export function startDispute(s    ,d       ,cause       ,claim    ,aim='split',extra    ={}){const w=s.world,g=s.sim.game,R=ensureRel(s),f=g.faiths[d];if(!f||f.extinct)return null;
 if(R.disp.some((x    )=>x.status==='open'&&x.d===d))return null;if(!extra.force&&((R.cool[d]&&s.sim.day-R.cool[d]<YEAR*4)||s.sim.day-(f.day||0)<YEAR*5))return null;delete extra.force;const C=census(s),inv=involved(s,d,C);if(claim.rt&&!inv.includes(claim.rt))inv.push(claim.rt);if(!inv.length)return null;
 const D    ={id:R.nd++,d,cause,aim,day:s.sim.day,ends:s.sim.day+Math.round((6+rng(w.settings.seed+'/dlen/'+d+'/'+s.sim.day)()*8)*MONTH),claim,sides:{},mod:{},status:'open',...extra};
 const pr=g.player&&!g.player.over?playerRoot(w,g):null;for(const rt of inv)D.sides[rt]=rt===pr&&claim.rt!==pr?'undecided':aiSide(s,d,rt,claim,aim);
 R.disp.push(D);log(s,d,`${f.name} is divided over ${CAUSE_TEXT[cause]||cause}${claim.rt?`; ${realmName(w,g,claim.rt)} backs ${claim.n}`:`, led by ${claim.n}`}.`);
 if(pr&&inv.includes(pr)&&claim.rt!==pr)notify(g,s.sim,'faith',claim.home??capitalOf(w,g,pr),`${f.name} is divided over ${CAUSE_TEXT[cause]||cause}. Your country has a say: choose a side in the Religion tab of Government before ${Math.round((D.ends-s.sim.day)/MONTH)} months pass.`);
 return D;}
export function disputeView(s    ,D    ){const C=census(s);return {...weigh(s,D,C),need:NEED[D.aim]??.33};}
function resolveDispute(s    ,D    ){const w=s.world,g=s.sim.game,R=g.rel,f=g.faiths[D.d],C=census(s),W=weigh(s,D,C),need=NEED[D.aim]??.33,pr=g.player&&!g.player.over?playerRoot(w,g):null;let text='';
 const backers=Object.keys(D.sides).filter(rt=>D.sides[rt]==='new'),loyal=Object.keys(D.sides).filter(rt=>D.sides[rt]==='old');
 const split=(cause       )=>{const nf=splitDenomination(s,D.d,D.claim.home,cause,D.claim.n,{legit:Math.round(20+70*W.share),leader:D.claim.rt&&seatful(f)?{...makeLeader(s,D.claim.rt,'claim/'+D.id,f),n:D.claim.n}:undefined});
  const moved=shareOut(s,D.d,nf.id,D.claim.home,D.sides,'d'+D.id);D.result=nf.id;
  for(const rt of backers){const law=peekLaw(g,rt);if(law&&isOfficial(g,law,D.d)&&!law.fam){law.off=nf.id;law.st[D.d]='recognized';}}
  for(const rt of loyal){const law=lawOf(g,rt);if(rulerOf(s,rt)?.tr?.includes(5)&&!law.st[nf.id])law.st[nf.id]='restricted';for(const b of backers)addOpinion(g,rt,b,-8);}
  return `${nf.name} is born: about ${Math.round(moved).toLocaleString('en')} believers follow it, ${backers.length} court${backers.length===1?'':'s'} recognise it.`;};
 if(W.share>=need){
  if(D.aim==='authority'){const was=f.seat;f.seat=capitalOf(w,g,D.claim.rt||sovereign(w,D.claim.home));f.leader={...makeLeader(s,D.claim.rt||sovereign(w,D.claim.home),'auth/'+D.id,f),n:D.claim.n};f.legit=Math.max(20,f.legit-10);D.status='authority';
   text=`${D.claim.n} is now head of ${f.name}${f.seat!==was?`, and its seat is at ${w.provinces[f.seat].name}`:''}.`;for(const rt of loyal)if(D.claim.rt)addOpinion(g,rt,D.claim.rt,-10);}
  else if(D.aim==='reform'){f.doc=shiftDoc(f.doc,rng(w.settings.seed+'/reform/'+D.id),1,1);f.legit=Math.min(100,f.legit+5);D.status='reformed';text=`${f.name} accepts the reforms.`;}
  else if(D.aim==='autonomy'){for(const rt of backers)R.auto[rt+'|'+D.d]=true;D.status='autonomy';text=`The clergy of ${backers.map(rt=>realmName(w,g,rt)).slice(0,3).join(', ')} now govern themselves within ${f.name}.`;}
  else if(D.aim==='structure'){f.struct=D.target;D.status='restructured';text=`${f.name} is now organised as ${STRUCTS[D.target].label.toLowerCase()}.`;}
  else{D.status='split';text=split(D.cause);}}
 else if(D.aim==='authority'&&W.share>=.33){D.status='split';text=`${D.claim.n} could not win the whole faith, and leads a rival one. `+split(D.cause);}
 else if(D.aim==='reform'&&W.share>=.3){D.status='split';text='The reformers would not wait. '+split('reform');}
 else{D.status='failed';text=`The challenge to ${f.name} failed (${Math.round(W.share*100)}% support against ${Math.round(need*100)}% needed).`;f.legit=Math.min(100,f.legit+3);
  if(D.claim.rt){for(const rt of loyal)addOpinion(g,rt,D.claim.rt,-6);if(D.claim.rt===pr)for(const i of realm(w,pr))g.stab[i]=clamp(g.stab[i]-3,0,100);}}
 D.share=W.share;D.closed=s.sim.day;log(s,D.d,text);if(pr&&D.sides[pr]!==undefined){notify(g,s.sim,'faith',D.claim.home??0,text);}R.cool[D.d]=s.sim.day;R.ver++;return text;}
export const DISPUTE_CHOICES                      ={old:'Support the existing leadership',new:'Support the challenger',loyal:'Stay loyal to the faith as it is',reform:'Demand reforms',autonomy:'Negotiate autonomy for your clergy',seat:'Set up a competing seat in your country',independence:'Declare religious independence',reconcile:'Attempt reconciliation'};
export function chooseInDispute(s    ,id       ,choice       ){const w=s.world,g=s.sim.game,R=ensureRel(s),D=R.disp.find((x    )=>x.id===id&&x.status==='open'),me=playerRoot(w,g);if(!D)throw Error('That dispute is over.');if(D.sides[me]===undefined)throw Error('Your country has no say in it.');
 const f=g.faiths[D.d];D.mine=choice;
 switch(choice){case 'old':D.sides[me]='old';D.mod[me]=1;return `You back ${f.leader?f.leader.n+' and ':''}the leadership of ${f.name}.`;
  case 'new':D.sides[me]='new';D.mod[me]=1;if(D.claim.rt)addOpinion(g,me,D.claim.rt,4);return `You back ${D.claim.n}.`;
  case 'loyal':D.sides[me]='old';D.mod[me]=.5;return 'You stay loyal to the faith as it is, without taking a loud part.';
  case 'reform':D.sides[me]='new';D.mod[me]=1;if(D.aim==='split')D.aim='reform';return 'You demand reforms. If enough countries join you the faith changes; if not, the reformers may go their own way.';
  case 'autonomy':D.sides[me]='new';D.aim=D.aim==='split'?'autonomy':D.aim;D.mod[me]=1;return 'You ask that your clergy govern themselves within the faith.';
  case 'seat':D.claim={rt:me,home:capitalOf(w,g,me),n:rulerName(s,me)};D.aim='authority';D.sides[me]='new';D.mod[me]=1;return `You claim the leadership of ${f.name} for a seat at ${w.provinces[capitalOf(w,g,me)].name}. Win over ${Math.round(NEED.authority*100)}% of the faith's weight, or settle for a rival faith of your own.`;
  case 'independence':return proceedClaim(s,D.d,'national');
  case 'reconcile':{const W=weigh(s,D,census(s));const C=census(s);const mine=power(C,me);if((W.neu+mine)/(W.old+W.nw+W.neu+1e-9)>=.3&&f.legit>=35){D.status='reconciled';D.closed=s.sim.day;for(const a of Object.keys(D.sides))for(const b of Object.keys(D.sides))if(a<b)addOpinion(g,a,b,3);log(s,D.d,`${realmName(w,g,me)} brought the quarrel in ${f.name} to an end.`);return 'The quarrel is settled. Both sides think better of you.';}
   D.sides[me]='neutral';return 'Neither side will listen yet: too few countries stand between them, or the faith\'s leadership is too weak.';}}
 throw Error('Unknown choice');}
const rulerName=(s    ,rt       )=>{const ru=rulerOf(s,rt);return ru?`${ru.n} ${ru.f}`:realmName(s.world,s.sim.game,rt);};
function disputesMonth(s    ,C    ){const w=s.world,g=s.sim.game,R=g.rel,day=s.sim.day,r=rng(w.settings.seed+'/disputes/'+day);
 for(const D of R.disp)if(D.status==='open'&&day>=D.ends)resolveDispute(s,D);
 if(R.disp.length>120)R.disp=R.disp.filter((D    )=>D.status==='open'||day-(D.closed||0)<YEAR*30).slice(-120);
 // new quarrels: rarer in small faiths and in the first years after the last one
 for(const f of g.faiths){if(f.extinct)continue;const n=C.tot[f.id]||0;if(n<C.world*.015)continue;if(R.cool[f.id]&&day-R.cool[f.id]<YEAR*6)continue;if(day-(f.day||0)<YEAR*8)continue;
  const c=STRUCTS[f.struct]?.c??.5,towns=w.provinces.reduce((t       ,_    ,i       )=>t+((R.f[i][f.id]||0)>.2?1:0),0),p=.0016*(1+towns/50)*(.6+(1-c)*.6+(f.leader?.corrupt||0));
  if(r()>=p)continue;const inv=involved(s,f.id,C);if(!inv.length)continue;
  const host=f.seat>=0?sovereign(w,f.seat):null,far=inv.filter(rt=>rt!==host).sort((a,b)=>(C.by.get(b)?.get(f.id)||0)-(C.by.get(a)?.get(f.id)||0));
  const causes=['doctrine','reform','regional'];if(f.leader?.corrupt>.55)causes.push('corruption','corruption');if(c>=.55&&far.length)causes.push('seat','central');if(host&&peekLaw(g,host)?.regs.appoint==='state')causes.push('interference');
  const cause=causes[Math.floor(r()*causes.length)],who=far[0];
  if(who&&r()<.6){startDispute(s,f.id,cause,{rt:who,home:capitalOf(w,g,who),n:rulerName(s,who)},cause==='seat'||cause==='central'?'authority':cause==='reform'?'reform':'split');}
  else{let best=-1,bv=0;for(let i=0;i<w.provinces.length;i++){const v=(R.f[i][f.id]||0)*(f.seat>=0?km(w,i,f.seat):1);if(v>bv){bv=v;best=i;}}
   if(best>=0){const p0=w.provinces[best],c0=p0.shares[0].indexOf(Math.max(...p0.shares[0])),b=nameBank(w.settings.seed,c0),rr=rng(w.settings.seed+'/preacher/'+f.id+'/'+day);startDispute(s,f.id,cause,{rt:null,home:best,n:`${b.given[Math.floor(rr()*b.given.length)]} of ${p0.name}`},cause==='reform'?'reform':'split');}}}}

// ---- claims of your own -----------------------------------------------------------------------------------------------------
// Before breaking away (or claiming to lead a faith): who backs you, who stands against you, and what would follow.
export function claimView(s    ,d       ,aim                               ){const w=s.world,g=s.sim.game,R=ensureRel(s),C=census(s),me=playerRoot(w,g),f=g.faiths[d];if(!f||f.extinct)throw Error('No such faith');
 const inv=involved(s,d,C);if(!inv.includes(me))inv.push(me);const claim={rt:me,home:capitalOf(w,g,me),n:rulerName(s,me)};
 const D    ={d,aim,claim,sides:{},mod:{}};const rows      =[];
 for(const rt of inv){const asked=R.back[d]?.[rt];const side=rt===me?'new':asked==='yes'?'new':asked==='no'?'old':aiSide(s,d,rt,claim,aim==='national'?'split':aim);D.sides[rt]=side;
  rows.push({rt,name:realmName(w,g,rt),side,asked:!!asked,power:power(C,rt),followers:Math.round(C.by.get(rt)?.get(d)||0),why:rt===me?'your country':asked?'gave you an answer':side==='new'?'leans your way':side==='old'?'loyal to the present leadership':'undecided'});}
 const W=weigh(s,D,C),need=NEED[aim==='national'?'national':aim]??.33,tot=W.old+W.nw+W.neu;
 let followers=0;for(let i=0;i<w.provinces.length;i++){const v=R.f[i][d];if(!v)continue;const side=D.sides[sovereign(w,i)];followers+=v*w.provinces[i].population*clamp(.04+(side==='new'?.42:side==='neutral'?.14:.02)+.38*Math.exp(-km(w,i,claim.home)/650),0,.88);}
 const short=W.share<need,heretic=W.share<need*.6;
 const recog=rows.filter(x=>x.side==='new').map(x=>x.name),cond=rows.filter(x=>x.side==='old'&&(rulerOf(s,x.rt)?.tr?.includes(5)||hostility(g,realmFaith(s,x.rt),d)>.3||heretic)).map(x=>x.name);
 const more=short?Math.max(0,(need*(W.old+W.nw)-W.nw)/(1-need)):0,ex=rows.filter(x=>x.side!=='new').sort((a,b)=>Math.abs(a.power-more)-Math.abs(b.power-more))[0];
 const cons=short?[heretic?'Other countries and the faith\'s leaders will call you a heretic: condemnation, broken friendships and perhaps a holy war against you.':'Many countries will not recognise your claim; expect cold relations with the loyal ones.','Believers in your own towns who stay loyal resent it (stability falls).','Your standing as a ruler suffers.']:aim==='authority'?['The seat of the faith comes to your capital: pilgrims, coin and influence over the faith.','The present leadership\'s host will be your enemy.']:['A new faith with its own head, recognised by those who back you.','Its believers in loyal countries may face restrictions.'];
 return {rows:rows.sort((a,b)=>b.power-a.power),share:W.share,need,short,heretic,followers:Math.round(followers),legit:Math.round(20+70*W.share)-(heretic?20:0),recog,cond,more:tot?more/tot:0,example:ex?.name||'',cons};}
export function approach(s    ,d       ,rt       ,gift=0){const w=s.world,g=s.sim.game,R=ensureRel(s),me=playerRoot(w,g);const k=d+'|'+rt;if(R.asked[k]&&s.sim.day-R.asked[k]<YEAR)throw Error('You asked them less than a year ago.');
 if(gift>0){const paid=payCoin(s,me,gift);if(paid<gift)throw Error('Your treasuries cannot pay that gift.');g.treasury[capitalOf(w,g,rt)]+=paid;}
 R.asked[k]=s.sim.day;const f=g.faiths[d],host=f.seat>=0?sovereign(w,f.seat):null,inc=realm(w,rt).reduce((t       ,i       )=>t+w.provinces[i].population,0)*.02,r=rng(w.settings.seed+'/approach/'+k+'/'+s.sim.day)();
 const v=.3+opinion(g,rt,me)/80+(host&&host!==rt?-opinion(g,rt,host)/100:0)+(gift>0?Math.min(.35,gift/Math.max(50,inc*12)):0)-(rulerOf(s,rt)?.tr?.includes(5)?.2:0)-(rt===host?.6:0)+(f.leader?.corrupt||0)*.3;
 (R.back[d]??={})[rt]=r<v?'yes':'no';return r<v?`${realmName(w,g,rt)} will back you.`:`${realmName(w,g,rt)} will not back you.`;}
export function financeClergy(s    ,d       ,coin       ){const w=s.world,g=s.sim.game,R=ensureRel(s),me=playerRoot(w,g);if(!(coin>0))throw Error('Choose an amount');const paid=payCoin(s,me,coin);if(paid<coin)throw Error('Your treasuries cannot pay that.');
 const C=census(s),scale=Math.max(60,(C.tot[d]||0)/400),k=me+'|'+d;R.stand[k]=clamp((R.stand[k]||0)+paid/scale*10,0,100);const f=g.faiths[d];f.legit=Math.min(100,f.legit+paid/scale);const cap=capitalOf(w,g,me);R.inst[cap+':'+d]=Math.min(3,(R.inst[cap+':'+d]||0)+.2);
 return `The clergy of ${f.name} are grateful: your standing with them is ${Math.round(R.stand[k])} of 100.`;}
export function proceedClaim(s    ,d       ,aim                               ){const w=s.world,g=s.sim.game,R=ensureRel(s),me=playerRoot(w,g),V=claimView(s,d,aim),f=g.faiths[d],cap=capitalOf(w,g,me);
 const sides                      ={};for(const r of V.rows)sides[r.rt]=r.side;let text='';
 if(aim==='authority'&&!V.short){const host=f.seat>=0?sovereign(w,f.seat):null;f.seat=cap;f.leader={...makeLeader(s,me,'claim/'+s.sim.day,f),n:rulerName(s,me)+'\'s chosen'};f.legit=Math.max(25,V.legit);if(host&&host!==me)addOpinion(g,host,me,-30);
  text=`You are recognised as the authority of ${f.name}. Its seat is now ${w.provinces[cap].name}.`;log(s,d,`${realmName(w,g,me)} took the leadership of ${f.name}; its seat moved to ${w.provinces[cap].name}.`);}
 else{const cause=aim==='national'?'national':aim==='authority'?'claim':'claim';const nf=splitDenomination(s,d,cap,cause,rulerName(s,me),{legit:Math.max(5,V.legit),struct:aim==='national'?'national':undefined});
  shareOut(s,d,nf.id,cap,sides,'claim'+nf.id);const law=lawOf(g,me);if(isOfficial(g,law,d)||law.off<0){law.mode=law.mode==='none'?'official':law.mode;law.off=nf.id;law.fam=false;if(law.st[d]!=='illegal')law.st[d]='recognized';}R.pers[me]={id:rulerOf(s,me)?.id??0,d:nf.id};
  if(V.heretic){R.heretic[nf.id]=true;R.ver++;for(const r of V.rows)if(r.side==='old'){addOpinion(g,r.rt,me,-15);}for(const i of realm(w,me))g.stab[i]=clamp(g.stab[i]-8*(R.f[i][d]||0)-3,0,100);}
  else if(V.short){for(const r of V.rows)if(r.side==='old')addOpinion(g,r.rt,me,-6);for(const i of realm(w,me))g.stab[i]=clamp(g.stab[i]-4*(R.f[i][d]||0),0,100);}
  for(const r of V.rows)if(r.side==='new'&&r.rt!==me){const l2=lawOf(g,r.rt);if(isOfficial(g,l2,d)&&!l2.fam)l2.off=nf.id;}
  text=`You founded ${nf.name}.${V.heretic?' Most of the faithful call you a heretic.':V.short?' Many countries refuse to recognise it.':' It is widely recognised.'}`;}
 const open=R.disp.find((x    )=>x.status==='open'&&x.d===d&&x.claim?.rt===me);if(open){open.status='split';open.closed=s.sim.day;}
 R.cool[d]=s.sim.day;R.ver++;return text;}

// ---- seats and leaders: what a court can do ---------------------------------------------------------------------------------
export function requestSeat(s    ,d       ){const w=s.world,g=s.sim.game,R=ensureRel(s),me=playerRoot(w,g),f=g.faiths[d],C=census(s);if(!seatful(f))throw Error('This faith has no central seat.');
 const k='seat|'+d;if(R.asked[k]&&s.sim.day-R.asked[k]<YEAR*2)throw Error('You asked less than two years ago.');R.asked[k]=s.sim.day;const host=f.seat>=0?sovereign(w,f.seat):null;if(host===me)throw Error('The seat is already in your country.');
 const score=(rt            )=>rt?((C.by.get(rt)?.get(d)||0)/Math.max(1,C.tot[d]||1))*100+(R.stand[rt+'|'+d]||0)+(R.seatBack[d]?.[rt]||0)+(isOfficial(g,peekLaw(g,rt),d)?15:0):0;
 const a=score(me),b=score(host);if(a>b*1.15){const was=f.seat;f.seat=capitalOf(w,g,me);f.legit=Math.max(0,f.legit-5);if(host)addOpinion(g,host,me,-25);log(s,d,`The seat of ${f.name} moved to ${w.provinces[f.seat].name} at the request of ${realmName(w,g,me)}.`);return `The seat of ${f.name} moves from ${was>=0?w.provinces[was].name:'nowhere'} to ${w.provinces[f.seat].name}.`;}
 if(host)addOpinion(g,host,me,-5);return `Refused: the leaders of ${f.name} weigh your claim at ${Math.round(a)} against ${Math.round(b)} for ${host?realmName(w,g,host):'the present seat'}. More of its faithful in your country, standing with its clergy and other countries' backing would change that.`;}
export function backSeatClaim(s    ,d       ,rt       ){const w=s.world,g=s.sim.game,R=ensureRel(s),me=playerRoot(w,g),C=census(s);(R.seatBack[d]??={})[rt]=(R.seatBack[d][rt]||0)+Math.round(power(C,me)/Math.max(1,power(C,rt))*10);addOpinion(g,rt,me,5);return `You back ${realmName(w,g,rt)}'s claim to the seat of ${g.faiths[d].name}.`;}
export function backCandidate(s    ,d       ,rt       ,coin       ){const w=s.world,g=s.sim.game,R=ensureRel(s),me=playerRoot(w,g);const paid=payCoin(s,me,coin);if(paid<coin)throw Error('Your treasuries cannot pay that.');(R.backC[d]??={})[rt]=(R.backC[d][rt]||0)+paid/10;return `When ${g.faiths[d].leader?.n||'the head'} of ${g.faiths[d].name} is gone, a candidate from ${realmName(w,g,rt)} is more likely to follow.`;}
export function changeStructure(s    ,d       ,st       ){const w=s.world,g=s.sim.game,R=ensureRel(s),me=playerRoot(w,g),f=g.faiths[d];if(!STRUCTS[st])throw Error('Unknown structure');if(f.struct===st)throw Error('It is already organised that way.');
 const stand=R.stand[me+'|'+d]||0,host=f.seat>=0?sovereign(w,f.seat):null;if(stand<20&&host!==me)throw Error('You need more standing with its clergy first (finance its institutions).');
 const D=startDispute(s,d,'central',{rt:me,home:capitalOf(w,g,me),n:rulerName(s,me)},'structure',{target:st,force:true});if(!D)throw Error('The faith is already divided; wait until that is settled.');return `You propose that ${f.name} be organised as ${STRUCTS[st].label.toLowerCase()}. Its countries will decide within the year.`;}
export function challengeAuthority(s    ,d       ){const w=s.world,g=s.sim.game,me=playerRoot(w,g),D=startDispute(s,d,'challenge',{rt:me,home:capitalOf(w,g,me),n:rulerName(s,me)},'authority',{force:true});if(!D)throw Error('The faith is already divided; wait until that is settled.');return `You challenge the leadership of ${g.faiths[d].name}. Win over its courts.`;}
// Two branches that see each other as one faith can become one again; the smaller rejoins the larger.
export function reunify(s    ,a       ,b       ,force=false){const w=s.world,g=s.sim.game,R=ensureRel(s),C=census(s);const fa=g.faiths[a],fb=g.faiths[b];if(!fa||!fb||fa.extinct||fb.extinct||a===b)throw Error('Choose two living faiths.');if(rootOf(g,a)!==rootOf(g,b))throw Error('Only branches of the same religion can reunite.');
 const p=Math.min(perceive(g,a,b),perceive(g,b,a));const [big,small]=(C.tot[a]||0)>=(C.tot[b]||0)?[a,b]:[b,a];
 if(!force){const backers=[...C.by.keys()].filter(rt=>isOfficial(g,peekLaw(g,rt),small)),me=g.player&&!g.player.over?playerRoot(w,g):null;const yes=backers.filter(rt=>rt===me||opinion(g,rt,me||'')/100+p-hostility(g,small,big)>.55).length;
  if(p<.45||yes<backers.length*.5)throw Error(`The followers of ${g.faiths[small].name} will not rejoin ${g.faiths[big].name}${p<.45?': they see each other as too far apart':': too few of the countries that hold it agree'}.`);}
 for(let i=0;i<w.provinces.length;i++){if(R.f[i][small]){moveShare(g,i,small,big,R.f[i][small]);sync(g,i);}}
 g.faiths[small].extinct=s.sim.day;g.faiths[small].merged=big;g.faiths[small].leader=null;g.faiths[small].seat=-1;
 for(const rt of Object.keys(R.law)){const law=R.law[rt];if(law.off===small)law.off=big;}
 delete R.feud[fkey(a,b)];log(s,big,`${g.faiths[small].name} rejoined ${g.faiths[big].name}.`);R.ver++;return `${g.faiths[small].name} rejoins ${g.faiths[big].name}.`;}

// ---- holy war ------------------------------------------------------------------------------------------------------------------
export function holyView(s    ,rt       ,target       ){const w=s.world,g=s.sim.game,R=ensureRel(s),C=census(s),mine=realmFaith(s,rt),theirs=realmFaith(s,target),why         =[];
 if(mine<0)return {ok:false,why:['Your country has no faith to fight for.'],share:0,need:.4,endorse:false,supporters:[]            ,against:[]            };
 const persecute=['restricted','illegal'].includes(statusOf(g,target,mine))&&realm(w,target).some((i       )=>(R.f[i][mine]||0)>.05),heretic=R.heretic[theirs]&&rootOf(g,theirs)===rootOf(g,mine),p=theirs>=0?perceive(g,mine,theirs):0;
 const sites=holySites(g,mine),tr=realm(w,target),held=theirs>=0&&rootOf(g,theirs)!==rootOf(g,mine)&&sites.some((x       )=>tr.includes(x));const just=persecute||heretic||held||(theirs>=0&&p<.5);if(!just)why.push(theirs<0?'They hold no organised faith and do not persecute yours.':'Your faith sees theirs as its own; there is no religious cause.');
 const f=g.faiths[mine],host=f.seat>=0?sovereign(w,f.seat):null,stand=R.stand[rt+'|'+mine]||0;
 const endorse=!seatful(f)||!f.leader?null:(host===rt||stand>=35||persecute&&stand>=15||f.leader.corrupt>.6&&stand>=20);
 const sup         =[],ag         =[];let ws=power(C,rt),wa=0;
 for(const o of C.pop.keys()){if(o===rt||o===target)continue;const of=realmFaith(s,o);if(of<0||perceive(g,of,mine)<.5)continue;const lean=opinion(g,o,target)<0||(theirs>=0&&perceive(g,of,theirs)<.3)||persecute;if(lean&&opinion(g,o,rt)>-20){sup.push(o);ws+=power(C,o);}else{ag.push(o);wa+=power(C,o);}}
 const share=ws/Math.max(1e-9,ws+wa),need=.4;
 if(endorse===false)why.push(`${f.leader.n}, head of ${f.name}, will not bless it (your standing with its clergy is ${Math.round(stand)}).`);
 if(share<need)why.push(`Only ${Math.round(share*100)}% of the countries of your faith would stand behind it (${Math.round(need*100)}% needed).`);
 return {ok:just&&endorse!==false&&share>=need,why,share,need,endorse:!!endorse,supporters:sup,against:ag};}
export function holyDeclared(s    ,a       ,b       ){const w=s.world,g=s.sim.game,R=ensureRel(s),v=holyView(s,a,b),mine=realmFaith(s,a);for(const o of v.supporters){addOpinion(g,o,a,6);addOpinion(g,o,b,-8);}
 for(const i of realm(w,a))if((R.f[i][mine]||0)>.5)g.stab[i]=clamp(g.stab[i]+3,0,100);log(s,mine,`${realmName(w,g,a)} declared a holy war on ${realmName(w,g,b)}${v.supporters.length?`, blessed and backed by ${v.supporters.length} court${v.supporters.length===1?'':'s'}`:''}.`);}

// ---- what it does to a town's mood (fairness) ------------------------------------------------------------------------------
// ---- holy sites and the custodians of the seats --------------------------------------------------------------------------
// A faith's holy places: where its religion began, where it itself began, and its seat. Rulers who hold them gain by it;
// believers ruled there by another religion have a grievance.
export function holySites(g    ,d       ){const f=g.faiths[d];if(!f)return []            ;const out=new Set        ();const add=(x    )=>{if(typeof x==='number'&&x>=0)out.add(x);};
 add(g.faiths[f.root??d]?.home);add(g.faiths[rootOf(g,d)]?.home);add(f.home);add(f.seat);return [...out];}
// The ruler whose realm holds a faith's seat is its custodian, and can lean on its head. Each lever has a price.
export const CUSTODY                                                      ={
 bless:{label:'Ask for a blessing on your rule',says:'The head of the faith blesses your reign: towns of this faith in your country are content for five years. If the head is corrupt it comes cheap but the faithful notice.',cool:3},
 condemn:{label:'Have them condemn a ruler',says:'The head of the faith denounces a ruler: that ruler\'s towns of this faith grow restless for three years and its countries think less of them. The faith looks political and loses standing.',cool:2},
 offerings:{label:'Take a share of the offerings',says:'Three years of pilgrims\' coin now. The faith loses standing and prestige, and its countries resent you.',cool:3},
 depose:{label:'Replace the head with your own man',says:'Your candidate takes the seat. The faith loses much standing, its countries resent you, and the faithful may refuse him.',cool:5},
 endow:{label:'Endow the seat',says:'Pay for the seat\'s upkeep and building. The faith gains standing and prestige, and its clergy favour you.',cool:1}};
export function custodyOf(s    ,rt       ){const w=s.world,g=s.sim.game,R=g.rel;if(!R)return []         ;const mine=new Set(realm(w,rt));
 return g.faiths.filter((f    )=>!f.extinct&&seatful(f)&&f.seat>=0&&mine.has(f.seat)).map((f    )=>({d:f.id,acts:Object.keys(CUSTODY).map(k=>({k,...CUSTODY[k],no:custodyRefusal(s,rt,f.id,k)}))}));}
export function custodyRefusal(s    ,rt       ,d       ,k       ,target             )            {const w=s.world,g=s.sim.game,R=g.rel,f=g.faiths[d];if(!f||f.extinct)return 'That faith is gone.';
 if(!(f.seat>=0)||sovereign(w,f.seat)!==rt)return 'Its seat is not in your country.';const last=R.cool['cust|'+rt+'|'+d+'|'+k];if(last!==undefined&&(s.sim.day-last)/YEAR<CUSTODY[k].cool)return `You did this less than ${CUSTODY[k].cool} year${CUSTODY[k].cool>1?'s':''} ago.`;
 if((k==='bless'||k==='condemn'||k==='depose')&&!f.leader)return 'The faith has no head just now.';if(k==='offerings'&&!(R.pilg[d]>0))return 'No pilgrims\' coin comes to the seat yet.';
 if(k==='endow'&&(g.treasury[capitalOf(w,g,rt)]||0)<endowCost(s,d))return `Endowing the seat costs ${endowCost(s,d)} coin.`;
 if(k==='condemn'&&target!==undefined&&(!target||target===rt))return 'Choose another ruler.';return null;}
export const endowCost=(s    ,d       )=>Math.max(60,Math.round(((s.sim.game.rel?.tot?.[d]??census(s).tot[d])||0)*.004));
export function custodyAct(s    ,rt       ,d       ,k       ,target            =null){const w=s.world,g=s.sim.game,R=ensureRel(s),f=g.faiths[d],no=custodyRefusal(s,rt,d,k,k==='condemn'?target:undefined);if(no)throw Error(no);
 const C=census(s),courts=[...C.by.keys()].filter(o=>o!==rt&&(realmFaith(s,o)===d||(C.by.get(o)?.get(d)||0)>(C.pop.get(o)||1)*.3)),who=realmName(w,g,rt),day=s.sim.day;R.cool['cust|'+rt+'|'+d+'|'+k]=day;R.ver++;let text='';
 if(k==='bless'){R.bless??={};R.bless[rt+'|'+d]=day+5*YEAR;const c=f.leader.corrupt||0;f.legit=clamp(f.legit-(c>.5?4:1),0,100);R.stand[rt+'|'+d]=(R.stand[rt+'|'+d]||0)+3;text=`${f.leader.n}, head of ${f.name}, blessed the reign of ${who}.`;}
 else if(k==='condemn'){R.condemn??={};R.condemn[target+'|'+d]=day+3*YEAR;f.legit=clamp(f.legit-5,0,100);addOpinion(g,target ,rt,-30);for(const o of courts)if(o!==target)addOpinion(g,o,target ,-10);text=`${f.leader.n}, head of ${f.name}, condemned the ruler of ${realmName(w,g,target )}, at the urging of ${who}.`;
  if(g.player&&!g.player.over&&target===playerRoot(w,g))notify(g,s.sim,'faith',capitalOf(w,g,target ),`The head of ${f.name} has condemned you, at the urging of ${who}. Your towns of that faith will be restless for three years.`);}
 else if(k==='offerings'){const coin=Math.round((R.pilg[d]||0)*36);g.treasury[capitalOf(w,g,rt)]+=coin;f.legit=clamp(f.legit-6,0,100);f.prestige=Math.max(0,(f.prestige||0)-3);for(const o of courts)addOpinion(g,o,rt,-5);text=`${who} took ${coin} coin from the offerings of ${f.name}.`;}
 else if(k==='depose'){const old=f.leader.n;f.leader={...makeLeader(s,rt,'depose/'+d+'/'+day,f),n:rulerName(s,rt)+'\'s man'};f.leader.n=makeLeader(s,rt,'depose/'+d+'/'+day,f).n;f.legit=clamp(f.legit-12,0,100);for(const o of courts)addOpinion(g,o,rt,-8);
  text=`${who} removed ${old} as head of ${f.name} and put ${f.leader.n} in his place.`;if(rng(w.settings.seed+'/depose/'+d+'/'+day)()<.45){const rival=courts.sort((a,b)=>(C.by.get(b)?.get(d)||0)-(C.by.get(a)?.get(d)||0))[0];if(rival)try{startDispute(s,d,'interference',{rt:rival,home:capitalOf(w,g,rival),n:old},'authority',{force:true});text+=' The faithful of '+realmName(w,g,rival)+' refuse him.';}catch{}}}
 else if(k==='endow'){const cost=endowCost(s,d);g.treasury[capitalOf(w,g,rt)]-=cost;f.legit=clamp(f.legit+4,0,100);f.prestige=(f.prestige||0)+4;R.stand[rt+'|'+d]=(R.stand[rt+'|'+d]||0)+8;text=`${who} endowed the seat of ${f.name} (${cost} coin).`;}
 log(s,d,text);return text;}
// What holding holy places and leaning on a faith means for the mood of a town.
function custodyMood(s    ,i       ,out                  ){const w=s.world,g=s.sim.game,R=g.rel,rt=sovereign(w,i),F=R.f[i],day=s.sim.day;
 for(const k in F){const d=+k,sh=F[k];if(sh<.15)continue;
  if(R.bless?.[rt+'|'+d]>day)out.push(['their ruler blessed by the head of their faith',5*sh]);
  if(R.condemn?.[rt+'|'+d]>day)out.push(['their ruler condemned by the head of their faith',-10*sh]);
  const sites=holySites(g,d);if(sites.length){const mine=realm(w,rt);if(sites.some((x       )=>mine.includes(x)))out.push(['their ruler keeps their holy places',3*sh]);
   else{const held=sites.map((x       )=>sovereign(w,x)).filter((o       )=>{const of=realmFaith(s,o);return of>=0&&rootOf(g,of)!==rootOf(g,d);});if(held.length)out.push(['their holy places held by another religion',-3*sh]);}}}}
// The computer courts lean on the seats they hold, as their rulers' natures suggest.
function aiCustody(s    ,month       ,C    ){const w=s.world,g=s.sim.game,pr=g.player&&!g.player.over?playerRoot(w,g):null;const seats=new Set        ();for(const f of g.faiths)if(!f.extinct&&seatful(f)&&f.seat>=0)seats.add(sovereign(w,f.seat));
 for(const rt of seats){if(rt===pr||(hash(rt)+month)%6!==0)continue;const r=rng(w.settings.seed+'/aicust/'+rt+'/'+month),tr=traits(rulerOf(s,rt)),W=ensureWar(g);
  for(const c of custodyOf(s,rt)){const ok=(k       )=>!c.acts.find((a    )=>a.k===k).no;
   const foe=openOf(W.wars).filter((x    )=>x.open&&(x.a===rt||x.b===rt)).map((x    )=>x.a===rt?x.b:x.a).find((o       )=>(C.by.get(o)?.get(c.d)||0)>0);
   try{if(foe&&ok('condemn')&&r()<.5)custodyAct(s,rt,c.d,'condemn',foe);else if(tr.includes(5)&&ok('endow')&&r()<.4)custodyAct(s,rt,c.d,'endow');else if(ok('bless')&&r()<.25)custodyAct(s,rt,c.d,'bless');else if(tr.includes(3)&&ok('offerings')&&r()<.3)custodyAct(s,rt,c.d,'offerings');else if(tr.includes(3)&&tr.includes(0)&&ok('depose')&&r()<.06)custodyAct(s,rt,c.d,'depose');}catch{}}}}

export function faithMoodTerms(s    ,i       )                  {const w=s.world,g=s.sim.game,R=g.rel;if(!R?.f)return [];const rt=sovereign(w,i),F=R.f[i],out                  =[];const law=peekLaw(g,rt);
 const rf=rulerFaith(s,rt),top=topFaith(g,i);
 if(top.d>=0&&top.share>=.5&&rf>=0&&rf!==top.d){const p=perceive(g,top.d,rf),fam=rootOf(g,top.d)===rootOf(g,rf);out.push(['a ruler of another faith',-(!fam||p<APART?8:p<.5?10:3)*top.share]);}
 if(law){let rs=0,il=0,off=0;for(const k in F){const st=statusOf(g,rt,+k);if(st==='restricted')rs+=F[k];else if(st==='illegal')il+=F[k];else if(st==='official')off+=F[k];}
  if(rs)out.push(['their faith restricted',-rs*12]);if(il)out.push(['their faith forbidden',-il*30]);if(law.off>=0&&off>=.5)out.push(['their faith honoured by the state',4]);
  if(law.regs.worship!=='free'){const non=1-off;if(non>0)out.push(['worship controlled by the state',-non*(law.regs.worship==='state'?8:3)]);}
  const P=w.provinces[i].populationShares||w.provinces[i].shares;let lr=0,li=0,cr=0,ci=0;for(const k in law.lang){const v=P?.[1]?.[+k]||0;if(law.lang[k]==='illegal')li+=v;else lr+=v;}for(const k in law.cult){const v=P?.[0]?.[+k]||0;if(law.cult[k]==='illegal')ci+=v;else cr+=v;}
  if(lr+li)out.push(['their tongue forbidden or restricted',-(li*30+lr*10)]);if(cr+ci)out.push(['their customs forbidden or restricted',-(ci*30+cr*10)]);}
 if(rf>=0&&R.heretic[rf]&&top.d>=0&&top.d!==rf&&rootOf(g,top.d)===rootOf(g,rf))out.push(['a ruler the faithful call a heretic',-6*top.share]);
 custodyMood(s,i,out);
 return out;}

// ---- the month -----------------------------------------------------------------------------------------------------------------
export function faithMonth(s    ,month       ){{const it=faithSteps(s,month);while(!it.next().done);}}
export function* faithSteps(s    ,month       )                          {const w=s.world,g=s.sim.game,R=ensureRel(s),n=w.provinces.length,adj=adjacency(w),day=s.sim.day;R.ver++;
 let C=census(s);refreshRulers(s,C);
 const prest                      ={};for(const f of g.faiths)if(!f.extinct){const v=Math.round(100*Math.sqrt((C.tot[f.id]||0)/Math.max(1,C.world))+(f.seat>=0?10:0)+(f.legit||50)*.2);f.prestige=Math.round(((f.prestige||10)*.9+v*.1)*10)/10;prest[f.id]=.6+.8*clamp(f.prestige/50);}
 yield;leadersMonth(s,C);yield;
 const owner=C.owner,laws=R.law,seatAt                        ={};for(const f of g.faiths)if(!f.extinct&&f.seat>=0)(seatAt[f.seat]??=[]).push(f.id);
 const off                      ={};for(const rt of Object.keys(laws))if(laws[rt].off>=0&&!g.faiths[laws[rt].off]?.extinct)off[rt]=laws[rt].off;
 for(let i=0;i<n;i++){if(i%60===59)yield;const F=R.f[i],pop=w.provinces[i].population,rt=owner[i],law=laws[rt],dv=g.devout[i]||0;
  // contact with neighbours, holy places and the state
  const press                      ={},nb=adj[i]||[];for(const j of nb){const Fj=R.f[j];for(const k in Fj)press[k]=(press[k]||0)+Fj[k]/nb.length;}
  for(const j of [i,...nb])for(const k of seatAt[j]||[])if((R.f[j][k]||0)>0)press[k]=(press[k]||0)+.3;
  if(off[rt]!==undefined){press[off[rt]]=(press[off[rt]]||0)+(law.regs.fund==='state'?.3:.1)+(law.regs.edu==='state'?.1:0);}
  for(const k in press){const d=+k,f=g.faiths[d];if(!f||f.extinct)continue;const amt=.011*press[k]*(prest[d]??1)*(STF[statusOf(g,rt,d)]??1)*(1.1-dv*.5);if(amt>1e-6)convert(s,i,d,amt*Math.max(0,1-(F[d]||0)));}
  // families and marriages draw minorities toward the faith of most of the town; folk believers join the organised faith
  const top=topFaith(g,i);if(top.d>=0&&top.share>=.5)for(const k of Object.keys(F)){const d=+k;if(d===top.d)continue;moveShare(g,i,d,top.d,F[d]*.0025*(.4+perceive(g,d,top.d))*(['restricted','illegal'].includes(statusOf(g,rt,d))?1.5:1));}
  if(top.d>=0)convert(s,i,top.d,Math.max(0,1-sum(F))*.012*(top.share+.1));
  // temples and mission houses keep small communities growing by themselves
  for(const k of Object.keys(F)){const key=i+':'+k,L=R.inst[key];if(!L)continue;const st=statusOf(g,rt,+k);if(st!=='illegal'&&st!=='restricted')convert(s,i,+k,.004*Math.min(2,L)*(1-(F[k]||0)));R.inst[key]=L*(st==='illegal'?.9:.995);if(R.inst[key]<.02)delete R.inst[key];}
  // Only actual conversions change affiliation. Public concealment is tracked separately.
  if(law){for(const k of Object.keys(F)){const d=+k,st=statusOf(g,rt,d);let rate=st==='illegal'?.005:st==='restricted'?.0015:0;if(!isOfficial(g,law,d))rate+=law.regs.worship==='state'?.0005:law.regs.worship==='regulated'?.0002:0;
    if(rate>0){const to=off[rt];if(to!==undefined&&to!==d&&perceive(g,d,to)>.15)moveShare(g,i,d,to,(F[d]||0)*rate);}}}
  for(const k of Object.keys(F))if(F[k]*pop<.5)delete F[k];
  sync(g,i);}
 yield;identityLawsMonth(s,C);updateVisibility(s,C.owner);yield;
 missionsMonth(s,C);yield;
 disputesMonth(s,C);yield;
 aiFaithMonth(s,month,C);yield;aiCustody(s,month,C);yield;
 if(month%3===0)relationsQuarter(s,C);
 if(month%12===6)pressureYear(s,C);
 separateYear(s,C);
 if(month%12===0)reunionYear(s,C);
 yield;C=census(s);yield;
 for(const f of g.faiths){const n0=C.tot[f.id]||0;if(!f.extinct&&n0<.5){f.extinct=day;f.leader=null;f.seat=-1;log(s,f.id,`${f.name} died out: its last follower is gone. Its history remains.`);for(const m of R.m)if(m.d===f.id&&m.status==='active'){m.status='ended';m.why='the faith died out';}}
  f.foll=Math.round(n0);f.peak=Math.max(f.peak||0,f.foll);}
 if(month%12===0){R.prev={};for(const f of g.faiths)R.prev[f.id]=f.foll||0;}
 for(const k of Object.keys(R.feud)){R.feud[k]*=.97;if(R.feud[k]<.01)delete R.feud[k];}
 R.tot=C.tot;R.fam=C.fam;R.world=C.world;}
// Fractions of each local community keeping their practice private.
// These are rates, never additional residents. Old saves start with no recorded concealment.
                                    
export function hiddenRate(g    ,i       ,kind         ,k       )       {
 return g.rel?.hiddenPractice?.[i]?.[kind]?.[k]??0;
}
function updateVisibility(s    ,owners         ){
 const g=s.sim.game,R=g.rel,all=R.hiddenPractice??={};
 for(let i=0;i<owners.length;i++){
  const rt=owners[i],law=R.law[rt],p=s.world.provinces[i];
  if(!law&&!all[i])continue;
  const town=all[i]??{};
  for(const kind of ['faith','lang','cult']         ){
   const faith=kind==='faith',arr=faith?R.f[i]:(p.populationShares||p.shares)[kind==='lang'?1:0];
   const rates=town[kind]??{};
   const keys=new Set([...Object.keys(rates),...Object.keys(faith?arr:law?.[kind]||{})]);
   for(const k of keys){
    if(!(arr?.[k]>0)){delete rates[k];continue;}
    const status=faith?statusOf(g,rt,+k):law?.[kind]?.[k];
    const worship=faith&&law&&!isOfficial(g,law,+k)?law.regs.worship:'free';
    const target=status==='illegal'?.85:status==='restricted'?.35:worship==='state'?.3:worship==='regulated'?.1:0;
    const old=rates[k]||0;
    const next=old+(target-old)*(target>old?.2:.15);
    if(next<.0001)delete rates[k];else rates[k]=next;
   }
   if(Object.keys(rates).length)town[kind]=rates;else delete town[kind];
  }
  if(Object.keys(town).length)all[i]=town;else delete all[i];
 }
}
export function declaredShare(s    ,rt       ,kind         ,k       ){
 const w=s.world,g=s.sim.game;
 let total=0,open=0;
 for(const i of realm(w,rt)){
  const p=w.provinces[i],v=kind==='faith'?g.rel.f[i][k]:(p.populationShares||p.shares)[kind==='lang'?1:0]?.[k];
  total+=p.population;open+=p.population*(v||0)*(1-hiddenRate(g,i,kind,k));
 }
 return open/Math.max(1,total);
}
function identityLawsMonth(s    ,C    ){const w=s.world,g=s.sim.game,R=g.rel;
 for(const rt of Object.keys(R.law)){const law=R.law[rt];const L                                 =[[1,law.lang],[0,law.cult]];if(!Object.keys(law.lang).length&&!Object.keys(law.cult).length)continue;
  for(const i of realm(w,rt))for(const [d,rules] of L){const ks=Object.keys(rules);if(!ks.length)continue;
   for(const key of ['populationShares','shares']){const arr=w.provinces[i][key]?.[d];if(!arr)continue;let to=-1,best=-1;for(let k=0;k<arr.length;k++)if(!rules[k]&&arr[k]>best){best=arr[k];to=k;}if(to<0)continue;
    for(const k of ks){const v=arr[+k]||0;if(!v)continue;const mv=v*(rules[k]==='illegal'?.004:.0012);arr[+k]-=mv;arr[to]+=mv;}}}}}
function missionsMonth(s    ,C    ){const w=s.world,g=s.sim.game,R=g.rel,pr=g.player&&!g.player.over?playerRoot(w,g):null;
 for(const m of R.m){if(m.status!=='active')continue;const f=g.faiths[m.d];if(!f||f.extinct){m.status='ended';m.why='the faith died out';continue;}if(!realm(w,m.by).length){m.status='ended';m.why='its sponsor is gone';continue;}
  const owner=sovereign(w,m.at),pol=policyFor(g,owner,m.by);
  if(owner!==m.by&&(pol==='expel'||pol==='prohibit')){m.status='expelled';m.end=s.sim.day;m.why=`expelled by ${realmName(w,g,owner)}`;if(m.by===pr)notify(g,s.sim,'faith',m.at,`${realmName(w,g,owner)} expelled your mission from ${w.provinces[m.at].name}.`);continue;}
  const K=KINDS[m.kind],e=missionEffect(s,m),cost=e.cost,paid=payCoin(s,m.by,cost);if(paid<cost){m.status='suspended';m.why='the treasury could not pay';if(m.by===pr)notify(g,s.sim,'faith',m.at,`Your mission in ${w.provinces[m.at].name} stopped: the treasury could not pay it.`);continue;}
  const pop=w.provinces[m.at].population,F=R.f[m.at];const gained=convert(s,m.at,m.d,e.rate*(1-(F[m.d]||0)))*pop;
  const top=topFaith(g,m.at);const lost=top.d>=0&&top.d!==m.d?moveShare(g,m.at,m.d,top.d,(F[m.d]||0)*e.attr)*pop:0;
  if(K.infra)R.inst[m.at+':'+m.d]=Math.min(3,(R.inst[m.at+':'+m.d]||0)+K.infra);
  if(K.dev&&topFaith(g,m.at).d===m.d)g.devout[m.at]=clamp((g.devout[m.at]||0)+K.dev);
  if(K.prest)f.legit=Math.min(100,(f.legit||50)+K.prest*.3);
  if(m.kind==='charity')g.stab[m.at]=clamp(g.stab[m.at]+.3,0,100);
  if(owner!==m.by){const sf=realmFaith(s,owner),hurt=K.opin*.25*(sf>=0&&sf!==m.d?1-perceive(g,sf,m.d):sf<0?.3:0);if(hurt)addOpinion(g,owner,m.by,K.opin>0?K.opin*.25:hurt);}
  const net=Math.round(gained-lost);m.gain+=Math.round(gained);m.lost+=Math.round(lost);m.hist.push(net);if(m.hist.length>12)m.hist.shift();
  m.last={gain:Math.round(gained),lost:Math.round(lost),rate:e.rate,cost,share:F[m.d]||0};sync(g,m.at);}
 if(R.m.length>300)R.m=R.m.filter((m    )=>m.status==='active'||m.status==='suspended'||s.sim.day-(m.end||m.since)<YEAR*5).slice(-300);}
function relationsQuarter(s    ,C    ){const w=s.world,g=s.sim.game,R=g.rel;const roots=[...C.pop.keys()];const fa                      ={};for(const rt of roots)fa[rt]=realmFaith(s,rt);
 for(const rt of roots){const a=fa[rt];if(a<0)continue;for(const o of neighboursOfRealm(w,rt)){if(!(rt<o))continue;const b=fa[o];if(b===undefined||b<0)continue;
  const p=Math.min(perceive(g,a,b),perceive(g,b,a)),fam=rootOf(g,a)===rootOf(g,b),h=hostility(g,a,b);const dlt=(a===b?1.5:!fam?-.6:p>=.75?1:p>=.45?.4:-1)-h*2;if(Math.abs(dlt)>=.1)addOpinion(g,rt,o,dlt);}
  // the courts of a faith think well of the realm that keeps its seat
  const f=g.faiths[a];if(f?.seat>=0){const host=sovereign(w,f.seat);if(host!==rt&&isOfficial(g,peekLaw(g,rt),a))addOpinion(g,rt,host,.6);}}}
// Most of your people, or most of your neighbours, follow another faith: they press you to take it up.
function pressureYear(s    ,C    ){const w=s.world,g=s.sim.game,R=g.rel;if(!g.player||g.player.over)return;const me=playerRoot(w,g),law=peekLaw(g,me);if(!law||law.off<0)return;if(R.press&&s.sim.day-R.press.day<YEAR*3)return;
 const mine=C.by.get(me)||new Map(),pop=C.pop.get(me)||1;let famShare=0,best=-1,bv=0;for(const [d,n] of mine){if(isOfficial(g,law,d)||rootOf(g,d)===rootOf(g,law.off))famShare+=n/pop;else if(n>bv){bv=n;best=d;}}
 let why='';if(famShare<.3&&bv/pop>=.5)why=`most of your people (${Math.round(bv/pop*100)}%) follow ${g.faiths[best].name}`;
 else{const nb=neighboursOfRealm(w,me),cnt                      ={};for(const o of nb){const f=realmFaith(s,o);if(f>=0)cnt[f]=(cnt[f]||0)+1;}const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];if(top&&nb.length>=2&&top[1]>=nb.length*.6&&+top[0]!==law.off&&perceive(g,law.off,+top[0])<.5){best=+top[0];why=`${top[1]} of your ${nb.length} neighbours hold ${g.faiths[best].name} as their state religion`;}}
 if(!why)return;R.press={d:best,day:s.sim.day,why,open:true};notify(g,s.sim,'faith',capitalOf(w,g,me),`Pressure to convert: ${why}. Accept or resist in the Religion tab of Government.`);}
export function answerPressure(s    ,accept        ){const w=s.world,g=s.sim.game,R=ensureRel(s),me=playerRoot(w,g),P=R.press;if(!P?.open)throw Error('No one is pressing you now.');P.open=false;const law=lawOf(g,me),old=law.off;
 if(accept){law.off=P.d;law.fam=false;if(law.mode==='none'||law.mode==='neutral'||law.mode==='multi')law.mode='official';R.pers[me]={id:rulerOf(s,me)?.id??0,d:P.d};for(const i of realm(w,me))g.stab[i]=clamp(g.stab[i]-10*(old>=0?(R.f[i][old]||0):0),0,100);
  for(const o of neighboursOfRealm(w,me))if(realmFaith(s,o)===P.d)addOpinion(g,o,me,8);log(s,P.d,`${realmName(w,g,me)} gave in and took up ${g.faiths[P.d].name}.`);return `${g.faiths[P.d].name} is now your state religion. Its followers and your neighbours are pleased; those loyal to ${old>=0?g.faiths[old].name:'the old faith'} are not.`;}
 for(const i of realm(w,me))g.stab[i]=clamp(g.stab[i]-2,0,100);for(const o of neighboursOfRealm(w,me))if(realmFaith(s,o)===P.d)addOpinion(g,o,me,-4);return 'You keep your faith. The pressure will not go away by itself.';}
function reunionYear(s    ,C    ){const g=s.sim.game,w=s.world;const r=rng(w.settings.seed+'/reunion/'+s.sim.day);
 for(const f of g.faiths){if(f.extinct||f.parent===undefined)continue;const p=g.faiths[f.parent];if(!p||p.extinct)continue;if((s.sim.day-(f.day||0))/YEAR<30)continue;
  if(Math.min(perceive(g,f.id,p.id),perceive(g,p.id,f.id))<.72||hostility(g,f.id,p.id)>.15)continue;if(r()<.04){try{reunify(s,f.id,p.id,true);}catch{}}}}

// ---- the computer courts ---------------------------------------------------------------------------------------------------
function aiFaithMonth(s    ,month       ,C    ){const w=s.world,g=s.sim.game,R=g.rel,pr=g.player&&!g.player.over?playerRoot(w,g):null,adj=adjacency(w);
 for(const rt of C.pop.keys()){if(rt===pr)continue;if((hash(rt)+month)%3!==0)continue;const r=rng(w.settings.seed+'/aifaith/'+rt+'/'+month),ru=rulerOf(s,rt),tr=traits(ru),devout=tr.includes(5),law=lawOf(g,rt),mine=C.by.get(rt)||new Map(),pop=C.pop.get(rt)||1,towns=realm(w,rt);
  // a state religion, once most people hold one faith; changed when the people have left it
  let top=-1,tv=0;for(const [d,n] of mine)if(n>tv){tv=n;top=d;}
  if(law.off<0&&top>=0&&tv/pop>=.35&&law.mode!=='neutral'){law.mode=devout?(tr.includes(3)?'exclusive':'official'):tr.includes(1)||tr.includes(6)?'official':'preferred';law.off=top;log(s,top,`${realmName(w,g,rt)} made ${g.faiths[top].name} its state religion.`);}
  else if(law.off>=0&&g.faiths[law.off]?.extinct)law.off=top;
  else if(law.off>=0&&top>=0&&top!==law.off&&(mine.get(law.off)||0)/pop<.15&&tv/pop>=.55){log(s,top,`${realmName(w,g,rt)} gave up ${g.faiths[law.off].name} for ${g.faiths[top].name}, the faith of its people.`);law.off=top;}
  // tongues and customs: a ruthless or ambitious ruler presses the realm's minorities toward the capital's ways; a kind or
  // reforming one, or one whose minority towns are near revolt, lifts the laws again
  {const P=w.provinces,cap=capitalOf(w,g,rt),tot=[new Map               (),new Map               ()],calm=[new Map               (),new Map               ()];
   for(const i of towns){const sh=P[i].populationShares||P[i].shares;for(const d of [0,1]){const a=sh?.[d];if(!a)continue;for(let k=0;k<a.length;k++)if(a[k]>.02){tot[d].set(k,(tot[d].get(k)||0)+a[k]*P[i].population);if(a[k]>=.3)calm[d].set(k,Math.min(calm[d].get(k)??100,g.stab[i]));}}}
   const harsh=tr.includes(3)||tr.includes(0)&&!tr.includes(1),soft=tr.includes(1)||tr.includes(4);
   for(const d of [0,1]){const rules=d===1?law.lang:law.cult,cs=P[cap].populationShares||P[cap].shares,main=cs?.[d]?cs[d].indexOf(Math.max(...cs[d])):-1;
    for(const [k,n] of tot[d]){if(k===main)continue;const share=n/pop,what=d===1?'speech':'customs';
     if(!rules[k]&&harsh&&share>=.08&&share<.45&&r()<.05){rules[k]=tr.includes(3)&&share<.25?'illegal':'restricted';log(s,-1,`${realmName(w,g,rt)} ${rules[k]==='illegal'?'forbade':'restricted'} a minority's ${what} to bind the country together.`);}
     else if(rules[k]&&((calm[d].get(k)??100)<30||soft)&&r()<.1){delete rules[k];log(s,-1,`${realmName(w,g,rt)} lifted its laws against a minority's ${what}.`);}}}}
  const sf=law.off;if(sf<0)continue;
  // heretics and strangers: a devout or ruthless ruler restricts them
  if(devout||law.mode==='exclusive'||tr.includes(3))for(const [d,n] of mine){if(d===sf||law.st[d])continue;const p=perceive(g,sf,d);if(n/pop>.05&&p<.45&&r()<.25)law.st[d]=tr.includes(3)&&p<.2?'illegal':'restricted';}
  // foreign missions: welcomed from kin, held back from heretics who win too many
  for(const m of R.m){if(m.status!=='active'||m.by===rt||sovereign(w,m.at)!==rt)continue;const p=perceive(g,sf,m.d);const cur=policyFor(g,rt,m.by);
   if(p>=.75){if(cur!=='welcome'&&r()<.2)law.per[m.by]='welcome';continue;}
   const bite=(m.last?.share||0)>.04||devout;if(bite&&r()<(devout?.35:.15)){const next=cur==='welcome'?'tolerate':cur==='tolerate'?'restrict':'expel';law.per[m.by]=next;
    if(next==='expel')setPolicy(s,rt,m.by,'expel');
    else if(m.by===pr&&!R.demands.some((x    )=>x.rt===rt&&x.open)){R.demands.push({rt,day:s.sim.day,at:m.at,open:true});notify(g,s.sim,'faith',m.at,`${realmName(w,g,rt)} demands that you stop sending missionaries into ${w.provinces[m.at].name}. Answer in the Religion tab of Government.`);}}
   // answer with a mission of their own in the same town
   if(r()<.15&&!R.m.some((x    )=>x.status==='active'&&x.by===rt&&x.at===m.at)){try{startMission(s,rt,sf,m.at,'communities',devout?3:2,0);}catch{}}}
  // their own missions: at home where the state faith is weak, then into neighbours, sometimes into the player's towns
  const active=R.m.filter((x    )=>x.by===rt&&x.status==='active');for(const x of active)if(x.hist.length>=12&&x.hist.reduce((t       ,v       )=>t+v,0)<=0){x.status='ended';x.why='it was not working';x.end=s.sim.day;}
  const cash=purse(s,rt),cap=Math.min(6,1+Math.floor(towns.length/5));if(active.length>=cap||cash<600)continue;
  const zeal=(devout?1.6:1)*(tr.includes(0)?1.2:1)*((STRUCTS[g.faiths[sf].struct]?.c??.5)+.5);if(r()>.35*zeal)continue;
  const weak=towns.filter((i       )=>(R.f[i][sf]||0)<.5&&!R.m.some((x    )=>x.status==='active'&&x.at===i&&x.d===sf)).sort((a       ,b       )=>(R.f[a][sf]||0)-(R.f[b][sf]||0));
  let target=-1,kind='missionaries';
  if(weak.length&&r()<.55){target=weak[0];kind=(R.f[weak[0]][sf]||0)>.1?'communities':'missionaries';}
  else{const border         =[];for(const i of towns)for(const j of adj[i]||[]){const o=sovereign(w,j);if(o===rt||(R.f[j][sf]||0)>.6)continue;const pol=policyFor(g,o,rt);if(pol==='expel'||pol==='prohibit')continue;border.push(j);}
   if(pr&&r()<.25){const theirs=realm(w,pr).filter((j       )=>(R.f[j][sf]||0)<.5&&!['expel','prohibit'].includes(policyFor(g,pr,rt)));const near=theirs.filter((j       )=>km(w,capitalOf(w,g,rt),j)<2500);if(near.length)border.push(near[Math.floor(r()*near.length)]);}
   if(border.length)target=border[Math.floor(r()*border.length)];}
  if(target>=0){try{startMission(s,rt,sf,target,kind,devout?3:2,devout?2:1);}catch{}}
  // a strong court with many of the faithful asks for the seat
  const f=g.faiths[sf];if(seatful(f)&&f.seat>=0&&month%12===(hash(rt)%12)){const host=sovereign(w,f.seat);if(host!==rt&&(mine.get(sf)||0)>(C.by.get(host)?.get(sf)||0)*1.6&&r()<.3){const was=f.seat;f.seat=capitalOf(w,g,rt);addOpinion(g,host,rt,-20);log(s,sf,`The seat of ${f.name} moved from ${w.provinces[was].name} to ${w.provinces[f.seat].name}, where most of its faithful now live.`);if(host===pr)notify(g,s.sim,'faith',was,`The seat of ${f.name} has left ${w.provinces[was].name} for ${realmName(w,g,rt)}.`);}}}}
export function answerDemand(s    ,rt       ,comply        ){const w=s.world,g=s.sim.game,R=ensureRel(s),me=playerRoot(w,g),D=R.demands.find((x    )=>x.rt===rt&&x.open);if(!D)throw Error('No such demand');D.open=false;
 if(comply){for(const m of R.m)if(m.by===me&&m.status==='active'&&sovereign(w,m.at)===rt){m.status='ended';m.why='recalled at their demand';m.end=s.sim.day;}addOpinion(g,rt,me,6);return `You recall your missionaries from ${realmName(w,g,rt)}. They are pleased.`;}
 addOpinion(g,rt,me,-15);const law=lawOf(g,rt);if(rng(w.settings.seed+'/demand/'+rt+'/'+s.sim.day)()<.5){setPolicy(s,rt,me,'expel');return `You refuse. ${realmName(w,g,rt)} is furious and expels your missions.`;}law.per[me]='restrict';return `You refuse. ${realmName(w,g,rt)} is angry and restricts your missions.`;}

// ---- views for the screens ------------------------------------------------------------------------------------------------
// Each religious family its own strong colour (the palette pushed away from grey, and turned for families beyond twenty); each branch a lighter or darker shade of it.
export function faithColor(g    ,d       ,pal           ){const f=g.faiths[d];if(!f)return [128,128,128];const r0=rootOf(g,d),raw=pal[r0%20]||[128,128,128],m=(raw[0]+raw[1]+raw[2])/3,turn=Math.floor(r0/20)%3;
 let base=raw.map(c=>Math.round(clamp(m+(c-m)*1.9,20,240)));if(turn)base=[base[turn%3],base[(turn+1)%3],base[(turn+2)%3]];if(f.gen===0||r0===d)return base;
 const t=(((d*37)%7)-3)*.11;return base.map(c=>Math.round(t>0?c+(255-c)*t:c*(1+t)));}
export function faithPaint(s    ,sub       ,sel       ,pal           ){const w=s.world,g=s.sim.game,R=g.rel;if(!R?.f)return null;const n=w.provinces.length,out                               =new Array(n).fill(null);const me=g.player&&!g.player.over?playerRoot(w,g):null;
 if(sub==='missions'){for(const m of R.m)if(m.status==='active'){const c=faithColor(g,m.d,pal);out[m.at]={c,a:.95};}return out;}
 if(sub==='seats'){for(const f of g.faiths)if(!f.extinct&&f.seat>=0){out[f.seat]={c:faithColor(g,f.id,pal),a:1};for(const j of adjacency(w)[f.seat]||[])if(!out[j])out[j]={c:faithColor(g,f.id,pal),a:.35};}return out;}
 const mf=me?realmFaith(s,me):-1;
 for(let i=0;i<n;i++){const F=R.f[i];
  if(sub==='state'){const rt=sovereign(w,i),law=R.law[rt];if(law&&law.off>=0)out[i]={c:faithColor(g,law.off,pal),a:.85};continue;}
  if(sub==='one'||sub==='influence'){const d=sub==='one'?sel:mf;if(d<0)continue;const v=F[d]||0;if(v>0)out[i]={c:faithColor(g,d,pal),a:.25+.75*v};continue;}
  if(sub==='family'){const fam                      ={};for(const k in F){const r0=rootOf(g,+k);fam[r0]=(fam[r0]||0)+F[k];}let b=-1,v=0;for(const k in fam)if(fam[k]>v){v=fam[k];b=+k;}if(b>=0)out[i]={c:faithColor(g,b,pal),a:.3+.7*v};continue;}
  const t=topFaith(g,i);if(t.d>=0)out[i]={c:faithColor(g,t.d,pal),a:.3+.7*t.share};}
 return out;}
export function faithStats(s    ,d       ){const w=s.world,g=s.sim.game,R=ensureRel(s),C=census(s),f=g.faiths[d],me=g.player&&!g.player.over?playerRoot(w,g):null;
 const following         =[],recog         =[],cond         =[];for(const rt of C.pop.keys()){const law=peekLaw(g,rt);if(law&&isOfficial(g,law,d))following.push(rt);const st=statusOf(g,rt,d),sf=realmFaith(s,rt);
  if(st==='illegal'||st==='restricted'&&sf>=0&&perceive(g,sf,d)<.5||R.heretic[d]&&sf>=0&&isAncestor(g,sf,d))cond.push(rt);else if(law&&(st==='official'||st==='recognized'||st==='tolerated'&&sf>=0&&perceive(g,sf,d)>=.5))recog.push(rt);}
 const kids=g.faiths.filter((x    )=>x.parent===d).map((x    )=>x.id);
 return {f,followers:Math.round(C.tot[d]||0),mine:me?Math.round(C.by.get(me)?.get(d)||0):0,pct:(C.tot[d]||0)/Math.max(1,C.world),family:Math.round(C.fam[rootOf(g,d)]||0),growth:(C.tot[d]||0)-(R.prev[d]??(C.tot[d]||0)),following,recog,cond,kids,disputes:R.disp.filter((x    )=>x.d===d&&x.status==='open'),host:f.seat>=0?sovereign(w,f.seat):null,towns:w.provinces.reduce((t       ,_    ,i       )=>t+((R.f[i][d]||0)>=.05?1:0),0)};}
// Share of every town in one denomination, for the "where it is" list.
export function distribution(s    ,d       ){const w=s.world,g=s.sim.game,R=ensureRel(s);const rows                                   =[];for(let i=0;i<w.provinces.length;i++){const v=R.f[i][d]||0;if(v>0)rows.push({i,share:v,n:Math.round(v*w.provinces[i].population)});}return rows.sort((a,b)=>b.n-a.n);}
// The old event actions in this new form.
export function eventFaith(s    ,i       ,act       ,founder='')       {const w=s.world,g=s.sim.game,R=ensureRel(s),F=R.f[i],top=topFaith(g,i);
 if(act==='found'){if(top.d>=0&&top.share>=.4){const D=startDispute(s,top.d,'reform',{rt:null,home:i,n:founder||`a preacher of ${w.provinces[i].name}`},'reform');return D?`a reform movement within ${g.faiths[top.d].name} began`:`${g.faiths[top.d].name} absorbed the preacher's followers`;}
  const near=(adjacency(w)[i]||[]).map((j       )=>topFaith(g,j)).filter((t    )=>t.d>=0&&t.share>=.3).sort((a    ,b    )=>b.share-a.share)[0];
  if(near){convert(s,i,near.d,.25);sync(g,i);return `the preacher taught ${g.faiths[near.d].name}, already strong nearby`;}
  const f=foundReligion(s,i,founder||'a wandering preacher');return `${f.name} took root (${f.tenets.join(', ')})`;}
 if(act==='adopt'){const near=(adjacency(w)[i]||[]).map((j       )=>topFaith(g,j)).filter((t    )=>t.d>=0).sort((a    ,b    )=>b.share-a.share)[0];if(!near)return '';convert(s,i,near.d,.3);g.devout[i]=Math.max(g.devout[i],.35);sync(g,i);return `${g.faiths[near.d].name} was accepted`;}
 if(act==='purge'){if(top.d>=0){moveShare(g,i,top.d,-1,top.share*.4);g.devout[i]=Math.max(0,g.devout[i]-.3);sync(g,i);}return 'the faithful were scattered';}
 if(act==='fervour'){g.devout[i]=clamp(g.devout[i]+.2,0,1);if(top.d>=0)convert(s,i,top.d,.05);sync(g,i);return 'the faithful grew more devout';}
 if(act==='schism'){if(top.d<0)return '';const D=startDispute(s,top.d,'doctrine',{rt:null,home:i,n:founder||`the teachers of ${w.provinces[i].name}`},'split');if(D){return `a quarrel over doctrine split the faithful of ${g.faiths[top.d].name}; the courts of the faith will decide`;}g.devout[i]=clamp(g.devout[i]+.1,0,1);return 'the faithful argued but held together';}
 return '';}
export function preachBoost(s    ,i       ,d       ,amt       ){ensureRel(s);convert(s,i,d,amt);sync(s.sim.game,i);}
