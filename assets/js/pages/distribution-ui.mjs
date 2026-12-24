import { el, loadJSON } from '../core.mjs';
import { copy, save, zipFiles } from '../export-engine.mjs';
import { ATTRIBUTION_KEYS, CHANNELS, ORIGIN, addAttribution, catalog, cleanAttribution } from '../tool-engines/distribution.mjs';
import { PACKAGE_TYPES, integrationKit, kitMarkdown, kitText } from '../tool-engines/integration-kits.mjs';

export const by = id => document.getElementById(id);
export const params = new URLSearchParams(location.search);
export const currentAttribution = cleanAttribution(params);
export const dataFiles = ['tools.registry.json','distribution.registry.v1.json','promotional-assets.registry.v1.json'];

export async function distributionData() {
  const [inventory,distribution,assets] = await Promise.all(dataFiles.map(loadJSON));
  return {tools:catalog(inventory,distribution,assets),distribution};
}
export function link(label,href,primary=false) {
  const a = el('a',label,'btn '+(primary?'primary':'secondary'));
  a.href=href;
  return a;
}
export function button(label,action,primary=false) {
  const b = el('button',label,'btn '+(primary?'primary':'secondary'));
  b.type='button';
  b.addEventListener('click',action);
  return b;
}
export function actionRow(...children) {
  const row = el('div',undefined,'actions');
  row.append(...children);
  return row;
}
export function selectOptions(control,options) {
  control.replaceChildren(...Object.entries(options).map(([value,label])=>new Option(label,value)));
}
export function trackedLocal(url) {
  return addAttribution(url,currentAttribution,location.origin).href;
}
export function field(label,control) {
  const holder = el('label',undefined,'field');
  control.setAttribute('aria-label',label);
  holder.append(el('span',label),control);
  return holder;
}
export function input(id,placeholder='',length=60) {
  const control = el('input');
  control.id=id;
  control.placeholder=placeholder;
  control.maxLength=length;
  return control;
}
export function statusLine() {
  const element = el('p',undefined,'distribution-status');
  element.setAttribute('role','status');
  return element;
}
export async function copyOutput(value,status,trackCode=false) {
  status.textContent=await copy(value) ? 'Copied.' : 'Clipboard unavailable. Select the output to copy manually.';
  if (trackCode && status.textContent==='Copied.') document.dispatchEvent(new CustomEvent('stacklab:distribution-action',{detail:'integration_code_copied'}));
}
export function downloadArchive(name,files) {
  save(name,zipFiles(files),'application/zip');
}

const attributeLabels = {
  utm_source:'Attribution source',utm_medium:'Attribution medium',utm_campaign:'Campaign identifier',
  utm_content:'Content identifier',partner_id:'Partner identifier (optional)',source:'Legacy source label (optional)'
};
export function attributionControls({defaultChannel='',prefill={},changed=()=>{}}={}) {
  const root = el('details');
  const channel = el('select');
  selectOptions(channel,{'':'Custom',...Object.fromEntries(Object.keys(CHANNELS).map(key=>[key,key.replaceAll('-',' ')]))});
  const controls = el('div',undefined,'distribution-controls');
  const inputs = {};
  for (const key of ATTRIBUTION_KEYS.filter(key=>key!=='source')) {
    const control = input('attribution-'+key,'letters, numbers, hyphens');
    control.value=prefill[key] ?? '';
    control.addEventListener('input',()=>{
      control.setCustomValidity(control.value.trim() && !cleanAttribution({[key]:control.value})[key] ?
        'Use up to 60 letters, numbers, hyphens or underscores.' : '');
      changed();
    });
    inputs[key]=control;
    controls.append(field(attributeLabels[key],control));
  }
  function applyChannel() {
    const [source,medium] = CHANNELS[channel.value] ?? ['',''];
    inputs.utm_source.value=source;
    inputs.utm_medium.value=medium;
    inputs.utm_source.setCustomValidity('');
    inputs.utm_medium.setCustomValidity('');
  }
  channel.value=defaultChannel;
  if (defaultChannel) applyChannel();
  channel.addEventListener('change',()=>{applyChannel();changed()});
  root.append(el('summary','Link attribution'),field('Channel preset',channel),controls,
    el('p','Use non-sensitive campaign slugs. Malformed values are omitted from generated links.','note'));
  return {root,read:()=>Object.fromEntries(Object.entries(inputs)
    .filter(([,control])=>control.value.trim()).map(([key,control])=>[key,control.value]))};
}

export function kitControls(container,getTool,{partner=false,onKit=()=>{}}={}) {
  const pkg = el('select');
  selectOptions(pkg,partner?{partner:PACKAGE_TYPES.partner,card:PACKAGE_TYPES.card}:PACKAGE_TYPES);
  const destination = input('destination-title','Optional',160);
  const url = input('destination-url','https://…',1500);
  url.type='url';
  const section = input('destination-section','Optional',200);
  const verified = el('input');
  verified.type='checkbox';
  const check = field('I verified the destination title and URL',verified);
  check.classList.add('distribution-check');
  const editorial = el('textarea');
  editorial.rows=4;
  editorial.maxLength=12000;
  editorial.placeholder='{"placementInstruction":"…"}';
  const advanced = el('details');
  advanced.append(el('summary','Verified editorial fields'),field('Destination-specific fields (JSON)',editorial),
    el('p','Use the article, community or video contract field names from the editorial handoff.','note'));
  const attributes=attributionControls({defaultChannel:partner?'partner':'',prefill:currentAttribution,changed:refresh});
  if (partner) attributes.root.open=true;
  const output = el('textarea');
  output.readOnly=true;
  output.rows=11;
  const format = el('select');
  selectOptions(format,{md:'Markdown',json:'JSON',html:'HTML',txt:'Plain text'});
  const delivery = statusLine();
  const validity = statusLine();
  const fields = el('div',undefined,'distribution-controls');
  fields.append(field('Package type',pkg),field('Destination title or group name',destination),
    field('Destination URL',url),field('Existing section or heading',section));
  let kit;
  function packageOptions() {
    let supplied={};
    if (editorial.value.trim()) {
      supplied=JSON.parse(editorial.value);
      if (!supplied || typeof supplied!=='object' || Array.isArray(supplied)) throw Error('Editorial fields must be a JSON object.');
    }
    return {attribution:attributes.read(),destination:{title:destination.value,url:url.value,section:section.value,
      verified:verified.checked,editorial:supplied}};
  }
  const values = {
    md:()=>kitMarkdown(kit),json:()=>JSON.stringify(kit,null,2)+'\n',
    html:()=>kit.html??'',txt:()=>kitText(kit)
  };
  const types={md:'text/markdown',json:'application/json',html:'text/html',txt:'text/plain'};
  const copyButton = button('Copy package',()=>copyOutput(output.value,delivery,format.value==='html'),true);
  const downloadButton = button('Download package',()=>{
    save(kit.tool.id+'-'+kit.type+'.'+format.value,output.value,types[format.value]);
    delivery.textContent='Download requested.';
  });
  function refresh() {
    try {
      kit=integrationKit(getTool(),pkg.value,packageOptions());
      const html=format.querySelector('[value=html]');
      html.disabled=!kit.html;
      if (!kit.html && format.value==='html') format.value='txt';
      output.value=values[format.value]();
      validity.textContent=url.value && !kit.destination.url ? 'Only valid HTTPS destination URLs are included.' : '';
      copyButton.disabled=false;
      downloadButton.disabled=false;
      onKit(kit,packageOptions());
    } catch(error) {
      kit=null;
      output.value='';
      validity.textContent='Package could not be generated. '+error.message;
      copyButton.disabled=true;
      downloadButton.disabled=true;
      onKit(null);
    }
  }
  for(const element of [pkg,destination,url,section,verified,editorial,format]) element.addEventListener('input',refresh);
  container.append(fields,check,advanced,attributes.root,field('Output format',format),field('Generated package',output),
    actionRow(copyButton,downloadButton),validity,delivery);
  refresh();
  return refresh;
}

export function assetsGallery(container,tool,{collection=true}={}) {
  const gallery = el('div',undefined,'distribution-assets');
  const status = statusLine();
  for (const asset of tool.assets) {
    const card=el('figure',undefined,'distribution-card');
    const path=new URL(asset.path,ORIGIN).href;
    const image=el('img');
    Object.assign(image,{src:asset.path,alt:asset.alt,width:asset.width,height:asset.height,loading:'lazy'});
    const preview=el('a');
    Object.assign(preview,{href:asset.path,target:'_blank',rel:'noopener'});
    preview.setAttribute('aria-label','Open '+asset.label+' for '+tool.name);
    preview.append(image);
    const caption=el('figcaption');
    caption.append(el('strong',asset.label),el('p',asset.width+' × '+asset.height+' · '+asset.format+' · '+Math.ceil(asset.bytes/1024)+' KB','note'));
    const altDetails=el('details');
    altDetails.append(el('summary','Alt description'),el('p',asset.alt));
    caption.append(altDetails);
    const dl=link('Download image',asset.path);
    dl.download=asset.filename;
    dl.dataset.distributionEvent='asset_downloaded';
    card.append(preview,caption,actionRow(dl,button('Copy image URL',()=>copyOutput(path,status)),
      button('Copy alt text',()=>copyOutput(asset.alt,status)),button('Copy tool URL',()=>copyOutput(tool.canonical,status))));
    gallery.append(card);
  }
  container.replaceChildren(gallery);
  if(collection) container.append(actionRow(button('Download image collection',async event=>{
    const control=event.currentTarget;
    control.disabled=true;
    try {
      status.textContent='Preparing collection…';
      const files=await Promise.all(tool.assets.map(async asset=>{
        const response=await fetch(asset.path);
        if(!response.ok) throw Error('Image download failed.');
        return [asset.filename,new Uint8Array(await response.arrayBuffer())];
      }));
      downloadArchive('stacklab-'+tool.id+'-images.zip',Object.fromEntries(files));
      document.dispatchEvent(new CustomEvent('stacklab:distribution-action',{detail:'asset_downloaded'}));
      status.textContent='Collection download requested.';
    } catch(error) {status.textContent=error.message}
    finally {control.disabled=false}
  })));
  container.append(status);
}
