import { addAttribution, allowedEmbedParent, cleanAttribution } from './tool-engines/distribution.mjs';

export const HEIGHT_MESSAGE='STACKLAB_EMBED_HEIGHT';

export function validatedEmbedHeight(event, expectedOrigin, expectedWindow, path) {
  if(event.origin!==expectedOrigin || event.source!==expectedWindow) return null;
  const payload=event.data;
  if(payload?.type!==HEIGHT_MESSAGE || payload.path!==path ||
    !Number.isInteger(payload.height) || payload.height<100 || payload.height>30000) return null;
  return payload.height;
}

export function readEmbedHeight(event,frame) {
  if(!frame.hasAttribute('src'))return null;
  const url=new URL(frame.src);
  return validatedEmbedHeight(event,url.origin,frame.contentWindow,url.pathname);
}

export function initEmbed(){
  if(!document.documentElement.classList.contains('embed-mode')||window.parent===window)return;
  const fallback=document.createElement('a');
  const original=new URLSearchParams(location.search);
  const url=addAttribution(location.pathname,cleanAttribution(original),location.origin);
  for(const key of ['theme','project','artifact','template','scenario','mode']){
    if(original.has(key))url.searchParams.set(key,original.get(key));
  }
  fallback.href=url.href;
  fallback.textContent='Open standalone tool ↗';
  fallback.className='embed-standalone';
  fallback.target='_blank';
  fallback.rel='noopener';
  document.querySelector('main')?.prepend(fallback);
  let parent;
  try {parent=new URL(document.referrer)} catch {return}
  const local=['localhost','127.0.0.1'].includes(location.hostname);
  if(!allowedEmbedParent(parent.origin,location.origin,local))return;
  let previous=0;
  const send=()=>{
    const height=Math.ceil(document.body.getBoundingClientRect().height);
    if(height!==previous&&height>=100&&height<=30000){
      previous=height;
      window.parent.postMessage({type:HEIGHT_MESSAGE,path:location.pathname,height},parent.origin);
    }
  };
  if('ResizeObserver' in window)new ResizeObserver(send).observe(document.body);
  window.addEventListener('load',send);
  send();
}
