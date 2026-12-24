import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { buildEmbed, catalog, getTool, ORIGIN, PROFILES, RELEASE } from '../assets/js/tool-engines/distribution.mjs';
import { HEIGHT_MESSAGE } from '../assets/js/embed-manager.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.STACKLAB_PLAYWRIGHT || 'playwright');
const base=process.env.STACKLAB_BROWSER_URL || 'http://127.0.0.1:4178';
const production=process.env.STACKLAB_BROWSER_PRODUCTION==='1';
const json=async path=>JSON.parse(await readFile(new URL('../data/'+path,import.meta.url)));
const tools=catalog(await json('tools.registry.json'),await json('distribution.registry.v1.json'),await json('promotional-assets.registry.v1.json'));
const advisor=getTool(tools,'advisor');
const browser=await chromium.launch({channel:process.env.STACKLAB_BROWSER_CHANNEL || 'msedge'});
const context=await browser.newContext({acceptDownloads:true,viewport:{width:1440,height:1000}});
const page=await context.newPage();
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
const samples={
  article:'advisor',compact:'explorer',resource:'roi',partner:'workflow-forge',
  workspace:'mcp-workshop',mobile:'stack-challenge',education:'stack-readiness'
};
const ready={
  advisor:'#advisor-output .result-count',explorer:'#comparison tbody tr',roi:'#roi-output .metric',
  'workflow-forge':'#studio button',skillsmith:'#studio select','template-library':'#studio section',
  'permission-guard':'#studio button','plugin-blueprint':'#developer-tool .dev-section',
  'mcp-workshop':'#developer-tool .dev-section','build-or-buy':'#developer-tool .dev-section',
  'stack-challenge':'#developer-tool .dev-section','stack-readiness':'#developer-tool .dev-section'
};
function fixture(tool,profile) {
  const recipe=buildEmbed(tool,{profile,theme:'blueprint-press'});
  const url=new URL(recipe.embedURL);
  url.searchParams.set('qa','restricted-storage');
  const iframe=recipe.wrapper.replace(ORIGIN,base).replace('loading="lazy"','loading="eager"')
    .replace('src="','id="tool" src="').replace(/src="[^"]*"/,
      'src="'+(base+url.pathname+url.search).replaceAll('&','&amp;')+'"');
  return '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">'+iframe+
    '<output id="height"></output><script>const f=document.querySelector("#tool");'+
    'addEventListener("message",e=>{const u=new URL(f.src),d=e.data;'+
    'if(e.source!==f.contentWindow||e.origin!==u.origin||d?.path!==u.pathname||d?.type!=="'+HEIGHT_MESSAGE+
    '"||!Number.isInteger(d.height)||d.height<100||d.height>30000)return;'+
    'document.querySelector("#height").textContent=d.height;f.height=d.height+8});</script>';
}
const host=createServer((req,res)=>{
  const query=new URL(req.url,'http://localhost').searchParams;
  const tool=getTool(tools,query.get('tool'));
  if(!tool){res.writeHead(404).end();return}
  res.setHeader('Content-Type','text/html');
  res.end(fixture(tool,query.get('profile')||'article'));
});
await new Promise(resolve=>host.listen(0,'127.0.0.1',resolve));
const hostURL='http://localhost:'+host.address().port;
const get=selector=>page.locator(selector);
const button=name=>page.getByRole('button',{name,exact:true});
const visible=selector=>get(selector).first().waitFor();
async function go(path){
  const response=await page.goto(base+path);
  assert.ok(response.ok(),path);
}
async function download(name,expected,kind='button'){
  const [result]=await Promise.all([page.waitForEvent('download'),page.getByRole(kind,{name,exact:true}).first().click()]);
  assert.match(result.suggestedFilename(),expected);
  assert.equal(await result.failure(),null);
  return readFile(await result.path());
}
try{
  await context.grantPermissions(['clipboard-read','clipboard-write'],{origin:base});
  await go('/distribute/?tool=roi&utm_source=test-catalog&utm_campaign=qa');
  await visible('#asset-gallery img');
  assert.equal(await get('#catalog-list article').count(),14);
  assert.equal(await get('#selected-title').textContent(),'Stack Economics');
  assert.equal(await get('#asset-gallery img').count(),5);
  assert.match(await page.getByRole('link',{name:'Open Stack Economics',exact:true}).getAttribute('href'),/utm_campaign=qa/);
  await get('#catalog-search').fill('architecture practice');
  assert.equal(await get('#catalog-list article').count(),1);
  await get('#catalog-search').fill('');
  await get('#catalog-category').selectOption('studio');
  assert.equal(await get('#catalog-list article').count(),5);
  await page.getByRole('link',{name:'Distribution details for Permission Guard'}).click();
  assert.equal(await get('#selected-title').textContent(),'Permission Guard');
  assert.equal(await get('#selected-title').evaluate(node=>node===document.activeElement),true);
  assert.ok(page.url().includes('tool=permission-guard'));
  await button('Copy alt text').first().click();
  assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Permission Guard/);
  assert.ok((await download('Download image',/thumbnail\.webp$/,'link')).length>0);
  assert.equal((await download('Download image collection',/images\.zip$/)).readUInt32LE(0),0x04034b50);
  const archiveName=new RegExp(`^stacklab-editorial-v${RELEASE.replaceAll('.','\\.')}\\.zip$`);
  assert.equal((await download('Download editorial handoff ZIP',archiveName,'link')).readUInt32LE(0),0x04034b50);
  const handoff=await download('Download handoff JSON',/handoff\.json$/,'link');
  assert.equal(JSON.parse(handoff).masterInventory.length,14);
  assert.equal(JSON.parse(handoff).release,RELEASE);

  await get('#destination-url').fill('https://www.distilledfunding.com/post/example');
  await get('#destination-title').fill('<img src=x onerror=alert(1)>');
  await page.getByLabel('Output format',{exact:true}).selectOption('md');
  assert.doesNotMatch(await page.getByLabel('Generated package').inputValue(),/<img src=x/);
  assert.match((await download('Download package',/article\.md$/)).toString(),/^# Blog article integration/);
  await page.getByLabel('Output format',{exact:true}).selectOption('html');
  assert.match((await download('Download package',/article\.html$/)).toString(),/<iframe/);
  await page.getByLabel('Output format',{exact:true}).selectOption('txt');
  assert.match((await download('Download package',/article\.txt$/)).toString(),/StackLab tools|Permission Guard/);
  await page.getByLabel('Package type').selectOption('video');
  assert.equal(await page.getByLabel('Output format').locator('option[value=html]').isDisabled(),true);
  await page.getByLabel('Output format').selectOption('json');
  const video=JSON.parse(await download('Download package',/video\.json$/));
  assert.equal(video.contract.videoURL,'https://www.distilledfunding.com/post/example');
  assert.equal(video.iframe,null);

  await go('/partners/?tool=project-workspace');
  await visible('#partner-assets img');
  await get('#attribution-partner_id').fill('Partner-Sample');
  await button('Copy tracked link').click();
  assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/partner_id=partner-sample/);
  const zip=await download('Download partner kit ZIP',/project-workspace-partner-kit\.zip$/);
  assert.ok(zip.includes(Buffer.from('linked-image.html')));
  assert.ok(!zip.includes(Buffer.from('iframe.html')));
  await get('#partner-tool').selectOption('advisor');
  await get('#destination-url').fill('https://partner.invalid/resources');
  assert.ok(!(await download('Download partner kit ZIP',/advisor-partner-kit\.zip$/)).includes(Buffer.from('iframe.html')));
  await get('#destination-url').fill('https://www.distilledfunding.com/resources');
  assert.ok((await download('Download partner kit ZIP',/advisor-partner-kit\.zip$/)).includes(Buffer.from('iframe.html')));

  await go('/embeds/?tool=advisor&profile=mobile&utm_source=wix');
  await visible('#embed-code');
  assert.equal(await get('#embed-width').inputValue(),'390');
  await get('#embed-title').fill('"><img src=x onerror=alert(1)>');
  assert.match(await get('#embed-code').inputValue(),/&lt;img/);
  await get('#embed-theme').selectOption('protocol-grid');
  await get('#embed-loading').selectOption('eager');
  await button('Copy output').click();
  assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/loading="eager"/);
  await button('Load live preview').click();
  const local=page.frameLocator('#embed-preview-frame');
  await local.locator(ready.advisor).waitFor();
  assert.equal(await local.locator('html').getAttribute('data-theme'),'protocol-grid');
  assert.equal(await local.locator('header.topbar').isVisible(),false);
  assert.match(await local.getByRole('link',{name:'Open standalone tool'}).getAttribute('href'),/utm_source=wix/);
  await get('#embed-tool').selectOption('workspace');
  assert.equal(await get('#embed-format').locator('option[value=iframe]').count(),0);
  assert.equal(await get('#open-embed').isVisible(),false);
  await get('#embed-tool').selectOption('advisor');
  await get('#embed-profile').selectOption('community');
  assert.equal(await get('#embed-format').locator('option[value=iframe]').count(),0);
  await go('/advisor/?utm_source=browser-qa');
  await visible(ready.advisor);
  await get('#action').click();
  await get('#action').selectOption('write');
  const events=await page.evaluate(()=>window.stacklabLocalEvents());
  assert.ok(events.some(event=>event.type==='tool_opened'&&event.attribution.utm_source==='browser-qa'));
  const started=events.findIndex(event=>event.type==='interaction_started');
  assert.ok(started>=0 && started<events.findIndex(event=>event.type==='interaction_completed'));
  console.log('PASS catalog filtering and focus, gallery links and downloads, editorial/partner ZIP, package exports, clipboard, safe rendering and embed fallback');

  for(const width of [1440,390]){
    await page.setViewportSize({width,height:900});
    for(const theme of advisor.themes){
      for(const route of ['/distribute/','/partners/','/embeds/']){
        await go(route+'?theme='+theme);
        await visible(route==='/embeds/'?'#embed-code':route==='/partners/'?'#partner-assets img':'#asset-gallery img');
        assert.equal(await get('html').getAttribute('data-theme'),theme);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' '+theme+' '+width);
      }
    }
  }
  console.log('PASS all six themes on each distribution route at desktop and 390px mobile widths');

  if(production){
    await context.route('https://stacklab-qa.wixsite.com/**',route=>route.fulfill({
      contentType:'text/html',
      body:fixture(getTool(tools,'advisor'),'article')
    }));
    await page.goto('https://stacklab-qa.wixsite.com/synthetic-host');
    await page.frameLocator('#tool').locator(ready.advisor).waitFor();
    await page.waitForFunction(()=>Number(document.querySelector('#height').textContent)>100);
    await context.route('https://stacklab-external.invalid/**',route=>route.fulfill({contentType:'text/html',
      body:fixture(getTool(tools,'advisor'),'article')}));
    await page.goto('https://stacklab-external.invalid/synthetic-host');
    assert.equal(await page.frameLocator('#tool').locator(ready.advisor).count(),0);
    assert.equal(await get('#height').textContent(),'');
    console.log('PASS production advisor iframe and validated resize under synthetic allowed origin; disallowed origin did not load');
  }else{
    await context.addInitScript(()=>{
      if(!location.search.includes('restricted-storage'))return;
      Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Synthetic storage denial','SecurityError')}});
    });
    const measured=[];
    for(const tool of tools.filter(item=>item.support!=='link')){
      const profile=Object.keys(samples).find(key=>samples[key]===tool.id)??'article';
      await page.setViewportSize({width:profile==='mobile'?390:1440,height:900});
      await page.goto(hostURL+'/?tool='+tool.id+'&profile='+profile);
      const embedded=page.frameLocator('#tool');
      await embedded.locator(ready[tool.id]).first().waitFor();
      assert.equal(await embedded.locator('html').getAttribute('data-theme'),'blueprint-press');
      assert.equal(await embedded.locator('header.topbar').isVisible(),false);
      await page.waitForFunction(()=>Number(document.querySelector('#height').textContent)>100);
      assert.ok(PROFILES[profile]);
      const fits=await embedded.locator('html').evaluate(node=>node.scrollWidth<=innerWidth+1);
      if(tool.id==='stack-challenge')assert.ok(fits,'mobile iframe layout');
      measured.push([tool.id,profile,Number(await get('#height').textContent())]);
    }
    await page.goto(hostURL+'/?tool=plugin-blueprint&profile=partner');
    const plugin=page.frameLocator('#tool');
    await plugin.getByRole('button',{name:'Save artifact',exact:true}).click();
    await plugin.getByText('Workspace could not be read',{exact:false}).waitFor();
    await plugin.getByRole('link',{name:'Open standalone tool'}).waitFor();
    console.log('PASS 12 eligible tools across seven local cross-origin iframe profiles with simulated storage denial and validated resizing');
    console.log('Measured content heights '+JSON.stringify(measured));
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
  await new Promise(resolve=>host.close(resolve));
}
