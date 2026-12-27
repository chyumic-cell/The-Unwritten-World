// The first screen: a man holds a sign in each hand, and you press one. The sign goes down under his hand like a button. It stands in the page itself, so it is there before any
// of the game has loaded, and nothing is generated or opened until something on it is chosen.
import {thunk} from './sound.ts';import {openForm,onWorld,type Wish} from './worldform.ts';
const $=(id:string)=>document.getElementById(id) as any,small='(max-width:760px),(max-height:520px),(pointer:coarse) and (max-width:1180px)';
export type Choice={kind:'continue'}|{kind:'file';file:File}|{kind:'new';wish:Wish};
export function titleSay(text:string,bad=false){$('titleSay').textContent=text;$('titleSay').classList.toggle('bad',bad);}
/** Waits for the player to choose. With no saved game there is nothing to continue, so that sign opens a saved file instead. */
export function titleMenu(saved:boolean):Promise<Choice>{const t=$('title');t.hidden=false;t.classList.toggle('noSave',!saved);t.classList.remove('busy');document.body.classList.toggle('phone',matchMedia(small).matches);
 return new Promise(done=>{const pick=(c:Choice,text:string)=>{t.classList.add('busy');titleSay(text);setTimeout(()=>done(c),170);/* the words are on screen, and the button has been felt, before the work begins */};
  const file=()=>$('fileInput').click();$('tContinue').querySelector('.plate').textContent=saved?'Continue':'Load game';$('tContinue').onclick=()=>{thunk();if(saved)pick({kind:'continue'},'Opening your game…');else file();};$('tNew').onclick=()=>{thunk();setTimeout(openForm,140);};onWorld(wish=>pick({kind:'new',wish},'Making your world: land, rivers, towns and people…'));
  $('tLoad').onclick=()=>{thunk();file();};$('fileInput').onchange=()=>{const file=$('fileInput').files[0];$('fileInput').value='';if(file)pick({kind:'file',file},'Opening your saved game…');};
  for(const b of ['tContinue','tNew','tLoad'])$(b).disabled=false;});}
export function titleGone(){$('title').hidden=true;titleSay('');document.body.classList.remove('phone');/* the phone layout sets itself up afresh */}
