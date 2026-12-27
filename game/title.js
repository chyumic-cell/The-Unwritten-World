// The first screen: the painted scene with buttons that go down when pressed. It stands in the page itself, so it is there before any
// of the game has loaded, and nothing is generated or opened until something on it is chosen.
import {thunk} from './sound.js';import {openForm,onWorld,         } from './worldform.js';
const $=(id       )=>document.getElementById(id)       ,small='(max-width:760px),(max-height:520px),(pointer:coarse) and (max-width:1180px)';
                                                                                    
export function titleSay(text       ,bad=false){$('titleSay').textContent=text;$('titleSay').classList.toggle('bad',bad);}
/** Waits for the player to choose. With no saved game there is nothing to continue, so that button is not shown. */
export function titleMenu(saved        )                {const t=$('title');t.hidden=false;t.classList.toggle('noSave',!saved);t.classList.remove('busy');document.body.classList.toggle('phone',matchMedia(small).matches);
 return new Promise(done=>{const pick=(c       ,text       )=>{t.classList.add('busy');titleSay(text);setTimeout(()=>done(c),170);/* the words are on screen, and the button has been felt, before the work begins */};
  const file=()=>$('fileInput').click();$('tContinue').onclick=()=>{thunk();pick({kind:'continue'},'Opening your game…');};$('tNew').onclick=()=>{thunk();setTimeout(openForm,140);};onWorld(wish=>pick({kind:'new',wish},'Making your world: land, rivers, towns and people…'));
  $('tLoad').onclick=()=>{thunk();file();};$('fileInput').onchange=()=>{const file=$('fileInput').files[0];$('fileInput').value='';if(file)pick({kind:'file',file},'Opening your saved game…');};
  for(const b of ['tContinue','tNew','tLoad'])$(b).disabled=false;});}
export function titleGone(){$('title').hidden=true;titleSay('');document.body.classList.remove('phone');/* the phone layout sets itself up afresh */}
