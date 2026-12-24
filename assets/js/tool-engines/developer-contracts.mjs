export const ARTIFACT_ROUTES = {
  workflow: '/workflows/', skill: '/skills/', permission: '/permissions/',
  plugin: '/plugins/', mcp: '/mcp/', architecture: '/playground/',
  comparison: '/build-vs-buy/', assessment: '/challenge/', readiness: '/readiness/'
};

export const SOURCES = {
  article: 'https://www.distilledfunding.com/post/chatgpt-plugins-vs-apps-skills-mcp',
  plugin: 'https://developers.openai.com/plugins/build/plugins',
  manifest: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
  protocol: 'https://modelcontextprotocol.io/specification/2025-11-25/server/tools',
  sdk: 'https://ts.sdk.modelcontextprotocol.io/server',
  verified: '2026-12-24'
};

export const SCENARIOS = {adopt:'Adopt', build:'Build', integrate:'Configure / integrate', hybrid:'Hybrid'};
export const COST_FIELDS = {
  initial:'Initial implementation cost', development:'Development hours', rate:'Internal hourly cost',
  contractor:'Contractor expenses', subscription:'Monthly subscription', usage:'Monthly usage cost',
  maintenance:'Monthly maintenance hours', infrastructure:'Monthly infrastructure',
  training:'Training cost', integration:'Integration cost', delay:'Months before launch',
  migration:'Migration cost', recovered:'Monthly hours recovered', life:'Useful life in months'
};
export const PRIORITIES = {
  speed:'Speed to implementation', ownership:'Ownership', customization:'Customization',
  portability:'Portability', integration:'Ease of integration', maintenance:'Low maintenance',
  independence:'Low vendor dependence', security:'Security fit', differentiation:'Strategic differentiation'
};
export const NODE_TYPES = {
  human:'Human operator', assistant:'AI assistant', plugin:'Plugin', app:'App or connector', skill:'Skill',
  server:'MCP server', tool:'MCP tool', data:'Data source', api:'API', workflow:'Business workflow',
  approval:'Approval gate', output:'Output destination', validation:'Validation step'
};
export const RELATIONSHIPS = {flow:'Data flow', dependency:'Dependency', write:'External write'};
export const PLUGIN_FIELDS = {
  name:'Plugin name', slug:'Identifier', version:'Version', description:'Description',
  users:'Intended users', objective:'Business objective', capabilities:'Capabilities', apps:'App dependencies',
  servers:'MCP dependencies', permissions:'Required permissions', inputs:'Expected inputs', outputs:'Expected outputs',
  docs:'Supporting documentation', config:'Configuration requirements', installation:'Installation assumptions',
  approval:'Human approval boundaries'
};
export const MCP_FIELDS = {
  name:'Server identifier', version:'Version', description:'Description', objective:'Business objective',
  client:'Intended client', data:'Data sources', auth:'Authentication assumptions',
  deployment:'Deployment environment', tenants:'Tenant isolation', logging:'Logging requirements'
};
export const TOOL_FIELDS = {
  name:'Tool identifier', description:'Description', outputs:'Expected outputs', scope:'Access scope',
  approval:'Approval boundary', errors:'Error handling', validation:'Validation expectations'
};

export const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const strings = (value, keys) => record(value) && keys.every(key => typeof value[key] === 'string');
const list = (value, check) => Array.isArray(value) && value.length <= 120 && value.every(check);
const inSet = (value, options) => typeof value === 'string' && Object.hasOwn(options, value);
const unique = (rows, key) => new Set(rows.map(row => row[key])).size === rows.length;
const number = (value, max) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max;
const checks = {
  plugin: p => strings(p,Object.keys(PLUGIN_FIELDS)) && ['neutral','agent-plugins'].includes(p.platform) &&
    list(p.skills, s => strings(s,['name','description','instructions'])),
  mcp: p => strings(p,Object.keys(MCP_FIELDS)) && ['stdio','streamable-http'].includes(p.transport) &&
    list(p.tools, t => strings(t,[...Object.keys(TOOL_FIELDS),'schema']) &&
      ['read','write','destructive'].includes(t.operation) && typeof t.sensitive === 'boolean') &&
    list(p.resources,r => strings(r,['name','uri','description'])) &&
    list(p.prompts,r => strings(r,['name','description','template'])),
  architecture: p => strings(p,['name','objective']) &&
    list(p.nodes,n => strings(n,['id','name','notes','scope']) && n.id && inSet(n.type,NODE_TYPES)) &&
    unique(p.nodes,'id') && list(p.edges,e => strings(e,['id','from','to']) && e.id &&
      ['flow','dependency','write'].includes(e.kind) && e.from !== e.to &&
      p.nodes.some(n => n.id === e.from) && p.nodes.some(n => n.id === e.to)) && unique(p.edges,'id') &&
    new Set(p.edges.map(e => JSON.stringify([e.from,e.to,e.kind]))).size === p.edges.length,
  comparison: p => strings(p,['name']) && [12,24,36].includes(p.period) &&
    record(p.priorities) && Object.values(p.priorities).every(v=>Number.isInteger(v)&&number(v,3)) &&
    Object.keys(p.priorities).every(k=>inSet(k,PRIORITIES)) &&
    record(p.scenarios) && Object.keys(SCENARIOS).every(k => {
      const s = p.scenarios[k];
      return record(s) && Object.keys(COST_FIELDS).every(field => s[field] === '' || number(s[field],1e9)) &&
        record(s.ratings) && Object.keys(s.ratings).every(field=>inSet(field,PRIORITIES)) &&
        Object.values(s.ratings).every(v=>Number.isInteger(v)&&number(v,5));
    }),
  assessment: p => strings(p,['mode','category','bankVersion']) &&
    ['quick','full','category','business'].includes(p.mode) && typeof p.completed === 'boolean' &&
    list(p.ids,id=>typeof id==='string') && new Set(p.ids).size===p.ids.length &&
    record(p.answers) && Object.entries(p.answers).every(([id,a])=>p.ids.includes(id)&&
      list(a,v=>Number.isInteger(v)&&number(v,20))&&new Set(a).size===a.length),
  readiness: p => strings(p,['name','modelVersion']) && record(p.answers) && record(p.weights) &&
    Object.values(p.answers).every(v=>Number.isInteger(v)&&number(v,4)) &&
    Object.values(p.weights).every(v=>Number.isInteger(v)&&v>=1&&v<=5)
};

export function isDeveloperArtifact(artifact) {
  return !!checks[artifact?.type];
}

export function validateDeveloperArtifact(artifact) {
  if (!record(artifact) || artifact.schemaVersion !== 1 ||
      !strings(artifact,['createdAt','updatedAt']) ||
      !Number.isFinite(Date.parse(artifact.createdAt)) || !Number.isFinite(Date.parse(artifact.updatedAt)) ||
      !list(artifact.sources,s=>typeof s==='string') ||
      !list(artifact.related,r=>strings(r,['project','artifact'])) ||
      !Object.hasOwn(checks,artifact.type) || !checks[artifact.type](artifact.payload)) {
    throw Error('Invalid Developer Toolkit artifact or schema version.');
  }
}
