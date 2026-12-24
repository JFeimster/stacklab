import {MCP_FIELDS, SOURCES, record} from './developer-contracts.mjs';
import {bullets, json, version} from './plugin-blueprint.mjs';
import {permissionControls} from './workflow-studio.mjs';

const types = ['string','number','integer','boolean','array','object'];
const namePattern = /^[A-Za-z0-9_.-]{1,128}$/;
const supported = {
  string:['minLength','maxLength'], number:['minimum','maximum'], integer:['minimum','maximum'],
  boolean:[], array:['items','minItems','maxItems'], object:['properties','required','additionalProperties']
};
const uriPattern = /^[a-z][a-z0-9+.-]*:[^\s]+$/i;

export function mcpProject() {
  return {...Object.fromEntries(Object.keys(MCP_FIELDS).map(key=>[key,''])),
    version:'0.1.0', transport:'stdio', tools:[], resources:[], prompts:[]};
}

export function mcpTool() {
  return {name:'',description:'',outputs:'',scope:'',approval:'',errors:'',validation:'',
    operation:'read',sensitive:false,schema:json({type:'object',properties:{},additionalProperties:false})};
}

function acceptsType(type,value) {
  if (type==='array') return Array.isArray(value);
  if (type==='object') return record(value);
  if (type==='integer') return Number.isInteger(value);
  if (type==='number') return Number.isFinite(value);
  return typeof value===type;
}

function equalJSON(a,b) {
  if (a===b) return true;
  if (Array.isArray(a)&&Array.isArray(b)) return a.length===b.length&&a.every((v,i)=>equalJSON(v,b[i]));
  if (!record(a)||!record(b)) return false;
  return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(key=>Object.hasOwn(b,key)&&equalJSON(a[key],b[key]));
}

export function validateInput(schema,value,path='$') {
  if (!acceptsType(schema.type,value)) return [path+' must be '+schema.type+'.'];
  const errors = [];
  if (schema.enum && !schema.enum.some(candidate=>equalJSON(candidate,value))) errors.push(path+' must match an enum value.');
  for (const [min,max,n] of [['minimum','maximum',value],['minLength','maxLength',typeof value==='string'?[...value].length:undefined],['minItems','maxItems',Array.isArray(value)?value.length:undefined]]) {
    if (n<schema[min]) errors.push(path+' is below '+min+' ('+schema[min]+').');
    if (n>schema[max]) errors.push(path+' exceeds '+max+' ('+schema[max]+').');
  }
  if (schema.type==='array' && schema.items) value.forEach((item,i)=>errors.push(...validateInput(schema.items,item,path+'['+i+']')));
  if (schema.type==='object') {
    const properties=schema.properties??{};
    for (const key of schema.required??[]) if (!Object.hasOwn(value,key)) errors.push(path+'.'+key+' is required.');
    for (const [key,item] of Object.entries(value)) {
      if (Object.hasOwn(properties,key)) errors.push(...validateInput(properties[key],item,path+'.'+key));
      else if (schema.additionalProperties===false) errors.push(path+'.'+key+' is unexpected.');
    }
  }
  return errors;
}

function validateSchema(schema,path,depth) {
  if (depth>12 || !record(schema) || !types.includes(schema.type)) throw Error(path+' needs a supported type, with a maximum nesting depth of 12.');
  const keys = ['type','description','enum','default',...supported[schema.type]];
  for (const key of Object.keys(schema)) if (!keys.includes(key)) throw Error(path+' has unsupported keyword '+key+'.');
  if (schema.description!==undefined && typeof schema.description!=='string') throw Error(path+' description must be a string.');
  for (const [min,max] of [['minimum','maximum'],['minLength','maxLength'],['minItems','maxItems']]) {
    for (const key of [min,max]) {
      const n=schema[key];
      if (n!==undefined && (!Number.isFinite(n) || (min!=='minimum'&&(!Number.isInteger(n)||n<0||n>500)))) throw Error(path+' has an invalid '+key+'.');
    }
    if (schema[min]>schema[max] || (schema.type==='integer'&&Math.ceil(schema[min])>Math.floor(schema[max]))) throw Error(path+' has conflicting bounds.');
  }
  if (schema.items!==undefined) validateSchema(schema.items,path+'[]',depth+1);
  if (schema.properties!==undefined) {
    if (!record(schema.properties)) throw Error(path+' properties must be an object.');
    for (const [key,child] of Object.entries(schema.properties)) {
      if (!namePattern.test(key)) throw Error(path+' has an invalid parameter identifier.');
      validateSchema(child,path+'.'+key,depth+1);
    }
  }
  if (schema.additionalProperties!==undefined && typeof schema.additionalProperties!=='boolean') throw Error(path+' additionalProperties must be boolean.');
  if (schema.required!==undefined && (!Array.isArray(schema.required) ||
      new Set(schema.required).size!==schema.required.length ||
      schema.required.some(k=>typeof k!=='string'||!Object.hasOwn(schema.properties??{},k)))) throw Error(path+' required must list unique declared properties.');
  if (schema.enum!==undefined) {
    if (!Array.isArray(schema.enum)||!schema.enum.length) throw Error(path+' enum must be a nonempty array.');
    const constraints={...schema,enum:undefined};
    if (schema.enum.some((v,i)=>validateInput(constraints,v).length||schema.enum.slice(0,i).some(existing=>equalJSON(v,existing)))) throw Error(path+' has incompatible or duplicate enum values.');
  }
  if (Object.hasOwn(schema,'default') && validateInput(schema,schema.default).length) throw Error(path+' default violates its schema.');
}

export function parseInputSchema(source) {
  if (source.length>100000) throw Error('Input schema exceeds 100 KB.');
  const schema=JSON.parse(source);
  validateSchema(schema,'$',0);
  if (schema.type!=='object') throw Error('A tool input schema must have an object root.');
  return schema;
}

export function sampleInput(schema, budget={remaining:10000}) {
  if (--budget.remaining<0) throw Error('Synthetic fixture is too large. Reduce required array lengths.');
  if (Object.hasOwn(schema,'default')) return schema.default;
  if (schema.enum) return schema.enum[0];
  if (schema.type==='object') return Object.fromEntries((schema.required??[]).map(key=>[key,sampleInput(schema.properties[key],budget)]));
  if (schema.type==='array') return Array.from({length:schema.minItems??0},()=>sampleInput(schema.items??{type:'string'},budget));
  if (schema.type==='string') return 'x'.repeat(schema.minLength??Math.min(7,schema.maxLength??7));
  if (schema.type==='boolean') return false;
  const min=schema.minimum??-Infinity,max=schema.maximum??Infinity;
  const value=Math.max(min,Math.min(max,0));
  return schema.type==='integer'?(value>=0?Math.ceil(value):Math.floor(value)):value;
}

export function toolReview(tool) {
  const review=permissionControls(tool);
  return [
    ...review.flags,
    ...(!tool.scope.trim()?['Define a narrow access scope and remove unnecessary write access.']:[]),
    ...(review.approval&&!tool.approval.trim()?['Specify who approves the action and when execution stops.']:[]),
    ...(!tool.validation.trim()?['Describe server-side input, output and authorization checks.']:[]),
    ...(!tool.errors.trim()?['Describe safe errors and avoid exposing sensitive data.']:[])
  ];
}

export function validateMcp(p) {
  const issues=[];
  if (!namePattern.test(p.name)||!version(p.version)||!p.description.trim()) issues.push('Provide a valid server identifier, version and description.');
  if (!p.tools.length) issues.push('Add at least one tool.');
  const names=new Set();
  for (const tool of p.tools) {
    if (!namePattern.test(tool.name)||!tool.description.trim()) issues.push('Each tool needs a valid identifier and description.');
    if (names.has(tool.name)) issues.push('Duplicate tool identifier: '+tool.name);
    names.add(tool.name);
    try { parseInputSchema(tool.schema); } catch(e) { issues.push((tool.name||'Tool')+': '+e.message); }
  }
  if (p.resources.some(r=>!r.name.trim()||!uriPattern.test(r.uri))||new Set(p.resources.map(r=>r.uri)).size!==p.resources.length) issues.push('Resources need names and distinct absolute URIs.');
  if (p.prompts.some(r=>!namePattern.test(r.name)||!r.template.trim())||new Set(p.prompts.map(r=>r.name)).size!==p.prompts.length) issues.push('Prompts need unique identifiers and template text.');
  return issues;
}

export function mcpFiles(p) {
  const issues=validateMcp(p);
  if (issues.length) throw Error(issues.join(' '));
  const tools=p.tools.map(t=>({name:t.name,description:t.description,inputSchema:parseInputSchema(t.schema),
    annotations:{readOnlyHint:t.operation==='read',destructiveHint:t.operation==='destructive',openWorldHint:false}}));
  const fixtures=tools.map(t=>({
    request:{name:t.name,arguments:sampleInput(t.inputSchema)},
    response:{content:[{type:'text',text:'Synthetic fixture for '+t.name+'.'}]}
  }));
  const specification={schemaVersion:1,...p,protocol:'2025-11-25',toolDefinitions:tools};
  const checklist=['Keep credentials in deployment configuration and redact logs.',
    'Enforce identity, tenant isolation and least-privilege access on the server.',
    'Require explicit authorization at the execution boundary before enabling writes.',
    'Verify schema constraints, safe errors, denied access and isolation using synthetic fixtures.',
    'Treat configured resource URIs as identifiers. Review and authorize any data retrieval separately.',
    ...p.tools.flatMap(t=>toolReview(t).map(flag=>t.name+': '+flag))];
  const files={
    'server-spec.json':json(specification),'tool-definitions.json':json(tools),'fixtures.json':json(fixtures),
    '.env.example':'# Placeholder only. Set credentials in the deployment secret store.\nUPSTREAM_API_TOKEN=\n',
    'README.md':'# '+p.name+'\n\n'+p.description+'\n\nRun the synthetic local stdio server with Node 22 and npm install, then configure the test client to launch node server.mjs. No environment variables are needed for fixtures.\n\nPlanned transport: '+p.transport+'. Implement and test any production transport and live handlers separately. Resource reads return synthetic text. Prompt templates are returned as text.\n\n'+SOURCES.protocol+'\n'+SOURCES.sdk+'\nVerified: '+SOURCES.verified,
    'HANDOFF.md':'# Integration handoff\n\n'+Object.entries(MCP_FIELDS).map(([k,label])=>label+': '+(p[k]||'Unspecified')).join('\n\n')+'\n\n'+bullets(checklist),
    'CHECKLIST.md':'# Implementation checks\n\n'+checklist.map(x=>'- [ ] '+x).join('\n'),
    'package.json':json({name:'stacklab-mcp-fixture',private:true,type:'module',engines:{node:'>=22'},dependencies:{'@modelcontextprotocol/sdk':'1.32.3'}}),
    'validate-input.mjs':[
      record.toString().replace(/^/,'const record = '),acceptsType.toString(),equalJSON.toString(),
      'export '+validateInput.toString()
    ].join('\n\n')
  };
  files['server.mjs']=`import {readFileSync} from 'node:fs';
import {Server} from '@modelcontextprotocol/sdk/server/index.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  ListToolsRequestSchema, CallToolRequestSchema, ListResourcesRequestSchema,
  ReadResourceRequestSchema, ListPromptsRequestSchema, GetPromptRequestSchema
} from '@modelcontextprotocol/sdk/types.js';
import {validateInput} from './validate-input.mjs';

const spec = JSON.parse(readFileSync(new URL('./server-spec.json', import.meta.url), 'utf8'));
const fixtures = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8'));
const capabilities = {tools:{}};
if (spec.resources.length) capabilities.resources = {};
if (spec.prompts.length) capabilities.prompts = {};
const server = new Server({name:spec.name, version:spec.version}, {capabilities});
server.setRequestHandler(ListToolsRequestSchema, async () => ({tools:spec.toolDefinitions}));
server.setRequestHandler(CallToolRequestSchema, async ({params}) => {
  const index = spec.toolDefinitions.findIndex(tool => tool.name === params.name);
  const errors = index < 0 ? ['Unknown tool.'] : validateInput(spec.toolDefinitions[index].inputSchema, params.arguments ?? {});
  if (errors.length) return {isError:true, content:[{type:'text', text:errors.join(' ')}]};
  return fixtures[index].response;
});
if (capabilities.resources) {
  server.setRequestHandler(ListResourcesRequestSchema, async () => ({resources:spec.resources}));
  server.setRequestHandler(ReadResourceRequestSchema, async ({params}) => {
    if (!spec.resources.some(resource => resource.uri === params.uri)) throw Error('Unknown resource.');
    return {contents:[{uri:params.uri, mimeType:'text/plain', text:'Synthetic resource fixture.'}]};
  });
}
if (capabilities.prompts) {
  server.setRequestHandler(ListPromptsRequestSchema, async () => ({prompts:spec.prompts.map(({name,description})=>({name,description}))}));
  server.setRequestHandler(GetPromptRequestSchema, async ({params}) => {
    const prompt = spec.prompts.find(entry=>entry.name === params.name);
    if (!prompt) throw Error('Unknown prompt.');
    return {messages:[{role:'user',content:{type:'text',text:prompt.template}}]};
  });
}
await server.connect(new StdioServerTransport());
`;
  return files;
}
