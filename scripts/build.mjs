import {cp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';import {resolve} from 'node:path';
import {catalog,RELEASE,RELEASE_FILES} from '../assets/js/tool-engines/distribution.mjs';
import {editorialFiles} from '../assets/js/tool-engines/integration-kits.mjs';
import {zipFiles} from '../assets/js/export-engine.mjs';
const root=resolve(import.meta.dirname,'..'),dist=resolve(root,'dist');
const files=['index.html','404.html','privacy.html','terms.html','sitemap.xml','robots.txt','site.webmanifest','tools','advisor','explorer','roi','resources','developers','embeds','distribute','partners','themes','about','workflows','skills','templates','permissions','workspace','plugins','mcp','playground','build-vs-buy','challenge','readiness','assets','data','schemas'];
await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});for(const p of files)await cp(resolve(root,p),resolve(dist,p),{recursive:true,filter:source=>!/[\\/]01-site-thumbnail(?:-compressed)?\.png$/.test(source)});
const json=async path=>JSON.parse(await readFile(resolve(root,path),'utf8'));
const schemaNames=['article-integration','community-publication','video-reinforcement'];
const [inventory,distribution,assets,qa,...schemas]=await Promise.all([
  'data/tools.registry.json','data/distribution.registry.v1.json','data/promotional-assets.registry.v1.json',
  'docs/QA-RESULTS.json',
  ...schemaNames.map(name=>'schemas/'+name+'.schema.json')
].map(json));
const filesForEditors=editorialFiles(catalog(inventory,distribution,assets),distribution,
  Object.fromEntries(schemaNames.map((name,index)=>[name,schemas[index]])),qa.phase04_1);
const releaseDir=resolve(dist,'.'+RELEASE_FILES);
await mkdir(releaseDir,{recursive:true});
await Promise.all(['README.md','handoff.json'].map(name=>writeFile(resolve(releaseDir,name),filesForEditors[name])));
const archive=zipFiles(filesForEditors);
await writeFile(resolve(releaseDir,'stacklab-editorial-v'+RELEASE+'.zip'),new Uint8Array(await archive.arrayBuffer()));
console.log('Built static site in dist/ (no runtime dependencies).');
