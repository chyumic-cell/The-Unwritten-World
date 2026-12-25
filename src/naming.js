// Twenty naming traditions. Each has its own sounds, its own mix of short, middling and long names, and its own way of
// building places. Every name in all twenty traditions is different from every other. Banks are persisted into new
// worlds; old names are never replaced.
import {rng,names as legacy} from './core.js';
// on: sounds a syllable may start with; vo: vowels; co: sounds it may end with (the first entry is "none").
// shapes: syllable patterns, repeated to weight them. lens: how many syllables a name has (repeats weight the mix).
// join: what sits between syllables. end: final-syllable endings. fam: family-name endings. place: place-name parts.
// pre/post: words placed before or after a place name. faith: endings for faiths of this people.
                                                                                                                                                                         
export const PROFILES          =[
 {on:'m n l s v r',vo:'a e o a',co:' n l s',shapes:'CV CV CV CVC',lens:[1,2,2,2,3,3],fam:'en al ar',place:'na va lo sen',pre:'Mar Sol Ven',post:'vale mere',faith:'ism ites an',max:11},
 {on:'k t p r h',vo:'a i u',co:'  k t n',shapes:'CV CV CVC V',lens:[1,2,2,3,3],fam:'ak ik uk',place:'kar tuk pak ran',pre:'Kar Tok',post:'tak kur',faith:'ism ak',max:11},
 {on:'l m n r v th s',vo:'ai ea io a e ia ae',co:'  l n r',shapes:'CV CV V CVC',lens:[2,3,3,4,4,5],fam:'iel aen ion',place:'elia aria ona ael',pre:'Ael Ith Lor',post:'rien dore',faith:'ism ar im',max:13},
 {on:'br dr kr st gr b d k g',vo:'a o u',co:'nd rk st rn gg k',shapes:'CVC CVC CV CVC',lens:[1,1,2,2,3],fam:'orn ard sen ulf',place:'gard stok bren holm',pre:'Stor Gra Bjorn',post:'heim berg vik',faith:'ism ites',max:11},
 {on:'s sh zh ch ts x',vo:'i ei e u a',co:'   n ng',shapes:'CV CV CVC V',lens:[1,2,2,2,3],join:'',fam:'zi en ing',place:'shi zhen tse xian',pre:'Shan Bei Tsu',post:'zhou jing',faith:'ism ai',max:9},
 {on:'p t k m n w h',vo:'a o u i e',co:' ',shapes:'CV CV CV V',lens:[2,2,3,3,4],fam:'oa ua nui',place:'loa nui wai kai',pre:'Moku Kapu',post:'nui lani',faith:'ism ian',max:11},
 {on:'q kh gh r z d b m',vo:'a aa u i',co:'  q r d',shapes:'CV CVC CVC CV',lens:[1,2,2,2,3],join:"'",fam:'az uq ir',place:'qar khad zur sab',pre:'Al Dar Bab',post:'abad qand',faith:'ism iyya',max:11},
 {on:'b d f v l m c',vo:'e i a o ie',co:'  l t r n',shapes:'CV CV CVC CV',lens:[2,2,3,3,4],fam:'ier ez et',place:'velle bel don mont',pre:'Saint Mont Bel',post:'ville mont',faith:'ism ites',max:12},
 {on:'n ng m ny b t',vo:'a i o u',co:'  ng n m',shapes:'CV CVC CV',lens:[1,1,1,2,2],join:'-',fam:'ang ong im',place:'nam ngo min lung',pre:'Ban Muang',post:'pur nong',faith:'ism ana',max:10},
 {on:'th dh r l s h',vo:'ae ao y ei u',co:'  th r s',shapes:'CV CVC V CV',lens:[1,2,2,3,3],fam:'ath yr os',place:'aeth dorn lys thar',pre:'Aeth Dyr',post:'thorn lys',faith:'ism ar',max:11},
 {on:'v z d b r g s',vo:'o a e u i',co:' v k n ch',shapes:'CV CVC CV CVC',lens:[1,2,2,2,3],fam:'ev ov ski',place:'ova grad ves mir',pre:'Nov Star Bel',post:'grad ov',faith:'ism ites',max:11},
 {on:'h y r m k s n',vo:'a i o u e',co:'    n',shapes:'CV CV CV V',lens:[1,2,2,3,3],fam:'ya mi ko',place:'ha rei mo sa',pre:'Kita Higa',post:'yama gawa',faith:'ism ai',max:9},
 {on:'sk vr zl tr kr zh gr',vo:'y i e a',co:'sk z k rt',shapes:'CVC CVC CV CV',lens:[1,2,2,3],fam:'ek yk ak',place:'vrek zlin skar tarsk',pre:'Skal Vyr',post:'sk grad',faith:'ism ites',max:11},
 {on:'f s h w k z',vo:'oo ee au ou a',co:'  f s k',shapes:'CV CVC CV',lens:[1,2,2,3],fam:'au oon eef',place:'fen wo sah noo',pre:'Fee Wau',post:'woo fen',faith:'ism ee',max:9},
 {on:'b m d n g nd mb ng',vo:'a e u o i',co:' ',shapes:'CV CV CV CV',lens:[2,2,3,3,4],fam:'amba endo oni',place:'bala ndum golo mbo',pre:'Zan Kilo',post:'bala ngu',faith:'ism ana',max:12},
 {on:'t d r l c s m',vo:'a ia eo io o u',co:'  s n r',shapes:'CV CV CVC V',lens:[2,2,3,3,4],fam:'ano ez es',place:'terra costa vila rio',pre:'Santa Villa Puerto',post:'ita ona',faith:'ism ites ismo',max:12},
 {on:'j y ch n zh x q',vo:'i ui a u ao',co:'   n m',shapes:'CV CV CVC',lens:[1,1,2,2,3],join:'-',fam:'im un ao',place:'jin yu cha lin',pre:'Hua Lin Da',post:'chuan shan',faith:'ism ao',max:10},
 {on:'p ph k th s b r m',vo:'a ai au o u',co:' t n m r',shapes:'CVC CV CV CV',lens:[2,3,3,3,4],fam:'an ath ya',place:'pura than sai nagar',pre:'Sri Maha',post:'pur nagar',faith:'ism ana',max:13},
 {on:'r rr t k n f h',vo:'a o e ei u',co:' r rt rn ll',shapes:'CVC CV CVC',lens:[1,1,2,2,3],fam:'arr ert ian',place:'tor fell nar wick',pre:'Kil Ard Dun',post:'wick ton',faith:'ism ites',max:11},
 {on:'l v h n s k g',vo:'ue oe ia a e o',co:'  l s ph',shapes:'CV CV CVC V',lens:[2,3,3,4,4],fam:'uel ias os',place:'huel osera ven polis',pre:'Neo Hel',post:'polis ia',faith:'ism ites ian',max:12}];
const cut=new Map                 ();const words=(s       )=>{let l=cut.get(s);if(!l)cut.set(s,l=s.split(' '));return l;};
const cap=(s       )=>s.replace(/(^|[ '-])([a-zà-ÿ])/g,(_,a,b)=>a+b.toUpperCase());
                                                           
const pickFrom=   (r           ,a    )=>a[Math.floor(r()*a.length)];
// Every syllable differs from its neighbour; no letter three times in a row; no unbroken stretch of consonants longer than three.
const VOW=/[aeiouy]/,KNOT4=/[^aeiouy' -]{4}/,KNOT5=/[^aeiouy' -]{5}/;
function clean(w       ,parts         ,k       ){if(/(.)\1\1/.test(w)||/[aeiouy]{3}/.test(w)||(k===12?KNOT5:KNOT4).test(w))return false;
 for(let i=1;i<parts.length;i++)if(VOW.test(parts[i-1].slice(-1))&&VOW.test(parts[i][0]))return false; // no two vowels meeting between syllables
 const first=parts.map(x=>x.replace(/^(.)(h|k|g|s|r)?.*/,'$1')); return new Set(first).size===first.length||parts.length>4;} // syllables do not start alike
function word(p        ,r           ,short=false){const k=PROFILES.indexOf(p);for(let t=0;t<40;t++){
 const n=short?Math.min(2,pickFrom(r,p.lens)):pickFrom(r,p.lens),parts         =[];
 for(let i=0;i<n;i++){const shape=pickFrom(r,words(p.shapes));let s='';
  let seen=false;for(const ch of shape){if(ch==='V'){s+=pickFrom(r,words(p.vo));seen=true;}else s+=pickFrom(r,seen?words(p.co):words(p.on));}
  parts.push(s);if(i&&parts[i]===parts[i-1])parts[i]=pickFrom(r,words(p.vo))+pickFrom(r,words(p.on));}
 // the sounds of the last syllable decide how a name ends
 const j=p.join||'';let w=parts.join(j);if(!w)continue;
 if(p.join==='\''&&parts.length>2)w=parts[0]+j+parts.slice(1).join('');
 if(w.length<=p.max&&w.length>=(k===8||k===11?2:3)&&clean(w.toLowerCase(),parts.map(x=>x.toLowerCase()),k))return cap(w);}
 return cap(words(p.on)[0]+words(p.vo)[0]+words(p.on).at(-1)+words(p.vo)[0]);}
// All twenty banks at once, so that no name appears in two traditions.
const all=new Map               ();
function build(seed       )       {const taken=new Set        ();return PROFILES.map((p,k)=>{const r=rng(seed+'/tradition-v3/'+k);
  const fill=(make           )=>{const out         =[];let a=0;while(out.length<200){const s=make();if(a++>60000)throw Error('Naming bank exhausted: '+k);if(taken.has(s))continue;taken.add(s);out.push(s);}return out;};
  const given=fill(()=>word(p,r)),family=fill(()=>{const t=r();const w=word(p,r,true);return cap(t<.55?w+pickFrom(r,words(p.fam)):t<.8?w:word(p,r,true)+' '+word(p,r,true)).replace(/(.)\1\1/g,'$1$1');});
  const stem=()=>word(p,r,true),place=()=>pickFrom(r,words(p.place)),
   places=fill(()=>{const t=r();let s       ;
    if(t<.28)s=word(p,r);                                                   // a plain name
    else if(t<.46)s=stem()+place();                                          // a name and a place-ending
    else if(t<.58)s=cap(place())+stem().toLowerCase();                       // a place-beginning and a name
    else if(t<.70)s=pickFrom(r,words(p.pre))+' '+stem();                      // Saint Tor
    else if(t<.80)s=stem()+' '+pickFrom(r,words(p.post).map(cap));            // Tor Mont
    else if(t<.90)s=stem()+' '+stem();                                       // two names
    else s=pickFrom(r,words(p.pre))+' '+stem()+pickFrom(r,words(p.post));  // a title, a name and an ending
    return cap(s).replace(/(.)\1\1+/g,'$1$1').replace(/\s+/g,' ').trim();});
  return {given,family,places};});}
export function namingBank(seed       ,k       ){let b=all.get(seed);if(!b){if(all.size>6)all.clear();all.set(seed,b=build(seed));}return b[(k%20+20)%20];}
// Names of cultures, languages, ethnicities and faiths: short, each different from all the others.
const SUFFIX=[['','ar','an','ish'],['ic','ese','an','ish',''],['','im','ai','ori','ans'],['ism','ite','an','ar']];
export function installNames(w    ){const banks=Array.from({length:20},(_,k)=>namingBank(w.settings.seed,k));
 const used=new Set        ();
 const bases=new Set        ();
 const labels=Array.from({length:4},(_,d)=>banks.map((b,k)=>{const r=rng(w.settings.seed+'/label/'+d+'/'+k),p=PROFILES[k],pool=b.given.filter(x=>x.length>=4&&x.length<=8&&!/[ '-]/.test(x));let s='',base='';
  for(let t=0;t<300;t++){base=pickFrom(r,pool);const stem=base.replace(/[aeiouy]+$/i,'')||base,suf=d===3?pickFrom(r,words(p.faith)):pickFrom(r,SUFFIX[d]);s=cap(stem+suf);if(s.length>=4&&s.length<=11&&!used.has(s)&&!bases.has(stem.toLowerCase()))break;}
  bases.add(base.replace(/[aeiouy]+$/i,'').toLowerCase());while(used.has(s))s+='a';used.add(s);return s;}));
 w.naming={version:3,banks,labels};
 const placed=new Set        ();
 for(const p of w.provinces){const c=p.shares[0].indexOf(Math.max(...p.shares[0])),l=p.shares[1].indexOf(Math.max(...p.shares[1])),r=rng(w.settings.seed+'/place/'+p.id),pool=banks[c].places;
  let n=pool[Math.floor(r()*200)];const t=r();
  // a neighbouring people's word joins the name: a first word from one, a last word from the other, or a prefix and a suffix
  if(t<.2)n=n.split(' ')[0]+' '+banks[l].places[Math.floor(r()*200)].split(' ').at(-1);
  else if(t<.34&&n.indexOf(' ')<0){const o=banks[l].places[Math.floor(r()*200)].split(' ')[0];n=n.slice(0,Math.max(2,Math.ceil(n.length/2)))+o.slice(-Math.max(2,Math.floor(o.length/2))).toLowerCase();}
  n=cap(n).replace(/(.)\1\1+/g,'$1$1');
  let j=0;while(placed.has(n)&&j<200)n=pool[j++];if(placed.has(n))n+=' '+banks[l].given[p.index%200];while(placed.has(n))n+='a';placed.add(n);p.name=n;}}
export const identityNames=(w    ,d=0)         =>w.naming?.labels?.[d]||legacy;
export const bankFor=(w    ,k       )=>w.naming?.banks?.[k]||namingBank(w.settings.seed,k);
export function newFaithName(w    ,prov       ,id       ){const p=w.provinces[prov],c=p.shares[0].indexOf(Math.max(...p.shares[0])),b=bankFor(w,c),r=rng(w.settings.seed+'/faithname/'+id+'/'+prov),
 pool=b.given.filter((x       )=>x.length<=8&&!/[ '-]/.test(x));return cap((pickFrom(r,pool)||b.given[0]).replace(/[aeiouy]$/,'')+pickFrom(r,words(PROFILES[c].faith)));}
