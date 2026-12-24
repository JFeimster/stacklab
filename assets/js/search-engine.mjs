const normalize=value=>String(value??'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function rankSearch(records,query){
 const q=normalize(query),tokens=q.split(' ').filter(Boolean);
 if(!tokens.length)return records;
 return records.map((item,index)=>{
  const label=normalize(item.label),description=normalize(item.description),group=normalize(item.group),path=normalize(item.path);
  const all=[label,description,group,path].join(' ');
  if(!tokens.every(t=>all.includes(t)))return null;
  const score=(label===q?100:0)+(label.startsWith(q)?40:0)+(label.includes(q)?20:0)+tokens.reduce((sum,t)=>sum+(label.split(' ').includes(t)?12:label.includes(t)?6:0)+(group.includes(t)?3:0),0);
  return {item,index,score};
 }).filter(Boolean).sort((a,b)=>b.score-a.score||a.index-b.index).map(x=>x.item);
}
