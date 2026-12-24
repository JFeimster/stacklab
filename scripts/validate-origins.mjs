import {readFile,readdir} from 'node:fs/promises';import {resolve} from 'node:path';import assert from 'node:assert/strict';
const root=resolve(import.meta.dirname,'..');const ignore=new Set(['.git','dist','node_modules']);const paths=[];
async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){if(ignore.has(e.name))continue;const p=resolve(dir,e.name);if(e.isDirectory())await walk(p);else if(/\.(html|mjs|json|md|xml|txt)$/.test(e.name))paths.push(p)}}
await walk(root);for(const p of paths){const s=await readFile(p,'utf8');assert(!s.includes('https://stacklab'+'.vercel.app'),`Obsolete origin: ${p}`)}
const sitemap=await readFile(resolve(root,'sitemap.xml'),'utf8');for(const route of ['workflows','skills','templates','permissions','workspace','plugins','mcp','playground','build-vs-buy','challenge','readiness','distribute','partners','examples/funding-prep'])assert(sitemap.includes(`https://stacklab-beta.vercel.app/${route}/`));
console.log('Canonical origin and Toolkit sitemap routes validated.');
