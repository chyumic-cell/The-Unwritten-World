import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync,existsSync} from 'node:fs';import {compile} from '../tools/build.mjs';
test('this folder is the game: the page finds everything, and game/ is what src/ makes',()=>{const page=readFileSync('index.html','utf8');for(const m of page.matchAll(/(?:src|href)="([^"#]+)"/g))assert(existsSync(m[1]),m[1]);
 const made=readdirSync('src').filter(n=>n.endsWith('.ts'));assert.deepEqual(readdirSync('game').sort(),made.map(n=>n.replace('.ts','.js')).sort());
 for(const n of made)assert.equal(readFileSync('game/'+n.replace('.ts','.js'),'utf8'),compile(readFileSync('src/'+n,'utf8')),n+': run npm run build');
 for(const n of readdirSync('game'))for(const m of readFileSync('game/'+n,'utf8').matchAll(/from ["']\.\/([^"']+)["']/g))assert(existsSync('game/'+m[1]),n+' needs '+m[1]);
 const root=readdirSync('.').filter(n=>n.endsWith('.html'));assert.deepEqual(root,['index.html']);});
