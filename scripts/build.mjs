import {buildKits} from './kits.mjs';
import {buildOffers} from './offers.mjs';
import {buildEcosystem} from './ecosystem.mjs';
import {buildPortable} from './portable.mjs';
import {buildDiscovery} from './discovery.mjs';
import {buildKnowledge} from './knowledge.mjs';
import {header,searchIndex} from './navigation.mjs';
import {readdir} from 'node:fs/promises';
import {cp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';import {resolve} from 'node:path';
import {catalog,RELEASE,RELEASE_FILES} from '../assets/js/tool-engines/distribution.mjs';
import {editorialFiles} from '../assets/js/tool-engines/integration-kits.mjs';
import {zipFiles} from '../assets/js/export-engine.mjs';
import {fillShowcase,renderShowcase,validateShowcase} from './showcase.mjs';
const root=resolve(import.meta.dirname,'..'),dist=resolve(root,'dist');
const files=['index.html','404.html','privacy.html','terms.html','sitemap.xml','robots.txt','site.webmanifest','tools','reports','offers','ecosystem','glossary','studio','advisor','explorer','roi','resources','examples','developers','embeds','distribute','partners','themes','about','workflows','skills','templates','permissions','workspace','plugins','mcp','playground','build-vs-buy','challenge','readiness','assets','data','schemas'];
await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});for(const p of files)await cp(resolve(root,p),resolve(dist,p),{recursive:true,filter:source=>!/[\\/]01-site-thumbnail(?:-compressed)?\.png$/.test(source)});
const json=async path=>JSON.parse(await readFile(resolve(root,path),'utf8'));
const schemaNames=['article-integration','community-publication','video-reinforcement'];
const [inventory,distribution,assets,qa,learning,references,examples,...schemas]=await Promise.all([
  'data/tools.registry.json','data/distribution.registry.v1.json','data/promotional-assets.registry.v1.json',
  'docs/QA-RESULTS.json','data/learning-resources.registry.v1.json','data/resources.registry.json','data/examples.registry.v1.json',
  ...schemaNames.map(name=>'schemas/'+name+'.schema.json')
].map(json));
await validateShowcase(root,inventory,assets,learning);
const showcase=renderShowcase(inventory,assets,learning,references,examples);
await Promise.all(['index.html','developers/index.html','resources/index.html','examples/index.html','tools/index.html','studio/index.html'].map(async page=>{
  const source=await readFile(resolve(root,page),'utf8');
  await writeFile(resolve(dist,page),fillShowcase(source,showcase));
}));
const filesForEditors=editorialFiles(catalog(inventory,distribution,assets),distribution,
  Object.fromEntries(schemaNames.map((name,index)=>[name,schemas[index]])),qa.phase04_1);
const releaseDir=resolve(dist,'.'+RELEASE_FILES);
await mkdir(releaseDir,{recursive:true});
await Promise.all(['README.md','handoff.json'].map(name=>writeFile(resolve(releaseDir,name),filesForEditors[name])));
const archive=zipFiles(filesForEditors);
const editorialBytes=new Uint8Array(await archive.arrayBuffer());
await writeFile(resolve(releaseDir,'stacklab-editorial-v'+RELEASE+'.zip'),editorialBytes);
await writeFile(resolve(releaseDir,'stacklab-editorial-latest.zip'),editorialBytes);
console.log('Built static site in dist/ (no runtime dependencies).');

const navigation=await json('data/navigation.registry.v1.json');
const liveTools=catalog(inventory,distribution,assets);
const portable=await buildPortable(root,dist);
const discovery=await buildDiscovery(root,dist,liveTools,learning,examples);
const ecosystem=await buildEcosystem(root,dist,liveTools,references,examples);
const knowledge=await buildKnowledge(root,dist,liveTools);
await buildKits(root,dist);
const offers=await buildOffers(root,dist,liveTools);
const search=[...new Map([...searchIndex(inventory,navigation,learning,examples,references),...knowledge,...discovery,...ecosystem,...portable,...offers].map(x=>[x.path,x])).values()];
await writeFile(resolve(dist,'data/search.generated.json'),JSON.stringify(search));
async function headers(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const file=resolve(dir,entry.name);if(entry.isDirectory())await headers(file);else if(entry.name.endsWith('.html')){let html=await readFile(file,'utf8');const path='/'+file.slice(dist.length+1).replaceAll('\\','/').replace(/index\.html$/,'');await writeFile(file,header(html.replace(/v0\.(?:4\.[234]|5\.[012345])\./g,'v'+RELEASE+'.'),navigation,path));}}}
await headers(dist);
