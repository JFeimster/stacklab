import {initTheme} from './theme-manager.mjs';import {initEmbed} from './embed-manager.mjs';
import {initDistributionEvents} from './distribution-events.mjs';
initTheme();initEmbed();initDistributionEvents();
export async function loadJSON(path){const r=await fetch('/data/'+path);if(!r.ok)throw Error('Could not load '+path);return r.json()}
export function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);if(cls)e.className=cls;return e}
export function showError(e){const box=document.querySelector('#load-error')||document.querySelector('#main');const msg=el('p','Unable to initialize this tool. Reload the page or check the local web server.','notice');box.prepend(msg);box.hidden=false;console.error(e)}
