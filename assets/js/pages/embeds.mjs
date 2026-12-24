import { showError } from '../core.mjs';
import { HEIGHT_MESSAGE, readEmbedHeight } from '../embed-manager.mjs';
import { HOST_SOURCES, PROFILES, WIX_LIMITS, buildEmbed, dimensions, getTool } from '../tool-engines/distribution.mjs';
import { attributionControls, by, copyOutput, currentAttribution, distributionData, params, selectOptions } from './distribution-ui.mjs';

const controls=by('embed-settings');
const toolControl=by('embed-tool');
const profileControl=by('embed-profile');
const output=by('embed-code');
const format=by('embed-format');
const status=by('embed-status');
const frame=by('embed-preview-frame');

try {
  const {tools}=await distributionData();
  const selected=()=>getTool(tools,toolControl.value);
  selectOptions(toolControl,Object.fromEntries(tools.map(tool=>[tool.path.slice(1,-1),tool.name])));
  toolControl.value=(getTool(tools,params.get('tool'))??tools[0]).path.slice(1,-1);
  selectOptions(profileControl,Object.fromEntries(Object.entries(PROFILES).map(([id,profile])=>[id,profile.label])));
  profileControl.value=Object.hasOwn(PROFILES,params.get('profile'))?params.get('profile'):'article';
  by('embed-theme').value=by('theme').value;
  const attribution=attributionControls({prefill:currentAttribution,changed:update});
  by('embed-source').value=currentAttribution.source??'';
  attribution.root.append(by('legacy-source-field'));
  by('embed-attribution').append(attribution.root);
  by('wix-source').href=HOST_SOURCES.wixPage;

  function defaults(resetTitle) {
    const tool=selected();
    const profile=PROFILES[profileControl.value];
    const {width,height}=dimensions(tool,profile);
    by('embed-width').max=profile.wix?WIX_LIMITS.width:1920;
    by('embed-height').max=profile.wix?WIX_LIMITS.height:4000;
    by('embed-responsive').disabled=Boolean(profile.wix);
    if(profile.wix)by('embed-responsive').checked=true;
    by('embed-width').value=width;
    by('embed-height').value=height;
    if(resetTitle)by('embed-title').value='StackLab '+tool.name;
  }
  let preview;
  let live=false;
  function update() {
    const tool=selected();
    const options={
      profile:profileControl.value,theme:by('embed-theme').value,title:by('embed-title').value,
      width:by('embed-width').value,height:by('embed-height').value,loading:by('embed-loading').value,
      responsive:by('embed-responsive').checked,border:by('embed-border').checked,fallback:by('embed-fallback').checked,
      attribution:{...attribution.read(),...(by('embed-source').value ? {source:by('embed-source').value} : {})}
    };
    preview=buildEmbed(tool,options);
    if(PROFILES[profileControl.value].wix){if(Number(options.width)>WIX_LIMITS.width)by('embed-width').value=preview.options.width;if(Number(options.height)>WIX_LIMITS.height)by('embed-height').value=preview.options.height;}
    const available={
      iframe:'HTML iframe',wrapper:'Responsive wrapper',wix:'Wix fixed-height HTML',
      embedURL:'Wix Embed Site URL',standalone:'Standalone URL',tracked:'Tracked standalone URL',
      linkedImage:'Linked-image HTML',markdown:'Markdown link',plain:'Plain-text URL'
    };
    const selection=format.value;
    selectOptions(format,Object.fromEntries(Object.entries(available).filter(([id])=>preview[id])));
    format.value=preview[selection]?selection:(preview.iframe?'iframe':'tracked');
    output.value=preview[format.value];
    by('iframe-settings').disabled=!preview.embedURL;
    const open=by('open-embed');
    open.hidden=!preview.embedURL;
    by('toggle-embed-preview').hidden=!preview.embedURL;
    const details=by('embed-details');
    if(preview.embedURL){
      const url=new URL(preview.embedURL);
      open.href=url.pathname+url.search;
      frame.title=preview.options.title;
      frame.width=preview.options.responsive ? '100%' : preview.options.width;
      frame.height=preview.options.height;
      frame.classList.toggle('bordered-preview',preview.options.border);
      details.textContent=(tool.support==='conditional'?'Browser storage or handoffs may be restricted. ':'')+
        'Starting dimensions '+preview.options.width+' × '+preview.options.height+' px. Verify the actual host element on mobile.';
      if(live&&frame.getAttribute('src')!==url.pathname+url.search)frame.src=url.pathname+url.search;
    } else {
      details.textContent='Use the tracked link or linked image for this tool and profile.';
      frame.removeAttribute('src');
    }
    by('open-standalone').href=tool.path+new URL(preview.tracked).search;
    frame.hidden=!live||!preview.embedURL;
    const url=new URL(location.href);
    url.searchParams.set('tool',tool.id);
    if(profileControl.value!=='article') url.searchParams.set('profile',profileControl.value);
    else url.searchParams.delete('profile');
    history.replaceState(null,'',url);
  }
  toolControl.addEventListener('change',()=>{defaults(true);update()});
  profileControl.addEventListener('change',()=>{defaults(false);update()});
  controls.addEventListener('input',event=>{
    if(event.target!==toolControl&&event.target!==profileControl&&!event.target.closest('#embed-attribution'))update();
  });
  by('embed-source').addEventListener('input',update);
  format.addEventListener('change',()=>{output.value=preview[format.value];status.textContent=''});
  by('copy-embed').addEventListener('click',()=>copyOutput(output.value,status,['iframe','wrapper','wix','linkedImage'].includes(format.value)));
  by('toggle-embed-preview').addEventListener('click',()=>{
    live=!live;
    by('toggle-embed-preview').textContent=live?'Hide live preview':'Load live preview';
    by('toggle-embed-preview').setAttribute('aria-expanded',String(live));
    if(!live)frame.removeAttribute('src');
    update();
  });
  window.addEventListener('message',event=>{
    if(event.data?.type!==HEIGHT_MESSAGE || !live || !preview.embedURL)return;
    const height=readEmbedHeight(event,frame);
    if(height)by('preview-height').textContent='Rendered content height: '+height+' px.';
  });
  defaults(true);
  update();
} catch(error) {showError(error)}
