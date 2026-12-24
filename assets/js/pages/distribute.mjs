import { el, showError } from '../core.mjs';
import { BRAND_NOTE, RELEASE, RELEASE_FILES, compatibility, getTool } from '../tool-engines/distribution.mjs';
import {
  actionRow, assetsGallery, by, distributionData, kitControls, link, params, selectOptions, trackedLocal
} from './distribution-ui.mjs';

const search=by('catalog-search'), category=by('catalog-category'), selected=by('catalog-tool');
const supportLabels={embed:'Embed available',conditional:'Embed with limitations',link:'Standalone recommended'};
function metaList(values) {
  const list=el('dl',undefined,'distribution-meta');
  for(const [label,value] of values){
    const item=el('div');
    item.append(el('dt',label),el('dd',value));
    list.append(item);
  }
  return list;
}

try {
  const {tools,distribution}=await distributionData();
  const categories=distribution.categories;
  const toolQuery=tool=>'/distribute/?tool='+tool.id+'#tool-details';
  let tool=getTool(tools,params.get('tool')) ?? tools[0];
  selectOptions(category,{'':'All categories',...categories});
  selectOptions(selected,Object.fromEntries(tools.map(item=>[item.id,item.name])));
  selected.value=tool.id;
  function list() {
    const query=search.value.trim().toLowerCase();
    const matches=tools.filter(item=>(!category.value || item.category===category.value) &&
      [item.name,item.extended,item.focus,categories[item.category],...item.audiences,...item.useCases].join(' ').toLowerCase().includes(query));
    by('catalog-count').textContent=matches.length+' '+(matches.length===1?'tool':'tools');
    by('catalog-list').replaceChildren(...matches.map(item=>{
      const card=el('article',undefined,'distribution-card image-card');
      const art=item.assets.find(a=>a.role==='thumbnail');if(art){const img=el('img');img.src=art.path;img.alt=art.alt;img.loading='lazy';img.decoding='async';img.width=art.width;img.height=art.height;card.append(img)}
      const detail=link('Distribution details',trackedLocal(toolQuery(item)));
      detail.setAttribute('aria-label','Distribution details for '+item.name);
      detail.addEventListener('click',event=>{
        if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
        event.preventDefault();
        select(item,true);
      });
      card.append(el('p',categories[item.category],'micro'),el('h3',item.name),el('p',item.extended),
        el('p',supportLabels[item.support]+' · '+item.assets.length+' assets','note'),actionRow(detail,link('Open tool',trackedLocal(item.path)),link('Assets',trackedLocal('/distribute/?tool='+item.id+'#promotional-assets')),link('Publication kit',trackedLocal('/distribute/?tool='+item.id+'#integration-kit')),link(item.support==='link'?'Tracked link':'Configure embed',trackedLocal('/embeds/?tool='+item.id))));
      return card;
    }));
  }
  function detail() {
    const next=getTool(tools,tool.next);
    const matrix=compatibility(tool);
    const title=by('selected-title');
    title.textContent=tool.name;
    const measure=matrix.dimensions;
    const links=actionRow(link('Open '+tool.name,trackedLocal(tool.path),true),
      link(tool.support==='link'?'Generate tracked link':'Configure embed',trackedLocal('/embeds/?tool='+tool.id)),
      link('View promotional assets','#promotional-assets'));
    const nextLabel=tool.id==='stack-readiness'?'Compare acquisition paths':
      tool.id==='workflow-forge'?'Turn a workflow into a skill':
      tool.id==='permission-guard'?'Draft a developer handoff':'Explore '+next.name;
    const nextLink=link(nextLabel,trackedLocal(next.path));
    nextLink.dataset.distributionEvent='cta_selected';
    links.append(nextLink);
    const share=link('Permanent distribution link',trackedLocal(toolQuery(tool)));
    const fields=metaList([
      ['Audience',tool.audiences.join(', ')],['Use cases',tool.useCases.join(' · ')],
      ['Distribution',supportLabels[tool.support]],['Channels',tool.channels.map(key=>key.replaceAll('-',' ')).join(', ')],
      ['Tool exports',tool.exports.join(', ') || 'No general file exports'],['Themes',tool.themes.map(id=>id.replaceAll('-',' ')).join(', ')],
      ['Desktop / mobile',measure ? measure.desktop.width+' × '+measure.desktop.height+' / '+measure.mobile.width+' × '+measure.mobile.height+' px' : 'Standalone responsive layout'],
      ['Storage and dependencies',tool.storage],['Clipboard',matrix.clipboard],['Downloads',matrix.downloads],
      ['Cross-tool navigation',matrix.navigation],['Host verification',matrix.wix]
    ]);
    const notes=el('p',tool.verification,'note');
    by('selected-tool').replaceChildren(el('p',tool.extended),fields,links,notes,share);
    assetsGallery(by('asset-gallery'),tool);
  }
  function select(item,focus=false) {
    tool=item;
    selected.value=tool.id;
    const nextURL=new URL(location.href);
    nextURL.searchParams.set('tool',tool.id);
    if(focus) nextURL.hash='tool-details';
    history.replaceState(null,'',nextURL);
    detail();
    updateKit();
    if(focus) by('selected-title').focus();
  }
  const updateKit=kitControls(by('kit-controls'),()=>tool);
  selected.addEventListener('change',()=>select(getTool(tools,selected.value)));
  search.addEventListener('input',list);
  category.addEventListener('change',list);
  list();
  detail();
  by('branding-guide').textContent=BRAND_NOTE;
  for (const [label,name] of [
    ['Download editorial handoff ZIP','stacklab-editorial-v'+RELEASE+'.zip'],
    ['Download handoff JSON','handoff.json'],['Download editorial checklist','README.md']
  ]) {
    const file=link(label,RELEASE_FILES+name,label.includes('ZIP'));
    file.download=name;
    by('handoff-downloads').append(file);
  }
  if(location.hash==='#tool-details') by('selected-title').scrollIntoView();
} catch(error) {showError(error)}
