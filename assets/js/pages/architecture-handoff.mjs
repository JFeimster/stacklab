const choices={goal:['standardize','review','workflow','access','other'],connection:['none','existing','custom','both'],packaging:['no','yes'],action:['read','draft','write']};
const str=(v,n)=>{if(typeof v!=='string'||v.length>n||!v.trim())throw Error('Invalid architecture text');return v;};
export function validateArchitecture(r){
 if(r?.kind!=='stacklab-architecture-handoff'||r.schemaVersion!=='1.0.0')throw Error('Unsupported architecture handoff');
 const input=Object.fromEntries(Object.entries(choices).map(([k,v])=>{if(!v.includes(r.input?.[k]))throw Error('Invalid '+k);return [k,r.input[k]];}));
 if(!Array.isArray(r.selected)||r.selected.length>4)throw Error('Invalid components');
 const selected=r.selected.map(c=>{if(!['plugin','app','skill','mcp'].includes(c.id))throw Error('Invalid component');return {id:c.id,name:str(c.name,200),role:str(c.role,500),reason:str(c.reason,2000),start:str(c.start,2000)};});
 if(new Set(selected.map(c=>c.id)).size!==selected.length)throw Error('Duplicate component');
 const playbookId=r.playbookId==null?null:str(r.playbookId,100);
 return {kind:r.kind,schemaVersion:r.schemaVersion,generatedAt:str(r.generatedAt,100),ruleVersion:str(String(r.ruleVersion??''),100),input,selected,control:str(r.control,2000),next:str(r.next,2000),playbookId};
}
export function makeArchitecture(result,playbookId=null){return validateArchitecture({kind:'stacklab-architecture-handoff',schemaVersion:'1.0.0',generatedAt:new Date().toISOString(),ruleVersion:result.version,input:result.input,selected:result.selected,control:result.control,next:result.next,playbookId});}
export function makePilot(architecture,playbook,rows){const a=validateArchitecture(architecture);if(typeof playbook!=='string'||!playbook)throw Error('Select a playbook');if(!Array.isArray(rows)||rows.length>100)throw Error('Invalid evidence rows');return {kind:'capability-lab-implementation-pilot',schemaVersion:'1.0.0',architecture:a,playbookId:playbook,evidence:rows.map(r=>{if(!['pending','pass','fail'].includes(r.status))throw Error('Invalid status');return {checkpoint:str(r.checkpoint,2000),status:r.status,evidence:typeof r.evidence==='string'&&r.evidence.length<=2000?r.evidence:(()=>{throw Error('Invalid evidence')})()};}),authorization:'none'};}
