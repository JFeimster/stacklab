import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {compatibility,WIX_LIMITS,PROFILES,dimensions,escapeHTML as esc} from '../assets/js/tool-engines/distribution.mjs';
export function glossaryTerms(components,glossary){
 const paths={plugin:'/plugins/',app:'/explorer/',skill:'/skills/',mcp:'/mcp/'};
 const related={plugin:['skill','app','mcp'],app:['plugin','least-privilege'],skill:['workflow','plugin'],mcp:['tool-contract','schema']};
 return [...components.components.map(x=>({...x,path:paths[x.id],related:related[x.id]})),...glossary.terms];
}
export function validateKnowledge(registry,terms,tools){
 const ids=new Set(terms.map(x=>x.id));assert.equal(ids.size,terms.length);
 for(const x of terms){assert(x.name&&x.definition&&x.example);assert(x.path.startsWith('/'));for(const id of x.related)assert(ids.has(id),id)}
 assert.equal(new Set(registry.pages.map(x=>x.path)).size,6);assert.equal(tools.length,14);
 for(const x of registry.registries)assert(/^\/(?:data|schemas)\/[a-z0-9.-]+\.json$/.test(x.path)||/^\/knowledge\/docs\/[A-Z-]+\.json$/.test(x.path)||x.path==='/discovery.json');
 for(const x of registry.documents){assert(/^docs\/[A-Z-]+\.(md|json)$/.test(x.source));assert.equal(x.path,'/knowledge/'+x.source)}
}
const link=(path,label)=>'<a href="'+esc(path)+'">'+esc(label)+'</a>';
const card=(title,content,id='')=>'<article class="panel panel-body knowledge-card" data-knowledge-item'+(id?' id="'+esc(id)+'"':'')+'><h2>'+esc(title)+'</h2>'+content+'</article>';
export function markdown(source){
 let code=false,buf=[],out=[];const flush=()=>{if(buf.length){out.push('<pre><code>'+esc(buf.join('\n'))+'</code></pre>');buf=[]}};
 for(const line of source.split('\n')){if(line.startsWith(String.fromCharCode(96,96,96))){if(code)flush();code=!code;continue}if(code){buf.push(line);continue}if(!line.trim())continue;const h=line.match(/^(#{1,4}) (.*)$/);if(h){const n=Math.min(6,h[1].length+2);out.push('<h'+n+'>'+esc(h[2])+'</h'+n+'>')}else out.push('<p>'+esc(line)+'</p>')}
 flush();return out.join('\n');
}
export async function buildKnowledge(root,dist,tools){
 const json=async p=>JSON.parse(await readFile(resolve(root,p),'utf8'));
 const [registry,glossary,components]=await Promise.all(['data/documentation.registry.v1.json','data/glossary.registry.v1.json','data/components.json'].map(json));
 const terms=glossaryTerms(components,glossary);validateKnowledge(registry,terms,tools);
 await mkdir(resolve(dist,'knowledge/docs'),{recursive:true});
 const documents=await Promise.all(registry.documents.map(async x=>{const source=await readFile(resolve(root,x.source),'utf8');await writeFile(resolve(dist,'.'+x.path),source);return {...x,sourceText:source}}));
 for(const x of registry.registries){await stat(resolve(dist,'.'+x.path));JSON.parse(await readFile(resolve(dist,'.'+x.path),'utf8'))}
 const parts={
 documents:documents.map(x=>card(x.title,'<p>'+esc(x.description||'Canonical project reference')+'</p><p><a download href="'+esc(x.path)+'">Download '+(x.path.endsWith('.json')?'JSON':'Markdown')+'</a></p><details><summary>Read reference</summary>'+(x.path.endsWith('.json')?'<pre><code>'+esc(x.sourceText)+'</code></pre>':markdown(x.sourceText))+'</details>')).join(''),
 registries:registry.registries.map(x=>card(x.title,'<p>'+esc(x.kind)+' · '+esc(x.path)+'</p>'+link(x.path,'Open JSON')+' · <a download href="'+esc(x.path)+'">Download</a>')).join(''),
 options:registry.registries.map(x=>'<option value="'+esc(x.path)+'">'+esc(x.title)+'</option>').join(''),
 glossary:terms.map(x=>card(x.name,'<p>'+esc(x.definition)+'</p><p><strong>Example:</strong> '+esc(x.example)+'</p>'+(x.limitations?'<p><strong>Limitations:</strong> '+esc(x.limitations)+'</p>':'')+'<p>'+link(x.path,'Related tool or reference')+'</p><p>Related: '+x.related.map(id=>link('#'+id,terms.find(t=>t.id===id).name)).join(' · ')+'</p>',x.id)).join(''),
 embedding:markdown(documents.find(x=>x.source==='docs/EMBEDDING.md').sourceText),
 compatibility:'<table><thead><tr><th scope="col">Tool</th><th scope="col">Recommendation</th><th scope="col">Wix starting size</th><th scope="col">Storage / restrictions</th></tr></thead><tbody>'+tools.map(t=>{const c=compatibility(t),d=dimensions(t,PROFILES['wix-article']);return '<tr><th scope="row">'+link(t.path,t.name)+'</th><td>'+esc(c.recommendation)+'</td><td>'+(t.support==='link'?'Standalone':d.width+' × '+d.height+' px')+'</td><td>'+esc(c.storage)+'</td></tr>'}).join('')+'</tbody></table>',
 'wix-width':String(WIX_LIMITS.width),'wix-height':String(WIX_LIMITS.height)
 };
 for(const page of registry.pages){const path=resolve(dist,'.'+page.path,'index.html');let html=await readFile(path,'utf8');html=html.replace(/<!-- knowledge:([a-z-]+) -->/g,(_,key)=>{assert(Object.hasOwn(parts,key),key);return parts[key]});await writeFile(path,html)}
 return [...registry.pages.map(x=>({...x,group:'Knowledge'})),...registry.registries.map(x=>({label:x.title,path:x.path,group:x.kind})),...registry.documents.map(x=>({label:x.title,path:x.path,description:x.description,group:'Documentation'})),...terms.map(x=>({label:x.name,path:'/glossary/#'+x.id,description:x.definition,group:'Glossary'}))];
}
