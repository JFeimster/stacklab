import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {escapeHTML as esc} from '../assets/js/tool-engines/distribution.mjs';
const link=(url,title)=>'<a href="'+esc(url)+'">'+esc(title)+'</a>';
export function validateEcosystem(registry,tools,templates,examples){
 const resources=registry.resources.filter(x=>x.integration==='link-only'),ids=new Set(resources.map(x=>x.id));assert.equal(ids.size,resources.length);
 for(const x of resources){assert.equal(new URL(x.url).protocol,'https:');assert.equal(new URL(x.source).protocol,'https:');for(const id of x.tools)assert(tools.some(t=>t.id===id),id);for(const id of x.templates)assert(templates.some(t=>t.id===id),id);for(const id of x.examples)assert(examples.some(t=>t.id===id),id)}
 for(const p of registry.pathways){assert(templates.some(t=>t.id===p.template),p.id);assert(examples.some(x=>x.id===p.example),p.id);for(const id of p.resources)assert(ids.has(id),id)}
 return resources;
}
export function contextualResources(registry,field,id){return registry.resources.filter(x=>x.integration==='link-only'&&x[field]?.includes(id));}
export async function buildEcosystem(root,dist,tools,registry,examples){
 const templates=JSON.parse(await readFile(resolve(root,'data/workflow-templates.json'),'utf8')).templates;
 const resources=validateEcosystem(registry,tools,templates,examples.examples);
 const byId=new Map(resources.map(x=>[x.id,x]));
 const card=x=>'<li><strong><a data-distribution-event="cta_selected" href="'+esc(x.url)+'">'+esc(x.title)+'</a>'+'</strong><p>'+esc(x.description)+'</p></li>';
 const section=(items)=>'<section class="section" data-embed-hide><h2>Continue in the Moonshine ecosystem</h2><ul>'+items.map(card).join('')+'</ul><p>'+link('/ecosystem/','Explore implementation pathways')+'</p></section>';
 const content='<section class="section"><h2>Implementation pathways</h2>'+registry.pathways.map(p=>'<article class="panel panel-body" id="'+esc(p.id)+'"><h3>'+esc(p.title)+'</h3><p>'+esc(p.description)+'</p><p>'+link('/workflows/?template='+p.template,'Load workflow')+' · '+link(examples.examples.find(x=>x.id===p.example).path,'Walkthrough')+'</p><ol>'+p.resources.map(id=>card(byId.get(id))).join('')+'</ol></article>').join('')+'</section><section class="section"><h2>Connected resources</h2><ul>'+resources.map(card).join('')+'</ul></section>';
 const file=resolve(dist,'ecosystem/index.html');await writeFile(file,(await readFile(file,'utf8')).replace('<!-- ecosystem:content -->',content));
 for(const [field,records] of [['tools',tools],['examples',examples.examples]])for(const record of records){const items=contextualResources(registry,field,record.id);if(!items.length)continue;const path=resolve(dist,'.'+record.path,'index.html');const html=await readFile(path,'utf8');await writeFile(path,html.replace('</main>',section(items)+'</main>'))}
 const hub=resolve(dist,'resources/index.html');await writeFile(hub,(await readFile(hub,'utf8')).replace('</main>',section(resources.slice(0,7))+'</main>'));
 return [{label:'Moonshine ecosystem',path:'/ecosystem/',group:'Ecosystem'},...registry.pathways.map(x=>({label:x.title,path:'/ecosystem/#'+x.id,description:x.description,group:'Implementation pathway'})),...resources.map(x=>({label:x.title,path:x.url,description:x.description,group:'Ecosystem resource'}))];
}
