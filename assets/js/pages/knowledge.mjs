const search=document.querySelector('[data-knowledge-filter]'),items=[...document.querySelectorAll('[data-knowledge-item]')];
search?.addEventListener('input',()=>{const q=search.value.trim().toLowerCase();let count=0;for(const item of items){item.hidden=!item.textContent.toLowerCase().includes(q);if(!item.hidden)count++}document.querySelector('[data-knowledge-status]').textContent=count+' matching resources'});
const select=document.querySelector('#registry-select');
if(select){
 const load=document.querySelector('#registry-load'),copy=document.querySelector('#registry-copy'),download=document.querySelector('#registry-download'),query=document.querySelector('#registry-query'),status=document.querySelector('#registry-status'),preview=document.querySelector('#registry-preview');
 const allowed=new Set([...select.options].map(x=>x.value));let raw='',request=0;
 const render=()=>{const q=query.value.toLowerCase();preview.textContent=q?raw.split('\n').filter(x=>x.toLowerCase().includes(q)).join('\n'):raw};
 async function read(){const id=++request,path=select.value;if(!allowed.has(path))return;copy.disabled=true;download.hidden=true;raw='';render();status.textContent='Loading…';try{const response=await fetch(path);if(!response.ok)throw Error('Unavailable');const value=await response.json();if(id!==request)return;raw=JSON.stringify(value,null,2);render();copy.disabled=false;download.href=path;download.hidden=false;status.textContent='Loaded '+path+(value.version?' · version '+value.version:'')}catch{if(id===request)status.textContent='Unable to load JSON. Use the direct resource link.'}}
 load.addEventListener('click',read);select.addEventListener('change',read);query.addEventListener('input',render);
 copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(raw);status.textContent='JSON copied'}catch{status.textContent='Clipboard unavailable. Select the JSON or download it.'}});read();
}
