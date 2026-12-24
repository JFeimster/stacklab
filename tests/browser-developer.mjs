import {createRequire} from 'node:module';

// Optional release QA: run against npm start with Playwright installed outside the app.
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.STACKLAB_PLAYWRIGHT??'playwright');
const browser=await chromium.launch({
  headless:true,
  ...(process.env.STACKLAB_BROWSER_CHANNEL?{channel:process.env.STACKLAB_BROWSER_CHANNEL}:{})
});
try{
  const context=await browser.newContext({acceptDownloads:true});
  const page=await context.newPage();
  const checks=await runBrowserChecks(page);
  console.log(checks.map(check=>'PASS '+check).join('\n'));
}finally{await browser.close()}

async function runBrowserChecks(page) {
  const base=process.env.STACKLAB_BROWSER_URL??'http://127.0.0.1:4178';
  const pass=[];
  const assert=(condition,label)=>{if(!condition)throw Error(label)};
  const by=(name)=>page.getByRole('button',{name,exact:true});
  const sel=(name)=>page.getByRole('combobox',{name,exact:true}).or(page.getByRole('textbox',{name,exact:true})).or(page.getByRole('spinbutton',{name,exact:true})).or(page.getByRole('checkbox',{name,exact:true}));
  const errors=[],localFailures=[],consoleErrors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text())});
  page.on('response',response=>{if(response.url().startsWith(base)&&response.status()>=400)localFailures.push(response.status()+' '+response.url())});
  page.setDefaultTimeout(7000);
  await page.setViewportSize({width:1440,height:1000});
  const go=async(route,ready)=>{
    const response=await page.goto(base+route);
    assert(response.ok(),'Route '+route);
    if(ready)await page.locator(ready).first().waitFor();
  };
  const has=async(selector,text)=>page.locator(selector).filter({hasText:text}).first().waitFor();
  const download=async(name,extension)=>{
    const [file]=await Promise.all([page.waitForEvent('download'),by(name).click()]);
    assert(file.suggestedFilename().endsWith(extension),file.suggestedFilename());
    assert(!(await file.failure()),'Download failure');
    return file;
  };
  await go('/plugins/','#developer-tool input');
  await page.evaluate(()=>localStorage.clear());
  await sel('Blueprint starting point').selectOption('sample');
  await by('Load starting point').click();
  await by('Generate file preview').click();
  await sel('File to preview').selectOption('plugin.json');
  await has('.dev-preview','application-review');
  await download('Download selected file','plugin.json');
  await download('Download all as ZIP','.zip');
  await sel('New project name').fill('Phase 03 browser regression');
  await by('Save artifact').click();
  await has('#developer-status','Saved in Phase 03');
  await go('/workspace/','#studio h2');
  await page.getByRole('link',{name:'Application review / plugin'}).click();
  assert(await sel('Plugin name').inputValue()==='Application review','Plugin reopen');
  pass.push('Plugin scaffold preview, JSON and ZIP downloads, workspace reopen');

  await go('/mcp/','#developer-tool input');
  await by('Load synthetic example').click();
  await by('Add tool').click();
  await sel('Tool identifier').nth(1).fill('lookup_second');
  await sel('Description').last().fill('Another synthetic tool.');
  await sel('Parameter identifier').nth(1).fill('enabled');
  await sel('Parameter type').nth(1).selectOption('boolean');
  await sel('Required parameter').nth(1).check();
  await by('Add parameter').nth(1).click();
  await sel('Tool to validate').selectOption('1');
  await by('Validate input').click();
  await has('#developer-tool','$.enabled is required.');
  await by('Fill synthetic input').click();
  await has('#developer-tool','Valid synthetic input.');
  await by('Generate file preview').click();
  await sel('File to preview').selectOption('server.mjs');
  await has('.dev-preview','StdioServerTransport');
  await download('Download all as ZIP','.zip');
  pass.push('MCP multiple tools, parameter controls, invalid and valid examples, scaffold ZIP');

  await go('/playground/','#developer-tool input');
  await sel('Architecture template').selectOption('calculator');
  await by('Load architecture template').click();
  await sel('Node name').first().fill('Approved synthetic parameters');
  await by('Duplicate node 1').click();
  await has('#developer-tool','is disconnected');
  await by('Remove node 7').click();
  await by('Add node').focus();
  await page.keyboard.press('Enter');
  assert(await by('Add node').evaluate(node=>node===document.activeElement),'Graph keyboard focus restoration');
  const from=sel('From node'),to=sel('To node');
  await from.selectOption({index:1});
  await to.selectOption({index:7});
  await by('Connect nodes').click();
  await has('#developer-tool','Approved synthetic parameters → AI assistant');
  await by('Generate file preview').click();
  await sel('File to preview').selectOption('architecture.svg');
  await has('.dev-preview','Approved synthetic parameters');
  await by('Continue in MCP Workshop').click();
  await sel('Server identifier').waitFor();
  assert(await sel('Server identifier').inputValue()==='architecture-fixture','Architecture MCP handoff');
  pass.push('Graph template, editing, duplicate/remove, keyboard, edges, SVG and handoff');

  await go('/build-vs-buy/','#developer-tool input');
  const adopt=page.locator('details').filter({has:page.locator('summary', {hasText:'Adopt assumptions'})}).first();
  await adopt.getByLabel('Monthly subscription',{exact:true}).fill('100');
  await adopt.getByLabel('Internal hourly cost',{exact:true}).fill('50');
  await adopt.getByLabel('Monthly hours recovered',{exact:true}).fill('10');
  await has('#developer-tool','Total cost $1,200');
  await has('#developer-tool','Net economic value $4,800');
  await by('Generate file preview').click();
  await sel('File to preview').selectOption('comparison.csv');
  await download('Download selected file','.csv');
  await by('Open scenario in Stack Economics').click();
  await page.locator('#roi-output .metric').first().waitFor();
  assert(await page.locator('#rate').inputValue()==='50','Comparison to ROI rate');
  await has('#roi-output','10 hrs'); await page.getByRole('link',{name:'Draft an implementation plan'}).click(); await sel('Architecture name').waitFor(); assert((await sel('Architecture name').inputValue()).includes('implementation plan'),'ROI implementation plan');
  pass.push('Economics calculations, CSV and comparison-to-ROI handoff');

  await go('/challenge/','#developer-tool select');
  await sel('Assessment mode').selectOption('category');
  await sel('Practice category').selectOption('mcp');
  await by('Start assessment').click();
  const questions=page.locator('fieldset');
  assert(await questions.count()===3,'Three MCP questions');
  for(const [i,answer] of [1,2,0].entries())await questions.nth(i).getByRole('radio').nth(answer).check();
  await by('Score assessment').click();
  await has('#developer-tool','3 of 3 correct');
  await by('Generate file preview').click();
  await download('Download selected file','.json');
  pass.push('Category assessment, scoring, export and review');

  await go('/readiness/','#developer-tool select');
  await sel('Permission controls score').selectOption('4');
  await sel('Security and privacy score').selectOption('4');
  await has('#developer-tool','Data availability / Unanswered');
  await by('Generate file preview').click();
  await sel('File to preview').selectOption('CHECKLIST.md');
  await has('.dev-preview','Data availability');
  await by('Continue in Build or Buy').click();
  await sel('Comparison name').waitFor();
  assert((await sel('Comparison name').inputValue()).includes('Implementation readiness'),'Readiness handoff');
  pass.push('Readiness critical flags, implementation checklist and comparison handoff');

  await go('/advisor/','#advisor-output .result-count');
  await page.locator('#preset').selectOption('broker-intake');
  await page.locator('#action').selectOption('write');
  await has('#advisor-output','explicit authorization');
  await download('JSON','.json');
  await by('Open in Stack Playground').click();
  await sel('Architecture name').waitFor();
  assert(await sel('Architecture name').inputValue()==='Stack Advisor recommendation','Advisor graph handoff');
  await go('/explorer/','#comparison tbody tr');
  await by('MCP server').click();
  await has('#component-detail','infrastructure');
  await go('/roi/','#roi-output .metric');
  await page.locator('#rate').fill('100');
  await has('#roi-output','$1,550');
  await go('/templates/','#studio section');
  await page.getByRole('link',{name:'Open in Workflow Forge →',exact:true}).first().click();
  await page.locator('#studio section').first().waitFor();
  const before=await sel('Stage name').first().inputValue();
  await by('Move down').first().focus();
  await page.keyboard.press('Enter');
  assert(await sel('Stage name').nth(1).inputValue()===before,'Workflow keyboard order');
  assert(await page.evaluate(()=>document.activeElement.textContent)==='Move down','Workflow retained focus');
  await download('Download Markdown','.md');
  page.once('dialog',dialog=>dialog.accept('Legacy workflow'));
  await by('Continue in SkillSmith').click();
  await sel('Skill name').waitFor();
  assert((await sel('Skill name').inputValue()).includes('skill'),'Workflow to skill');
  await download('Download SKILL.md','SKILL.md');
  await page.context().grantPermissions(['clipboard-read','clipboard-write']);
  await by('Copy instructions').click();
  await has('#studio-status','Copied.');
  assert((await page.evaluate(()=>navigator.clipboard.readText())).includes('Human review'),'Clipboard contents');
  await page.context().clearPermissions();
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(Error('Synthetic denial'))},configurable:true});
    document.execCommand=()=>false;
  });
  await by('Copy instructions').click();
  await has('#studio-status','Clipboard unavailable');
  await by('Continue in Permission Guard').click();
  await sel('Assessment name').waitFor();
  await by('Show permission matrix').click();
  await has('#permission-matrix','Approval');
  await by('Continue in Plugin Blueprint').click();
  await sel('Plugin name').waitFor();
  assert((await sel('Plugin name').inputValue()).includes('permissions'),'Permission to plugin');
  pass.push('Phase 02 principal tools, Phase 01 interactions, clipboard success and failure, exports and chained handoffs');

  await go('/workspace/','#studio h2');
  const upload=page.getByLabel('Import project or workspace backup');
  const importText=async body=>upload.setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(body)});
  const artifact=(id,type)=>({id,type,name:'Browser '+type,...(type==='workflow'?{stages:[]}:{instructions:'Synthetic instruction'})});
  await importText(JSON.stringify({version:1,artifact:artifact('browser-workflow','workflow')}));
  await has('#studio-status','Import complete');
  await importText(JSON.stringify({version:1,artifact:artifact('browser-skill','skill')}));
  await has('#studio-status','Import complete');
  await importText(JSON.stringify({version:1,projects:[{id:'browser-backup',name:'Restored backup',artifacts:[artifact('browser-from-backup','workflow')]}]}));
  await has('#studio','Restored backup');
  const backup=await download('Export workspace backup','.json');
  const cleanContext=await page.context().browser().newContext({acceptDownloads:true});
  try{
    const restore=await cleanContext.newPage();
    await restore.goto(base+'/workspace/');
    await restore.getByLabel('Import project or workspace backup').setInputFiles(await backup.path());
    await restore.getByRole('link',{name:'Application review / plugin',exact:true}).waitFor();
    await restore.getByRole('link',{name:'Browser skill / skill',exact:true}).waitFor();
    await restore.getByText('Restored backup',{exact:true}).waitFor();
  }finally{await cleanContext.close()}
  const baseline=await page.evaluate(()=>localStorage.getItem('stacklab-workspace-v1'));
  for(const body of ['{',JSON.stringify({version:5,projects:[]}),JSON.stringify({version:1,artifact:artifact('browser-skill','skill')}),
    JSON.stringify({version:1,projects:[{id:'browser-backup',name:'Unexpected overwrite',artifacts:[]}]})]){
    await importText(body);
    await has('#studio-status','Import failed');
    assert(await page.evaluate(()=>localStorage.getItem('stacklab-workspace-v1'))===baseline,'Import did not overwrite');
  }
  await page.getByRole('link',{name:'Browser workflow / workflow',exact:true}).first().click();
  await sel('Workflow name').waitFor();
  assert(await sel('Workflow name').inputValue()==='Browser workflow','Legacy artifact reopens');
  await page.context().addInitScript(()=>{if(location.search.includes('restricted')){Object.defineProperty(window,'localStorage',{get(){throw Error('Storage restricted')}})}});
  await go('/workspace/?restricted=1','#studio-status');
  await has('#studio-status','Workspace could not be read');
  await go('/plugins/?restricted=1','#developer-tool input');
  await by('Save artifact').click();
  await has('#developer-status','Workspace could not be read');
  pass.push('Workflow/skill/backup imports, duplicate/version/malformed rejection, stable storage and restricted storage');

  const routes=['/plugins/','/mcp/','/playground/','/build-vs-buy/','/challenge/','/readiness/'];
  const themes=['capital-stack','protocol-grid','agency-signal','brokers-manifesto','voltage-finos','blueprint-press'];
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:900});
    for(const theme of themes){
      for(const route of routes){
        await go(route+'?theme='+theme,'#developer-tool .dev-section');
        assert(await page.locator('html').getAttribute('data-theme')===theme,'Theme '+theme);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+route+' '+theme+' '+width);
      }
    }
  }
  for(const route of ['/advisor/','/explorer/','/roi/','/workflows/','/skills/','/templates/','/permissions/','/workspace/']){
    await go(route,'main');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Legacy mobile overflow '+route);
  }
  await go('/plugins/','#developer-tool input');
  await page.locator('#theme').selectOption('voltage-finos');
  await go('/mcp/','#developer-tool input');
  assert(await page.locator('html').getAttribute('data-theme')==='voltage-finos','Theme persisted across routes');
  await go('/embeds/','#embed-tool');
  for(const route of routes.filter(route=>route!=='/playground/')){
    await page.locator('#embed-tool').selectOption(route.slice(1,-1));
    await page.locator('#embed-theme').selectOption('blueprint-press');
    const url=await page.locator('#open-embed').getAttribute('href');
    assert(url.includes(route)&&url.includes('embed=1')&&url.includes('theme=blueprint-press'),'Embed URL');
    const frame=await page.evaluateHandle(src=>{
      const frame=document.createElement('iframe');
      frame.src=src;
      document.querySelector('main').append(frame);
      return frame;
    },url);
    const target=await frame.asElement().contentFrame();
    await target.locator('#developer-tool .dev-section').first().waitFor();
    assert(!await target.locator('header.topbar').isVisible(),'Embed chrome hidden');
    assert(await target.locator('html').getAttribute('data-theme')==='blueprint-press','Embed theme');
    await frame.evaluate(node=>node.remove());
  }
  await page.setViewportSize({width:1440,height:900});
  for(const theme of themes){
    await go('/plugins/?theme='+theme,'#developer-tool input');
    const ratios=await page.evaluate(()=>{
      const tokens=getComputedStyle(document.documentElement);
      const light=key=>{
        const value=tokens.getPropertyValue(key).trim().slice(1);
        const rgb=value.match(/../g).map(channel=>parseInt(channel,16)/255);
        return rgb.map((v,i)=>(v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4)*[0.2126,0.7152,0.0722][i])
          .reduce((sum,v)=>sum+v,0);
      };
      return [['--text','--panel'],['--text','--input'],['--muted','--bg'],['--on-accent','--accent']].map(([a,b])=>{
        const values=[light(a),light(b)].sort((x,y)=>y-x);
        return (values[0]+0.05)/(values[1]+0.05);
      });
    });
    assert(ratios.every(ratio=>ratio>=4.5),'Key contrast pairs '+theme+': '+ratios);
  }
  await go('/playground/','#developer-tool input');
  await page.keyboard.press('Tab');
  assert(await page.evaluate(()=>document.activeElement.className)==='skip','Keyboard skip link');
  await page.keyboard.press('Enter');
  assert(await page.evaluate(()=>document.activeElement.id)==='main','Skip-link target');
  assert(consoleErrors.length===0,'Console errors '+consoleErrors.join(' | '));
  assert(errors.length===0,'Browser errors '+errors.join(' | '));
  assert(localFailures.length===0,'Broken local requests '+localFailures.join(' | '));
  pass.push('72 new-tool route-theme checks, eight existing mobile routes, persisted theme, five local embeds, keyboard skip link, key theme contrast pairs, no console page errors or broken local requests');
  return pass;
}
