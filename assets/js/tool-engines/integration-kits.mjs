import {
  BRAND_NOTE, CHANNELS, FIXED_FRAME_NOTE, HOST_SOURCES, ORIGIN, PROFILES, RELEASE, STORAGE_NOTE,
  allowedEmbedParent, buildEmbed, cleanAttribution, compatibility, escapeHTML, linkedImage
} from './distribution.mjs';

export const PACKAGE_TYPES = {
  article: 'Blog article integration', resource: 'Dedicated resource page', community: 'Community tool post',
  newsletter: 'Newsletter resource feature', social: 'Social promotion', video: 'Video description resource',
  card: 'Website resource card', partner: 'Partner website embed', developer: 'Developer documentation link'
};
const packageChannels = {
  article:'wix-article', resource:'wix-page', community:'wix-group', newsletter:'newsletter',
  social:'linkedin', video:'youtube', card:'shared', partner:'partner', developer:'shared'
};
const profileFor = {article:'wix-article',resource:'wix-page',partner:'partner'};
const htmlFor = new Set(['article','resource','card','partner','newsletter']);
const text = (value,limit=500) => typeof value === 'string' ? value.trim().slice(0,limit) : '';
function publicURL(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password && url.href.length <= 1500) return url.href;
  } catch {}
  return null;
}
const urlList = input => Array.isArray(input) ? input.slice(0,15).map(publicURL).filter(Boolean) : [];
const stringList = input => Array.isArray(input) ? input.slice(0,15).map(value=>text(value,100)).filter(Boolean) : [];
const pending = 'Destination placement and source relationships require editorial verification.';

function framingNote(hostURL) {
  if (!hostURL) return 'Confirm the destination origin and each ancestor before choosing an iframe.';
  if (allowedEmbedParent(hostURL)) {
    return 'The supplied origin matches a framing rule. Verify the actual iframe ancestor chain and host permissions.';
  }
  return 'Use the linked image or direct link for this destination. Its origin is outside the current iframe allowlist.';
}
function canFrameHost(hostURL) {
  return !hostURL || allowedEmbedParent(hostURL);
}

export function integrationKit(tool, type, options = {}) {
  if (!Object.hasOwn(PACKAGE_TYPES,type)) throw Error('Unsupported package type.');
  const destination = options.destination ?? {};
  const title = text(destination.title,160) || null;
  const url = publicURL(destination.url);
  const section = text(destination.section,200) || null;
  const notes = destination.editorial ?? {};
  const verified = destination.verified === true && Boolean(title && url);
  const verificationStatus = verified ? 'Destination supplied as verified by editor' : 'Editorial verification pending';
  const [source,medium] = CHANNELS[packageChannels[type]];
  const attribution = cleanAttribution({utm_source:source,utm_medium:medium,...options.attribution});
  const preview = buildEmbed(tool,{...options.embed,profile:options.embed?.profile || profileFor[type] || 'community',attribution});
  const embedHTML = PROFILES[preview.options.profile]?.wix ? preview.wix : preview.iframe;
  const framed = Object.hasOwn(profileFor,type) && (!destination.url || !!url) && canFrameHost(url) && !!preview.iframe;
  const asset = tool.assets.find(item=>item.role==='thumbnail');
  const image = asset ? {...asset,url:new URL(asset.path,ORIGIN).href,hyperlink:preview.tracked} : null;
  const cta = {label:'Open ' + tool.name,url:preview.tracked};
  const fallback = preview.standalone;
  const instructions = [
    'Confirm the destination title, placement and references using the published source.',
    framed ? FIXED_FRAME_NOTE : 'Publish the linked image or direct tool link where the destination permits it.',
    tool.support === 'conditional' ? STORAGE_NOTE : tool.storage,
    ...(type === 'partner' || type === 'article' || type === 'resource' ? [framingNote(url)] : []),
    ...(type === 'video' ? ['Use a direct URL in the description. Check link eligibility for the video and channel.'] : []),
    'Verify the destination link, accessibility and rendering after publication.'
  ];
  let contract = null;
  if (type === 'article') contract = {
    targetArticleTitle:title,targetCanonicalURL:url,existingSection:section,
    placementInstruction:text(notes.placementInstruction)||null,recommendedToolID:tool.id,
    integrationRationale:text(notes.integrationRationale)||tool.extended,recommendedHeading:text(notes.recommendedHeading)||tool.name,
    introductoryCopy:text(notes.introductoryCopy,1200)||null,embedConfiguration:framed?preview.options:null,
    completeEmbedCode:framed?embedHTML:null,caption:text(notes.caption)||null,imageAsset:image?.url??null,
    imageAlt:image?.alt??null,imageHyperlink:cta.url,primaryCTALabel:cta.label,primaryCTADestination:cta.url,
    internalLinkAnchorText:text(notes.internalLinkAnchorText)||null,standaloneFallback:fallback,priority:text(notes.priority,40)||null,verificationStatus
  };
  if (type === 'community') contract = {
    toolID:tool.id,targetGroupName:title,targetGroupURL:url,postTitle:text(notes.postTitle)||tool.name,
    featuredImage:image?.url??null,imageFilename:image?.filename??null,imageAlt:image?.alt??null,imageHyperlink:cta.url,
    postCaption:text(notes.postCaption,1200)||tool.extended,practicalUseCases:tool.useCases,
    embedCode:buildEmbed(tool,{profile:'wix-article',attribution}).wix,standaloneToolURL:fallback,
    relevantArticleLinks:urlList(notes.relevantArticleLinks),relevantVideoLinks:urlList(notes.relevantVideoLinks),
    primaryButtonLabel:cta.label,primaryButtonDestination:cta.url,secondaryButtonLabel:'Distribution resources',
    secondaryButtonDestination:ORIGIN+'/distribute/?tool='+tool.id,
    discussionQuestion:text(notes.discussionQuestion)||null,hashtags:stringList(notes.hashtags),trackingParameters:attribution,
    postingOrder:text(notes.postingOrder,80)||null,platformFallback:'Default to a linked image or direct tool link. Use the iframe only after confirming HTML support and the full framing chain.',
    publicationStatus:'Draft for editorial completion'
  };
  if (type === 'video') contract = {
    existingVideoTitle:title,videoURL:url,relevantToolIDs:[tool.id],supportingArticleURL:publicURL(notes.supportingArticleURL),
    recommendedDescriptionSection:section,suggestedLinkPlacement:text(notes.placementInstruction)||null,
    resourceText:tool.name+' — '+tool.extended+' '+cta.url,suggestedPinnedComment:text(notes.suggestedPinnedComment)||null,
    primaryCTA:cta,trackedToolLinks:[cta.url],existingThumbnailReference:publicURL(notes.existingThumbnailReference),
    integrationRationale:text(notes.integrationRationale)||tool.extended,verificationStatus
  };
  const card = '<article>\n' + linkedImage(tool,cta.url) + '\n<h3>' + escapeHTML(tool.name) +
    '</h3>\n<p>' + escapeHTML(tool.extended) + '</p>\n<p>' + preview.link + '</p>\n</article>';
  return {
    version:'1.0.0',release:RELEASE,type,title:PACKAGE_TYPES[type],tool:{id:tool.id,name:tool.name,
      description:tool.extended,useCases:tool.useCases,canonical:fallback},destination:{title,url,section,verificationStatus},
    cta,image,attribution,contract,iframe:framed?embedHTML:null,linkedImage:preview.linkedImage,resourceCard:card,
    html:htmlFor.has(type) ? (framed ? embedHTML : card) : null,instructions,
    editorial:pending
  };
}

function markdownText(value) {
  return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    .replace(/[\\`*_\[\]#|]/g,'\\$&').replace(/[\r\n]+/g,' ');
}

export function kitText(kit) {
  const lines = [kit.title+' — '+kit.tool.name,kit.tool.description,kit.cta.url,
    ...(kit.image ? ['Image: '+kit.image.url,'Alt: '+kit.image.alt] : []),
    ...(kit.destination.title ? ['Destination: '+kit.destination.title] : []),
    ...(kit.destination.url ? ['Destination URL: '+kit.destination.url] : []),
    ...(kit.destination.section ? ['Existing section: '+kit.destination.section] : []),
    kit.destination.verificationStatus,'',...kit.instructions.map((item,index)=>(index+1)+'. '+item)];
  return lines.join('\n')+'\n';
}

export function kitMarkdown(kit) {
  const heading = '# '+markdownText(kit.title+' — '+kit.tool.name)+'\n\n';
  const labels = [
    ['Description',kit.tool.description], ['Canonical tool',kit.tool.canonical], ['CTA',kit.cta.url],
    ['Destination',kit.destination.title], ['Destination URL',kit.destination.url], ['Existing section',kit.destination.section],
    ['Verification',kit.destination.verificationStatus], ['Image',kit.image?.url], ['Alt text',kit.image?.alt]
  ];
  return heading+labels.map(([key,value])=>'- '+key+': '+markdownText(value??'Pending')).join('\n')+
    '\n\n## Implementation\n\n'+kit.instructions.map(item=>'- '+markdownText(item)).join('\n')+
    (kit.html ? '\n\n## HTML\n\n    '+kit.html.replaceAll('\n','\n    ') : '')+'\n';
}

export function partnerFiles(tool,options) {
  const kit = integrationKit(tool,'partner',options);
  const files = {
    'README.md':kitMarkdown(kit)+'\n## Branding\n\n'+BRAND_NOTE+'\n\nAsset URLs and alt text are listed in assets.json.\n',
    'partner-kit.json':JSON.stringify(kit,null,2)+'\n', 'implementation.txt':kitText(kit),
    'resource-card.html':kit.resourceCard, 'linked-image.html':kit.linkedImage,
    'assets.json':JSON.stringify(tool.assets.map(asset=>({...asset,url:new URL(asset.path,ORIGIN).href})),null,2)+'\n'
  };
  if (kit.iframe) files['iframe.html']=kit.iframe;
  return files;
}

export function editorialFiles(tools,distribution,schemas,verification) {
  const configurations = tools.flatMap(tool=>tool.support==='link' ? [] :
    Object.keys(PROFILES).filter(profile=>!PROFILES[profile].linkOnly).map(profile=>({tool:tool.id,profile,...buildEmbed(tool,{profile})})));
  const community = tools.map(tool=>integrationKit(tool,'community'));
  const partner = tools.map(tool=>integrationKit(tool,'partner'));
  const handoff = {
    version:'1.0.0',release:RELEASE,masterInventory:tools,distributionRegistry:distribution,
    promotionalAssets:tools.flatMap(tool=>tool.assets),compatibility:tools.map(compatibility),
    embedConfigurations:configurations,communityPackages:community,partnerPackages:partner,
    trackingConventions:CHANNELS,ctaInventory:tools.map(tool=>({
      tool:tool.id,primary:tool.canonical,contextual:tools.find(next=>next.id===tool.next)?.canonical
    })),
    contentReferences:distribution.references,platformReferences:HOST_SOURCES,
    verification:verification??null,
    knownLimitations:[FIXED_FRAME_NOTE,STORAGE_NOTE,'Attribution is local and no event is sent to a central analytics service.',pending],
    checklist:['Open each actual destination and verify sections and audience.',
      'Choose appropriate tools and validate article/video relationships.',
      'Add verified editorial fields and select the supplied asset and alt text.',
      'Verify links, host permissions and desktop/mobile behavior before publishing.']
  };
  const markdown = '# StackLab editorial handoff · v'+RELEASE+'\n\n## Inventory\n\n'+
    tools.map(tool=>'- ['+tool.name+']('+tool.canonical+') — '+tool.extended+' '+tool.assets.length+' assets.').join('\n')+
    '\n\n## Editorial checklist\n\n'+handoff.checklist.map(item=>'- [ ] '+item).join('\n')+
    '\n\n## Known limitations\n\n'+handoff.knownLimitations.map(item=>'- '+item).join('\n')+
    '\n\n## Source anchors\n\n'+handoff.contentReferences.map(url=>'- '+url).join('\n')+
    '\n\nThe JSON includes the complete tool inventory, CTA map, assets, tracking conventions, configurations and local verification record. Each tool has a community template and a partner kit.\n';
  return {
    'README.md':markdown,'handoff.json':JSON.stringify(handoff,null,2)+'\n',
    ...Object.fromEntries(Object.entries(schemas).map(([name,schema])=>['schemas/'+name+'.schema.json',JSON.stringify(schema,null,2)+'\n'])),
    ...Object.fromEntries(community.flatMap(kit=>[
      ['community/'+kit.tool.id+'.json',JSON.stringify(kit,null,2)+'\n'],['community/'+kit.tool.id+'.md',kitMarkdown(kit)]
    ])),
    ...Object.fromEntries(partner.flatMap(kit=>[
      ['partners/'+kit.tool.id+'.json',JSON.stringify(kit,null,2)+'\n'],['partners/'+kit.tool.id+'.md',kitMarkdown(kit)]
    ]))
  };
}
