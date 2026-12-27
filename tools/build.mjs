// Turns src/ (TypeScript, the code people edit) into game/ (JavaScript, the code browsers run). The page, the styles and
// the audio are used as they are, so this folder itself is the finished game: open index.html from any web server.
import {readdir,mkdir,readFile,writeFile,rm} from 'node:fs/promises';import {stripTypeScriptTypes} from 'node:module';import {pathToFileURL} from 'node:url';
export const compile=source=>stripTypeScriptTypes(source).replace(/from '(\.\/[^']+)\.ts'/g,"from '$1.js'").replace(/\r/g,'');
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const names=(await readdir('src')).filter(n=>n.endsWith('.ts'));await mkdir('game',{recursive:true});
 for(const n of await readdir('game'))if(n.endsWith('.js')&&!names.includes(n.replace(/\.js$/,'.ts')))await rm('game/'+n);
 for(const n of names)await writeFile('game/'+n.replace(/\.ts$/,'.js'),compile(await readFile('src/'+n,'utf8')));
 console.log('Built game/. This folder is ready to play.');}
