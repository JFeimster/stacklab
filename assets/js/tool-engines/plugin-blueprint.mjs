import {PLUGIN_FIELDS, SOURCES, record} from './developer-contracts.mjs';
import {permissionControls, skillMarkdown} from './workflow-studio.mjs';

export const lines = text => text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
export const json = value => JSON.stringify(value,null,2)+'\n';
export const bullets = values => values.map(v=>'- '+v).join('\n');
export const identifier = value => /^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]{0,62}[a-z0-9])?$/.test(value);
export const version = value => /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(value);

export function pluginBlueprint() {
  return {...Object.fromEntries(Object.keys(PLUGIN_FIELDS).map(key=>[key,''])),
    platform:'neutral', version:'0.1.0', skills:[]};
}

export function pluginDependencies(p) {
  return [
    ...p.skills.map(s=>({kind:'Skill', name:s.name})),
    ...lines(p.apps).map(name=>({kind:'App / connector', name})),
    ...lines(p.servers).map(name=>({kind:'MCP server', name}))
  ];
}

export function pluginPermissions(p) {
  return lines(p.permissions).map(line=>{
    const match = /^(read|draft|write|publish|financial|destructive)(\+sensitive)?\s*:\s*(.+)$/i.exec(line);
    const operation = match?.[1].toLowerCase() ?? 'unclassified';
    const sensitive = !!match?.[2];
    return {scope:match?.[3]??line, operation, sensitive, ...permissionControls({operation,sensitive})};
  });
}

export function validatePlugin(p) {
  const issues = [];
  if (!p.name.trim() || !p.description.trim() || !p.objective.trim()) issues.push('Enter a name, description, and business objective.');
  if (!identifier(p.slug)) issues.push('Use a lowercase package identifier of 1–64 characters.');
  if (!version(p.version)) issues.push('Use a version such as 0.1.0.');
  if (p.skills.some(s=>!s.name.trim()||!s.description.trim()||!s.instructions.trim())) issues.push('Each skill needs a name, description, and instructions.');
  const deps = pluginDependencies(p).map(d=>d.kind+'/'+d.name.toLowerCase());
  if (new Set(deps).size !== deps.length) issues.push('Remove duplicate dependency names within each component type.');
  const permissions = pluginPermissions(p);
  if (permissions.some(row=>row.operation==='unclassified')) issues.push('Classify each permission with an operation and scope, such as read: catalog.');
  if (permissions.some(row=>row.approval) && !p.approval.trim()) issues.push('Define the required human approval boundaries.');
  if (deps.length && !p.installation.trim()) issues.push('Document how dependencies are obtained and configured.');
  return issues;
}

export function pluginFiles(p) {
  const issues = validatePlugin(p);
  if (issues.length) throw Error(issues.join(' '));
  const deps = pluginDependencies(p);
  const implementation = [
    'Confirm each dependency and its distribution rights.',
    'Test a successful run, missing configuration, and a denied permission.',
    'Verify approval before side effects and confirm that rejected actions do not execute.',
    'Review generated instructions, test on synthetic data, and verify the target client before distribution.'
  ];
  const architecture = '# '+p.name+' architecture\n\n'+p.objective+'\n\n'+
    Object.entries(PLUGIN_FIELDS).filter(([key])=>!['name','slug','version'].includes(key))
      .map(([key,label])=>'## '+label+'\n\n'+(p[key]||'Unspecified')+'\n').join('\n')+
    '\n## Dependencies\n\n'+bullets(deps.map(d=>p.slug+' → '+d.kind+' → '+d.name))+ '\n\n## Permission matrix\n\n'+
    bullets(pluginPermissions(p).map(row=>row.operation+' / '+row.scope+' / '+(row.approval?'approval required':'minimum access and validation required')));
  const compatibility=p.platform==='agent-plugins'
    ?{stage:'platform-specific-scaffold',source:SOURCES.plugin,manifestSchema:SOURCES.manifest,verifiedOn:SOURCES.verified}
    :{stage:'platform-neutral-blueprint'};
  const files = {
    'blueprint.json':json({schemaVersion:1,...p,compatibility,dependencies:deps,permissionMatrix:pluginPermissions(p)}),
    'README.md':'# '+p.name+'\n\n'+p.description+'\n\nReview ARCHITECTURE.md, configure the documented dependencies, and complete CHECKLIST.md before a client installation trial.\n\n'+
      (p.platform==='agent-plugins'?'Agent Plugins manifest scaffold. Package installation and validation require a separate client test.\nSource: '+SOURCES.plugin+'\nVerified: '+SOURCES.verified:'Platform-neutral blueprint.'),
    'ARCHITECTURE.md':architecture,
    'config.example.json':json({configurationRequirements:p.config, externalDependencies:deps.filter(d=>d.kind!=='Skill')}),
    'CHECKLIST.md':'# Implementation and release checks\n\n'+implementation.map(s=>'- [ ] '+s).join('\n'),
    'AGENTS.md':'# Development instructions\n\n'+bullets(['Use synthetic data during development.','Keep credentials outside the package.','Respect approval boundaries and stop on missing authorization.','Run the checks in CHECKLIST.md.'])
  };
  if (p.platform==='agent-plugins') files['plugin.json']=json({$schema:SOURCES.manifest,name:p.slug,version:p.version,description:p.description});
  p.skills.forEach((s,i)=>{
    const slug='skill-'+(i+1);
    files['skills/'+slug+'/SKILL.md']='---\nname: '+slug+'\ndescription: '+JSON.stringify(s.description.replace(/[\r\n]+/g,' '))+'\n---\n\n'+skillMarkdown(s);
  });
  files['file-tree.json']=json({schemaVersion:1,root:p.slug,files:[...Object.keys(files),'file-tree.json']});
  return files;
}
