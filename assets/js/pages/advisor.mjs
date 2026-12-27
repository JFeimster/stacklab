import {makeArchitecture} from './architecture-handoff.mjs';
import {architecture,addNode,connect} from '../tool-engines/stack-playground.mjs';
import {putDeveloperArtifact,artifactQuery} from './workspace-links.mjs';
import {readWorkspace} from '../tool-engines/workflow-studio.mjs';
import {loadJSON,el,showError} from '../core.mjs';import {recommend} from '../tool-engines/stack-advisor.mjs';import {wireExports} from '../export-engine.mjs';
const $=id=>document.getElementById(id);let result=null;const keys=['goal','connection','packaging','action'];
try{const [rules,components,templates]=await Promise.all(['decision-rules.json','components.json','workflow-templates.json'].map(loadJSON));for(const t of templates.templates){const o=el('option',t.name);o.value=t.id;$('preset').append(o)}function render(){result=recommend(Object.fromEntries(keys.map(k=>[k,$(k).value])),rules,components);const root=$('advisor-output');root.replaceChildren();const count=el('div',undefined,'result-count');count.append(el('strong',result.selected.length),el('div',result.selected.length?'Candidate components':'Start with native AI'));root.append(count);for(const c of result.selected){const box=el('div',undefined,'recommendation');box.append(el('h3',c.name+' — '+c.role),el('p',c.reason),el('p',c.start,'note'));root.append(box)}if(!result.selected.length)root.append(el('p','No extra integration or package is currently indicated.'));const control=el('div',undefined,'control-note');control.append(el('strong','Connectivity is not consent'),el('p',result.control));root.append(control,el('p',result.next,'note'));const a=el('a','Source decision framework ↗');a.href=result.source;root.append(a);const next=el('button','Open in Stack Playground','btn secondary');next.type='button';
next.addEventListener('click',()=>{
 try{
  const graph=architecture('Stack Advisor recommendation');graph.objective=result.next;
  const human=addNode(graph,'human'),assistant=addNode(graph,'assistant'),output=addNode(graph,'output');
  connect(graph,human.id,assistant.id,'flow');connect(graph,assistant.id,output.id,'flow');
  const mapping={plugin:'plugin',app:'app',skill:'skill',mcp:'server'};
  for(const c of result.selected){
   const node=addNode(graph,mapping[c.id],{name:c.name,notes:c.reason});
   connect(graph,assistant.id,node.id,'dependency');
  }
  if(result.input.action==='write'){
   const gate=addNode(graph,'approval',{notes:result.control,scope:'Pending explicit authorization'});
   graph.edges=graph.edges.filter(e=>e.to!==output.id);
   connect(graph,assistant.id,gate.id,'flow');connect(graph,gate.id,output.id,'write');
  }
  const saved=putDeveloperArtifact('architecture',graph.name,graph,readWorkspace().projects[0]?.id,[],[result.source]);
  location.assign('/playground/?'+artifactQuery(saved.project.id,saved.artifact.id));
 }catch(e){$('export-status').textContent=e.message}
});
const transfer=el('button','Export to Capability Lab','btn secondary');transfer.type='button';transfer.addEventListener('click',()=>{try{const hash=new URL($('cl-resource').href).hash.slice(1);const report=makeArchitecture(result,hash||null);const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='stacklab-architecture-handoff.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){$('export-status').textContent=e.message;}});root.append(el('br'),next,transfer)}for(const k of keys)$(k).addEventListener('change',()=>{$('preset').value='';render();document.dispatchEvent(new CustomEvent('stacklab:distribution-action',{detail:'interaction_completed'}))});$('preset').addEventListener('change',()=>{const t=templates.templates.find(t=>t.id===$('preset').value);if(t){for(const k of keys)$(k).value=t[k];render()}});$('reset').addEventListener('click',()=>{for(const k of keys)$(k).selectedIndex=0;$('preset').value='';render()});wireExports(()=>result&&({id:'stacklab-advisor',title:'StackLab architecture recommendation',data:result,rows:[...Object.entries(result.input),['Components',result.selected.map(c=>c.name).join(', ')||'Native AI'],...result.selected.map(c=>[c.name,c.reason+' '+c.start]),['Control',result.control],['Next step',result.next]],notes:['Source: '+result.source,'Illustrative recommendation; verify platform support and permissions.']}));render()}catch(e){showError(e)}
