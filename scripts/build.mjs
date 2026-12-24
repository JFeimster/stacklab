import {cp,mkdir,rm,readFile} from 'node:fs/promises';import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..'),dist=resolve(root,'dist');
const files=['index.html','404.html','privacy.html','terms.html','sitemap.xml','robots.txt','site.webmanifest','tools','advisor','explorer','roi','resources','developers','embeds','themes','about','workflows','skills','templates','permissions','workspace','assets','data'];
await rm(dist,{recursive:true,force:true});await mkdir(dist,{recursive:true});for(const p of files)await cp(resolve(root,p),resolve(dist,p),{recursive:true});console.log('Built static site in dist/ (no runtime dependencies).');
