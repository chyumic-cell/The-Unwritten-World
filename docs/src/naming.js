// Independent, seeded naming traditions. Banks are persisted into new worlds; old names are never replaced.
import {rng,names as legacy} from './core.js';
                                                                                                     
export const PROFILES          =[
 {on:'m n l s t v',vo:'a e o',end:'n l s',length:[1,1,2],join:'',place:'na va lo',family:'en al'},
 {on:'k t p r h',vo:'a i u',end:'k t n',length:[1,2,2],join:'',place:'kar tuk pak',family:'ak ik'},
 {on:'l m n r v',vo:'ai ea io a',end:'l n',length:[3,4,4],join:'',place:'elia aria ona',family:'iel aen'},
 {on:'br dr kr st gr',vo:'a o u',end:'nd rk st',length:[1,2,2],join:'',place:'gard stok bren',family:'orn ard'},
 {on:'s sh zh ch ts',vo:'i ei e',end:'sh ts n',length:[2,3],join:'',place:'shi zhen tse',family:'esh zin'},
 {on:'p t k m n w',vo:'a o u',end:'',length:[2,3,4],join:'',place:'loa nui wai',family:'oa ua'},
 {on:'q kh gh r z',vo:'a aa u',end:'q kh r',length:[1,2,3],join:"'",place:'qar khad zur',family:'az uq'},
 {on:'b d f v l',vo:'e i a',end:'el et',length:[2,2,3],join:'',place:'velle bel don',family:'ier el'},
 {on:'n ng m ny',vo:'a i o',end:'ng n',length:[1,1,2],join:'-',place:'nam ngo min',family:'ang ong'},
 {on:'th dh r l s',vo:'ae ao y',end:'th r s',length:[2,3],join:'',place:'aeth dorn lys',family:'ath yr'},
 {on:'v z d b r',vo:'o a e',end:'v sk ch',length:[2,3,3],join:'',place:'ova grad ves',family:'ev ov'},
 {on:'h l r m y',vo:'a e i o',end:'',length:[1,2,2],join:' ',place:'ha rei mo',family:'ya mi'},
 {on:'sk vr zl tr kr',vo:'y i e',end:'sk z k',length:[2,3,4],join:'',place:'vrek zlin skar',family:'ek yk'},
 {on:'f s h w',vo:'oo ee au',end:'f s',length:[1,2],join:'',place:'fen wo sah',family:'au oon'},
 {on:'b m d n g',vo:'a e u',end:'mba nda ngo',length:[2,3],join:'',place:'bala ndum golo',family:'amba endo'},
 {on:'t d r l c',vo:'a ia eo',end:'s n',length:[2,3],join:'',place:'terra costa vila',family:'ano es'},
 {on:'j y ch n',vo:'i ui a',end:'n m',length:[1,2],join:'-',place:'jin yu cha',family:'im un'},
 {on:'p ph k th s',vo:'a ai au',end:'t n',length:[3,4],join:'',place:'pura than sai',family:'an ath'},
 {on:'r rr t k n',vo:'a o e',end:'r rt',length:[1,2],join:'',place:'tor fell nar',family:'arr ert'},
 {on:'l v h n s',vo:'ue oe ia',end:'l s',length:[2,3,4],join:'',place:'huel osera ven',family:'uel ias'}];
const words=(s       )=>s?s.split(' '):[''];const cap=(s       )=>s.replace(/(^|[ '-])([a-z])/g,(_,a,b)=>a+b.toUpperCase());
export function namingBank(seed       ,k       ){const p=PROFILES[(k%20+20)%20],r=rng(seed+'/tradition-v2/'+k),pick=   (a    )=>a[Math.floor(r()*a.length)];
 const word=()=>{const n=pick(p.length);return cap(Array.from({length:n},()=>pick(words(p.on))+pick(words(p.vo))).join(p.join)+pick(words(p.end)));};
 const bank=(kind       )=>{const out=new Set        ();let attempts=0;while(out.size<200&&attempts++<50000){let s=word();if(kind==='family')s+=pick(words(p.family));if(kind==='place'){const t=r();s=t<.3?cap(pick(words(p.place)))+' '+s:t<.6?s+pick(words(p.place)):t<.8?cap(pick(words(p.place)))+s.toLowerCase():s+' '+word();}out.add(cap(s));}if(out.size!==200)throw Error('Naming bank exhausted: '+k+'/'+kind);return [...out];};
 return {given:bank('given'),family:bank('family'),places:bank('place')};}
export function installNames(w    ){const banks=Array.from({length:20},(_,k)=>namingBank(w.settings.seed,k));w.naming={version:2,banks,labels:Array.from({length:3},(_,d)=>banks.map((b,k)=>b.places[(d*53+k*7)%200]))};
 const used=new Set        ();for(const p of w.provinces){const c=p.shares[0].indexOf(Math.max(...p.shares[0])),l=p.shares[1].indexOf(Math.max(...p.shares[1])),r=rng(w.settings.seed+'/place/'+p.id),pool=banks[c].places;
  let n=pool[Math.floor(r()*200)];if(r()<.24)n=n.split(' ')[0]+' '+banks[l].places[Math.floor(r()*200)].split(' ').at(-1);
  let j=0;while(used.has(n)&&j<200)n=pool[j++];if(used.has(n))n+=' '+banks[l].given[p.index%200];while(used.has(n))n+='a';used.add(n);p.name=n;}}
export const identityNames=(w    ,d=0)         =>w.naming?.labels?.[d]||legacy;
export const bankFor=(w    ,k       )=>w.naming?.banks?.[k]||namingBank(w.settings.seed,k);
export function newFaithName(w    ,prov       ,id       ){const p=w.provinces[prov],c=p.shares[0].indexOf(Math.max(...p.shares[0])),b=bankFor(w,c);return b.places[(id*37+prov)%200];}
