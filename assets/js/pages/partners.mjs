import { el, showError } from '../core.mjs';
import { BRAND_NOTE, getTool } from '../tool-engines/distribution.mjs';
import { partnerFiles } from '../tool-engines/integration-kits.mjs';
import {
  actionRow, assetsGallery, button, by, copyOutput, distributionData, downloadArchive, kitControls,
  link, params, selectOptions, statusLine, trackedLocal
} from './distribution-ui.mjs';

try{
  const {tools}=await distributionData();
  const select=by('partner-tool');
  let tool=getTool(tools,params.get('tool')) ?? tools[0];
  selectOptions(select,Object.fromEntries(tools.map(item=>[item.id,item.name])));
  select.value=tool.id;
  function render(kit,options) {
    const controls=by('partner-actions');
    if(!kit){controls.replaceChildren();return}
    const status=statusLine();
    const open=link('Open tool',trackedLocal(tool.path),true);
    const config=link(tool.support==='link'?'Link options':'Embed options',trackedLocal('/embeds/?tool='+tool.id));
    controls.replaceChildren(
      el('p',kit.tool.description),el('p',tool.storage,'note'),
      actionRow(open,config,button('Copy description',()=>copyOutput(kit.tool.description,status)),
        button('Copy tracked link',()=>copyOutput(kit.cta.url,status)),
        button('Copy linked-image HTML',()=>copyOutput(kit.linkedImage,status,true)),
        button('Copy website card HTML',()=>copyOutput(kit.resourceCard,status,true))),
      actionRow(button('Download partner kit ZIP',()=>{
        downloadArchive('stacklab-'+tool.id+'-partner-kit.zip',partnerFiles(tool,options));
        document.dispatchEvent(new CustomEvent('stacklab:distribution-action',{detail:'partner_kit_downloaded'}));
        status.textContent='Partner kit download requested.';
      },true)),status
    );
  }
  const refresh=kitControls(by('partner-kit'),()=>tool,{partner:true,onKit:render});
  assetsGallery(by('partner-assets'),tool,{collection:false});
  select.addEventListener('change',()=>{
    tool=getTool(tools,select.value);
    const url=new URL(location.href);
    url.searchParams.set('tool',tool.id);
    history.replaceState(null,'',url);
    refresh();
    assetsGallery(by('partner-assets'),tool,{collection:false});
  });
  by('partner-brand').textContent=BRAND_NOTE;
} catch(error) {showError(error)}
