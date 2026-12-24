import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {zipFiles} from '../assets/js/export-engine.mjs';
import {ARTIFACT_ROUTES,NODE_TYPES} from '../assets/js/tool-engines/developer-contracts.mjs';
import {pluginBlueprint,validatePlugin,pluginDependencies,pluginPermissions,pluginFiles} from '../assets/js/tool-engines/plugin-blueprint.mjs';
import {mcpProject,mcpTool,parseInputSchema,validateInput,sampleInput,validateMcp,toolReview,mcpFiles} from '../assets/js/tool-engines/mcp-workshop.mjs';
import {architecture,addNode,editNode,connect,removeNode,diagnose,architectureFiles,loadArchitecture} from '../assets/js/tool-engines/stack-playground.mjs';
import {comparison,scenarioCost,compare,comparisonFiles} from '../assets/js/tool-engines/build-or-buy.mjs';
import {scoreAssessment,selectQuestions,assessmentFiles,scoreReadiness,readinessFiles} from '../assets/js/tool-engines/stack-assessments.mjs';
import {workflow,newProject,createDeveloperArtifact,readWorkspace,storeArtifact,validateBackup,mergeWorkspace} from '../assets/js/tool-engines/workflow-studio.mjs';

const data=async file=>JSON.parse(await readFile(new URL('../data/'+file,import.meta.url),'utf8'));
const bank=await data('challenge.questions.v1.json');
const model=await data('readiness.model.v1.json');
const templates=await data('architecture.templates.v1.json');
const plugin=()=>({...pluginBlueprint(),name:'Review intake',slug:'review-intake',description:'Review intake.',objective:'Check completeness.'});
const mcp=()=>({...mcpProject(),name:'fixture',description:'Synthetic fixture.',tools:[{...mcpTool(),name:'check',description:'Check synthetic inputs.'}]});
const assessment=(mode='quick',category='')=>({mode,category,bankVersion:bank.version,ids:selectQuestions(bank,mode,category),answers:{},completed:false});

test('blueprint validates identifiers, missing configuration and approval',()=>{
  const p={...plugin(),slug:'../invalid',apps:'CRM',permissions:'write+sensitive: CRM record'};
  assert.match(validatePlugin(p).join(' '),/identifier.*approval.*dependencies/i);
  assert.throws(()=>pluginFiles(p),/identifier/);
  assert.equal(pluginPermissions(p)[0].approval,true);
  assert.equal(pluginPermissions(p)[0].sensitive,true);
});

test('plugin export includes manifest, dependencies, skill, and file-tree integrity',()=>{
  const p={...plugin(),platform:'agent-plugins',installation:'Test client',apps:'CRM',
    skills:[{name:'Reviewer',description:'Check files.',instructions:'Flag missing inputs.'}]};
  assert.equal(pluginDependencies(p).length,2);
  const files=pluginFiles(p);
  assert.equal(JSON.parse(files['plugin.json']).name,'review-intake');
  assert.match(files['skills/skill-1/SKILL.md'],/Flag missing inputs/);
  assert.deepEqual(JSON.parse(files['file-tree.json']).files,Object.keys(files));
  assert.equal(pluginFiles(plugin())['plugin.json'],undefined);
  assert.match(validatePlugin({...p,apps:'CRM\ncrm'}).join(' '),/duplicate/i);
});

test('ZIP stores file paths, contents and directory counts',async()=>{
  const blob=zipFiles({'README.md':'hi','skills/skill-1/SKILL.md':'hello'});
  const bytes=Buffer.from(await blob.arrayBuffer());
  assert.equal(bytes.readUInt32LE(0),0x04034b50);
  assert.equal(bytes.readUInt16LE(bytes.length-12),2);
  assert.ok(bytes.includes('skills/skill-1/SKILL.md'));
  assert.equal(bytes.readUInt32LE(14),0xd8932aac);
  assert.throws(()=>zipFiles({'../escape':'bad'}),/Unsafe/);
});

test('MCP validates tool identifiers, duplicates, root shape and required definitions',()=>{
  const p=mcp();
  p.tools.push({...p.tools[0],schema:'{"type":"object","required":["missing"]}'},{...p.tools[0],name:'bad name'});
  const issues=validateMcp(p).join(' ');
  assert.match(issues,/Duplicate.*required.*valid identifier/);
  assert.throws(()=>parseInputSchema('{"type":"array"}'),/object root/);
  assert.throws(()=>parseInputSchema('{"type":"object","$ref":"http://example.com/"}'),/unsupported/);
});

test('MCP validates nested schemas, bounds, enum, default and synthetic payloads',()=>{
  const schema=parseInputSchema(JSON.stringify({type:'object',properties:{
    record:{type:'object',properties:{id:{type:'string',minLength:3},scores:{type:'array',minItems:1,items:{type:'integer',enum:[1,2],default:2}}},
      required:['id','scores'],additionalProperties:false},
    flag:{type:'boolean'},amount:{type:'number',minimum:0}
  },required:['record'],additionalProperties:false}));
  assert.deepEqual(sampleInput(schema),{record:{id:'xxx',scores:[2]}});
  assert.deepEqual(validateInput(schema,sampleInput(schema)),[]);
  assert.deepEqual(validateInput(schema,{record:{id:'x',scores:[0,'bad']}}),[
    '$.record.id is below minLength (3).','$.record.scores[0] must match an enum value.','$.record.scores[1] must be integer.']);
  assert.match(validateInput(schema,{}).join(' '),/record is required/);
  assert.throws(()=>parseInputSchema('{"type":"object","properties":{"x":{"type":"boolean","default":3}}}'),/default/);
});

test('MCP exports synthetic assets and reviews missing approval',async()=>{
  const p=mcp();
  Object.assign(p.tools[0],{operation:'destructive',sensitive:true});
  p.resources=[{name:'Example',uri:'fixture://example',description:'Synthetic'}];
  p.prompts=[{name:'review',description:'Review prompt',template:'Review fixtures.'}];
  assert.match(toolReview(p.tools[0]).join(' '),/authorization.*sensitive.*approves/i);
  const files=mcpFiles(p);
  assert.match(files['server.mjs'],/StdioServerTransport/);
  assert.match(files['.env.example'],/TOKEN=\s*$/);
  const fixtures=JSON.parse(files['fixtures.json']);
  assert.equal(fixtures[0].request.name,'check');
  const validator=await import('data:text/javascript;base64,'+Buffer.from(files['validate-input.mjs']).toString('base64'));
  assert.deepEqual(validator.validateInput({type:'object'},{}),[]);
});

test('graph edits nodes and rejects invalid or duplicate relationships',()=>{
  const p=architecture();
  const source=addNode(p,'data'), output=addNode(p,'output');
  editNode(p,source.id,{name:'Synthetic docs'});
  assert.equal(p.nodes[0].name,'Synthetic docs');
  connect(p,source.id,output.id,'flow');
  assert.throws(()=>connect(p,source.id,output.id,'flow'),/already exists/);
  assert.throws(()=>connect(p,source.id,source.id,'flow'),/distinct/);
  removeNode(p,output.id);
  assert.equal(p.edges.length,0);
  assert.match(diagnose(p).join(' '),/disconnected/);
});

test('graph detects approval bypasses, dependency cycles and missing validation',()=>{
  const p=architecture(), source=addNode(p,'data'), gate=addNode(p,'approval'), app=addNode(p,'app'), output=addNode(p,'output');
  connect(p,source.id,gate.id,'flow');
  connect(p,gate.id,app.id,'flow');
  connect(p,app.id,output.id,'write');
  assert.doesNotMatch(diagnose(p).join(' '),/without a required approval/);
  connect(p,source.id,app.id,'flow');
  connect(p,app.id,output.id,'dependency');
  connect(p,output.id,app.id,'dependency');
  assert.match(diagnose(p).join(' '),/validation.*without a required approval.*circular/i);
});

test('architecture templates and diagram exports retain relationships and escape text',()=>{
  assert.equal(templates.templates.length,14);
  assert.equal(new Set(templates.templates.map(t=>t.id)).size,14);
  for(const template of templates.templates){
    const p=loadArchitecture(template);
    assert.ok(p.nodes.every(n=>Object.hasOwn(NODE_TYPES,n.type)));
    assert.equal(p.edges.length,template.edges.length);
    assert.deepEqual(diagnose(p),[],template.id);
  }
  const p=loadArchitecture(templates.templates[0]);
  editNode(p,p.nodes[0].id,{name:'<script>alert(1)</script>'});
  const files=architectureFiles(p);
  assert.match(files['architecture.mmd'],/flowchart LR/);
  assert.doesNotMatch(files['architecture.svg'],/<script>/);
  assert.equal(JSON.parse(files['architecture.json']).edges.length,p.edges.length);
});

test('economic totals account for launch, labor and useful life',()=>{
  const result=scenarioCost({initial:1000,development:20,rate:50,contractor:200,training:100,integration:100,migration:100,
    subscription:100,usage:20,maintenance:2,infrastructure:30,delay:2,recovered:20,life:6},12);
  assert.deepEqual(result,{investment:2500,monthly:250,annual:3000,active:6,cost:4000,capacity:6000,net:2000,payback:2+2500/750});
});

test('economic model handles zero, negative, equal and extreme scenarios',()=>{
  const p=comparison();
  const equal=compare(p);
  assert.equal(equal.rows[0].payback,0);
  assert.deepEqual(equal.crossings[0].equalPeriods,[[0,12]]);
  assert.equal(scenarioCost({initial:20,subscription:20,recovered:0},12).net,-260);
  assert.equal(scenarioCost({initial:20,subscription:20,recovered:0},12).payback,null);
  assert.equal(scenarioCost({initial:20,rate:2,recovered:2,life:2},12).payback,null);
  assert.equal(scenarioCost({initial:'invalid',rate:-5},12).cost,0);
  assert.ok(Number.isFinite(scenarioCost({development:1e9,rate:1e9,maintenance:1e9},36).cost));
});

test('economic crossing and fit recommendations remain separate',()=>{
  const p=comparison();
  p.scenarios.adopt.subscription=100;
  p.scenarios.build.initial=500;
  p.priorities.ownership=3;
  for(const [k,s] of Object.entries(p.scenarios))s.ratings.ownership=k==='build'?5:1;
  const result=compare(p);
  assert.deepEqual(result.crossings[0].months,[5]);
  assert.deepEqual(result.leaders,['Build']);
  p.name='=IMPORTDATA("x")';
  assert.equal(JSON.parse(comparisonFiles(p)['comparison.json']).assumptions.name,p.name);
  assert.match(comparisonFiles(p)['comparison.csv'],/Priority weights/);
});

test('question registry has stable IDs, valid answers and discoverable tools',()=>{
  assert.ok(bank.questions.length>=30);
  assert.equal(new Set(bank.questions.map(q=>q.id)).size,bank.questions.length);
  for(const q of bank.questions){
    assert.ok(q.correct.length&&q.correct.every(v=>Number.isInteger(v)&&v>=0&&v<q.answers.length));
    assert.ok(q.explanation&&q.source&&q.resource);
    assert.ok(Object.values(ARTIFACT_ROUTES).concat('/explorer/').includes(q.tool));
  }
  assert.equal(assessment('category','mcp').ids.length,3);
  assert.equal(assessment('full').ids.length,bank.questions.length);
  assert.ok(assessment('business').ids.length>5);
});

test('assessment scores exact answers, tracks completion and recommends practice',()=>{
  const p=assessment();
  assert.equal(p.ids.length,10);
  assert.equal(scoreAssessment(bank,p).complete,false);
  for(const q of bank.questions.filter(q=>p.ids.includes(q.id)))p.answers[q.id]=q.correct;
  const first=bank.questions.find(q=>q.id===p.ids[0]);
  p.answers[first.id]=[1];
  p.completed=true;
  const result=scoreAssessment(bank,p);
  assert.equal(result.earned,9);
  assert.equal(result.complete,true);
  assert.equal(result.category[first.category].earned,0);
  assert.deepEqual(result.recommendations,[first.tool]);
  assert.ok(assessmentFiles(bank,p)['assessment.md']);
  p.answers[first.id]=[4];
  assert.throws(()=>scoreAssessment(bank,p),/invalid answers/);
});

test('readiness keeps critical blockers visible and prioritizes them',()=>{
  const p={name:'Test',modelVersion:model.version,answers:{},weights:{}};
  const empty=scoreReadiness(model,p);
  assert.equal(empty.percent,0);
  assert.equal(empty.answered,0);
  assert.ok(empty.blockers.length);
  for(const d of model.dimensions)p.answers[d.id]=4;
  p.answers.permissions=0;
  p.weights.permissions=1;
  const mostlyReady=scoreReadiness(model,p);
  assert.ok(mostlyReady.percent>90);
  assert.deepEqual(mostlyReady.blockers.map(d=>d.id),['permissions']);
  assert.equal(mostlyReady.roadmap[0].id,'permissions');
  assert.match(readinessFiles(model,p)['CHECKLIST.md'],/authorization/);
});

test('workspace preserves legacy artifacts, validates all six new types and rejects duplicates',()=>{
  let raw;
  const storage={getItem:()=>raw,setItem:(_,text)=>{raw=text}};
  const saved=storeArtifact(workflow('Legacy V1'),undefined,'Regression',storage);
  for(const [type,payload] of Object.entries({plugin:plugin(),mcp:mcp(),architecture:architecture(),comparison:comparison(),
    assessment:assessment(),readiness:{name:'Ready',modelVersion:model.version,answers:{},weights:{}}})){
    const value=createDeveloperArtifact(type,type,payload);
    const result=storeArtifact(value,saved.project.id,undefined,storage);
    assert.equal(result.artifact.schemaVersion,1);
  }
  const current=readWorkspace(storage);
  assert.equal(current.projects[0].artifacts.length,7);
  assert.equal(current.projects[0].artifacts[0].name,'Legacy V1');
  assert.throws(()=>mergeWorkspace(current,current),/already exists/);
  const duplicate={version:1,artifact:current.projects[0].artifacts[0]};
  assert.throws(()=>mergeWorkspace(current,duplicate),/artifact ID/);
  const bad=structuredClone(current);
  bad.projects[0].artifacts[1].schemaVersion=2;
  assert.throws(()=>validateBackup(bad),/schema version/i);
  assert.throws(()=>readWorkspace({getItem(){throw Error('Blocked')}}),/could not be read/i);
  assert.throws(()=>storeArtifact(workflow(),undefined,'Blocked',{getItem:()=>null,setItem(){throw Error('Blocked')}}),/could not be saved/i);
});

test('workspace import is nonmutating on failure and restores independent backups',()=>{
  const legacy=newProject('Legacy');
  legacy.artifacts=[workflow('Restored'),{id:'skill-id',type:'skill',name:'Old skill',instructions:'Review.'}];
  const baseline={version:1,projects:[]};
  const imported=mergeWorkspace(baseline,{version:1,projects:[legacy]});
  assert.equal(imported.projects[0].artifacts.length,2);
  assert.deepEqual(baseline.projects,[]);
  assert.throws(()=>mergeWorkspace(baseline,{version:2,projects:[legacy]}),/Unsupported/);
  const duplicate=structuredClone(legacy);duplicate.artifacts.push(duplicate.artifacts[0]);
  assert.throws(()=>mergeWorkspace(baseline,{version:1,projects:[duplicate]}),/duplicate artifact ID/);
  assert.deepEqual(baseline.projects,[]);
});
