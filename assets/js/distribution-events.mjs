import { addAttribution, cleanAttribution } from './tool-engines/distribution.mjs';

const events=new Set(['tool_opened','embed_viewed','interaction_started','interaction_completed','export_initiated',
  'asset_downloaded','integration_code_copied','partner_kit_downloaded','cta_selected']);
const tools=new Set(['advisor','explorer','roi','workflows','skills','templates','permissions','workspace','plugins',
  'mcp','playground','build-vs-buy','challenge','readiness']);
const publicRoutes=new Set([...tools,'','embeds','distribute','partners','tools','resources','developers','themes','about']);
const recent=[];
export function initDistributionEvents() {
  const route=location.pathname.split('/').filter(Boolean)[0]??'';
  if(!publicRoutes.has(route))return;
  const isTool=tools.has(route);
  const mode=document.documentElement.classList.contains('embed-mode')?'embed':'standalone';
  const attribution=Object.freeze(cleanAttribution(new URLSearchParams(location.search)));
  function record(type) {
    if(!events.has(type))return;
    const event=Object.freeze({type,route:route||'home',mode,attribution});
    recent.push(event);
    if(recent.length>60)recent.shift();
    window.dispatchEvent(new CustomEvent('stacklab:event',{detail:event}));
  }
  Object.defineProperty(window,'stacklabLocalEvents',{value:()=>[...recent]});
  if(isTool)record(mode==='embed'?'embed_viewed':'tool_opened');
  document.addEventListener('stacklab:distribution-action',event=>record(event.detail));

  function updateLink(anchor){
    if(!anchor?.matches('a[href]') || anchor.hasAttribute('download')) return;
    const href=anchor.getAttribute('href');
    if(!href || href.startsWith('#'))return;
    const url=new URL(anchor.href);
    if(url.origin!==location.origin || !publicRoutes.has(url.pathname.split('/').filter(Boolean)[0]??'') ||
      url.pathname.split('/').filter(Boolean).length>1)return;
    const next=addAttribution(url,attribution,location.origin);
    if(next.href!==url.href)anchor.href=next.href;
  }
  if(Object.keys(attribution).length){
    document.querySelectorAll('a[href]').forEach(updateLink);
    new MutationObserver(changes=>{
      for(const change of changes)for(const node of change.addedNodes){
        if(node.nodeType!==Node.ELEMENT_NODE)continue;
        updateLink(node);
        node.querySelectorAll('a[href]').forEach(updateLink);
      }
    }).observe(document.body,{childList:true,subtree:true});
  }
  document.addEventListener('click',event=>{
    if(!(event.target instanceof Element))return;
    const anchor=event.target.closest('a[href]');
    updateLink(anchor);
    const action=event.target.closest('[data-distribution-event]')?.dataset.distributionEvent;
    if(action)record(action);
    if(!action && isTool && anchor?.closest('main')){
      const target=new URL(anchor.href);
      const destination=target.pathname.split('/').filter(Boolean)[0];
      if(target.origin===location.origin && destination!==route && tools.has(destination))record('cta_selected');
    }
    if(isTool && event.target.closest('main [data-export]')?.dataset.export==='print')record('export_initiated');
  },true);
  if(isTool){
    const main=document.querySelector('main');
    const meaningful=event=>event.isTrusted && event.target.matches('input,select,textarea,button');
    function started(event){
      if(!meaningful(event))return;
      record('interaction_started');
      main.removeEventListener('click',started,true);
      main.removeEventListener('input',started,true);
    }
    main?.addEventListener('click',started,true);
    main?.addEventListener('input',started,true);
  }
}
