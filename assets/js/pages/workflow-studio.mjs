import {ARTIFACT_ROUTES} from '../tool-engines/developer-contracts.mjs';
import {artifactQuery,getRef} from './workspace-links.mjs';
import {el,loadJSON,showError} from '../core.mjs';
import {save,copy} from '../export-engine.mjs';
import {workflow,stage,moveStage,assess,permissionControls,skillMarkdown,artifactMarkdown,readWorkspace,writeWorkspace,newProject,duplicateProject,fromTemplate,mergeWorkspace,storeArtifact} from '../tool-engines/workflow-studio.mjs';
const root=document.querySelector('#studio'), kind=document.body.dataset.page, status=document.querySelector('#studio-status');let data,templates=[],workspace,ecosystemResources=[];
const button=(text,fn)=>{const b=el('button',text,'btn secondary');b.type='button';b.addEventListener('click',fn);return b};
function field(parent,label,obj,key,options){const l=el('label',undefined,'field');l.append(el('span',label));let c;if(options){c=el('select');for(const v of options){const o=el('option',v);o.value=v;c.append(o)}c.value=obj[key]||options[0]}else{c=el('textarea');c.rows=2;c.value=obj[key]||''}c.addEventListener('input',()=>{obj[key]=c.value});l.append(c);parent.append(l);return c}
function actions(parent,item){
 const box=el('div',undefined,'actions');
 box.append(button('Download JSON',()=>save('stacklab-'+item.type+'.json',JSON.stringify({version:1,artifact:item},null,2),'application/json')),
  button('Download Markdown',()=>save('stacklab-'+item.type+'.md',artifactMarkdown(item),'text/markdown')),
  button('Copy instructions',async()=>{status.textContent=await copy(artifactMarkdown(item))?'Copied.':'Clipboard unavailable. Use Download Markdown.'}));
 if(item.type==='skill')box.append(button('Download SKILL.md',()=>save('SKILL.md',skillMarkdown(item),'text/markdown')),
  button('Download SOP',()=>save('SOP.md',skillMarkdown(item,true),'text/markdown')));
 let savedProject=new URLSearchParams(location.search).get('project');
 function persist(target){
  try{
   const ws=readWorkspace();
   let project=ws.projects.find(p=>p.id===savedProject);
   let name;
   if(!project){
    name=prompt('Project name',ws.projects[0]?.name??'My project');
    if(name===null)return;
    if(!name.trim())throw Error('Enter a project name.');
    project=ws.projects.find(p=>p.name===name.trim());
   }
   const saved=storeArtifact(item,project?.id,name);
   savedProject=saved.project.id;
   if(target)location.assign(target+'?'+artifactQuery(savedProject,item.id)+'&mode=source');
   else status.textContent='Saved in this browser.';
  }catch(e){status.textContent=e.message}
 }
 box.append(button('Save to project',()=>persist()),button('Continue in Plugin Blueprint',()=>persist('/plugins/')));
 if(item.type==='workflow')box.append(button('Continue in SkillSmith',()=>persist('/skills/')));
 if(item.type==='skill')box.append(button('Continue in Permission Guard',()=>persist('/permissions/')));
 parent.append(box);
}
function focusStage(index,text){
 const box=root.querySelectorAll(':scope > section')[index];
 [...(box?.querySelectorAll('button')??[])].find(control=>control.textContent===text)?.focus();
}
function renderWorkflow(){root.replaceChildren();field(root,'Workflow name',data,'name');for(const [k,v] of Object.entries({objective:'Objective',trigger:'Trigger',inputs:'Required inputs',outputs:'Expected outputs'}))field(root,v,data,k);const ts=el('select');ts.setAttribute('aria-label','Load template');ts.append(el('option','Choose a template'));for(const t of templates){const o=el('option',t.name);o.value=t.id;ts.append(o)}ts.addEventListener('change',()=>{const t=templates.find(x=>x.id===ts.value);if(t&&confirm('Replace the current workflow with this template?')){data=fromTemplate(t);renderWorkflow()}});root.append(ts,el('h2','Workflow sequence'));data.stages.forEach((s,i)=>{const box=el('section',undefined,'panel panel-body');box.append(el('h3',`${i+1} / ${s.name||'Untitled stage'}`));for(const [k,v] of Object.entries({name:'Stage name',description:'Description',inputs:'Inputs',outputs:'Outputs',validation:'Validation requirements'}))field(box,v,s,k);field(box,'Responsibility',s,'responsibility',['human','AI','app','skill','plugin','MCP']);field(box,'Operation',s,'operation',['read','draft','write','publish','financial','destructive']);const label=el('label',' Human approval required');const check=el('input');check.type='checkbox';check.checked=s.approval;check.addEventListener('change',()=>s.approval=check.checked);label.prepend(check);box.append(label);const controls=el('div',undefined,'actions');controls.append(button('Move up',()=>{moveStage(data,i,-1);renderWorkflow();focusStage(Math.max(0,i-1),'Move up')}),button('Move down',()=>{moveStage(data,i,1);renderWorkflow();focusStage(Math.min(data.stages.length-1,i+1),'Move down')}),button('Duplicate',()=>{const n=stage();data.stages.splice(i+1,0,{...structuredClone(s),id:n.id});renderWorkflow()}),button('Remove',()=>{data.stages.splice(i,1);renderWorkflow()}));box.append(controls);root.append(box)});root.append(button('Add stage',()=>{data.stages.push(stage());renderWorkflow()}),button('Check workflow',()=>{status.textContent=assess(data).join(' ')||'No missing details detected; review before execution.'}));actions(root,data)}
function renderSkill(){root.replaceChildren();const sources=[];for(const t of templates)for(const st of t.stages||[])sources.push({label:'Template / '+t.name+' / '+st.name,stage:st});try{for(const p of readWorkspace().projects)for(const w of p.artifacts.filter(x=>x.type==='workflow'))for(const st of w.stages)sources.push({label:p.name+' / '+w.name+' / '+st.name,stage:st})}catch(e){status.textContent=e.message}const select=el('select');select.setAttribute('aria-label','Load workflow stage or template');select.append(el('option','Choose a source stage'));sources.forEach((x,i)=>{const o=el('option',x.label);o.value=String(i);select.append(o)});select.addEventListener('change',()=>{const source=sources[Number(select.value)];if(!source)return;const st=source.stage;Object.assign(data,{purpose:st.description||st.name,inputs:st.inputs||'',outputs:st.outputs||'',instructions:st.description||st.name,permissions:'Operation: '+st.operation+'; responsibility: '+st.responsibility,validation:st.validation||'',review:st.approval?'Human approval required.':'Human review required before execution.'});renderSkill()});root.append(select);for(const [k,v] of Object.entries({name:'Skill name',purpose:'Purpose',description:'Description and triggering conditions',inputs:'Required inputs',resources:'Relevant resources',instructions:'Instructions and ordered procedures',outputs:'Output requirements',validation:'Validation criteria',permissions:'Permissions and authorization boundaries',errors:'Error handling',review:'Human-review requirements'}))field(root,v,data,k);root.append(el('p','Deterministic template output requires human review before installation or execution.'));actions(root,data)}
function renderPermissions(){root.replaceChildren();field(root,'Assessment name',data,'name');data.actions.forEach((a,i)=>{const box=el('section',undefined,'panel panel-body');box.append(el('h3',`Action ${i+1}`));field(box,'Action name',a,'name');const operation=field(box,'Operation',a,'operation',['read','draft','write','publish','financial','destructive']);const sensitive=el('label',' Sensitive information involved');const cb=el('input');cb.type='checkbox';cb.checked=a.sensitive;cb.addEventListener('change',()=>{a.sensitive=cb.checked;renderPermissions()});sensitive.prepend(cb);box.append(sensitive);operation.addEventListener('change',renderPermissions);for(const [key,label] of Object.entries({scope:'Authorization scope',approval:'Approval gate',validation:'Validation requirements',stop:'Stop conditions'}))field(box,label,a,key);const c=permissionControls(a);box.append(el('p',c.flags.concat(c.controls).join(' ')));box.append(button('Remove action',()=>{data.actions.splice(i,1);renderPermissions()}));root.append(box)});root.append(button('Show permission matrix',()=>{let matrix=root.querySelector('#permission-matrix');if(!matrix){matrix=el('div');matrix.id='permission-matrix';root.append(matrix)}matrix.replaceChildren();const table=el('table');const head=el('tr');for(const h of ['Action','Operation','Scope','Approval','Validation','Stop conditions'])head.append(el('th',h));table.append(head);for(const a of data.actions){const row=el('tr');for(const value of [a.name,a.operation,a.scope,a.approval,a.validation,a.stop])row.append(el('td',value||'Not specified'));table.append(row)}matrix.append(table)}),button('Add action',()=>{data.actions.push({name:'',operation:'read',sensitive:false});renderPermissions()}),el('p','Connectivity is not consent. These recommendations do not enforce permissions and are not a certified security audit.'));actions(root,data)}
function renderTemplates(){root.replaceChildren();const search=el('input');search.placeholder='Search templates';search.setAttribute('aria-label','Search templates');const category=el('select');category.setAttribute('aria-label','Category');category.append(el('option','All categories'));for(const c of [...new Set(templates.map(x=>x.category))])category.append(el('option',c));const list=el('div');const update=()=>{list.replaceChildren();for(const t of templates.filter(x=>(category.value==='All categories'||x.category===category.value)&&JSON.stringify(x).toLowerCase().includes(search.value.toLowerCase()))){const box=el('section',undefined,'panel panel-body');box.id=t.id;box.append(el('h2',t.name),el('p',t.description),el('p','Inputs: '+t.inputs),el('p','Outputs: '+t.outputs),el('p','Limitations: '+t.limitations));const a=el('a','Open in Workflow Forge →','btn primary');a.href='/workflows/?template='+encodeURIComponent(t.id);const plugin=el('a','Use in Plugin Blueprint','btn secondary');plugin.href='/plugins/?template='+encodeURIComponent(t.id);const details=el('details');details.append(el('summary','Implementation sequence ('+t.stages.length+' stages)'));const seq=el('ol');for(const s of t.stages){const li=el('li');li.append(el('strong',s.name),el('p',s.description),el('p','Output: '+s.outputs+' · Check: '+s.validation));seq.append(li)}details.append(seq);box.append(details);const related=el('p','Recommended tools: ');const toolRoutes={"advisor":"/advisor/","explorer":"/explorer/","roi":"/roi/","workflow-forge":"/workflows/","skillsmith":"/skills/","permission-guard":"/permissions/","plugin-blueprint":"/plugins/","mcp-workshop":"/mcp/","stack-playground":"/playground/","build-or-buy":"/build-vs-buy/","stack-challenge":"/challenge/","stack-readiness":"/readiness/","template-library":"/templates/","project-workspace":"/workspace/"};for(const id of t.recommendedTools||[]){const link=el('a',id.replaceAll('-',' '));link.href=toolRoutes[id];related.append(link,document.createTextNode(' · '))}box.append(related);const companions=ecosystemResources.filter(x=>x.integration==='link-only'&&x.templates.includes(t.id));if(companions.length){const panel=el('details');panel.append(el('summary','Companion resources'));for(const x of companions){const p=el('p');const l=el('a',x.title);l.href=x.url;p.append(l,document.createTextNode(' — '+x.description));panel.append(p)}box.append(panel)}box.append(a,plugin,button('JSON',()=>save(t.id+'.json',JSON.stringify(t,null,2),'application/json')),button('Markdown',()=>save(t.id+'.md',artifactMarkdown(fromTemplate(t)),'text/markdown')));list.append(box)}};search.addEventListener('input',update);category.addEventListener('change',update);root.append(search,category,list);const requested=new URLSearchParams(location.search).get('template')||location.hash.slice(1);if(templates.some(t=>t.id===requested))search.value=templates.find(t=>t.id===requested).name;update()}
function renderWorkspace(){
 root.replaceChildren();
 const search=el('input');
 search.placeholder='Search projects';
 search.setAttribute('aria-label','Search projects');
 const list=el('div');
 function mutate(apply){
  try{
   const next=readWorkspace();
   apply(next);
   workspace=writeWorkspace(next);
   show();
  }catch(e){status.textContent=e.message}
 }
 function show(){
  list.replaceChildren();
  for(const p of workspace.projects.filter(x=>x.name.toLowerCase().includes(search.value.toLowerCase()))){
   const box=el('section',undefined,'panel panel-body');
   box.append(el('h2',p.name));
   for(const a of p.artifacts){
    const link=el('a',a.name+' / '+a.type);
    link.href=ARTIFACT_ROUTES[a.type]+'?'+artifactQuery(p.id,a.id);
    box.append(link,el('br'));
   }
   box.append(button('Rename',()=>{
    const n=prompt('Project name',p.name);
    if(n?.trim())mutate(next=>{
     const project=next.projects.find(x=>x.id===p.id);
     if(!project)throw Error('Project is unavailable.');
     project.name=n.trim();
    });
   }),button('Duplicate',()=>mutate(next=>next.projects.push(duplicateProject(p)))),
   button('Delete',()=>{
    if(confirm('Delete this project and its artifacts?'))mutate(next=>{next.projects=next.projects.filter(x=>x.id!==p.id)});
   }),button('Export project',()=>save('stacklab-project.json',JSON.stringify({version:1,projects:[p]},null,2),'application/json')));
   list.append(box);
  }
 }
 search.addEventListener('input',show);
 const upload=el('input');
 upload.type='file';
 upload.accept='application/json,.json';
 upload.setAttribute('aria-label','Import project or workspace backup');
 upload.addEventListener('change',async()=>{
  try{
   const file=upload.files[0];
   if(!file)return;
   if(file.size>10*1024*1024)throw Error('Maximum import size is 10 MB.');
   const next=mergeWorkspace(readWorkspace(),JSON.parse(await file.text()));
   workspace=writeWorkspace(next);
   show();
   status.textContent='Import complete.';
  }catch(e){status.textContent='Import failed: '+e.message}
  finally{upload.value=''}
 });
 root.append(el('p','Stored only in this browser. Keep credentials, customer records and private financial information out of projects.'),
  button('New project',()=>{const n=prompt('Project name');if(n?.trim())mutate(next=>next.projects.push(newProject(n.trim())))}),
  button('Export workspace backup',()=>save('stacklab-workspace.json',JSON.stringify(workspace,null,2),'application/json')),
  upload,search,list);
 show();
}

function seedStudio(source){
 if(kind==='skills'&&source.type==='workflow'){
  Object.assign(data,{name:source.name+' skill',purpose:source.objective,description:source.trigger||source.objective,
   inputs:source.inputs,outputs:source.outputs,
   instructions:source.stages.map((s,i)=>(i+1)+'. '+s.name+' / '+s.description).join('\n'),
   validation:source.stages.map(s=>s.validation).filter(Boolean).join('\n'),
   review:source.stages.filter(s=>s.approval).map(s=>'Approve '+s.name+' before execution.').join('\n'),
   permissions:source.stages.map(s=>s.operation+': '+s.name).join('\n')});
  return;
 }
 if(kind==='permissions'&&source.type==='skill'){
  data.name=source.name+' permissions';
  const operations=['read','draft','write','publish','financial','destructive'];
  const rows=(source.permissions||'').split(/\r?\n/).filter(Boolean);
  data.actions=(rows.length?rows:['']).map(row=>{
   const [operation,scope]=row.split(/:(.*)/s,2);
   const classified=operations.includes(operation.trim());
   return {name:source.name,operation:classified?operation.trim():'draft',scope:classified?(scope??'').trim():row,
    approval:source.review||'',validation:source.validation||'',sensitive:false,stop:'Stop on missing authorization.'};
  });
  return;
 }
 if(kind==='workflows'&&source.type==='architecture'){
  data.name=source.name+' workflow';
  const {nodes,edges,objective}=source.payload;
  const flow=edges.filter(e=>e.kind!=='dependency');
  const ordered=[],remaining=[...nodes];
  while(remaining.length){
   const ready=remaining.findIndex(n=>flow.every(e=>e.to!==n.id||!remaining.some(x=>x.id===e.from)));
   if(ready<0){ordered.push(...remaining);break}
   ordered.push(...remaining.splice(ready,1));
  }
  const roles={assistant:'AI',plugin:'plugin',skill:'skill',app:'app',server:'MCP',tool:'MCP',api:'app'};
  Object.assign(data,{objective,inputs:nodes.filter(n=>n.type==='data').map(n=>n.name).join(', '),
   outputs:nodes.filter(n=>n.type==='output').map(n=>n.name).join(', '),
   stages:ordered.filter(n=>!['data','output'].includes(n.type)).map(n=>({
    ...stage(n.name),description:n.notes,approval:n.type==='approval',
    responsibility:roles[n.type]??'human',
    operation:flow.some(e=>e.kind==='write'&&e.from===n.id)?'write':'read',
    inputs:flow.filter(e=>e.to===n.id).map(e=>nodes.find(x=>x.id===e.from)?.name).join(', '),
    outputs:flow.filter(e=>e.from===n.id).map(e=>nodes.find(x=>x.id===e.to)?.name).join(', ')
   }))});
  return;
 }
 throw Error('The referenced source cannot initialize this tool.');
}

try{
 templates=(await loadJSON('workflow-templates.json')).templates;
 const params=new URLSearchParams(location.search);
 if(kind==='templates'){try{ecosystemResources=(await loadJSON('resources.registry.json')).resources}catch{}renderTemplates();}
 else if(kind==='workspace'){
  try{workspace=readWorkspace();renderWorkspace()}catch(e){status.textContent=e.message}
 }else{
  const template=templates.find(x=>x.id===params.get('template'));
  data=kind==='workflows'?(template?fromTemplate(template):workflow()):{id:crypto.randomUUID(),type:kind==='skills'?'skill':'permission',name:'Untitled '+kind,...(kind==='permissions'?{actions:[]}:{})};
  if(params.has('artifact')){
   try{
    const {artifact}=getRef(params,readWorkspace());
    if(params.get('mode')==='source')seedStudio(artifact);
    else if(artifact.type===data.type)data=structuredClone(artifact);
    else throw Error('Saved artifact type does not match this tool.');
   }catch(e){status.textContent=e.message}
  }
  ({workflows:renderWorkflow,skills:renderSkill,permissions:renderPermissions})[kind]();
 }
}catch(e){showError(e)}
