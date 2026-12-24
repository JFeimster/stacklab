import assert from 'node:assert/strict';
import {stat} from 'node:fs/promises';
import {resolve} from 'node:path';

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);

const image = ({path,width,height,alt}) =>
  `<img src="${escape(path)}" width="${width}" height="${height}" alt="${escape(alt)}" loading="lazy" decoding="async">`;

const link = (url, label, attributes = '') => `<a href="${escape(url)}"${attributes}>${escape(label)}</a>`;
const formatDate = new Intl.DateTimeFormat('en-US', {dateStyle:'medium', timeZone:'UTC'});
const date = value => `<time datetime="${value}">${formatDate.format(new Date(value))}</time>`;

function toolCard(tool, art) {
  return `<article class="tool-card image-card" data-category="${tool.phase}">
  <div class="card-media">${image(art)}</div>
  <div class="card-copy">
    <h3>${link(tool.path,tool.name)}<span class="card-arrow" aria-hidden="true">↗</span></h3>
    <p>${escape(tool.description)}</p>
  </div>
</article>`;
}

function resourceCard({id, title, description}, {meta, media, titleURL, actions = []}) {
  return `<article class="learning-card image-card" id="${escape(id)}">
  ${media}
  <div class="card-copy">
    ${meta}
    <h3 id="title-${escape(id)}">${titleURL ? link(titleURL,title) : escape(title)}</h3>
    <p>${escape(description)}</p>
    ${actions.length ? `<div class="card-actions">${actions.join('\n')}</div>` : ''}
  </div>
</article>`;
}

const watchURL = id => `https://www.youtube.com/watch?v=${id}`;
const media = art => `<div class="card-media">${image(art)}</div>`;

function renderVideo(record, articles, toolLink) {
  const video = `<div class="card-media video-media">
    <a class="video-poster" href="${watchURL(record.id)}" data-video="${record.id}" aria-label="Play ${escape(record.title)}">
      ${image(record.image)}
      <span class="play-icon" aria-hidden="true">▶</span>
    </a>
  </div>`;
  return resourceCard(record, {
    meta:`<p class="card-meta">${date(record.published)}</p>`,
    media:video,
    actions:[
      link(watchURL(record.id),'Watch on YouTube ↗',` aria-describedby="title-${record.id}"`),
      link(articles.get(record.article).url,'Related article ↗',` aria-describedby="title-${record.id}"`),
      toolLink(record.tool)
    ]
  });
}

export function renderShowcase(inventory, artwork, learning, references, examples) {
  const tools = inventory.tools.filter(tool => tool.status === 'live');
  const toolMap = new Map(tools.map(tool => [tool.id,tool]));
  const thumbnails = new Map(artwork.assets.filter(asset => asset.role === 'thumbnail').map(asset => [asset.tool,asset]));
  const articles = new Map(learning.read.map(article => [article.id,article]));
  const toolLink = id => {
    const tool = toolMap.get(id);
    return link(tool.path,`Open ${tool.name} →`,' class="card-tool"');
  };
  const toolCards = items => items.map(tool => toolCard(tool,thumbnails.get(tool.id))).join('\n');
  return {
    examples:examples.examples.map(record => resourceCard(record,{media:media(thumbnails.get(record.tool)), titleURL:record.path})).join('\n'),
    all:toolCards(tools),
    studio:toolCards(tools.filter(tool=>tool.phase===2)),
    architecture:toolCards(['advisor','explorer','roi'].map(id => toolMap.get(id))),
    developer:toolCards(tools.filter(tool => tool.phase === 3)),
    watch:learning.watch.map(record => renderVideo(record,articles,toolLink)).join('\n'),
    build:learning.build.map(record => resourceCard(record,{
      meta:`<p class="card-meta">Edition ${record.number} <span aria-hidden="true">·</span> ${date(record.published)}</p>`,
      media:media(record.image), titleURL:record.url
    })).join('\n'),
    read:learning.read.map(record => resourceCard(record,{
      meta:'<p class="card-meta">Distilled Funding</p>',
      media:media(record.image), titleURL:record.url, actions:[toolLink(record.tool)]
    })).join('\n'),
    'fab-navigation':learning.fabNavigation.map(item => link(item.url,`${item.label} ↗`,' class="btn secondary"')).join('\n'),
    'official-references':references.resources.filter(item => item.type === 'Official documentation')
      .map(item => `<li>${link(item.url,item.title)}</li>`).join('\n'),
    'related-references':references.resources.filter(item => ['Newsletter','Related tool'].includes(item.type))
      .map(item => `<li>${link(item.url,item.title)}</li>`).join('\n')
  };
}

export function fillShowcase(html, sections) {
  return html.replace(/<!-- showcase:([a-z-]+) -->/g, (_, key) => {
    assert(sections[key], `Unknown or empty showcase section: ${key}`);
    return sections[key];
  });
}

function httpsURL(value, host) {
  const url = new URL(value);
  assert.equal(url.protocol,'https:',value);
  assert.equal(url.host,host,value);
  assert(!url.username && !url.password,value);
  return url;
}

export async function validateShowcase(root, inventory, artwork, learning) {
  const live = inventory.tools.filter(tool => tool.status === 'live');
  const liveIds = new Set(live.map(tool => tool.id));
  const developer = live.filter(tool => tool.phase === 3);
  assert.equal(developer.length,6);
  for (const id of ['advisor','explorer','roi',...developer.map(tool => tool.id)]) {
    const matches = artwork.assets.filter(asset => asset.tool === id && asset.role === 'thumbnail');
    assert.equal(matches.length,1,id);
    const [art] = matches;
    assert.equal(art.width / art.height,16 / 9,id);
    assert(art.alt.trim(),id);
    assert.match(art.path,/^\/assets\/promotional\/[a-z0-9-]+\.webp$/);
    assert((await stat(resolve(root,'.'+art.path))).isFile(),art.path);
  }

  assert.match(learning.version,/^1\.\d+\.\d+$/);
  httpsURL(learning.sources.watch,'www.youtube.com');
  httpsURL(learning.sources.editions,'github.com');
  for (const group of [learning.watch,learning.build,learning.read]) {
    assert.equal(group.length,6);
  }
  const records = [...learning.watch,...learning.build,...learning.read];
  assert.equal(new Set(records.map(record => record.id)).size,records.length);
  assert.equal(new Set(records.map(record => record.image.path)).size,records.length);
  for (const record of records) {
    assert(record.title.trim() && record.description.trim(),record.id);
    const {path,width,height,alt} = record.image;
    assert.match(path,/^\/assets\/images\/learning\/[a-zA-Z0-9_-]+\.webp$/);
    assert([width,height].every(value => Number.isInteger(value) && value > 0 && value <= 960),path);
    assert.equal(typeof alt,'string',path);
    assert((await stat(resolve(root,'.'+path))).isFile(),path);
  }
  for (const record of [...learning.watch,...learning.build]) {
    assert.match(record.published,/^\d{4}-\d{2}-\d{2}$/);
    assert.equal(new Date(record.published).toISOString().slice(0,10),record.published);
  }
  for (const record of learning.watch) {
    assert.match(record.id,/^[A-Za-z0-9_-]{11}$/);
    const source = httpsURL(record.image.source,'i.ytimg.com');
    assert(source.pathname.startsWith(`/vi/${record.id}/`),record.id);
    assert(learning.read.some(item => item.id === record.article),record.id);
    assert(liveIds.has(record.tool),record.tool);
  }
  for (const record of learning.read) {
    const url = httpsURL(record.url,'www.distilledfunding.com');
    assert.equal(url.pathname,`/post/${record.id}`);
    httpsURL(record.image.source,'static.wixstatic.com');
    assert(liveIds.has(record.tool),record.tool);
  }
  const fab = 'funding-agency-blueprint.vercel.app';
  for (const record of learning.build) {
    const url = httpsURL(record.url,fab);
    assert.equal(url.pathname,`/editions/${record.id}/`);
    assert(Number.isInteger(record.number) && record.number > 0);
    assert(httpsURL(record.image.source,fab).pathname.startsWith('/assets/images/editions/'));
  }
  assert.deepEqual(learning.fabNavigation.map(item => httpsURL(item.url,fab).pathname),
    ['/','/editions/','/ai-lab/','/automations/']);
}
