const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function header(html,nav,path){
 const old=html.match(/<header class="topbar"[\s\S]*?<\/header>/);if(!old)return html;
 const theme=old[0].match(/<div class="theme-control">[\s\S]*?<\/div>/)?.[0]||'';
 const link=item=>'<a href="'+esc(item.path)+'"'+(item.path===path?' aria-current="page"':'')+'>'+esc(item.label)+'</a>';
 const menus=nav.items.map(item=>{
  const groups=new Map();for(const x of item.links){const key=x.group||'';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(x)}
  return '<div class="nav-item">'+link(item)+'<details><summary aria-label="Show '+esc(item.label)+' links">▾</summary><div class="nav-dropdown">'+Array.from(groups,([group,items])=>'<div class="nav-group">'+(group?'<small>'+esc(group)+'</small>':'')+items.map(link).join('')+'</div>').join('')+'</div></details></div>';
 }).join('');
 return html.replace(old[0],'<header class="topbar" data-embed-hide><div class="wrap nav"><a class="brand" href="/" aria-label="StackLab home"><img src="/assets/icons/stacklab.svg" width="34" height="34" alt=""><span>STACK<span>LAB.</span></span></a><nav aria-label="Main">'+menus+'</nav><button type="button" id="command-open" hidden>Search <span aria-hidden="true">Ctrl/⌘ K</span></button>'+theme+'</div></header>').replace('</head>','<link rel="stylesheet" href="/assets/css/navigation.css"><script type="module" src="/assets/js/navigation.mjs"></script></head>');
}
export function searchIndex(inventory,navigation,learning,examples,references){
 const categories=['','AI Architecture','Workflow Studio','Developer Toolkit'];
 const records=[...inventory.tools.filter(x=>x.status==='live').map(x=>({label:x.name,path:x.path,description:x.description,group:categories[x.phase]})),...navigation.items.flatMap(x=>[{label:x.label,path:x.path},...x.links]),...learning.watch.map(x=>({label:x.title,path:'/resources/#'+x.id,description:x.description,group:'Video'})),...learning.build.map(x=>({label:x.title,path:'/resources/#'+x.id,description:x.description,group:'Blueprint edition'})),...learning.read.map(x=>({label:x.title,path:'/resources/#'+x.id,description:x.description,group:'Field guide'})),...examples.examples.map(x=>({label:x.title,path:x.path,description:x.description,group:'Example'})),...references.resources.filter(x=>x.url.startsWith('https://')).map(x=>({label:x.title,path:x.url,group:x.type}))];
 const unique=new Map();
 for(const record of records){if(!record.path)continue;const old=unique.get(record.path);if(!old)unique.set(record.path,record);else unique.set(record.path,{...record,...old,description:[...new Set([old.description,record.description,old.label!==record.label?record.label:null].filter(Boolean))].join(' ')});}
 return [...unique.values()];
}
