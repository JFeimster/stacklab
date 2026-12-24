import {el} from '../core.mjs';
import {COST_FIELDS,PRIORITIES,SCENARIOS,NODE_TYPES,RELATIONSHIPS} from '../tool-engines/developer-contracts.mjs';
import {addNode,editNode,removeNode,connect,loadArchitecture,diagnose,architectureFiles} from '../tool-engines/stack-playground.mjs';
import {compare,comparisonFiles,costMethod} from '../tool-engines/build-or-buy.mjs';
import {assessmentFiles,scoreAssessment,selectQuestions,scoreReadiness,readinessFiles,readinessMethod} from '../tool-engines/stack-assessments.mjs';
import {actions,button,choice,field,link,list,panel} from './developer-ui.mjs';

export function graphEditor(ctx,graph) {
  const {editor,changed,refresh}=ctx;
  let template='',nodeType='assistant';
  const templates=ctx.registry.templates;
  field(editor,'Architecture name',graph.name,v=>{graph.name=v;changed()});
  field(editor,'Business objective',graph.objective,v=>{graph.objective=v;changed()},{rows:2});
  choice(editor,'Architecture template',{'':'Choose a template',...Object.fromEntries(templates.map(t=>[t.id,t.name]))},'',v=>{template=v});
  actions(editor,button('Load architecture template',()=>{
    const selected=templates.find(t=>t.id===template);
    if(!selected)return ctx.message('Choose an architecture template.');
    if(graph.nodes.length&&!confirm('Replace the current diagram?'))return;
    ctx.replace(loadArchitecture(selected),'/data/architecture.templates.v1.json#'+selected.id);
  }));
  choice(editor,'New node type',NODE_TYPES,nodeType,v=>{nodeType=v});
  actions(editor,button('Add node',()=>ctx.attempt(()=>{addNode(graph,nodeType);refresh('Add node')}),true));
  for(const [i,node] of graph.nodes.entries()){
    const box=panel(editor,NODE_TYPES[node.type]+' '+(i+1));
    for(const [key,label] of Object.entries({name:'Node name',notes:'Inputs, outputs and dependencies',scope:'Permission scope'})){
      field(box,label,node[key],v=>{editNode(graph,node.id,{[key]:v});changed()},{rows:key==='name'?0:2});
    }
    actions(box,button('Duplicate node '+(i+1),()=>ctx.attempt(()=>{addNode(graph,node.type,node);refresh('Add node')})),
      button('Remove node '+(i+1),()=>{removeNode(graph,node.id);refresh('Add node')}));
  }
  const connections=panel(editor,'Relationships');
  const nodeOptions=()=>Object.fromEntries([['','Choose a node'],...graph.nodes.map((n,i)=>[n.id,(i+1)+'. '+n.name])]);
  let from='',to='',kind='flow';
  const fromControl=choice(connections,'From node',nodeOptions(),from,v=>{from=v});
  const toControl=choice(connections,'To node',nodeOptions(),to,v=>{to=v});
  choice(connections,'Relationship type',RELATIONSHIPS,kind,v=>{kind=v});
  actions(connections,button('Connect nodes',()=>ctx.attempt(()=>{connect(graph,from,to,kind);refresh('Connect nodes')})));
  const entries=el('div');
  connections.append(entries);
  ctx.review=()=>{
    const options=nodeOptions();
    for(const control of [fromControl,toControl])for(const option of control.options)option.textContent=options[option.value];
    entries.replaceChildren();
    const names=Object.fromEntries(graph.nodes.map(n=>[n.id,n.name]));
    graph.edges.forEach((e,i)=>{
      const row=el('div',undefined,'recommendation');
      row.append(el('p',names[e.from]+' → '+names[e.to]+' / '+RELATIONSHIPS[e.kind]),
        button('Remove relationship '+(i+1),()=>{graph.edges.splice(i,1);refresh('Connect nodes')}));
      entries.append(row);
    });
    ctx.output.append(el('h3','Architecture diagram'));
    if(graph.nodes.length){
      const svg=architectureFiles(graph)['architecture.svg'];
      const graphic=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement;
      ctx.output.append(document.importNode(graphic,true));
    }else ctx.output.append(el('p','Add a node or open a synthetic architecture.'));
    ctx.output.append(el('h3','Design review'));
    ctx.issues(diagnose(graph),'No issues detected by the current design rules.');
  };
  ctx.files=()=>architectureFiles(graph);
  actions(ctx.side,button('Continue in Plugin Blueprint',()=>ctx.handoff('/plugins/')),
    button('Continue in MCP Workshop',()=>ctx.handoff('/mcp/')),
    button('Continue in Workflow Forge',()=>ctx.handoff('/workflows/')));
}

const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
const numeric=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
export function comparisonEditor(ctx,p) {
  const {editor,changed}=ctx;
  field(editor,'Comparison name',p.name,v=>{p.name=v;changed()});
  choice(editor,'Comparison period',{12:'12 months',24:'24 months',36:'36 months'},String(p.period),v=>{p.period=Number(v);changed()});
  editor.append(el('p','Enter cost assumptions in USD. Blank cost fields count as zero.','note'));
  for(const [id,name] of Object.entries(SCENARIOS)){
    const details=el('details',undefined,'panel panel-body dev-section');
    details.open=id==='adopt';
    details.append(el('summary',name+' assumptions'));
    editor.append(details);
    const grid=el('div',undefined,'dev-grid');
    details.append(grid);
    const scenario=p.scenarios[id];
    for(const [key,label] of Object.entries(COST_FIELDS))field(grid,label,scenario[key],v=>{scenario[key]=v;changed()},{type:'number'});
    const ratings=el('details');
    ratings.append(el('summary','Qualitative ratings'));
    details.append(ratings);
    for(const [key,label] of Object.entries(PRIORITIES))choice(ratings,label+' fit',
      {0:'Unrated',1:'1 / weak',2:'2',3:'3',4:'4',5:'5 / strong'},String(scenario.ratings[key]??0),
      v=>{scenario.ratings[key]=Number(v);changed()});
  }
  const priorities=panel(editor,'Decision priorities');
  for(const [key,label] of Object.entries(PRIORITIES))choice(priorities,label,{0:'No weight',1:'1 / lower',2:'2 / medium',3:'3 / high'},
    String(p.priorities[key]??0),v=>{p.priorities[key]=Number(v);changed()});
  let selected='adopt';
  choice(ctx.side,'Scenario to explore in Stack Economics',SCENARIOS,selected,v=>{selected=v});
  actions(ctx.side,button('Open scenario in Stack Economics',()=>ctx.handoff('/roi/',selected)));
  ctx.review=()=>{
    const results=compare(p);
    ctx.output.append(el('h3','Cost and capacity'),el('p',results.leaders.length?'Highest weighted fit: '+results.leaders.join(', '):
      'Set priority weights and rate every weighted criterion for each scenario to calculate fit.'));
    const maximum=Math.max(1,...results.rows.map(r=>r.cost));
    for(const row of results.rows){
      const box=panel(ctx.output,row.name);
      const bar=el('progress');bar.max=maximum;bar.value=row.cost;bar.setAttribute('aria-label',row.name+' total cost '+money.format(row.cost));
      box.append(bar);
      list(box,[
        'Investment '+money.format(row.investment)+' / Monthly '+money.format(row.monthly)+' / Annual run rate '+money.format(row.annual),
        'Total cost '+money.format(row.cost)+' / '+money.format(row.costDifference)+' above lowest cost',
        'Recovered capacity '+money.format(row.capacity)+' / Net economic value '+money.format(row.net),
        'Active months '+numeric.format(row.active)+' / Payback '+(row.payback===null?'unavailable in horizon':numeric.format(row.payback)+' months'),
        'Weighted fit '+(row.fit===null?'incomplete':numeric.format(row.fit)+' / 5')]);
    }
    ctx.output.append(el('h3','Cumulative cost break-even'));
    list(ctx.output,results.crossings.map(c=>c.pair+' / '+[
      ...c.months.map(m=>'month '+numeric.format(m)),
      ...c.equalPeriods.map(([a,b])=>'equal months '+numeric.format(a)+'–'+numeric.format(b))
    ].join(', ')).map(text=>text.endsWith(' / ')?text+'no equal-cost point within the period':text));
    if(Object.values(p.scenarios).some(s=>Object.keys(COST_FIELDS).some(k=>s[k]===null)))ctx.issues(['Correct the invalid numerical inputs before saving or exporting.']);
    ctx.output.append(el('p',costMethod,'note'));
  };
  ctx.files=()=>{
    if(Object.values(p.scenarios).some(s=>Object.keys(COST_FIELDS).some(k=>s[k]===null)))throw Error('Correct invalid numerical inputs before export.');
    return comparisonFiles(p);
  };
}

export function challengeEditor(ctx,p) {
  const {editor,changed,refresh}=ctx, bank=ctx.registry;
  let mode=p.mode,category=p.category||bank.questions[0].category;
  choice(editor,'Assessment mode',{quick:'Quick / one per category',full:'Full question bank',category:'Category practice',business:'Business scenarios'},mode,v=>{mode=v});
  choice(editor,'Practice category',Object.fromEntries(bank.questions.map(q=>[q.category,q.category])),category,v=>{category=v});
  editor.append(el('p','Questions follow question bank order. Start again to retake or change modes.','note'));
  actions(editor,button('Start assessment',()=>{
    if(p.ids.length&&!p.completed&&!confirm('Start over and replace current answers?'))return;
    Object.assign(p,{mode,category,bankVersion:bank.version,ids:selectQuestions(bank,mode,category),answers:{},completed:false});
    refresh('Start assessment');
  },true));
  if(p.ids.length&&!p.completed){
    const result=scoreAssessment(bank,p);
    for(const [i,q] of result.items.entries()){
      const group=el('fieldset',undefined,'panel panel-body dev-section');
      group.append(el('legend',(i+1)+'. '+q.question),el('p',q.category+' / '+q.difficulty,'note'));
      q.answers.forEach((answer,index)=>{
        const label=el('label',undefined,'dev-answer');
        const input=el('input');
        input.type=q.correct.length>1?'checkbox':'radio';
        input.name='answer-'+q.id;
        input.checked=q.selected.includes(index);
        input.addEventListener('change',()=>{
          if(input.type==='radio')p.answers[q.id]=[index];
          else {
            const selected=new Set(p.answers[q.id]??[]);
            if(input.checked)selected.add(index);else selected.delete(index);
            p.answers[q.id]=[...selected];
          }
          changed();
        });
        label.append(input,el('span',answer));
        group.append(label);
      });
      editor.append(group);
    }
    actions(editor,button('Score assessment',()=>ctx.attempt(()=>{
      if(!scoreAssessment(bank,p).complete)throw Error('Answer every question before scoring.');
      p.completed=true;
      refresh('Start assessment');
      document.dispatchEvent(new CustomEvent('stacklab:distribution-action',{detail:'interaction_completed'}));
    }),true));
  }
  ctx.review=()=>{
    ctx.output.append(el('h3','Assessment results'));
    if(!p.ids.length){ctx.output.append(el('p','Choose a mode to begin.'));return}
    const result=scoreAssessment(bank,p);
    if(!p.completed){ctx.output.append(el('p',result.answered+' of '+result.total+' answered. Save to resume this attempt.'));return}
    ctx.output.append(el('p',result.earned+' of '+result.total+' correct ('+Math.round(result.earned/result.total*100)+'%).','dev-score'));
    list(ctx.output,Object.entries(result.category).map(([key,row])=>key+' / '+row.earned+' of '+row.total));
    const missed=link('Review missed questions','#missed-questions');
    if(result.recommendations.length)ctx.output.append(missed);
    const reviews=el('div');reviews.id='missed-questions';
    const ordered=[...result.items].sort((a,b)=>Number(a.earned)-Number(b.earned));
    for(const q of ordered){
      const details=el('details',undefined,'dev-review-item');
      details.append(el('summary',(q.earned?'Correct / ':'Review / ')+q.question),
        el('p','Your answer: '+q.selected.map(i=>q.answers[i]).join(', ')),
        el('p','Expected answer: '+q.correct.map(i=>q.answers[i]).join(', ')),
        el('p',q.explanation),link('Source framework',q.source),el('br'),
        link('Open recommended tool',q.tool),el('br'),link('Explore architecture components',q.resource));
      reviews.append(details);
    }
    ctx.output.append(reviews);
  };
  ctx.files=()=>assessmentFiles(bank,p);
}

export function readinessEditor(ctx,p) {
  const {editor,changed}=ctx,model=ctx.registry;
  field(editor,'Assessment name',p.name,v=>{p.name=v;changed()});
  for(const dimension of model.dimensions){
    const box=panel(editor,dimension.name+(dimension.critical?' / critical':''));
    choice(box,dimension.name+' score',{'':'Unanswered',...Object.fromEntries(model.levels.map((label,i)=>[i,i+' / '+label]))},
      String(p.answers[dimension.id]??''),v=>{
        if(v==='')delete p.answers[dimension.id];
        else p.answers[dimension.id]=Number(v);
        changed();
      });
    choice(box,dimension.name+' weight',{1:'1',2:'2',3:'3',4:'4',5:'5'},String(p.weights[dimension.id]??dimension.weight),
      v=>{p.weights[dimension.id]=Number(v);changed()});
  }
  ctx.review=()=>{
    const result=scoreReadiness(model,p);
    ctx.output.append(el('h3','Readiness and blockers'),
      el('p',result.percent+'% / '+result.answered+' of '+result.rows.length+' dimensions answered','dev-score'),
      el('p',readinessMethod,'note'),el('h3','Critical blockers'));
    ctx.issues(result.blockers.map(r=>r.name+' / '+(r.score===null?'Unanswered':model.levels[r.score])),'No critical blockers flagged.');
    ctx.output.append(el('h3','Implementation roadmap'));
    const roadmap=el('ol');
    for(const row of result.roadmap){
      const item=el('li',row.name+' / '+(row.score===null?'Unanswered':model.levels[row.score])+'. '+row.action+' ');
      item.append(link('Open tool',row.tool));
      roadmap.append(item);
    }
    ctx.output.append(roadmap);
    const details=el('details');details.append(el('summary','All dimension scores'));
    list(details,result.rows.map(r=>r.name+' / '+(r.score===null?'Unanswered':r.score+'/4')+' / weight '+r.weight));
    ctx.output.append(details);
  };
  ctx.files=()=>readinessFiles(model,p);
  actions(ctx.side,button('Continue in Build or Buy',()=>ctx.handoff('/build-vs-buy/')));
}
