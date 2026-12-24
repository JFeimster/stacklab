import {bullets, json} from './plugin-blueprint.mjs';

export function selectQuestions(bank,mode,category) {
  let questions=bank.questions;
  if (mode==='category') questions=questions.filter(q=>q.category===category);
  if (mode==='business') questions=questions.filter(q=>q.business);
  if (mode==='quick') {
    const categories=new Set();
    questions=questions.filter(q=>!categories.has(q.category)&&categories.add(q.category));
  }
  return [...new Set(questions.map(q=>q.id))];
}

export function scoreAssessment(bank,state) {
  if (state.bankVersion!==bank.version) throw Error('This assessment uses a different question bank version.');
  const byId=new Map(bank.questions.map(q=>[q.id,q])), category={};
  if (!state.ids.length || new Set(state.ids).size!==state.ids.length) throw Error('Start an assessment with unique questions.');
  const items=state.ids.map(id=>{
    const q=byId.get(id),selected=state.answers[id]??[];
    if (!q||!Array.isArray(selected)||selected.some(n=>!Number.isInteger(n)||n<0||n>=q.answers.length)||
        new Set(selected).size!==selected.length) throw Error('The assessment has invalid answers or question identifiers.');
    const correct=q.correct.length===selected.length&&q.correct.every(answer=>selected.includes(answer));
    const row=category[q.category]??={earned:0,total:0};
    row.total++;
    row.earned+=Number(correct);
    return {...q,selected,earned:correct};
  });
  const answered=items.filter(q=>q.selected.length).length;
  const earned=items.filter(q=>q.earned).length;
  const missed=items.filter(q=>!q.earned);
  return {earned,total:items.length,answered,complete:answered===items.length,category,items,
    recommendations:[...new Set(missed.map(q=>q.tool))]};
}

export function assessmentFiles(bank,state) {
  const result=scoreAssessment(bank,state);
  if (!state.completed||!result.complete) throw Error('Finish the assessment to export results.');
  return {'assessment.json':json({schemaVersion:1,state,...result}),
    'assessment.md':'# Stack Challenge\n\n'+result.earned+'/'+result.total+' correct.\n\n'+
      bullets(result.items.map(q=>q.question+' / '+(q.earned?'Correct':'Review')+' / '+q.explanation+' / '+q.tool))};
}

export function scoreReadiness(model,p) {
  if (model.version!==p.modelVersion) throw Error('This report uses a different scoring model version.');
  const rows=model.dimensions.map(d=>({...d,score:p.answers[d.id]??null,weight:p.weights[d.id]??d.weight}));
  const total=rows.reduce((sum,d)=>sum+4*d.weight,0);
  const points=rows.reduce((sum,d)=>sum+(d.score??0)*d.weight,0);
  const answered=rows.filter(d=>d.score!==null).length;
  const blockers=rows.filter(d=>d.critical&&(d.score??0)<model.blockerThreshold);
  const roadmap=rows.filter(d=>(d.score??0)<4).sort((a,b)=>
    Number(blockers.includes(b))-Number(blockers.includes(a))||
    ((4-(b.score??0))*b.weight)-((4-(a.score??0))*a.weight));
  return {percent:Math.round(100*points/total),answered,rows,blockers,roadmap};
}

export const readinessMethod='Each dimension scores 0–4. The percentage is weighted points divided by the maximum weighted points. Unanswered items contribute zero. Critical items below 2 or unanswered remain blockers at every aggregate score. The roadmap shows blockers first, then weighted gaps. The score is a self-assessment.';

export function readinessFiles(model,p) {
  const result=scoreReadiness(model,p);
  const action=d=>d.name+': '+d.action+' ('+d.tool+')';
  return {'readiness.json':json({schemaVersion:1,assumptions:p,method:readinessMethod,...result}),
    'readiness.md':'# '+p.name+'\n\n'+result.percent+'% / '+result.answered+' of '+result.rows.length+' answered.\n\n'+readinessMethod+
      '\n\n## Blockers\n\n'+(bullets(result.blockers.map(action))||'None identified.')+
      '\n\n## Dimension scores\n\n'+bullets(result.rows.map(r=>r.name+' / '+(r.score===null?'Unanswered':r.score+'/4')+' / weight '+r.weight))+
      '\n\n## Implementation sequence\n\n'+bullets(result.roadmap.map(action)),
    'CHECKLIST.md':'# Prioritized implementation checklist\n\n'+result.roadmap.map(d=>'- [ ] '+action(d)).join('\n')};
}
