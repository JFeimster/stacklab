import assert from 'node:assert/strict';
import {readFile,writeFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {ORIGIN,RELEASE,compatibility,escapeHTML as esc} from '../assets/js/tool-engines/distribution.mjs';
const absolute=p=>new URL(p,ORIGIN).href;
const referenceMap={
 advisor:['plugin','app','skill','mcp'],explorer:['plugin','app','skill','mcp'],roi:['realization'],
 'workflow-forge':['workflow','approval-gate'],'skillsmith':['skill','workflow'],'permission-guard':['least-privilege','approval-gate'],
 'plugin-blueprint':['plugin','skill','tool-contract'],'mcp-workshop':['mcp','schema','synthetic-data'],'stack-playground':['workflow','tool-contract'],
 'build-or-buy':['realization','app','plugin'],'stack-challenge':['plugin','app','skill','mcp'],'stack-readiness':['approval-gate','least-privilege'],
 'template-library':['workflow','skill'],'project-workspace':['artifact','local-storage','schema']
};
const schemaMap={'workflow-forge':['workflow'],'template-library':['workflow'],'project-workspace':['developer-artifact','workflow'],'plugin-blueprint':['developer-artifact'],'mcp-workshop':['developer-artifact'],'stack-playground':['developer-artifact']};
export function capabilityRegistry(tools,learning,examples,templates={templates:[]},ecosystem={resources:[]}){
 const ids=new Set(tools.map(t=>t.id));assert.equal(ids.size,14);
 const capabilities=tools.map(t=>{
  assert(ids.has(t.next),t.id);
  const limitations=[t.storage,'Browser-based educational and planning utility; no hosted execution endpoint.'];
  if(t.id==='roi'||t.id==='build-or-buy')limitations.push('Estimates depend on supplied assumptions; not guaranteed outcomes.');
  if(t.id==='plugin-blueprint'||t.id==='mcp-workshop')limitations.push('Exported scaffolds require configuration and testing in the intended environment.');
  if(t.id==='stack-challenge'||t.id==='stack-readiness')limitations.push('Educational assessment, not certification or an independent audit.');
  return {id:t.id,name:t.name,url:t.canonical,description:t.extended||t.description,category:t.category,audiences:t.audiences,useCases:t.useCases,exports:t.exports,execution:'browser-local',hostedAPI:false,hostedMCP:false,embed:compatibility(t),limitations,relatedTools:[{id:t.next,url:tools.find(x=>x.id===t.next).canonical}],glossary:(referenceMap[t.id]||[]).map(id=>absolute('/glossary/#'+id)),schemas:(schemaMap[t.id]||[]).map(id=>absolute('/schemas/'+id+'.schema.json')),documentation:[absolute('/developers/docs/'),absolute('/developers/registry/'),absolute('/embeds/compatibility/')],templates:templates.templates.filter(x=>x.recommendedTools?.includes(t.id)).map(x=>({id:x.id,name:x.name,url:absolute('/templates/?template='+x.id)})),examples:examples.examples.filter(x=>x.tool===t.id||x.recommendedTools?.includes(t.id)).map(x=>absolute(x.path)),ecosystemResources:ecosystem.resources.filter(x=>x.integration==='link-only'&&x.tools.includes(t.id)).map(x=>({id:x.id,title:x.title,url:x.url,description:x.description})),learning:[...learning.watch,...learning.read].filter(x=>x.tool===t.id).map(x=>absolute('/resources/#'+x.id))};
 });
 return {version:'1.0.0',release:RELEASE,origin:ORIGIN,execution:'browser-local',hostedAPI:false,hostedMCP:false,capabilities};
}
export function discoveryManifest(registry,capabilities,templates={templates:[]},examples={examples:[]},architecture={templates:[]},ecosystem={resources:[],pathways:[]}){
 return {version:'1.0.0',release:RELEASE,name:'StackLab',origin:ORIGIN,description:'Independent browser-based AI architecture, workflow and developer toolkit.',execution:'browser-local',hostedAPI:false,hostedMCP:false,llms: absolute('/llms.txt'),capabilityRegistry:absolute('/data/capabilities.registry.v1.json'),sitemap:absolute('/sitemap.xml'),pages:registry.pages.map(x=>({...x,url:absolute(x.path)})),resources:[...new Map([...registry.documents,...registry.registries].map(x=>[x.path,{title:x.title,url:absolute(x.path),kind:x.kind||'Documentation',description:x.description||''}])).values()],workflowTemplates:templates.templates.map(x=>({id:x.id,name:x.name,category:x.category,description:x.description,url:absolute('/templates/?template='+x.id),workflowURL:absolute('/workflows/?template='+x.id),recommendedTools:x.recommendedTools||[]})),architectureTemplates:architecture.templates.map(x=>({id:x.id,name:x.name,objective:x.objective,registry:absolute('/data/architecture.templates.v1.json'),url:absolute('/playground/')})),examples:examples.examples.map(x=>({...x,url:absolute(x.path)})),ecosystem:{url:absolute('/ecosystem/'),resources:ecosystem.resources.filter(x=>x.integration==='link-only'),pathways:ecosystem.pathways},tools:capabilities.capabilities.map(x=>({id:x.id,name:x.name,url:x.url,description:x.description}))};
}
export function llmsText(manifest,capabilities){
 return ['# StackLab','','> Independent browser-based AI architecture, workflow and developer toolkit.','','StackLab provides educational planning utilities, local project artifacts and portable exports. It does not offer a hosted API or MCP execution service.','', '## Start here','',...manifest.pages.map(x=>'- ['+x.label+']('+x.url+'): '+x.description),'','## Tools','',...capabilities.capabilities.map(x=>'- ['+x.name+']('+x.url+'): '+x.description+' Use cases: '+x.useCases.join('; ')+'. Exports: '+(x.exports.join(', ')||'none')+'.'),'','## Workflow templates','',...(manifest.workflowTemplates||[]).map(x=>'- ['+x.name+']('+x.url+'): '+x.description),'','## Applied examples','',...(manifest.examples||[]).map(x=>'- ['+x.title+']('+x.url+'): '+x.description),'','## Ecosystem pathways','',...(manifest.ecosystem?.pathways||[]).map(x=>'- ['+x.title+']('+absolute('/ecosystem/#'+x.id)+'): '+x.description),'',...(manifest.ecosystem?.resources||[]).map(x=>'- ['+x.title+']('+x.url+'): '+x.description),'','## Machine-readable discovery','','- [Discovery manifest]('+absolute('/discovery.json')+')','- [Capability registry]('+manifest.capabilityRegistry+')','','## Resources','',...manifest.resources.map(x=>'- ['+x.title+']('+x.url+')'+(x.description?': '+x.description:'')),''].join('\n');
}
export async function buildDiscovery(root,dist,tools,learning,examples){
 const registry=JSON.parse(await readFile(resolve(root,'data/documentation.registry.v1.json'),'utf8'));
 const templates=JSON.parse(await readFile(resolve(root,'data/workflow-templates.json'),'utf8')),architecture=JSON.parse(await readFile(resolve(root,'data/architecture.templates.v1.json'),'utf8'));
 const ecosystem=JSON.parse(await readFile(resolve(root,'data/resources.registry.json'),'utf8'));
 const capabilities=capabilityRegistry(tools,learning,examples,templates,ecosystem),manifest=discoveryManifest(registry,capabilities,templates,examples,architecture,ecosystem);
 const interfaces=JSON.parse(await readFile(resolve(root,'data/developer-interfaces.registry.v1.json'),'utf8'));manifest.developerInterfaces={url:absolute('/developers/interfaces/'),registry:absolute('/data/developer-interfaces.registry.v1.json'),package:absolute('/assets/developer/stacklab-local-interfaces.zip'),execution:'local-only',interfaces:interfaces.interfaces.map(x=>({id:x.id,tool:x.tool,description:x.description}))};
 for(const t of capabilities.capabilities)t.developerInterfaces=interfaces.interfaces.filter(x=>x.tool===t.id).map(x=>({id:x.id,url:absolute('/developers/interfaces/#'+x.id)}));
 await writeFile(resolve(dist,'data/capabilities.registry.v1.json'),JSON.stringify(capabilities,null,2)+'\n');
 await writeFile(resolve(dist,'discovery.json'),JSON.stringify(manifest,null,2)+'\n');
 await writeFile(resolve(dist,'llms.txt'),llmsText(manifest,capabilities));
 for(const t of capabilities.capabilities){
  const path=resolve(dist,'.'+new URL(t.url).pathname,'index.html');await stat(path);
  const schema={'@context':'https://schema.org','@type':'SoftwareApplication','@id':t.url+'#application',name:t.name,url:t.url,description:t.description,applicationCategory:'BusinessApplication',operatingSystem:'Web browser',featureList:t.useCases,softwareVersion:RELEASE,isAccessibleForFree:true,offers:{'@type':'Offer',price:0,priceCurrency:'USD'}};
  const json=JSON.stringify(schema).replace(/</g,'\\u003c');
  const links=[...t.relatedTools.map(x=>[x.url,tools.find(y=>y.id===x.id).name]),...t.glossary.map(x=>[x,x.split('#')[1].replaceAll('-',' ')]),...t.schemas.map(x=>[x,x.split('/').pop()]),...t.documentation.map(x=>[x,x.endsWith('/docs/')?'Developer documentation':x.endsWith('/registry/')?'Registry Explorer':'Host compatibility']),...t.examples.map(x=>[x,'Applied example']),...t.templates.map(x=>[x.url,x.name]),...t.developerInterfaces.map(x=>[x.url,x.id])];
  const section='<section class="section" aria-label="Tool capability reference" data-embed-hide><h2>Tool capability reference</h2><p>'+esc(t.description)+'</p><p><strong>Use cases:</strong> '+esc(t.useCases.join(' · '))+'</p><p><strong>Exports:</strong> '+esc(t.exports.join(', ')||'None')+'</p><p><strong>Limitations:</strong> '+esc(t.limitations.join(' '))+'</p><p><a href="/data/capabilities.registry.v1.json">Machine-readable capability registry</a> · <a href="/discovery.json">Discovery manifest</a></p><ul>'+links.map(([url,label])=>'<li><a href="'+esc(url)+'">'+esc(label)+'</a></li>').join('')+'</ul></section>';
  let html=await readFile(path,'utf8');assert(html.includes('</main>'),t.id);html=html.replace('</main>',section+'</main>').replace('</head>','<script type="application/ld+json">'+json+'</script></head>');await writeFile(path,html);
 }
 return [...templates.templates.map(x=>({label:x.name,path:'/templates/?template='+x.id,description:x.description,group:'Workflow template'})),{label:'AI discovery guide',path:'/llms.txt',group:'Discovery'},{label:'Machine-readable discovery manifest',path:'/discovery.json',group:'Discovery'},{label:'Tool capability registry',path:'/data/capabilities.registry.v1.json',group:'Discovery'}];
}
