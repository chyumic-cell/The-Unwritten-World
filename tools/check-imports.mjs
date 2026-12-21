// Finds functions a file uses but never imports or defines: the build strips types without checking names.
import {readdirSync,readFileSync} from 'node:fs';const dir='src/',files=readdirSync(dir).filter(f=>f.endsWith('.ts')),src=Object.fromEntries(files.map(f=>[f,readFileSync(dir+f,'utf8')])),ex=new Set();
for(const t of Object.values(src))for(const m of t.matchAll(/export (?:const|let|function\*?|class|async function) (\w+)/g))ex.add(m[1]);let bad=0;
for(const f of files){const t=src[f].replace(/\/\/.*$/gm,'');for(const n of ex){if(!new RegExp('(?<![\\w.$\'"-])'+n+'\\s*[(\\[.]').test(t))continue;const known=new RegExp('import[^;]*\\b'+n+'\\b[^;]*from|(?:const|let|var|function\\*?|class) '+n+'\\b|[,{(\\[]\\s*'+n+'\\s*[,:=)}\\]]').test(t);if(!known){bad++;console.log(f+': '+n+' is used but never imported');}}}
console.log(bad?bad+' problems':'all names resolved');process.exitCode=bad?1:0;
