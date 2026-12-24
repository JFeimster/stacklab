export function header(html,nav,path){
 const old=html.match(/<header class="topbar"[\s\S]*?<\/header>/);if(!old)return html;
 const theme=old[0].match(/<div class="theme-control">[\s\S]*?<\/div>/)?.[0]||'';
 const link=(item)=>`<a href="${item.path}"${item.path===path?' aria-current="page"':''}>${item.label}</a>`;
 const menus=nav.items.map(item=>`<div class="nav-item">${link(item)}<details><summary aria-label="Show ${item.label} links">▾</summary><div class="nav-dropdown">${item.links.map(x=>`<div>${x.group?`<small>${x.group}</small>`:''}${link(x)}</div>`).join('')}</div></details></div>`).join('');
 return html.replace(old[0],`<header class="topbar" data-embed-hide><div class="wrap nav"><a class="brand" href="/"><img src="/assets/icons/stacklab.svg" width="34" height="34" alt="StackLab home"></a><nav aria-label="Main">${menus}</nav><button type="button" id="command-open">Search ⌘K</button>${theme}</div></header>`).replace('</head>','<link rel="stylesheet" href="/assets/css/navigation.css"><script type="module" src="/assets/js/navigation.mjs"></script></head>');
}
