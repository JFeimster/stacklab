import {ARTIFACT_ROUTES,isDeveloperArtifact,validateDeveloperArtifact} from './developer-contracts.mjs';
export const VERSION = 1;
export const TYPES = Object.keys(ARTIFACT_ROUTES);
const id = () => globalThis.crypto?.randomUUID?.() || `item-${Date.now()}-${Math.random().toString(36).slice(2)}`;
export function stage(name='') { return {id:id(),name,description:'',responsibility:'human',operation:'read',inputs:'',outputs:'',validation:'',approval:false}; }
export function workflow(name='Untitled workflow') { return {id:id(),type:'workflow',name,objective:'',trigger:'',inputs:'',outputs:'',stages:[]}; }
export function moveStage(w,index,delta) { const to=index+delta;if(index<0||index>=w.stages.length||to<0||to>=w.stages.length)return w;[w.stages[index],w.stages[to]]=[w.stages[to],w.stages[index]];return w; }
export function assess(w) { const issues=[];if(!w.objective?.trim())issues.push('Define an objective.');if(!w.inputs?.trim())issues.push('Identify required inputs.');if(!w.stages?.length)issues.push('Add at least one stage.');for(const [i,s] of (w.stages||[]).entries()){if(!s.name?.trim())issues.push(`Stage ${i+1}: add a name.`);if(!s.inputs?.trim())issues.push(`Stage ${i+1}: identify inputs.`);if(!s.outputs?.trim())issues.push(`Stage ${i+1}: identify outputs.`);if(!s.validation?.trim())issues.push(`Stage ${i+1}: define validation.`);if(['write','publish','financial','destructive'].includes(s.operation)&&!s.approval)issues.push(`Stage ${i+1}: external or high-impact action requires explicit approval.`)}return issues; }
export function permissionControls(action) { const high=['write','publish','financial','destructive'].includes(action.operation);return {approval:high||!!action.sensitive,flags:[...(high?['Explicit human authorization required before execution.']:[]),...(action.sensitive?['Minimize sensitive information and restrict access.']:[])],controls:['Grant only the minimum necessary access.','Stop if authorization, inputs or validation are missing.','Verify the output before use.']}; }
export function skillMarkdown(s, sop=false) { const fields=[['Purpose',s.purpose],['Description and triggering conditions',s.description],['Required inputs',s.inputs],['Resources',s.resources],['Instructions and ordered procedures',s.instructions],['Output requirements',s.outputs],['Validation criteria',s.validation],['Permissions and authorization boundaries',s.permissions],['Error handling',s.errors],['Human review',s.review]];return `# ${s.name || 'Untitled skill'}${sop?' — SOP':''}\n\n`+fields.map(([k,v])=>`## ${k}\n\n${v || 'To be defined.'}\n`).join('\n')+'\nHuman review is required before installation or execution.\n'; }
export function artifactMarkdown(a) { if(a.type==='skill')return skillMarkdown(a);if(a.type==='workflow')return `# ${a.name}\n\nObjective: ${a.objective}\n\nTrigger: ${a.trigger}\n\nInputs: ${a.inputs}\n\nOutputs: ${a.outputs}\n\n`+a.stages.map((s,i)=>`## ${i+1}. ${s.name}\n\n${s.description}\n\nResponsibility: ${s.responsibility}; operation: ${s.operation}; approval: ${s.approval?'required':'not specified'}\n\nInputs: ${s.inputs}\n\nOutputs: ${s.outputs}\n\nValidation: ${s.validation}\n`).join('\n')+`\n## Review flags\n\n${assess(a).map(x=>'- '+x).join('\n')||'- None identified.'}\n`;return `# ${a.name}\n\nConnectivity is not consent. This is not a certified security audit.\n\n`+(a.actions||[]).map(x=>`## ${x.name}\n\nOperation: ${x.operation}\n\nScope: ${x.scope||'Not specified'}\n\nApproval: ${x.approval||'Not specified'}\n\nValidation: ${x.validation||'Not specified'}\n\nStop conditions: ${x.stop||'Not specified'}\n\n${permissionControls(x).flags.concat(permissionControls(x).controls).map(v=>'- '+v).join('\n')}\n`).join('\n'); }
export function validateBackup(value) {
 const str=x=>typeof x==='string';
 const stringFields=(o,fields)=>fields.every(k=>o[k]===undefined||str(o[k]));
 if(!value||value.version!==VERSION||!Array.isArray(value.projects))throw Error('Unsupported or invalid workspace format.');
 const ids=new Set();for(const p of value.projects){
  if(!p||!str(p.id)||!p.id||ids.has(p.id)||!str(p.name)||!Array.isArray(p.artifacts))throw Error('Invalid project or duplicate project ID.');ids.add(p.id);const aids=new Set();
  for(const a of p.artifacts){
   if(!a||!str(a.id)||!a.id||aids.has(a.id)||!TYPES.includes(a.type)||!str(a.name))throw Error('Invalid artifact or duplicate artifact ID.');aids.add(a.id);
   if(a.type==='workflow'){
    if(!stringFields(a,['objective','trigger','inputs','outputs'])||!Array.isArray(a.stages))throw Error('Invalid workflow.');const stageIds=new Set();
    for(const s of a.stages){if(!s||!str(s.id)||!s.id||stageIds.has(s.id)||!str(s.name)||!stringFields(s,['description','responsibility','operation','inputs','outputs','validation'])||typeof s.approval!=='boolean'||!['human','AI','app','skill','plugin','MCP'].includes(s.responsibility)||!['read','draft','write','publish','financial','destructive'].includes(s.operation))throw Error('Invalid workflow stage or duplicate stage ID.');stageIds.add(s.id)}
   }else if(a.type==='permission'){
    if(!Array.isArray(a.actions)||a.actions.some(x=>!x||!str(x.name)||!stringFields(x,['scope','approval','validation','stop'])||!['read','draft','write','publish','financial','destructive'].includes(x.operation)||typeof x.sensitive!=='boolean'))throw Error('Invalid permission actions.');
   }else if(isDeveloperArtifact(a)){
    validateDeveloperArtifact(a);
   }else if(!stringFields(a,['purpose','description','inputs','resources','instructions','outputs','validation','permissions','errors','review']))throw Error('Invalid skill fields.');
  }
 }return value;
}
export function readWorkspace(storage) { try {const raw=(storage??globalThis.localStorage).getItem('stacklab-workspace-v1');return raw?validateBackup(JSON.parse(raw)):{version:VERSION,projects:[]};}catch(e){throw Error('Workspace could not be read: '+e.message)} }
export function writeWorkspace(data,storage) {validateBackup(data);try{(storage??globalThis.localStorage).setItem('stacklab-workspace-v1',JSON.stringify(data))}catch(e){throw Error('Workspace could not be saved: '+e.message)}return data;}
export function newProject(name='Untitled project') { return {id:id(),name,artifacts:[]}; }
export function duplicateProject(p) { const copy=structuredClone(p);copy.id=id();copy.name+=' (copy)';
 const ids=new Map(copy.artifacts.map(a=>[a.id,id()]));
 for(const a of copy.artifacts){
  a.id=ids.get(a.id);
  if(a.related)for(const ref of a.related)if(ref.project===p.id&&ids.has(ref.artifact)){ref.project=copy.id;ref.artifact=ids.get(ref.artifact)}
 }
 return copy; }
export function fromTemplate(t) {const w=workflow(t.name);Object.assign(w,{objective:t.objective||t.description,trigger:t.trigger||'',inputs:t.inputs||'',outputs:t.outputs||'',stages:(t.stages||[]).map(s=>({...stage(),...s,id:id()}))});return w;}

export function createDeveloperArtifact(type,name,payload,{previous,related=[],sources=[]}={}) {
 const now=new Date().toISOString();
 const artifact={id:previous?.id??id(),type,name:name.trim()||'Untitled '+type,schemaVersion:1,
  createdAt:previous?.createdAt??now,updatedAt:now,related,sources,payload:structuredClone(payload)};
 validateDeveloperArtifact(artifact);
 return artifact;
}

export function storeArtifact(item,projectId,projectName='My project',storage) {
 const workspace=readWorkspace(storage);
 let project=workspace.projects.find(p=>p.id===projectId);
 if(projectId&&!project)throw Error('The selected project is unavailable.');
 if(!project){project=newProject(projectName.trim()||'My project');workspace.projects.push(project)}
 const index=project.artifacts.findIndex(a=>a.id===item.id);
 if(index<0)project.artifacts.push(structuredClone(item));
 else project.artifacts[index]=structuredClone(item);
 writeWorkspace(workspace,storage);
 return {project,artifact:item};
}

export function mergeWorkspace(current,value) {
 validateBackup(current);
 if(value?.version!==VERSION)throw Error('Unsupported or invalid workspace format.');
 let incoming=value;
 if(Object.hasOwn(value,'artifact')){
  const project=newProject('Imported artifact');
  project.artifacts=[value.artifact];
  incoming={version:VERSION,projects:[project]};
 }
 validateBackup(incoming);
 const ids=new Set(current.projects.map(p=>p.id));
 if(incoming.projects.some(p=>ids.has(p.id)))throw Error('A project ID already exists. Import stopped.');
 const artifactIds=new Set(current.projects.flatMap(p=>p.artifacts.map(a=>a.id)));
 if(Object.hasOwn(value,'artifact')&&artifactIds.has(value.artifact.id))throw Error('An artifact ID already exists. Import stopped.');
 return {version:VERSION,projects:[...current.projects,...structuredClone(incoming.projects)]};
}
