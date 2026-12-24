import {el,loadJSON,showError} from '../core.mjs';
import {copy,save,zipFiles} from '../export-engine.mjs';
import {ARTIFACT_ROUTES,SOURCES,SCENARIOS} from '../tool-engines/developer-contracts.mjs';
import {createDeveloperArtifact,fromTemplate,readWorkspace,storeArtifact} from '../tool-engines/workflow-studio.mjs';
import {pluginBlueprint} from '../tool-engines/plugin-blueprint.mjs';
import {mcpProject,mcpTool} from '../tool-engines/mcp-workshop.mjs';
import {architecture,loadArchitecture} from '../tool-engines/stack-playground.mjs';
import {comparison} from '../tool-engines/build-or-buy.mjs';
import {actions,button,choice,field,link,panel} from './developer-ui.mjs';
import {pluginEditor,mcpEditor} from './developer-scaffolds.mjs';
import {graphEditor,comparisonEditor,challengeEditor,readinessEditor} from './developer-editors.mjs';
import {artifactQuery,getRef} from './workspace-links.mjs';

const root=document.querySelector('#developer-tool'), status=document.querySelector('#developer-status');
const type=document.body.dataset.tool;
const settings={
  plugin:{edit:pluginEditor,initial:pluginBlueprint,source:[SOURCES.plugin,SOURCES.manifest]},
  mcp:{edit:mcpEditor,initial:mcpProject,source:[SOURCES.protocol,SOURCES.sdk]},
  architecture:{edit:graphEditor,initial:architecture,registry:'architecture.templates.v1.json'},
  comparison:{edit:comparisonEditor,initial:comparison},
  assessment:{edit:challengeEditor,registry:'challenge.questions.v1.json',
    initial:registry=>({mode:'quick',category:'',bankVersion:registry.version,completed:false,ids:[],answers:{}})},
  readiness:{edit:readinessEditor,registry:'readiness.model.v1.json',
    initial:registry=>({name:'Implementation readiness',modelVersion:registry.version,answers:{},weights:{}})}
}[type];
const params=new URLSearchParams(location.search);
let payload,previous,projectId='',projectName='',related=[],extraSources=[];
let workspace={projects:[]};

function message(text){status.textContent=text}
function attempt(action){try{return action()}catch(e){message(e.message)}}

function seed(source){
  if(type==='architecture'&&source.type==='comparison'){
    const scenario=Object.hasOwn(SCENARIOS,params.get('scenario'))?SCENARIOS[params.get('scenario')]:'Selected scenario';
    return loadArchitecture({
      name:source.name+' / implementation plan',
      objective:'Validate the '+scenario+' option with a synthetic pilot before deploying. Confirm the acquisition assumptions in Project Workspace.',
      nodes:[['human','Implementation owner'],['workflow',scenario+' pilot'],['validation','Check pilot acceptance criteria'],['approval','Approve deployment'],['output','Implementation handoff']],
      edges:[[0,1,'flow'],[1,2,'flow'],[2,3,'flow'],[3,4,'flow']]
    });
  }
  if(type==='plugin'){
    const p=pluginBlueprint(), data=source.payload??source;
    p.name=source.name;
    p.slug=source.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,64).replace(/-+$/,'');
    p.description=data.description||data.objective||'Package capabilities for '+source.name+'.';
    p.objective=data.objective||data.purpose||data.description||'Prepare '+source.name+' for implementation.';
    p.inputs=data.inputs??'';
    p.outputs=data.outputs??'';
    if(source.type==='skill'){
      p.skills=[{name:source.name,description:data.description||data.purpose||source.name,instructions:data.instructions||'Define the procedure.'}];
      p.approval=data.review??'';
      p.installation='Review the included skill in the intended client.';
    }
    if(source.type==='workflow'){
      p.capabilities=data.stages.map(s=>s.name).filter(Boolean).join('\n');
      p.permissions=data.stages.filter(s=>s.name).map(s=>s.operation+': '+s.name).join('\n');
      p.approval=data.stages.filter(s=>s.approval).map(s=>'Approve '+s.name+' before execution.').join('\n');
    }
    if(source.type==='permission'){
      p.permissions=data.actions.map(a=>a.operation+(a.sensitive?'+sensitive':'')+': '+(a.scope||a.name)).join('\n');
      p.approval=data.actions.map(a=>a.approval).filter(Boolean).join('\n');
    }
    if(source.type==='architecture'){
      const select=(...types)=>data.nodes.filter(n=>types.includes(n.type));
      p.capabilities=select('workflow','tool','skill').map(n=>n.name).join('\n');
      p.skills=select('skill').map(n=>({name:n.name,description:n.notes||n.name,instructions:n.notes||'Define the procedure.'}));
      p.apps=select('app','api').map(n=>n.name).join('\n');
      p.servers=select('server').map(n=>n.name).join('\n');
      p.inputs=select('data').map(n=>n.name).join('\n');
      p.outputs=select('output').map(n=>n.name).join('\n');
      p.approval=select('approval').map(n=>n.name).join('\n');
      p.permissions=data.edges.filter(e=>e.kind==='write').map(e=>'write: '+(data.nodes.find(n=>n.id===e.from)?.scope||'review scope')).join('\n');
    }
    return p;
  }
  if(type==='mcp'&&source.type==='architecture'){
    const {nodes,objective}=source.payload;
    return {...mcpProject(),name:'architecture-fixture',description:objective||source.name,objective,
      data:nodes.filter(n=>n.type==='data').map(n=>n.name).join('\n'),
      tools:nodes.filter(n=>n.type==='tool').map((n,i)=>({...mcpTool(),name:'tool-'+(i+1),description:n.name+' '+n.notes,scope:n.scope,
        operation:source.payload.edges.some(e=>e.from===n.id&&e.kind==='write')?'write':'read'}))};
  }
  if(type==='comparison'&&source.type==='readiness')return {...comparison(),name:source.name+' / acquisition comparison'};
  throw Error('That artifact cannot initialize this tool.');
}

function applySource(source,project){
  payload=seed(source);
  previous=undefined;
  if(project)related=[{project,artifact:source.id}];
  else related=[];
}

function persist(){
  const name=payload.name||('Stack Challenge / '+payload.mode);
  const artifact=createDeveloperArtifact(type,name,payload,{
    previous,related,sources:[...new Set([SOURCES.article,...(settings.source??[]),...extraSources])]
  });
  const saved=storeArtifact(artifact,projectId,projectName);
  previous=artifact;
  projectId=saved.project.id;
  workspace=readWorkspace();
  message('Saved in '+saved.project.name+'.');
  return saved;
}

function render(focus){
  root.replaceChildren();
  const columns=el('div',undefined,'dev-columns');
  const editor=panel(columns,document.querySelector('h1').textContent+' editor');
  const aside=el('div',undefined,'dev-side');
  const output=panel(aside,'Review');
  const side=el('div',undefined,'dev-side');
  aside.append(side);
  columns.append(aside);
  root.append(columns);
  const library=workspace.projects.flatMap(p=>p.artifacts.map(artifact=>({artifact,project:p.id})));
  const ctx={editor,output,side,templates,registry,library:library.filter(entry=>['workflow','skill','permission','architecture'].includes(entry.artifact.type)),message,attempt,
    refresh:render,
    replace:(model,source)=>{payload=model;previous=undefined;related=[];extraSources=source?[source]:[];render()},
    startTemplate:id=>{
      const template=templates.find(t=>t.id===id);
      if(template){applySource(fromTemplate(template));extraSources=['/templates/?template='+id];render()}
    },
    startSaved:i=>{
      const row=ctx.library[i];
      if(row){applySource(row.artifact,row.project);projectId=row.project;render()}
      else message('Choose a workspace artifact.');
    },
    handoff:(path,scenario)=>attempt(()=>{
      const {project,artifact}=persist();
      const query=new URLSearchParams(artifactQuery(project.id,artifact.id));
      query.set('mode','source');
      if(scenario)query.set('scenario',scenario);
      location.assign(path+'?'+query);
    }),
    issues:(items,empty='No required fields missing.')=>{
      if(items.length){
        const notes=el('ul',undefined,'dev-issues');
        for(const text of items)notes.append(el('li',text));
        output.append(notes);
      }else output.append(el('p',empty,'note'));
    },
    changed:()=>{
      preview.replaceChildren();
      attempt(()=>{
        summary.replaceChildren();
        ctx.review();
      });
    }};
  const preview=el('div'),summary=el('div');
  output.id='tool-review';output.tabIndex=-1;
  const reviewHeading=output.firstElementChild;
  output.removeChild(reviewHeading);
  ctx.output=summary;
  output.append(summary);
  settings.edit(ctx,payload);
  const project=panel(aside,'Project Workspace');
  const choose=choice(project,'Save to project',{
    '':'Create a project',...Object.fromEntries(workspace.projects.map(p=>[p.id,p.name]))},projectId,
    value=>{projectId=value;newName.closest('label').hidden=!!value});
  const newName=field(project,'New project name',projectName,v=>{projectName=v});
  newName.closest('label').hidden=!!projectId;
  const trackSave=()=>{
    const result=persist();
    if(!Array.from(choose.options).some(o=>o.value===projectId)){
      const option=el('option',result.project.name);
      option.value=projectId;choose.append(option);
    }
    choose.value=projectId;
    newName.closest('label').hidden=true;
    return result;
  };
  const workspaceControls=actions(project,button('Save artifact',()=>attempt(trackSave),true),
    button('Download workspace artifact JSON',()=>attempt(()=>{
      const artifact=createDeveloperArtifact(type,payload.name||'Stack Challenge',payload,{previous,related,sources:[SOURCES.article,...(settings.source??[]),...extraSources]});
      save('stacklab-'+type+'.json',JSON.stringify({version:1,artifact},null,2),'application/json');
      message('Workspace artifact download requested.');
    })),link('Open workspace','/workspace/','btn secondary'));
  const filesPanel=panel(aside,'Generated files');
  filesPanel.id='tool-files';filesPanel.tabIndex=-1;
  root.prepend(actions(el('div'),link('Jump to review','#tool-review'),link('Jump to generated files','#tool-files')));
  function showFiles(){
    const files=ctx.files();
    const paths=Object.keys(files);
    preview.replaceChildren();
    const pre=el('pre',files[paths[0]],'dev-preview');
    pre.tabIndex=0;
    pre.setAttribute('aria-label','Generated file contents');
    let path=paths[0];
    choice(preview,'File to preview',Object.fromEntries(paths.map(p=>[p,p])),path,v=>{path=v;pre.textContent=files[v]});
    preview.append(pre);
    actions(preview,button('Download selected file',()=>{
      save(path.split('/').at(-1),files[path],path.endsWith('.json')?'application/json':'text/plain;charset=utf-8');
      message('Download requested for '+path+'.');
    }),button('Download all as ZIP',()=>{
      save('stacklab-'+type+'.zip',zipFiles(files),'application/zip');
      message('ZIP download requested.');
    }),button('Copy file contents',async()=>{
      message(await copy(files[path])?'Copied file contents.':'Clipboard unavailable. Use Download selected file.');
    }));
  }
  filesPanel.append(button('Generate file preview',()=>attempt(showFiles),true),preview);
  if(previous&&projectId)workspaceControls.append(link('Reopen saved artifact',ARTIFACT_ROUTES[type]+'?'+artifactQuery(projectId,previous.id)));
  if(focus)[...root.querySelectorAll('button')].find(b=>b.textContent===focus)?.focus();
  ctx.changed();
}

let registry,templates=[];
try{
  [registry,templates]=await Promise.all([
    settings.registry?loadJSON(settings.registry):null,
    type==='plugin'?loadJSON('workflow-templates.json').then(r=>r.templates):[]
  ]);
  payload=settings.initial(registry);
  attempt(()=>{
    workspace=readWorkspace();
    const ref=getRef(params,workspace);
    projectId=ref.project?.id??'';
    if(ref.artifact?.type===type&&params.get('mode')!=='source'){
      previous=ref.artifact;
      related=previous.related??[];
      extraSources=previous.sources??[];
      payload=structuredClone(previous.payload);
    }else if(ref.artifact)applySource(ref.artifact,ref.project.id);
    else if(type==='plugin'&&params.has('template')){
      const template=templates.find(t=>t.id===params.get('template'));
      if(!template)throw Error('The requested workflow template is unavailable.');
      applySource(fromTemplate(template));
      extraSources=['/templates/?template='+template.id];
    }
  });
  render();
}catch(e){showError(e)}
