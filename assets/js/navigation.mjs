const trigger=document.querySelector('#command-open');
let previous,records=[],loaded=false,failed=false;
const dialog=document.createElement('dialog');dialog.className='command-dialog';dialog.setAttribute('aria-label','Search StackLab');
const input=document.createElement('input');input.type='search';input.setAttribute('aria-label','Search tools and resources');
const close=document.createElement('button');close.type='button';close.textContent='Close';
const status=document.createElement('p');status.setAttribute('role','status');const results=document.createElement('div');
dialog.append(input,close,status,results);document.body.append(dialog);
function render(){const q=input.value.trim().toLowerCase();const matches=records.filter(x=>(x.label+' '+(x.description||'')+' '+(x.group||'')).toLowerCase().includes(q));results.replaceChildren();status.textContent=failed?'Search unavailable. Use the navigation links.':!loaded?'Loading resources…':matches.length?matches.length+' results':'No matching resources';for(const item of matches.slice(0,40)){const a=document.createElement('a');a.href=item.path;a.textContent=item.label;const detail=document.createElement('small');detail.textContent=item.group||'';a.append(detail);results.append(a)}}
function open(){if(!trigger||!trigger.getClientRects().length||dialog.open)return;previous=document.activeElement;dialog.showModal();input.focus();render()}
if(trigger){trigger.hidden=false;trigger.addEventListener('click',open);fetch('/data/search.generated.json').then(r=>{if(!r.ok)throw Error('Search unavailable');return r.json()}).then(data=>{records=data;loaded=true;render()}).catch(()=>{failed=true;render()})}
close.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>previous?.focus());input.addEventListener('input',render);
const menus=[...document.querySelectorAll('.nav-item details')];
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&trigger?.getClientRects().length){e.preventDefault();open()}if(e.key==='Escape'&&!dialog.open){const d=menus.find(x=>x.open&&x.contains(document.activeElement))||menus.find(x=>x.open);if(d){d.open=false;d.querySelector('summary').focus()}}});
document.addEventListener('click',e=>{for(const d of menus)if(d.open&&!d.parentElement.contains(e.target))d.open=false});
for(const d of menus)d.addEventListener('toggle',()=>{if(d.open)for(const other of menus)if(other!==d&&other.open)other.open=false});
const search=document.querySelector('[data-tool-search]'),category=document.querySelector('[data-tool-category]');
function filter(){if(!search||!category)return;const q=search.value.toLowerCase();for(const card of document.querySelectorAll('[data-category]'))card.hidden=!(card.textContent.toLowerCase().includes(q)&&(!category.value||card.dataset.category===category.value))}
search?.addEventListener('input',filter);category?.addEventListener('change',filter);
