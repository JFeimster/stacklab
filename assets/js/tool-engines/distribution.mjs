import { THEME_IDS } from '../theme-manager.mjs';

export const ORIGIN = 'https://stacklab-beta.vercel.app';
export const RELEASE = '0.5.1';
export const WIX_LIMITS = Object.freeze({width:940,height:1200});
export const DEFAULT_THEME = 'capital-stack';
export const ATTRIBUTION_KEYS = ['utm_source','utm_medium','utm_campaign','utm_content','partner_id','source'];
export const CHANNELS = {
  'wix-article': ['wix','article'], 'wix-page': ['wix','resource-page'],
  'wix-group': ['wix','community'], linkedin: ['linkedin','social'],
  newsletter: ['newsletter','email'], youtube: ['youtube','video'],
  partner: ['partner','referral'], blueprint: ['funding-agency-blueprint','article'],
  distilled: ['distilled-funding','resource-page'], shared: ['stacklab','shared-link']
};
export const PROFILES = {
  'wix-article': {label:'Wix Blog / Groups',width:940,delta:0,wix:true},
  'wix-page': {label:'Wix resource page',width:940,delta:180,wix:true},
  article: {label:'Blog article: standard',width:850,delta:0},
  compact: {label:'Blog article: compact',width:680,delta:-240},
  resource: {label:'Dedicated resource page',width:1080,delta:180},
  partner: {label:'Partner website',width:900,delta:100},
  community: {label:'Community linked image',width:760,delta:0,linkOnly:true},
  workspace: {label:'Full-width desktop workbench',width:1240,delta:200},
  mobile: {label:'Mobile-oriented tool',width:390,delta:480},
  education: {label:'Educational resource',width:960,delta:120}
};
export const RELEASE_FILES = '/assets/distribution/';
export const FIXED_FRAME_NOTE = 'Verify every ancestor against the framing policy. Size the outer host element on desktop and mobile. Keep the standalone link visible.';
export const STORAGE_NOTE = 'Embedded browser storage can be blocked, partitioned, or separated from standalone projects.';
export const BRAND_NOTE = 'Use StackLab attribution, preserve the supplied art and alt text, and link to the selected tool.';
export const HOST_SOURCES = {
  wixArticle:'https://support.wix.com/en/article/wix-blog-adding-html-code-to-a-blog-post',
  wixPage:'https://support.wix.com/en/article/wix-editor-embedding-a-site-or-a-widget',
  youtube:'https://support.google.com/youtube/answer/13748639'
};

export function cleanAttribution(input = {}) {
  return Object.fromEntries(ATTRIBUTION_KEYS.flatMap(key => {
    const raw = input instanceof URLSearchParams ? input.get(key) : input[key];
    const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    return /^[a-z0-9][a-z0-9_-]{0,59}$/.test(value) ? [[key,value]] : [];
  }));
}

export function addAttribution(url, input, origin = ORIGIN) {
  const result = new URL(url, origin);
  if (result.origin !== origin) return result;
  const clean = cleanAttribution(input);
  const explicit = cleanAttribution(result.searchParams);
  for (const key of ATTRIBUTION_KEYS) result.searchParams.delete(key);
  for (const [key,value] of Object.entries({...clean,...explicit})) result.searchParams.set(key,value);
  return result;
}

export function escapeHTML(value) {
  const entities = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
  return String(value).replace(/[&<>"']/g, character => entities[character]);
}

export function allowedEmbedParent(origin, childOrigin = ORIGIN, local = false) {
  try {
    const url = new URL(origin);
    if (url.origin === childOrigin) return true;
    if (local && ['localhost','127.0.0.1'].includes(url.hostname) && ['http:','https:'].includes(url.protocol)) return true;
    return url.protocol === 'https:' && (url.hostname === 'distilledfunding.com' ||
      ['.distilledfunding.com','.wixsite.com','.wix.com'].some(suffix => url.hostname.endsWith(suffix)));
  } catch { return false; }
}

export function catalog(inventory, distribution, assets) {
  return inventory.tools.filter(tool => tool.status === 'live').map(tool => {
    const detail = distribution.tools[tool.id];
    if (!detail) throw Error('Missing distribution metadata for ' + tool.id);
    return {...tool,...detail,canonical:new URL(tool.path,ORIGIN).href,themes:[...THEME_IDS],
      assets:assets.assets.filter(asset => asset.tool === tool.id)};
  });
}

export function getTool(tools,id) {
  return tools.find(tool => tool.id === id || tool.path === '/' + id + '/');
}

export function dimensions(tool,profile) {
  return {width:profile.width,height:Math.min(profile.wix?WIX_LIMITS.height:4000, Math.max(480,(tool.height || 980) + profile.delta))};
}

function integer(value,min,max,fallback) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+$/.test(value))) return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= min && parsed <= max ? parsed : fallback;
}

export function linkedImage(tool,url = tool.canonical) {
  const asset = tool.assets.find(item => item.role === 'thumbnail');
  if (!asset) return '';
  return '<a href="' + escapeHTML(url) + '"><img src="' + escapeHTML(new URL(asset.path,ORIGIN)) +
    '" alt="' + escapeHTML(asset.alt) + '" width="' + asset.width + '" height="' + asset.height +
    '" style="max-width:100%;height:auto"></a>';
}

export function buildEmbed(tool, input = {}) {
  const profileId = Object.hasOwn(PROFILES,input.profile) ? input.profile : 'article';
  const profile = PROFILES[profileId];
  const size = dimensions(tool,profile);
  const options = {
    profile:profileId, width:Math.min(profile.wix?WIX_LIMITS.width:1920,integer(input.width,280,1920,size.width)), height:Math.min(profile.wix?WIX_LIMITS.height:4000,integer(input.height,320,4000,size.height)),
    responsive:profile.wix || input.responsive !== false, border:input.border === true, fallback:input.fallback !== false,
    loading:input.loading === 'eager' ? 'eager' : 'lazy',
    theme:THEME_IDS.includes(input.theme) ? input.theme : DEFAULT_THEME,
    title:typeof input.title === 'string' && input.title.trim() ?
      input.title.trim().replace(/[\x00-\x1f\x7f]/g,' ').slice(0,120) : 'StackLab ' + tool.name,
    attribution:cleanAttribution(input.attribution)
  };
  const standalone = tool.canonical;
  const tracked = addAttribution(standalone,options.attribution).href;
  const link = '<a href="' + escapeHTML(tracked) + '">Open ' + escapeHTML(tool.name) + ' in StackLab</a>';
  const base = {options,standalone,tracked,link,linkedImage:linkedImage(tool,tracked),
    markdown:'[' + tool.name + '](' + tracked + ')',plain:tracked};
  if (tool.support === 'link' || profile.linkOnly) return {...base,iframe:null,wrapper:null,wix:null,embedURL:null};
  const embedURL = new URL(tracked);
  embedURL.searchParams.set('embed','1');
  embedURL.searchParams.set('theme',options.theme);
  const width = options.responsive ? '100%' : options.width;
  const border = options.border ? '1px solid currentColor' : '0';
  const frame = '<iframe src="' + escapeHTML(embedURL.href) + '" title="' + escapeHTML(options.title) +
    '" width="' + width + '" height="' + options.height + '" loading="' + options.loading +
    '" style="display:block;max-width:100%;border:' + border + ';" referrerpolicy="strict-origin-when-cross-origin"></iframe>';
  const iframe = frame + (options.fallback ? '\n<p>' + link + '</p>' : '');
  const wixWidth=Math.min(options.width,WIX_LIMITS.width),wixHeight=Math.min(options.height,WIX_LIMITS.height);
  const wixFrame=frame.replace(/width="(?:100%|\d+)"/, 'width="100%"').replace(/height="\d+"/, 'height="'+wixHeight+'"');
  const wix='<div style="width:100%;max-width:'+wixWidth+'px">\n'+wixFrame+(options.fallback?'\n<p>'+link+'</p>':'')+'\n</div>';
  return {...base,iframe,wrapper:'<div style="max-width:' + options.width + 'px">\n' + iframe + '\n</div>',
    wix,embedURL:embedURL.href};
}

export function compatibility(tool) {
  const embedded = tool.support !== 'link';
  return {
    tool:tool.id, name:tool.name, recommendation:tool.support,
    dimensions:embedded ? {desktop:dimensions(tool,PROFILES.article),mobile:dimensions(tool,PROFILES.mobile)} : null,
    desktop:embedded ? 'Fixed-height iframe with internal scrolling as needed.' : 'Standalone recommended.',
    mobile:embedded ? 'Responsive width with a taller starting height. Check the host breakpoint.' : 'Standalone responsive layout.',
    storage:tool.storage, clipboard:'Clipboard may be denied by the host; select and copy text or download where available.',
    downloads:tool.exports.length ? 'Browser and host sandbox policies may restrict downloads.' : 'No tool file exports.',
    navigation:'Cross-tool links can open a route inside the frame. Use the standalone fallback for project handoffs.',
    thirdParty:STORAGE_NOTE, fallback:tool.canonical, local:embedded ? 'See the local browser QA matrix.' : 'Standalone.',
    production:embedded ? 'See the release QA record for the production framing check.' : 'Standalone.',
    wix:'Host behavior pending validation in the applicable Wix editor and published surface.'
  };
}
