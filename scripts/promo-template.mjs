import { escapeHTML } from '../assets/js/tool-engines/distribution.mjs';

const green='#00f23d', base='#111813', line='#4d6252', paper='#f2f7ed';
const rect=(x,y,w,h,fill=base,stroke=line)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
const label=(x,y,value,fill=paper)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${fill}" font-family="Consolas,monospace" font-size="17" font-weight="bold">${escapeHTML(value)}</text>`;
const path=(d,color=green)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="3"/>`;
const box=(x,y,w,h,t,hot=false)=>rect(x,y,w,h,hot?green:base,hot?green:line)+label(x+w/2,y+h/2+6,t,hot?'#080808':paper);
const circle=(x,y,r,fill=base)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${green}" stroke-width="3"/>`;

export const compositions={
  branch:['a component decision tree',()=>box(205,12,175,52,'BUSINESS TASK',true)+path('M293 64V112M88 112H498M88 112V156M224 112V156M362 112V156M498 112V156')+
    ['APP','SKILL','PLUGIN','MCP'].map((t,i)=>box(28+i*137,156,120,55,t)).join('')],
  layers:['four staggered layers for plugins, apps, skills and MCP',()=>['PLUGIN','APP','SKILL','MCP'].map((t,i)=>box(42+i*29,13+i*54,350,44,t,i===3)+path('M'+(410+i*29)+' '+(35+i*54)+'h55',line)).join('')],
  bars:['capacity and cost bars without numerical claims',()=>label(113,36,'CAPACITY')+label(108,101,'RUN COST')+label(110,167,'SETUP')+
    rect(205,21,345,28,green,green)+rect(205,86,235,28)+rect(205,151,158,28)+path('M205 198H551',line)],
  sequence:['a three-stage intake, check and review sequence',()=>path('M174 104H205M378 104H410')+
    ['INTAKE','CHECK','REVIEW'].map((t,i)=>box(18+i*196,67,164,74,t,i===2)).join('')+label(102,167,'TRIGGER')+label(298,167,'VALIDATION')+label(490,167,'HANDOFF')],
  document:['a procedure document showing inputs, steps and review',()=>rect(83,8,416,224)+box(105,27,210,38,'SKILL.MD',true)+
    ['INPUTS','STEPS','REVIEW'].map((t,i)=>label(177,100+i*48,t)+path('M242 '+(94+i*48)+'h207',line)).join('')],
  library:['a grid of six workflow template cards',()=>['INTAKE','REVIEW','HANDOFF','DRAFT','CHECK','FOLLOW UP'].map((t,i)=>box(27+(i%3)*182,20+Math.floor(i/3)*96,166,68,t,i===0)).join('')],
  guard:['a gate between a request and a write action',()=>box(14,91,150,52,'REQUEST')+path('M164 117H227M359 117H419')+
    circle(293,117,66,green)+label(293,123,'APPROVAL','#080808')+box(419,91,146,52,'WRITE')+label(293,216,'CONTROL GATE')],
  folders:['a local project folder containing three artifact types',()=>path('M52 208V44H184L217 74H522V208Z')+
    ['WORKFLOW','SKILL','BLUEPRINT'].map((t,i)=>box(76+i*149,109,141,58,t,i===0)).join('')],
  modules:['four modular blocks for manifest, skills, tools and permissions',()=>['MANIFEST','SKILLS','TOOLS','PERMISSIONS'].map((t,i)=>box(65+(i%2)*237,20+Math.floor(i/2)*99,215,76,t,i===0)).join('')],
  schema:['a schema with tool, input and output rows',()=>rect(68,10,450,219)+box(82,25,422,41,'TOOL CONTRACT',true)+
    ['tool','inputSchema','output'].map((t,i)=>label(175,105+i*47,t)+path('M277 '+(99+i*47)+'h183',line)).join('')],
  graph:['a connected graph of input, assistant, tool and output nodes',()=>path('M141 110H232M354 110H445M293 139V176')+
    box(19,80,122,60,'INPUT')+box(232,80,122,60,'ASSISTANT',true)+box(445,80,122,60,'OUTPUT')+box(232,176,122,48,'TOOL')],
  compare:['a matrix of adopt, configure, build and hybrid paths',()=>['ADOPT','CONFIGURE','BUILD','HYBRID'].map((t,i)=>box(45+i*128,30,123,53,t,i===3)).join('')+
    [102,143,184].map(y=>[0,1,2,3].map(i=>rect(45+i*128,y,123,32,(i+y)%3===0?'#233b27':base)).join('')).join('')],
  quiz:['a multiple-choice practice card with one highlighted answer',()=>box(91,12,403,47,'ARCHITECTURE SCENARIO',true)+
    ['APP','SKILL','MCP'].map((t,i)=>circle(130,93+i*48,10,i===1?green:base)+label(193,100+i*48,t)+path('M246 '+(94+i*48)+'h247',line)).join('')],
  gauges:['qualitative readiness indicators for data, controls and people',()=>['DATA','CONTROLS','PEOPLE'].map((t,i)=>label(114+i*181,42,t)+
    [0,1,2,3].map((j)=>rect(51+i*181+j*33,175-j*22,24,24+j*22,j<=i?green:base)).join('')).join('')]
};

export function promotionalHTML({tool,image,width,height,role}) {
  const drawing=compositions[tool.composition][1]();
  const tall=height>=width;
  const alternate=['layers','library','modules','compare','gauges'].includes(tool.composition);
  const art=`<div class="diagram"><svg viewBox="0 0 585 240" xmlns="http://www.w3.org/2000/svg">${drawing}</svg></div>`;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><style>
  *{box-sizing:border-box}body{margin:0;background:#0a0d0b;color:#f2f7ed;font-family:Arial,sans-serif}
  .sheet{width:${width}px;height:${height}px;padding:${tall?60:Math.round(height*.064)}px;display:grid;grid-template-rows:auto 1fr auto;gap:${tall?22:25}px;background:linear-gradient(110deg,#1b271f55,#0a0d0b 70%),repeating-linear-gradient(0deg,#929e9317 0 1px,transparent 1px 53px),repeating-linear-gradient(90deg,#929e9317 0 1px,transparent 1px 53px)}
  header,footer{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #637568;padding-bottom:14px;gap:20px;font:700 ${tall?27:Math.round(height*.029)}px Consolas,monospace;letter-spacing:.045em}
  footer{border:0;border-top:2px solid #637568;padding:14px 0 0;color:#c7d4c8}
  .brand{color:#00f23d;font-weight:900}main{min-height:0;display:grid;align-items:center;gap:${tall?22:32}px;grid-template-columns:${tall?'minmax(0,1fr)':alternate?'1.04fr 1fr':'1fr 1.12fr'}}
  .copy{min-width:0;grid-column:${!tall&&alternate?2:1};grid-row:1}.sample{min-width:0;min-height:0;grid-column:${tall?1:alternate?1:2};grid-row:${tall?2:1};border:2px solid #6c8972;background:#111813;box-shadow:8px 8px 0 #00f23d;display:grid;grid-template-rows:auto 1fr}
  h1{font-family:Arial,sans-serif;margin:0;font-size:${tall?84:Math.round(height*.103)}px;line-height:.96;letter-spacing:-.055em;text-transform:uppercase;text-wrap:balance}
  p{margin:14px 0 0;color:#d2ded1;font-size:${tall?26:Math.round(height*.035)}px;line-height:1.35;max-width:42ch}
  .diagram{background:#0d140f;border-bottom:2px solid #6c8972;padding:4px 24px}.diagram svg{display:block;width:100%;height:${tall?210:Math.round(height*.245)}px}
  .sample img{width:100%;height:${tall?(role==='portrait'?474:368):Math.round(height*.33)}px;object-fit:cover;object-position:top;display:block}
  </style><div class="sheet"><header><span class="brand">STACKLAB.</span><span>${escapeHTML(tool.categoryLabel.toUpperCase())}</span></header>
  <main><div class="copy"><h1>${escapeHTML(tool.name)}</h1><p>${escapeHTML(tool.extended)}</p></div>
  <div class="sample">${art}<img src="${image}" alt=""></div></main>
  <footer><span>${escapeHTML(tool.focus.toUpperCase())}</span><span>${escapeHTML(tool.path)}</span></footer></div></html>`;
}
