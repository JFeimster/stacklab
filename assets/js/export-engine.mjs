// Spreadsheet-safe text cells; numeric cells remain numeric. Never write raw HTML.
export function csvCell(v){let s=String(v??'');if(typeof v!=='number'&&/^[\s\uFEFF]*[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
export function toCSV(rows){return rows.map(r=>r.map(csvCell).join(',')).join('\r\n')+'\r\n'}
export function markdown(title,rows,notes=[]){return '# '+title+'\n\n'+rows.map(r=>'- '+r[0]+': '+String(r[1]??'N/A').replace(/[\r\n]+/g,' ')).join('\n')+'\n\n'+notes.join('\n\n')+'\n'}
export function save(name,content,type){document.dispatchEvent(new CustomEvent('stacklab:distribution-action',{detail:'export_initiated'}));const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export async function copy(text){if(navigator.clipboard&&window.isSecureContext){try{await navigator.clipboard.writeText(text);return true}catch{}}const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();return ok}
export function wireExports(getReport){const status=document.querySelector('#export-status');document.querySelectorAll('[data-export]').forEach(b=>b.addEventListener('click',async()=>{try{const r=getReport();if(!r)throw Error('Tool data not ready');const type=b.dataset.export;const md=markdown(r.title,r.rows,r.notes);if(type==='print'){window.print();return}if(type==='copy'){status.textContent=await copy(md)?'Copied report.':'Clipboard unavailable. Use Download report.';return}if(type==='md')save(r.id+'.md',md,'text/markdown;charset=utf-8');if(type==='json')save(r.id+'.json',JSON.stringify(r.data,null,2),'application/json');if(type==='csv')save(r.id+'.csv',toCSV([['Field','Value'],...r.rows]),'text/csv;charset=utf-8');status.textContent='Download requested.'}catch(e){status.textContent=e.message}}))}

// ZIP32, store method. Generated text has bounded size and fixed, relative artifact paths.
export function zipFiles(files) {
  const encoder=new TextEncoder(), chunks=[], directory=[];
  const u16=(v,p,n)=>v.setUint16(p,n,true);
  const u32=(v,p,n)=>v.setUint32(p,n,true);
  const crc32=data=>{
    let crc=0xffffffff;
    for(const byte of data){
      crc^=byte;
      for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    return (crc^0xffffffff)>>>0;
  };
  let offset=0;
  for(const [path,content] of Object.entries(files)){
    if(!/^(?:[A-Za-z0-9_.-]+\/)*[A-Za-z0-9_.-]+$/.test(path)||
      path.split('/').some(part=>part==='.'||part==='..'))throw Error('Unsafe archive path.');
    const name=encoder.encode(path), data=content instanceof Uint8Array ? content : encoder.encode(content), crc=crc32(data);
    const local=new DataView(new ArrayBuffer(30)), central=new DataView(new ArrayBuffer(46));
    u32(local,0,0x04034b50);u16(local,4,20);u16(local,12,33);
    u32(local,14,crc);u32(local,18,data.length);u32(local,22,data.length);u16(local,26,name.length);
    u32(central,0,0x02014b50);u16(central,4,20);u16(central,6,20);u16(central,14,33);
    u32(central,16,crc);u32(central,20,data.length);u32(central,24,data.length);u16(central,28,name.length);
    u32(central,42,offset);
    chunks.push(local.buffer,name,data);directory.push(central.buffer,name);
    offset+=30+name.length+data.length;
  }
  const footer=new DataView(new ArrayBuffer(22)), count=directory.length/2;
  u32(footer,0,0x06054b50);u16(footer,8,count);u16(footer,10,count);
  u32(footer,12,directory.reduce((n,bytes)=>n+bytes.byteLength,0));u32(footer,16,offset);
  return new Blob([...chunks,...directory,footer.buffer],{type:'application/zip'});
}
