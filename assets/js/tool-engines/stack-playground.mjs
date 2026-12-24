import {NODE_TYPES, RELATIONSHIPS} from './developer-contracts.mjs';
import {bullets, json} from './plugin-blueprint.mjs';

export const architecture = (name='Untitled architecture') => ({name,objective:'',nodes:[],edges:[]});

export function addNode(graph,type,fields={}) {
  if (!Object.hasOwn(NODE_TYPES,type) || graph.nodes.length>=120) throw Error('Choose a supported node type. Maximum 120 nodes.');
  const node={name:NODE_TYPES[type],notes:'',scope:'',...fields,id:crypto.randomUUID(),type};
  graph.nodes.push(node);
  return node;
}

export function editNode(graph,id,fields) {
  const node=graph.nodes.find(n=>n.id===id);
  if (!node) throw Error('Select an existing node.');
  for (const key of ['name','notes','scope']) if (typeof fields[key]==='string') node[key]=fields[key];
  return node;
}

export function removeNode(graph,id) {
  graph.nodes=graph.nodes.filter(n=>n.id!==id);
  graph.edges=graph.edges.filter(e=>e.from!==id&&e.to!==id);
}

export function connect(graph,from,to,kind) {
  if (from===to || !Object.hasOwn(RELATIONSHIPS,kind) ||
    ![from,to].every(id=>graph.nodes.some(n=>n.id===id))) throw Error('Choose two distinct nodes and a relationship.');
  if (graph.edges.some(e=>e.from===from&&e.to===to&&e.kind===kind)) throw Error('This relationship already exists.');
  if(graph.edges.length>=120) throw Error('Maximum 120 relationships.');
  graph.edges.push({id:crypto.randomUUID(),from,to,kind});
}

export function loadArchitecture(template) {
  const graph=architecture(template.name);
  graph.objective=template.objective;
  const nodes=template.nodes.map(([type,name,notes,scope])=>addNode(graph,type,{name,notes:notes??'',scope:scope??''}));
  for(const [from,to,kind] of template.edges) connect(graph,nodes[from].id,nodes[to].id,kind);
  return graph;
}

function reachable(start,edges) {
  const visited=new Set(), queue=[start];
  for(const id of queue) {
    if (visited.has(id)) continue;
    visited.add(id);
    for (const edge of edges) if(edge.from===id&&!visited.has(edge.to)) queue.push(edge.to);
  }
  return visited;
}

export function diagnose(graph) {
  const {nodes,edges}=graph;
  const flows=edges.filter(e=>e.kind!=='dependency');
  const inputs=nodes.filter(n=>n.type==='data'||n.type==='human');
  const outputs=nodes.filter(n=>n.type==='output');
  const validation=nodes.filter(n=>n.type==='validation');
  const flags=[];
  if (!inputs.some(n=>flows.some(e=>e.from===n.id))) flags.push('Connect an input source to the execution flow.');
  if (!outputs.some(n=>flows.some(e=>e.to===n.id))) flags.push('Connect a reachable output destination.');
  if (inputs.length&&outputs.length&&!inputs.some(n=>outputs.some(o=>reachable(n.id,flows).has(o.id)))) flags.push('An input-to-output flow is missing.');
  if (!validation.some(n=>flows.some(e=>e.from===n.id)&&flows.some(e=>e.to===n.id))) flags.push('Place a validation step on the input-to-output flow.');
  const label=id=>nodes.find(n=>n.id===id)?.name??'Unknown node';
  for(const node of nodes) {
    if (!edges.some(e=>e.from===node.id||e.to===node.id)) flags.push(node.name+' is disconnected. Connect it or consider removing it.');
    if (node.type==='tool'&&!edges.some(e=>(e.from===node.id&&nodes.some(n=>n.id===e.to&&n.type==='server'))||
      (e.to===node.id&&nodes.some(n=>n.id===e.from&&n.type==='server')))) flags.push(node.name+' needs an MCP server relationship.');
  }
  const approvalIds=new Set(nodes.filter(n=>n.type==='approval').map(n=>n.id));
  const withoutGates=flows.filter(e=>!approvalIds.has(e.from)&&!approvalIds.has(e.to));
  for(const edge of edges) {
    if(edge.kind==='write') {
      const source=nodes.find(n=>n.id===edge.from);
      const bypass=inputs.some(n=>reachable(n.id,withoutGates).has(edge.from));
      const gated=approvalIds.has(edge.from)||[...approvalIds].some(id=>
        flows.some(flow=>flow.to===id)&&reachable(id,flows).has(edge.from));
      if (!gated||(!approvalIds.has(edge.from)&&bypass)) flags.push(label(edge.from)+' → '+label(edge.to)+' has an external write without a required approval path.');
      if (!source?.scope.trim()) flags.push(label(edge.from)+' needs a permission scope for its external write.');
      if (nodes.some(n=>n.id===edge.to&&['approval','validation','human'].includes(n.type))) flags.push('Check whether '+label(edge.to)+' is an appropriate external-write destination.');
    }
    if(edge.kind==='dependency'&&reachable(edge.to,edges.filter(e=>e.kind==='dependency')).has(edge.from)) {
      flags.push('Potential circular dependency: '+label(edge.from)+' → '+label(edge.to)+'.');
    }
  }
  return flags;
}

export function diagramLayout(graph) {
  const height=Math.max(110,Math.ceil(graph.nodes.length/3)*90+20);
  const positions=Object.fromEntries(graph.nodes.map((node,i)=>[node.id,{x:20+(i%3)*220,y:15+Math.floor(i/3)*90}]));
  return {width:670,height,positions};
}

const xml = value => value.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'})[c]);

export function architectureFiles(graph) {
  const ids=Object.fromEntries(graph.nodes.map((n,i)=>[n.id,'n'+i]));
  const safe=value=>value.replace(/[^\p{L}\p{N} .,()_-]/gu,' ').slice(0,100);
  const mermaid=['flowchart LR',...graph.nodes.map(n=>'  '+ids[n.id]+'["'+safe(n.name)+'"]'),
    ...graph.edges.map(e=>'  '+ids[e.from]+' -->|'+RELATIONSHIPS[e.kind]+'| '+ids[e.to])].join('\n')+'\n';
  const {width,height,positions}=diagramLayout(graph);
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" role="img">'+
    '<title>'+xml(graph.name)+'</title><rect width="100%" height="100%" fill="#121715"/>'+
    '<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#a9fa76"/></marker></defs>'+
    graph.edges.map(e=>{
      const a=positions[e.from],b=positions[e.to];
      return '<path d="M'+(a.x+95)+' '+(a.y+49)+' V'+(a.y+67)+' H'+(b.x-8)+' V'+(b.y+23)+' H'+b.x+'" fill="none" stroke="#a9fa76" marker-end="url(#arr)"><title>'+RELATIONSHIPS[e.kind]+'</title></path>';
    }).join('')+
    graph.nodes.map(n=>{
      const {x,y}=positions[n.id];
      return '<g><title>'+xml(n.name)+'</title><rect x="'+x+'" y="'+y+'" width="190" height="48" fill="#242c28" stroke="#a9fa76"/>'+
        '<text x="'+(x+8)+'" y="'+(y+18)+'" fill="#ffffff" font-size="13" font-family="sans-serif">'+xml(n.name.slice(0,26))+'</text>'+
        '<text x="'+(x+8)+'" y="'+(y+37)+'" fill="#a9fa76" font-size="12" font-family="sans-serif">'+NODE_TYPES[n.type]+'</text></g>';
    }).join('')+'</svg>';
  const names=Object.fromEntries(graph.nodes.map(n=>[n.id,n.name]));
  const flags=diagnose(graph);
  return {
    'architecture.json':json({schemaVersion:1,...graph,diagnostics:flags}),
    'architecture.md':'# '+graph.name+'\n\n'+graph.objective+'\n\n## Components\n\n'+
      bullets(graph.nodes.map(n=>n.name+' ('+NODE_TYPES[n.type]+') / '+n.notes+' / Permission scope: '+(n.scope||'Unspecified')))+
      '\n\n## Relationships\n\n'+bullets(graph.edges.map(e=>names[e.from]+' → '+names[e.to]+' / '+RELATIONSHIPS[e.kind]))+
      '\n\n## Design review\n\n'+bullets(flags),
    'architecture.mmd':mermaid, 'architecture.svg':svg,
    'CHECKLIST.md':'# Architecture implementation checks\n\n'+[...flags,'Verify relationship direction and permission scopes with the system owners.','Run a synthetic end-to-end test with denied approval.'].map(f=>'- [ ] '+f).join('\n')
  };
}
