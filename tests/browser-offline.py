from pathlib import Path
from playwright.sync_api import sync_playwright
import json, re, base64, mimetypes
import os
R=Path(__file__).resolve().parents[1]; O=R/'qa-screenshots'; O.mkdir(exist_ok=True)
css='\n'.join((R/'assets/css'/x).read_text() for x in ['core.css','components.css','layouts.css','tools.css','embed.css']+[str(p.relative_to(R/'assets/css')) for p in sorted((R/'assets/css/themes').glob('*.css'))]);css=re.sub(r'@import[^;]*;','',css,count=1) if False else '\n'.join(x for x in css.splitlines() if not x.startswith('@import'))
# Browser fixture uses same original source with imports resolved to data URLs; no URL navigation or requests.
def module(path,cache):
 path=path.resolve();
 if path in cache:return cache[path]
 text=path.read_text()
 text=re.sub(r"(from\s*)['\"](\.[^'\"]+)['\"]",lambda m:m[1]+json.dumps(module(path.parent/m[2],cache)),text)
 value='data:text/javascript;base64,'+base64.b64encode(text.encode()).decode();cache[path]=value;return value
registries={p.name:json.loads(p.read_text()) for p in (R/'data').glob('*.json')}
checks=[]; errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,**({'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}));ctx=b.new_context(viewport={'width':1440,'height':1050},accept_downloads=True);page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 def show(route='index.html',theme='capital-stack',embed=False):
  source=(R/route).read_text(); source=re.sub(r'<link\b[^>]*>','',source);source=re.sub(r'<script\b[^>]*>.*?</script>','',source,flags=re.S);source=source.replace('data-theme="capital-stack"',f'data-theme="{theme}"'+(' class="embed-mode"' if embed else ''),1)
  def asset(m):
   f=R/m[1].lstrip('/'); return 'src="data:'+str(mimetypes.guess_type(str(f))[0] or 'image/svg+xml')+';base64,'+base64.b64encode(f.read_bytes()).decode()+'"'
  source=re.sub(r'src="(/assets/[^" ]+)"',asset,source);source=source.replace('</head>','<style>'+css+'</style></head>');page.set_content(source,wait_until='load');
  # Mock only transport and history in offline fixture, actual engines/controllers untouched.
  page.evaluate('data=>{window.fetch=async url=>({ok:true,json:async()=>data[String(url).split("/").pop()]});history.replaceState=()=>{};}',registries)
  path=R/'assets/js/pages'/((route.split('/')[0] if '/' in route else '')+'.mjs')
  mod=path if path.is_file() else R/'assets/js/core.mjs'
  page.evaluate('async url=>{await import(url+"#"+Math.random());}',module(mod,{}));
  # The nested modules are cached across set_content calls, so core initialization is re-run explicitly.
  page.evaluate('async url=>{(await import(url)).initTheme()}',module(R/'assets/js/theme-manager.mjs',{}));page.evaluate('window.scrollTo(0,0)')
 def assert_width():assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),page.evaluate('document.documentElement.scrollWidth')
 show();page.screenshot(path=str(O/'home-capital-stack.png'),full_page=True);checks.append('Default homepage rendered offline')
 for theme in ['capital-stack','protocol-grid','agency-signal','brokers-manifesto','voltage-finos','blueprint-press']:
  show(theme=theme);assert_width();page.screenshot(path=str(O/f'home-{theme}.png'));checks.append('Desktop theme '+theme)
 show('advisor/index.html');page.wait_for_selector('#advisor-output .recommendation');page.locator('#preset').select_option('broker-intake');assert page.locator('#advisor-output .recommendation').count()==3;page.locator('#connection').select_option('both');assert page.locator('#advisor-output .recommendation').count()==4;page.locator('#action').select_option('write');assert 'explicit authorization' in page.locator('#advisor-output').inner_text();page.evaluate('window.scrollTo(0,0)');page.screenshot(path=str(O/'advisor-desktop.png'),full_page=True);checks.append('Advisor presets, selections and controls')
 with page.expect_download() as dl:page.locator('[data-export=json]').click()
 assert len(json.loads(Path(dl.value.path()).read_text())['selected'])==4;checks.append('Advisor JSON download')
 show('explorer/index.html');page.get_by_role('button',name='MCP server',exact=True).click();assert 'The infrastructure' in page.locator('#component-detail').inner_text();assert page.locator('#comparison tbody tr').count()==6;page.evaluate('window.scrollTo(0,0)');page.screenshot(path=str(O/'explorer-desktop.png'),full_page=True);checks.append('Explorer selection and matrix')
 show('roi/index.html');assert '16 hrs' in page.locator('#roi-output').inner_text();assert '$750' in page.locator('#roi-output').inner_text();page.locator('#rate').fill('100');assert '$1,550' in page.locator('#roi-output').inner_text();page.locator('#add-row').click();assert page.locator('.workflow-row').count()==4;page.locator('.workflow-row').last.get_by_role('button',name='Remove workflow 4').click();assert page.locator('.workflow-row').count()==3;page.locator('#reset').click();assert '$750' in page.locator('#roi-output').inner_text();page.evaluate('window.scrollTo(0,0)');page.screenshot(path=str(O/'roi-desktop.png'),full_page=True)
 for ext in ['md','json','csv']:
  with page.expect_download() as dl:page.locator(f'[data-export={ext}]').click()
  assert dl.value.suggested_filename.endswith('.'+ext);assert Path(dl.value.path()).stat().st_size>100
 checks.append('ROI live input, add/remove/reset, three exports')
 show('embeds/index.html');page.locator('#embed-tool').select_option('roi');page.locator('#embed-theme').select_option('blueprint-press');page.locator('#embed-source').fill('blog!');assert 'source=blog' in page.locator('#embed-code').input_value();assert 'theme=blueprint-press' in page.locator('#embed-code').input_value();checks.append('Embed generator')
 page.set_viewport_size({'width':390,'height':844})
 for theme in ['capital-stack','protocol-grid','agency-signal','brokers-manifesto','voltage-finos','blueprint-press']:
  for path in ['index.html','advisor/index.html','explorer/index.html','roi/index.html']:
   show(path,theme);assert_width()
 checks.append('24 mobile route/theme layout checks')
 show('index.html');page.screenshot(path=str(O/'home-mobile.png'),full_page=True);show('roi/index.html',embed=True);assert not page.locator('header.topbar').is_visible();assert '$750' in page.locator('#roi-output').inner_text();page.screenshot(path=str(O/'roi-mobile-embed.png'),full_page=True);checks.append('Embedded ROI mobile layout and controls')
 assert not errors,errors;b.close()
report={'status':'PASS','method':'Chromium offline HTML/CSS fixture, source modules resolved to data URLs; JSON transport/history mocked; no live navigation','checks':checks,'pageErrors':errors,'limitations':['Browser navigation blocked by environment policy; no real-origin CSP, theme persistence, clipboard or postMessage validation.','External fonts not loaded; system font fallbacks used.','Windows PowerShell and live Vercel/Wix not tested.']};(O/'browser-qa.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
