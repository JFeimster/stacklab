import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join} from 'node:path';

const {chromium} = createRequire(import.meta.url)(process.env.STACKLAB_PLAYWRIGHT || 'playwright');
const base = process.env.STACKLAB_BROWSER_URL || 'http://127.0.0.1:4178';
const screenshots = process.env.STACKLAB_SCREENSHOTS;
const learning = JSON.parse(await readFile(new URL('../data/learning-resources.registry.v1.json',import.meta.url)));
const themes = ['capital-stack','protocol-grid','agency-signal','brokers-manifesto','voltage-finos','blueprint-press'];
const sizes = {desktop:[1440,1000],tablet:[768,1024],mobile:[390,844],narrow:[320,800]};
const paths = {home:'/',resources:'/resources/',developers:'/developers/'};
const browser = await chromium.launch({
  channel:process.env.STACKLAB_BROWSER_CHANNEL || 'msedge', args:['--mute-audio']
});

try {
  if (screenshots) await mkdir(screenshots,{recursive:true});
  const page = await browser.newPage();
  const pageErrors = [];
  const youtubeRequests = [];
  page.on('pageerror',error => pageErrors.push(error.message));
  page.on('request',request => {
    const url = new URL(request.url());
    if (url.hostname === 'www.youtube-nocookie.com') youtubeRequests.push(url);
  });
  for (const [size,[width,height]] of Object.entries(sizes)) {
    await page.setViewportSize({width,height});
    for (const theme of themes) {
      let homepageToolkit;
      for (const [name,path] of Object.entries(paths)) {
        const response = await page.goto(`${base}${path}?theme=${theme}`,{waitUntil:'domcontentloaded'});
        const identity = `${name}, ${theme}, ${width}px`;
        assert(response.ok(),identity);
        assert.equal(response.headers()['content-security-policy'].includes('www.youtube-nocookie.com/embed/'),name === 'resources',identity);
        await page.evaluate(() => document.fonts.ready);
        assert.equal(await page.locator('html').getAttribute('data-theme'),theme,identity);
        assert.deepEqual(await page.evaluate(layoutIssues),[],identity);
        if (name === 'home') homepageToolkit = (await page.locator('#developer-toolkit').locator('xpath=ancestor::section').locator('.tool-grid').innerHTML()).trim();
        if (name === 'developers') assert.equal((await page.locator('.tool-grid').innerHTML()).trim(),homepageToolkit);
        if (theme === 'capital-stack' && size !== 'narrow') {
          const images = await page.locator('main img').evaluateAll(async elements => {
            await Promise.all(elements.map(async image => { image.loading = 'eager'; await image.decode(); }));
            return elements.map(image => [image.src,image.naturalWidth,image.naturalHeight,+image.getAttribute('width'),+image.getAttribute('height')]);
          });
          for (const [src,actualWidth,actualHeight,expectedWidth,expectedHeight] of images.filter(item => item[0].includes('/learning/') || item[0].includes('/promotional/'))) {
            assert.deepEqual([actualWidth,actualHeight],[expectedWidth,expectedHeight],src);
          }
          if (screenshots) await page.screenshot({path:join(screenshots,`after-${name}-${size}.png`),fullPage:true});
        }
      }
    }
  }
  console.log('PASS 72 route, theme and width combinations, homepage headline, matching toolkit cards, image dimensions and scoped CSP');

  await page.setViewportSize({width:1440,height:1000});
  await page.goto(`${base}/resources/?utm_source=test-showcase`);
  assert.equal(youtubeRequests.length,0);
  assert.equal(await page.locator('#watch iframe').count(),0);
  for (const section of ['watch','build','read']) assert.equal(await page.locator(`#${section} article`).count(),6);
  assert.match(await page.locator('#watch .card-tool').first().getAttribute('href'),/utm_source=test-showcase/);

  const noScript = await browser.newPage({javaScriptEnabled:false});
  await noScript.route('https://www.youtube.com/watch*',route=>route.fulfill({body:'YouTube watch URL reached'}));
  await noScript.goto(`${base}/resources/`);
  await noScript.locator('.video-poster').first().click();
  assert.equal(noScript.url(),`https://www.youtube.com/watch?v=${learning.watch[0].id}`);
  await noScript.close();
  console.log('PASS static video fallback navigation with JavaScript disabled and tool attribution');

  const playbackFailures = [];
  for (const [index,record] of learning.watch.entries()) {
    const card = page.locator(`[data-video="${record.id}"]`);
    await card.focus();
    await card.press('Enter');
    const iframe = page.locator('#watch iframe').nth(index);
    assert.equal(await iframe.getAttribute('src'),`https://www.youtube-nocookie.com/embed/${record.id}?autoplay=1&playsinline=1`);
    assert.equal(await iframe.getAttribute('title'),record.title);
    const frame = await (await iframe.elementHandle()).contentFrame();
    try {
      await frame.waitForFunction(() => document.querySelector('video')?.currentTime > 0.1,undefined,{timeout:20000});
      console.log(`PASS YouTube playback for ${record.id}`);
    } catch {
      const message = await frame.locator('body').innerText({timeout:2000}).catch(()=>'');
      playbackFailures.push(`${record.id} ${message.trim().slice(0,120)}`);
    }
    if (screenshots && index === 0) await page.screenshot({path:join(screenshots,'after-resources-player.png')});
  }
  const embeddedIds = new Set(youtubeRequests.map(url => url.pathname.match(/^\/embed\/([\w-]{11})$/)?.[1]).filter(Boolean));
  assert.deepEqual(embeddedIds,new Set(learning.watch.map(record => record.id)));
  assert.deepEqual(pageErrors,[]);
  assert.deepEqual(playbackFailures,[], 'YouTube playback');
} finally {
  await browser.close();
}

function layoutIssues() {
  const issues = [];
  if (document.documentElement.scrollWidth > innerWidth + 1) issues.push('Horizontal page overflow');
  const heading = document.querySelector('.home-hero h1');
  if (!heading) return issues;
  const bounds = heading.getBoundingClientRect();
  const architecture = document.querySelector('.hero-machine').getBoundingClientRect();
  let previous;
  for (const line of heading.querySelectorAll(':scope > span:not(.hero-highlight), mark')) {
    const range = document.createRange();
    range.selectNodeContents(line);
    const rects = [...range.getClientRects()];
    if (rects.length !== 1) issues.push(`Unexpected wrapping for ${line.textContent}`);
    for (const rect of rects) {
      if (rect.left < bounds.left - 1 || rect.right > bounds.right + 1) issues.push(`Heading overflow for ${line.textContent}`);
      if (previous && rect.top < previous.bottom - 1) issues.push(`Line overlap for ${line.textContent}`);
      if (rect.right > architecture.left + 1 && rect.left < architecture.right - 1 &&
          rect.bottom > architecture.top + 1 && rect.top < architecture.bottom - 1) issues.push('Architecture diagram overlap');
      previous = rect;
    }
  }
  const [first,second] = [...heading.querySelectorAll('mark')].map(mark => mark.getBoundingClientRect());
  if (first.bottom > second.top + 1) issues.push('Highlight block overlap');
  return issues;
}
