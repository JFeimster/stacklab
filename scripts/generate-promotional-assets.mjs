import { createRequire } from 'node:module';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { catalog, RELEASE } from '../assets/js/tool-engines/distribution.mjs';
import { compositions, promotionalHTML } from './promo-template.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.STACKLAB_PLAYWRIGHT || 'playwright');
const root=resolve(import.meta.dirname,'..');
const base=process.env.STACKLAB_BROWSER_URL || 'http://127.0.0.1:4178';
const json=async name=>JSON.parse(await readFile(resolve(root,'data',name),'utf8'));
const inventory=await json('tools.registry.json');
const distribution=await json('distribution.registry.v1.json');
const tools=catalog(inventory,distribution,{assets:[]});
const requestedIDs=new Set(process.argv.slice(2));
const selected=tools.filter(tool=>!requestedIDs.size||requestedIDs.has(tool.id));
if(requestedIDs.size && selected.length!==requestedIDs.size)throw Error('Provide registered tool IDs to regenerate individual collections.');
const output=resolve(root,'assets/promotional');
await mkdir(output,{recursive:true});
const seed={
  advisor:{ready:'#advisor-output .result-count',action:page=>page.locator('#preset').selectOption('broker-intake'),alt:'the synthetic intake preset and its recommendations'},
  explorer:{ready:'#comparison tbody tr',action:page=>page.getByRole('button',{name:'MCP server',exact:true}).click(),alt:'the component comparison and MCP selection'},
  roi:{ready:'#roi-output .metric',alt:'the default illustrative economics assumptions and results'},
  'workflow-forge':{ready:'#studio input',query:'template=broker-intake',alt:'a workflow editor with synthetic intake fields'},
  skillsmith:{ready:'#studio select',action:page=>page.getByLabel('Load workflow stage or template').selectOption('0'),alt:'a skill editor populated from a sample stage'},
  'template-library':{ready:'#studio section',alt:'search controls and the first workflow templates'},
  'permission-guard':{ready:'#studio button',action:async page=>{
    await page.getByRole('button',{name:'Add action',exact:true}).click();
    await page.getByLabel('Action name',{exact:true}).fill('Draft intake summary');
    await page.locator('#studio section select').first().selectOption('draft');
    await page.getByRole('button',{name:'Show permission matrix'}).click();
  },alt:'a synthetic intake action and its permission controls'},
  'project-workspace':{ready:'#studio button',action:async page=>{
    page.once('dialog',dialog=>dialog.accept('Synthetic intake project'));
    await page.getByRole('button',{name:'New project',exact:true}).click();
  },alt:'browser-local workspace with a synthetic intake project'},
  'plugin-blueprint':{ready:'#developer-tool input',action:async page=>{
    await page.getByLabel('Blueprint starting point').selectOption('sample');
    await page.getByRole('button',{name:'Load starting point'}).click();
  },alt:'the synthetic Application review blueprint and its fields'},
  'mcp-workshop':{ready:'#developer-tool input',action:page=>page.getByRole('button',{name:'Load synthetic example'}).click(),alt:'a synthetic MCP server and tool definition'},
  'stack-playground':{ready:'#developer-tool input',action:async page=>{
    await page.getByLabel('Architecture template').selectOption('calculator');
    await page.getByRole('button',{name:'Load architecture template'}).click();
  },alt:'the architecture editor and a loaded calculator graph'},
  'build-or-buy':{ready:'#developer-tool input',alt:'four acquisition paths and default illustrative assumptions'},
  'stack-challenge':{ready:'#developer-tool select',action:page=>page.getByRole('button',{name:'Start assessment'}).click(),alt:'the initial questions in an architecture assessment'},
  'stack-readiness':{ready:'#developer-tool select',action:page=>page.getByLabel('Permission controls score').selectOption('4'),alt:'the readiness assessment and its scoring controls'}
};
const formats=[
  ['thumbnail','Landscape thumbnail',1600,900,'WebP','Articles and community posts','16:9'],
  ['open-graph','Open Graph image',1200,630,'JPEG','Link previews','40:21'],
  ['square','Social square',1080,1080,'WebP','Square social images','1:1'],
  ['portrait','Social portrait',1080,1350,'WebP','Portrait social images','4:5'],
  ['screenshot','Desktop tool screenshot',1440,1050,'WebP','Documentation and tool previews','48:35']
];

const binary=async (page,png,format)=>{
  const payload=await page.evaluate(async ({url,encoding})=>{
    const img=new Image();
    img.src=url;
    await img.decode();
    const canvas=document.createElement('canvas');
    canvas.width=img.width;
    canvas.height=img.height;
    canvas.getContext('2d').drawImage(img,0,0);
    return canvas.toDataURL(encoding,encoding==='image/jpeg'?.88:.84).split(',')[1];
  },{url:'data:image/png;base64,'+png.toString('base64'),encoding:format==='JPEG'?'image/jpeg':'image/webp'});
  return Buffer.from(payload,'base64');
};
const browser=await chromium.launch({channel:process.env.STACKLAB_BROWSER_CHANNEL || 'msedge'});
try {
  const context=await browser.newContext({viewport:{width:1440,height:1050},deviceScaleFactor:1,reducedMotion:'reduce'});
  await context.route('**/*',route=>route.request().url().startsWith(base) || route.request().url().startsWith('data:') ? route.continue() : route.abort());
  const ui=await context.newPage();
  const frame=await context.newPage();
  const encoder=await context.newPage();
  const assets=[];
  for(const tool of selected) {
    const fixture=seed[tool.id];
    const search=new URLSearchParams(fixture.query);
    search.set('theme','capital-stack');
    const response=await ui.goto(base+tool.path+'?'+search);
    if(!response.ok()) throw Error('Could not capture '+tool.path);
    await ui.locator(fixture.ready).first().waitFor();
    await fixture.action?.(ui);
    await ui.evaluate(()=>document.fonts.ready);
    await ui.evaluate(()=>scrollTo(0,0));
    const screenshot=await ui.screenshot({animations:'disabled'});
    const image='data:image/png;base64,'+screenshot.toString('base64');
    for (const [role,label,width,height,format,channel,aspectRatio] of formats) {
      const filename='stacklab-'+tool.id+'-'+role+(format==='JPEG'?'.jpg':'.webp');
      const filePath='/assets/promotional/'+filename;
      let png=screenshot;
      if(role!=='screenshot'){
        await frame.setViewportSize({width,height});
        await frame.setContent(promotionalHTML({tool:{...tool,categoryLabel:distribution.categories[tool.category]},image,width,height,role}));
        await frame.locator('img').evaluate(node=>node.decode());
        const clipped=await frame.evaluate(()=>{
          const bounds=document.querySelector('.sheet').getBoundingClientRect();
          return [...document.querySelectorAll('h1, header, footer, .sample, main p')].some(element=>{
            const box=element.getBoundingClientRect();
            return box.left<0||box.top<0||box.right>bounds.right||box.bottom>bounds.bottom;
          });
        });
        if(clipped) throw Error('Clipped asset: '+filename);
        png=await frame.screenshot({animations:'disabled'});
      }
      const bytes=await binary(encoder,png,format);
      await writeFile(resolve(output,filename),bytes);
      assets.push({id:tool.id+'-'+role,tool:tool.id,role,label,title:tool.name+' — '+label,
        width,height,aspectRatio,format,filename,path:filePath,url:new URL(filePath,tool.canonical).href,
        channel,alt:role==='screenshot'?tool.name+' desktop interface showing '+fixture.alt+'.':
          'StackLab '+tool.name+' graphic with '+compositions[tool.composition][0]+' and a cropped view of the tool interface.',
        hyperlink:tool.canonical,source:role==='screenshot'?tool.path:'scripts/promo-template.mjs#'+tool.composition,
        version:RELEASE,bytes:bytes.length});
    }
    console.log('Generated '+tool.name);
  }
  const existing=requestedIDs.size?(await json('promotional-assets.registry.v1.json')).assets:[];
  const merged=tools.flatMap(tool=>(requestedIDs.size&&!requestedIDs.has(tool.id)?existing:assets)
    .filter(asset=>asset.tool===tool.id));
  await writeFile(resolve(root,'data/promotional-assets.registry.v1.json'),JSON.stringify({version:'1.0.0',release:RELEASE,assets:merged},null,2)+'\n');
} finally {
  await browser.close();
}
