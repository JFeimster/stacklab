import {rankSearch} from './search-engine.mjs';
import {addAttribution} from './tool-engines/distribution.mjs';
const trigger=document.querySelector('#command-open');
let previous,records=[],loaded=false,failed=false,pending=false,limit=40;
const dialog=document.createElement('dialog');dialog.className='command-dialog';dialog.setAttribute('aria-label','Search StackLab');
const input=document.createElement('input');input.type='search';input.setAttribute('aria-label','Search tools and resources');
const close=document.createElement('button');close.type='button';close.textContent='Close';
const status=document.createElement('p');status.setAttribute('role','status');const results=document.createElement('div');
const more=document.createElement('button');more.type='button';more.textContent='Show more results';more.hidden=true;
dialog.append(input,close,status,results,more);document.body.append(dialog);
function render(){const q=input.value.trim().toLowerCase();const matches=rankSearch(records,q);results.replaceChildren();status.textContent=failed?'Search unavailable. Use the navigation links.':!loaded?'Loading resources…':matches.length?'Showing '+Math.min(limit,matches.length)+' of '+matches.length+' results':'No matching resources';more.hidden=matches.length<=limit;for(const item of matches.slice(0,limit)){const a=document.createElement('a');a.href=addAttribution(item.path,new URLSearchParams(location.search),location.origin).href;a.textContent=item.label;const detail=document.createElement('small');detail.textContent=item.group||'';a.append(detail);results.append(a)}}
async function load(){if(loaded||pending)return;pending=true;failed=false;render();try{const response=await fetch('/data/search.generated.json');if(!response.ok)throw Error('Search unavailable');records=await response.json();loaded=true}catch{failed=true}finally{pending=false;render()}}
function open(){if(!trigger||!trigger.getClientRects().length||dialog.open)return;previous=document.activeElement;dialog.showModal();input.focus();render();load()}
if(trigger){trigger.hidden=false;trigger.addEventListener('click',open)}
close.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>previous?.focus());input.addEventListener('input',()=>{limit=40;render()});more.addEventListener('click',()=>{limit+=40;render();const links=results.querySelectorAll('a');links[Math.max(0,limit-40)]?.focus()});
const menus=[...document.querySelectorAll('.nav-item details')];
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&trigger?.getClientRects().length){e.preventDefault();open()}if(e.key==='Escape'&&!dialog.open){const d=menus.find(x=>x.open&&x.contains(document.activeElement))||menus.find(x=>x.open);if(d){d.open=false;d.querySelector('summary').focus()}}});
document.addEventListener('click',e=>{for(const d of menus)if(d.open&&!d.parentElement.contains(e.target))d.open=false});
for(const d of menus)d.addEventListener('toggle',()=>{if(d.open)for(const other of menus)if(other!==d&&other.open)other.open=false});
const search=document.querySelector('[data-tool-search]'),category=document.querySelector('[data-tool-category]');
function filter(){if(!search||!category)return;const q=search.value.toLowerCase();for(const card of document.querySelectorAll('[data-category]'))card.hidden=!(card.textContent.toLowerCase().includes(q)&&(!category.value||card.dataset.category===category.value))}
search?.addEventListener('input',filter);category?.addEventListener('change',filter);
