import {COST_FIELDS, PRIORITIES, SCENARIOS} from './developer-contracts.mjs';
import {bounded} from './roi-engine.mjs';
import {toCSV} from '../export-engine.mjs';
import {json} from './plugin-blueprint.mjs';

const limit=1e9;
export function comparison() {
  return {name:'Acquisition comparison',period:12,priorities:{},scenarios:Object.fromEntries(
    Object.keys(SCENARIOS).map(key=>[key,{...Object.fromEntries(Object.keys(COST_FIELDS).map(field=>[field,''])),ratings:{}}])
  )};
}

export function scenarioCost(input,period) {
  const values=Object.fromEntries(Object.keys(COST_FIELDS).map(k=>[k,bounded(input[k],limit)]));
  const {initial,development,rate,contractor,subscription,usage,maintenance,infrastructure,
    training,integration,delay,migration,recovered,life}=values;
  const investment=initial+development*rate+contractor+training+integration+migration;
  const monthly=subscription+usage+maintenance*rate+infrastructure;
  const active=Math.min(Math.max(0,period-delay),life||period);
  const cost=investment+active*monthly;
  const capacity=active*recovered*rate;
  const gain=recovered*rate-monthly;
  const payback=investment===0?0:gain>0&&investment/gain<=active?delay+investment/gain:null;
  return {investment,monthly,annual:monthly*12,active,cost,capacity,net:capacity-cost,payback};
}

export function compare(data) {
  const priorityTotal=Object.values(data.priorities).reduce((sum,v)=>sum+v,0);
  const rows=Object.entries(SCENARIOS).map(([key,name])=>{
    const input=data.scenarios[key], metrics=scenarioCost(input,data.period);
    const score=Object.keys(PRIORITIES).reduce((sum,k)=>sum+(data.priorities[k]??0)*(input.ratings[k]??0),0);
    const rated=Object.keys(PRIORITIES).every(k=>!data.priorities[k]||input.ratings[k]>0);
    return {key,name,...metrics,fit:priorityTotal&&rated?score/priorityTotal:null};
  });
  const minimum=Math.min(...rows.map(row=>row.cost));
  for(const row of rows) row.costDifference=row.cost-minimum;
  const crossings=[];
  for(const [i,a] of rows.entries()) for(const b of rows.slice(i+1)) {
    const aa=data.scenarios[a.key],bb=data.scenarios[b.key];
    const bounds=[...new Set([0,data.period,...[aa,bb].flatMap(s=>{
      const launch=bounded(s.delay,limit);
      return [launch,launch+(bounded(s.life,limit)||data.period)].filter(t=>t<data.period);
    })])].sort((x,y)=>x-y);
    const diff=t=>scenarioCost(aa,t).cost-scenarioCost(bb,t).cost;
    const epsilon=0.000001;
    const times=[], equalPeriods=[];
    for(let j=1;j<bounds.length;j++){
      const from=bounds[j-1],to=bounds[j],x=diff(from),y=diff(to);
      if(Math.abs(x)<epsilon&&Math.abs(y)<epsilon) equalPeriods.push([from,to]);
      else if(x*y<0) times.push(from+(to-from)*x/(x-y));
      else if(Math.abs(x)<epsilon&&from>0) times.push(from);
      else if(Math.abs(y)<epsilon) times.push(to);
    }
    crossings.push({pair:a.name+' / '+b.name,months:[...new Set(times)].filter(t=>!equalPeriods.some(([from,to])=>t>=from&&t<=to)),equalPeriods});
  }
  const complete=rows.every(row=>row.fit!==null);
  const highest=Math.max(...rows.map(row=>row.fit??0));
  const leaders=complete?rows.filter(row=>row.fit===highest).map(row=>row.name):[];
  return {rows,crossings,leaders};
}

export const costMethod='Initial investment includes implementation, development labor, contractors, training, integration and migration. Recurring costs and recovered capacity accrue after launch through the earlier of the horizon and useful life. A blank or zero useful life uses the horizon. Annual cost is the monthly run rate times 12. Payback uses positive monthly net capacity after launch and must occur within active months. Equal-cost points compare cumulative total costs, independent of capacity. Recovered operating time is valued at the internal rate and represents estimated capacity. Enter separate cost items once. Priority fit is the weighted average of your ratings (1–5), with weights 0–3.';

export function comparisonFiles(p) {
  const results=compare(p);
  const next=['Verify cost and useful-life assumptions with owners.',
    'Select a scenario after comparing recovered capacity and priority ratings.',
    'Define pilot inputs and acceptance criteria in Stack Playground.',
    'Confirm permissions and maintenance ownership before rollout.'];
  const rows=[['Scenario','Period (months)',...Object.values(COST_FIELDS),...Object.values(PRIORITIES),
    'Investment','Monthly cost','Annual run rate','Active months','TCO','Capacity value','Net value','Payback month','Difference from lowest cost','Fit'],
    ...results.rows.map(r=>[r.name,p.period,...Object.keys(COST_FIELDS).map(k=>p.scenarios[r.key][k]),
      ...Object.keys(PRIORITIES).map(k=>p.scenarios[r.key].ratings[k]??''),r.investment,r.monthly,r.annual,r.active,r.cost,r.capacity,r.net,r.payback,r.costDifference,r.fit]),
    ['Priority weights',...Array(1+Object.keys(COST_FIELDS).length).fill(''),...Object.keys(PRIORITIES).map(k=>p.priorities[k]??0)],
    ['Method',costMethod],['Scenario pair','Equal-cost months','Equal-cost periods'],
    ...results.crossings.map(r=>[r.pair,r.months.join(', '),r.equalPeriods.map(([a,b])=>a+'–'+b).join(', ')])];
  return {'comparison.json':json({schemaVersion:1,assumptions:p,method:costMethod,...results}),
    'comparison.csv':toCSV(rows),
    'CHECKLIST.md':'# Acquisition implementation checks\n\n'+next.map(item=>'- [ ] '+item).join('\n'),
    'comparison.md':'# '+p.name+'\n\n'+costMethod+'\n\n'+results.rows.map(r=>'## '+r.name+'\n\n'+
      ['Investment: '+r.investment,'Monthly cost: '+r.monthly,'Annual run rate: '+r.annual,'TCO: '+r.cost,'Capacity value: '+r.capacity,
        'Net value: '+r.net,'Payback month: '+(r.payback??'Outside horizon or unavailable'),'Fit: '+(r.fit??'Incomplete'),
        ...Object.entries(COST_FIELDS).map(([k,label])=>label+': '+(p.scenarios[r.key][k]||0)),
        ...Object.entries(PRIORITIES).map(([k,label])=>label+' rating / weight: '+(p.scenarios[r.key].ratings[k]??'Unrated')+' / '+(p.priorities[k]??0))].join('\n\n')).join('\n\n')+
      '\n\n## Equal-cost comparisons\n\n'+results.crossings.map(r=>r.pair+': '+[...r.months,...r.equalPeriods.map(([a,b])=>a+'–'+b)].join(', ')).join('\n\n')+
      '\n\nHighest priority fit: '+(results.leaders.join(', ')||'Rate weighted priorities across scenarios.')};
}
