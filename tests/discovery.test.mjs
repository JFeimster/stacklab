import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {catalog} from '../assets/js/tool-engines/distribution.mjs';
import {capabilityRegistry,discoveryManifest,llmsText} from '../scripts/discovery.mjs';
const json=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
test('discovery covers all tools and does not imply hosted execution',async()=>{
 const [i,d,a,l,e,r]=await Promise.all(['data/tools.registry.json','data/distribution.registry.v1.json','data/promotional-assets.registry.v1.json','data/learning-resources.registry.v1.json','data/examples.registry.v1.json','data/documentation.registry.v1.json'].map(json));
 const c=capabilityRegistry(catalog(i,d,a),l,e),m=discoveryManifest(r,c);
 assert.equal(c.capabilities.length,14);assert.equal(m.tools.length,14);assert.equal(c.hostedAPI,false);assert.equal(c.hostedMCP,false);
 assert(c.capabilities.every(x=>x.execution==='browser-local'&&x.relatedTools.length&&x.glossary.length));
 assert.equal(c.capabilities.filter(x=>x.embed.recommendation==='link').length,2);
 assert.equal(new Set(m.resources.map(x=>x.url)).size,m.resources.length);
 const txt=llmsText(m,c);for(const x of c.capabilities)assert(txt.includes(x.url));
 assert(txt.includes('does not offer a hosted API or MCP execution service'));
});
