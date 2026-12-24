import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  ORIGIN, PROFILES, addAttribution, allowedEmbedParent, buildEmbed, catalog, cleanAttribution, compatibility, getTool
} from '../assets/js/tool-engines/distribution.mjs';
import { HEIGHT_MESSAGE, validatedEmbedHeight } from '../assets/js/embed-manager.mjs';
import {
  PACKAGE_TYPES, editorialFiles, integrationKit, kitMarkdown, kitText, partnerFiles
} from '../assets/js/tool-engines/integration-kits.mjs';
import { zipFiles } from '../assets/js/export-engine.mjs';

const root=new URL('../',import.meta.url);
const read=path=>readFile(new URL(path,root));
const json=async path=>JSON.parse(await read(path));
const inventory=await json('data/tools.registry.json');
const distribution=await json('data/distribution.registry.v1.json');
const assets=await json('data/promotional-assets.registry.v1.json');
const tools=catalog(inventory,distribution,assets);
const advisor=getTool(tools,'advisor');
const schemaNames=['article-integration','community-publication','video-reinforcement'];
const schemas=Object.fromEntries(await Promise.all(schemaNames.map(async name=>[name,await json('schemas/'+name+'.schema.json')])));

test('joins the complete inventory by stable identifiers with canonical routes, categories and contextual CTAs',()=>{
  assert.equal(tools.length,14);
  assert.deepEqual(Object.keys(distribution.tools).sort(),inventory.tools.map(tool=>tool.id).sort());
  for(const tool of tools){
    assert.equal(tool.canonical,ORIGIN+tool.path);
    assert.equal(getTool(tools,tool.path.slice(1,-1)),tool);
    assert.equal(tool.themes.length,6);
    assert.ok(tool.audiences.length&&tool.useCases.length&&tool.storage);
    assert.ok(distribution.categories[tool.category]);
    assert.ok(getTool(tools,tool.next));
    assert.equal(compatibility(tool).fallback,tool.canonical);
    if(tool.embed===false) assert.equal(tool.support,'link');
  }
});
test('preserves existing tool parameters while normalizing allowed non-sensitive attribution keys',()=>{
  const clean=cleanAttribution(new URLSearchParams('utm_source=WiX&utm_campaign=spring-4&source=Editorial&email=a&partner_id=Partner_3'));
  assert.deepEqual(clean,{utm_source:'wix',utm_campaign:'spring-4',partner_id:'partner_3',source:'editorial'});
  const url=addAttribution('/skills/?artifact=1&utm_campaign=defined&utm_source=%3Cem%3E#main',clean);
  assert.deepEqual(Object.fromEntries(url.searchParams),{artifact:'1',utm_source:'wix',utm_campaign:'defined',partner_id:'partner_3',source:'editorial'});
  assert.equal(url.hash,'#main');
  assert.equal(addAttribution('https://example.org/?a=1',clean).href,'https://example.org/?a=1');
  assert.deepEqual(cleanAttribution({partner_id:'person@example.org',utm_medium:'first last',utm_source:'x'.repeat(61),
    utm_campaign:'javascript:alert(1)',utm_content:{value:'x'},source:'%0d%0a'}),{});
});

test('validates profiles, dimensions, accessibility, fallback, escaping and legacy source tracking',()=>{
  const malicious='"><img src=x onerror=alert(1)>&';
  const generated=buildEmbed(advisor,{profile:'mobile',title:malicious,width:'9999',height:'12px',
    responsive:false,border:true,loading:'eager',theme:'blueprint-press',attribution:{source:'Demo',utm_content:'placement'}});
  assert.equal(generated.options.width,390);
  assert.equal(generated.options.height,advisor.height+480);
  assert.equal(generated.options.title,malicious);
  assert.ok(!generated.iframe.includes('<img'));
  assert.match(generated.iframe,/&quot;&gt;&lt;img/);
  assert.match(generated.iframe,/width="390"/);
  assert.match(generated.iframe,/loading="eager"/);
  assert.match(generated.iframe,/&amp;theme=blueprint-press/);
  assert.match(generated.wix,/Open Stack Advisor in StackLab/);
  assert.match(generated.linkedImage,/alt="StackLab Stack Advisor/);
  assert.equal(new URL(generated.embedURL).searchParams.get('source'),'demo');
  assert.equal(new URL(generated.tracked).searchParams.has('embed'),false);
  const fixed=buildEmbed(advisor,{height:920,width:'550',fallback:false,theme:'invalid',profile:'constructor'});
  assert.match(fixed.iframe,/height="920"/);
  assert.doesNotMatch(fixed.iframe,/<p>/);
  assert.match(fixed.wrapper,/max-width:550px/);
  assert.match(fixed.embedURL,/theme=capital-stack/);
});
test('limits community and standalone-only tools to links while allowing all display profiles for eligible tools',()=>{
  for(const tool of tools)for(const [key,profile] of Object.entries(PROFILES)){
    const result=buildEmbed(tool,{profile:key});
    assert.equal(Boolean(result.iframe),tool.support!=='link'&&!profile.linkOnly);
    assert.equal(result.standalone,tool.canonical);
    assert.ok(result.linkedImage);
  }
});
test('validates full embed origins, source window, message shape, path and height',()=>{
  assert.equal(allowedEmbedParent('https://www.distilledfunding.com'),true);
  assert.equal(allowedEmbedParent('https://host.wixsite.com'),true);
  for(const url of ['https://wix.com','https://wixsite.com','https://notwix.com','https://distilledfunding.com.example',
    'http://example.wixsite.com','https://example.com','http://localhost:8100']){
    assert.equal(allowedEmbedParent(url),false,url);
  }
  assert.equal(allowedEmbedParent('http://localhost:8100','http://127.0.0.1:4178',true),true);
  const source={};
  const event={origin:ORIGIN,source,data:{type:HEIGHT_MESSAGE,path:'/advisor/',height:822}};
  assert.equal(validatedEmbedHeight(event,ORIGIN,source,'/advisor/'),822);
  for(const altered of [{...event,origin:'https://other.test'},{...event,source:{}},
    {...event,data:{...event.data,height:30001}},{...event,data:{...event.data,height:'822'}},
    {...event,data:{...event.data,path:'/roi/'}}]){
    assert.equal(validatedEmbedHeight(altered,ORIGIN,source,'/advisor/'),null);
  }
});

function imageSize(data,format) {
  if(format==='WebP'){
    assert.equal(data.toString('ascii',0,4),'RIFF');
    assert.equal(data.toString('ascii',8,12),'WEBP');
    const codec=data.toString('ascii',12,16);
    if(codec==='VP8 ')return [data.readUInt16LE(26)&0x3fff,data.readUInt16LE(28)&0x3fff];
    if(codec==='VP8X')return [data.readUIntLE(24,3)+1,data.readUIntLE(27,3)+1];
    const raw=data.readUInt32LE(21);
    return [(raw&0x3fff)+1,((raw>>>14)&0x3fff)+1];
  }
  assert.equal(data.readUInt16BE(0),0xffd8);
  for(let offset=2;offset<data.length;offset+=2+data.readUInt16BE(offset+2)){
    if([0xffc0,0xffc1,0xffc2].includes(data.readUInt16BE(offset)))return [data.readUInt16BE(offset+7),data.readUInt16BE(offset+5)];
  }
  throw Error('Image size unavailable');
}

test('all 70 public promotional assets match their manifest, raster dimensions and Open Graph URLs',async()=>{
  assert.equal(new Set(assets.assets.map(asset=>asset.id)).size,70);
  assert.equal(new Set(assets.assets.map(asset=>asset.path)).size,70);
  for(const tool of tools) {
    assert.deepEqual(tool.assets.map(asset=>asset.role),['thumbnail','open-graph','square','portrait','screenshot']);
    for(const asset of tool.assets){
      assert.equal(asset.hyperlink,tool.canonical);
      assert.equal(asset.url,ORIGIN+asset.path);
      assert.ok(asset.alt.includes(tool.name));
      const data=await read(asset.path.slice(1));
      assert.equal(data.length,asset.bytes);
      assert.deepEqual(imageSize(data,asset.format),[asset.width,asset.height]);
      assert.ok(asset.bytes<550000,asset.id);
    }
    const html=(await read(tool.path.slice(1)+'index.html')).toString();
    assert.ok(html.includes('property="og:image" content="'+tool.assets.find(asset=>asset.role==='open-graph').url+'"'));
  }
});

test('generates all package types and preserves only supplied verified destination details',()=>{
  for(const type of Object.keys(PACKAGE_TYPES)){
    const kit=integrationKit(advisor,type);
    assert.equal(kit.destination.url,null);
    assert.equal(kit.tool.canonical,advisor.canonical);
    assert.ok(kit.image.url.startsWith(ORIGIN));
    assert.equal(JSON.parse(JSON.stringify(kit)).type,type);
    assert.ok(kitMarkdown(kit).startsWith('# '));
    assert.ok(kitText(kit).includes(advisor.canonical));
  }
  const article=integrationKit(advisor,'article',{destination:{
    title:'<script>alert(1)</script>',url:'https://www.distilledfunding.com/post/example',
    section:'Verified section',verified:true,editorial:{placementInstruction:'After the first paragraph'}
  }});
  assert.equal(article.contract.existingSection,'Verified section');
  assert.equal(article.contract.placementInstruction,'After the first paragraph');
  assert.match(article.contract.verificationStatus,/supplied as verified/);
  assert.doesNotMatch(kitMarkdown(article),/<script>/);
  assert.deepEqual(Object.keys(article.contract).sort(),schemas['article-integration'].required.sort());
  const video=integrationKit(advisor,'video',{destination:{url:'javascript:alert(1)'}});
  assert.equal(video.iframe,null);
  assert.equal(video.html,null);
  assert.equal(video.contract.videoURL,null);
  assert.deepEqual(Object.keys(video.contract).sort(),schemas['video-reinforcement'].required.sort());
  const group=integrationKit(advisor,'community');
  assert.equal(group.contract.targetGroupName,null);
  assert.deepEqual(group.contract.relevantArticleLinks,[]);
  assert.deepEqual(Object.keys(group.contract).sort(),schemas['community-publication'].required.sort());
  assert.equal(integrationKit(advisor,'partner',{destination:{url:'https://example.org/'}}).iframe,null);
});
test('exports partner kits with proper fallbacks and complete editable editorial handoff',()=>{
  assert.ok(partnerFiles(advisor)['iframe.html']);
  assert.ok(!partnerFiles(advisor,{destination:{url:'https://example.org'}})['iframe.html']);
  const workspace=partnerFiles(getTool(tools,'project-workspace'));
  assert.ok(workspace['linked-image.html']);
  assert.equal(JSON.parse(workspace['assets.json']).length,5);
  assert.ok(!workspace['iframe.html']);
  const archive=editorialFiles(tools,distribution,schemas);
  const handoff=JSON.parse(archive['handoff.json']);
  assert.equal(handoff.communityPackages.length,14);
  assert.equal(handoff.partnerPackages.length,14);
  assert.equal(handoff.promotionalAssets.length,70);
  assert.equal(handoff.embedConfigurations.length,108);
  assert.equal(Object.keys(archive).length,61);
});
test('existing ZIP utility handles binary assets alongside Phase 03 text without corrupting archive bytes',async()=>{
  const expected=Buffer.from([255,128,0,65,90]);
  const file='image.webp';
  const doc='instructions.txt';
  const zip=Buffer.from(await zipFiles({[file]:expected,[doc]:'review'}).arrayBuffer());
  assert.equal(zip.readUInt32LE(0),0x04034b50);
  assert.deepEqual(zip.subarray(30+file.length,30+file.length+expected.length),expected);
  assert.equal(zip.readUInt32LE(14),0x83c34004);
  assert.ok(zip.includes(Buffer.from(doc)));
  assert.equal(zip.readUInt32LE(zip.length-22),0x06054b50);
  assert.equal(zip.readUInt16LE(zip.length-12),2);
});

test('Wix profiles cap dimensions without restricting non-Wix configurations',()=>{for(const tool of tools){const w=buildEmbed(tool,{profile:'wix-article',width:1500,height:2000,responsive:false});assert.equal(w.options.width,940);assert.equal(w.options.height,1200);assert.equal(w.options.responsive,true);if(w.wix){assert.match(w.wix,/max-width:940px/);assert.match(w.wix,/height="1200"/)}else assert.equal(tool.support,'link');const general=buildEmbed(tool,{profile:'partner',width:1500,height:2000});assert.equal(general.options.width,1500);assert.equal(general.options.height,2000)}});
