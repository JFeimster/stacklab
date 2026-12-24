import {el} from '../core.mjs';
import {PLUGIN_FIELDS,MCP_FIELDS,TOOL_FIELDS} from '../tool-engines/developer-contracts.mjs';
import {pluginBlueprint,pluginDependencies,pluginPermissions,validatePlugin,pluginFiles,json} from '../tool-engines/plugin-blueprint.mjs';
import {mcpTool,parseInputSchema,sampleInput,toolReview,validateInput,validateMcp,mcpFiles} from '../tool-engines/mcp-workshop.mjs';
import {actions,boundFields,button,choice,field,list,panel} from './developer-ui.mjs';

export function pluginEditor(ctx,p) {
  const {editor,changed,refresh}=ctx;
  let preset='';
  choice(editor,'Blueprint starting point',{
    '':'Current blueprint',blank:'Blank blueprint',sample:'Synthetic application review package',
    ...Object.fromEntries(ctx.templates.map(t=>['template:'+t.id,'Template / '+t.name])),
    ...Object.fromEntries(ctx.library.filter(a=>['workflow','skill','permission','architecture'].includes(a.artifact.type))
      .map((a,i)=>['saved:'+i,'Workspace / '+a.artifact.name+' ('+a.artifact.type+')']))
  },'',value=>{preset=value});
  actions(editor,button('Load starting point',()=>{
    if(!preset)return ctx.message('Choose a starting point.');
    if(p.name&&!confirm('Replace the current blueprint fields?'))return;
    if(preset==='blank')ctx.replace(pluginBlueprint());
    else if(preset==='sample')ctx.replace({
      ...pluginBlueprint(),name:'Application review',slug:'application-review',description:'Review synthetic applications for missing fields.',
      objective:'Prepare a reviewer-ready checklist.',users:'Intake reviewer',capabilities:'Check documents\nDraft missing-item checklist',
      inputs:'Synthetic intake package',outputs:'Missing-item checklist',platform:'agent-plugins',
      permissions:'read: approved intake fields',installation:'Review the included skill in a test client.',
      approval:'A reviewer approves any external delivery.',
      skills:[{name:'Application review',description:'Review synthetic intake documents.',instructions:'Check required fields. Record gaps. Return the checklist to the reviewer.'}]
    });
    else if(preset.startsWith('template:'))ctx.startTemplate(preset.slice(9));
    else ctx.startSaved(Number(preset.slice(6)));
  }));
  choice(editor,'Target package format',{neutral:'Platform-neutral blueprint','agent-plugins':'Agent Plugins manifest scaffold'},p.platform,v=>{p.platform=v;changed()});
  boundFields(editor,PLUGIN_FIELDS,p,changed,['name','slug','version']);
  editor.append(el('p','Use one dependency per line. Classify permissions as operation: scope, such as read: catalog or write+sensitive: case record.','note'));
  p.skills.forEach((s,i)=>{
    const box=panel(editor,'Included skill '+(i+1));
    boundFields(box,{name:'Skill name',description:'Trigger and description',instructions:'Procedure'},s,changed,['name']);
    box.append(button('Remove skill '+(i+1),()=>{p.skills.splice(i,1);refresh('Add skill')}));
  });
  editor.append(button('Add skill',()=>{
    if(p.skills.length>=120)return ctx.message('Maximum 120 skills.');
    p.skills.push({name:'',description:'',instructions:''});refresh('Add skill');
  }));
  ctx.review=()=>{
    const root=ctx.output;
    root.append(el('h3','Package design'),el('p',p.objective||'Add the business objective.'));
    const deps=pluginDependencies(p);
    if(deps.length){
      const map=el('div',undefined,'dev-map');
      for(const d of deps)map.append(el('div',(p.name||'Plugin')+' → '+d.kind+' → '+d.name,'recommendation'));
      root.append(map);
    }else root.append(el('p','Declare any skills, connectors, or MCP dependencies here.'));
    root.append(el('h3','Permission matrix'));
    list(root,pluginPermissions(p).map(r=>r.operation+' / '+r.scope+' / '+(r.approval?'Approval required':'Review access scope')));
    ctx.issues(validatePlugin(p));
  };
  ctx.files=()=>pluginFiles(p);
}

export function mcpEditor(ctx,p) {
  const {editor,changed,refresh}=ctx;
  if(!p.tools.length)actions(editor,button('Load synthetic example',()=>{
    const tool={...mcpTool(),name:'check_intake',description:'Check a synthetic intake reference.',
      outputs:'Synthetic result',scope:'Read synthetic references',errors:'Return an input validation error.',
      validation:'Require an intake reference and enforce limits.',
      schema:json({type:'object',properties:{reference:{type:'string',minLength:3},priority:{type:'integer',enum:[1,2,3]}},required:['reference'],additionalProperties:false})};
    Object.assign(p,{name:'intake-fixture',description:'Synthetic intake server design',tools:[tool]});
    refresh('Add tool');
  }));
  boundFields(editor,MCP_FIELDS,p,changed,['name','version']);
  choice(editor,'Planned transport',{stdio:'Local stdio','streamable-http':'Streamable HTTP'},p.transport,v=>{p.transport=v;changed()});
  const selectTool=(i)=>p.tools[i];
  let selected=0;
  p.tools.forEach((t,i)=>{
    const box=panel(editor,'Tool '+(i+1));
    boundFields(box,TOOL_FIELDS,t,changed,['name']);
    choice(box,'Operation',{read:'Read only',write:'State-changing',destructive:'Destructive'},t.operation,v=>{t.operation=v;changed()});
    field(box,'Sensitive information involved',t.sensitive,v=>{t.sensitive=v;changed()},{type:'checkbox'});
    const schema=field(box,'Input JSON Schema',t.schema,v=>{t.schema=v;changed()},{rows:9});
    const parameters=el('div',undefined,'dev-grid');
    box.append(parameters);
    let param='',type='string',required=false;
    field(parameters,'Parameter identifier',param,v=>{param=v.trim()});
    choice(parameters,'Parameter type',Object.fromEntries(['string','number','integer','boolean','array','object'].map(v=>[v,v])),type,v=>{type=v});
    field(parameters,'Required parameter',required,v=>{required=v},{type:'checkbox'});
    actions(box,button('Add parameter',()=>ctx.attempt(()=>{
      if(!/^[A-Za-z0-9_.-]{1,128}$/.test(param))throw Error('Enter a valid parameter identifier.');
      const input=parseInputSchema(t.schema);
      if(Object.hasOwn(input.properties??{},param))throw Error('The parameter already exists.');
      input.properties={...input.properties,[param]:{type}};
      if(required)input.required=[...(input.required??[]),param];
      t.schema=json(input);schema.value=t.schema;changed();
      ctx.message('Parameter added.');
    })),button('Remove tool '+(i+1),()=>{p.tools.splice(i,1);refresh('Add tool')}));
  });
  actions(editor,button('Add tool',()=>{
    if(p.tools.length>=120)return ctx.message('Maximum 120 tools.');
    p.tools.push(mcpTool());refresh('Add tool');
  }));
  for(const [key,title,labels] of [
    ['resources','Resource',{name:'Resource name',uri:'Resource URI',description:'Resource description'}],
    ['prompts','Prompt',{name:'Prompt name',description:'Prompt description',template:'Prompt template'}]
  ]){
    p[key].forEach((row,i)=>{
      const box=panel(editor,title+' '+(i+1));
      boundFields(box,labels,row,changed,['name','uri']);
      box.append(button('Remove '+title.toLowerCase()+' '+(i+1),()=>{p[key].splice(i,1);refresh('Add '+title.toLowerCase())}));
    });
    editor.append(button('Add '+title.toLowerCase(),()=>{
      if(p[key].length>=120)return ctx.message('Maximum 120 '+key+'.');
      p[key].push(Object.fromEntries(Object.keys(labels).map(k=>[k,''])));refresh('Add '+title.toLowerCase());
    }));
  }
  const playground=panel(ctx.side,'Synthetic input playground');
  let request='{}';
  if(p.tools.length){
    choice(playground,'Tool to validate',Object.fromEntries(p.tools.map((_,i)=>[i,'Tool '+(i+1)])),'0',v=>{selected=Number(v)});
    const input=field(playground,'Synthetic request arguments',request,v=>{request=v},{rows:6});
    const status=el('p');status.setAttribute('role','status');
    const validate=useFixture=>ctx.attempt(()=>{
      const definition=parseInputSchema(selectTool(selected).schema);
      if(useFixture){request=json(sampleInput(definition));input.value=request}
      const errors=validateInput(definition,JSON.parse(request));
      status.textContent=errors.length?errors.join(' '):'Valid synthetic input.';
    });
    actions(playground,button('Fill synthetic input',()=>validate(true)),button('Validate input',()=>validate(false),true));
    playground.append(status);
  }else playground.append(el('p','Add a tool to test a request schema.'));
  ctx.review=()=>{
    ctx.output.append(el('h3','Schema and permission review'));
    ctx.issues(validateMcp(p));
    const notes=p.tools.flatMap((tool,i)=>toolReview(tool).map(flag=>(tool.name||'Tool '+(i+1))+': '+flag));
    if(p.data.trim()&&!p.auth.trim())notes.push('Define how upstream access will be authorized.');
    if(!p.tenants.trim())notes.push('Document isolation requirements, including a single-tenant assumption if applicable.');
    if(!p.logging.trim())notes.push('Set a logging and redaction policy. Keep live credentials and sensitive payloads out of logs.');
    list(ctx.output,notes);
  };
  ctx.files=()=>mcpFiles(p);
}
