export function handoff(report) {
 if (!report || report.kind !== 'capability-lab-report' || !['1.0.0','2.0.0'].includes(report.schemaVersion) || !['discover','business-case'].includes(report.section)) throw Error('Choose a Capability Lab discovery or business-case report.');
 const d=report.inputs?.discover;
 if (!d || !['efficiency','growth','experience','differentiation'].includes(d.objective) || !['low','moderate','high'].includes(d.risk) || !['yes','no','unknown'].includes(d.review)) throw Error('Invalid discovery inputs.');
 for(const [k,max] of [['name',100],['problem',500],['success',200]]) if(typeof d[k]!=='string'||!d[k].trim()||d[k].length>max) throw Error('Invalid '+k);
 for(const k of ['frequency','impact','clarity','data','owner']) if(!['0','1','2','3','4'].includes(d[k])) throw Error('Invalid rating: '+k);
 const selected=report.phase02?.opportunities?.find?.(o=>o.id===report.phase02?.selectedOpportunityId);
 const map={'meeting-to-action':'baseline-pilot','proprietary-resource-navigator':'knowledge-control','content-quality-workflow':'agency-quality','document-completeness':'professional-review','returns-analysis':'commerce-returns','application-preparation-assistant':'funding-preparation','release-documentation':'product-release','productization-assessment':'commercial-validation'};
 const id=selected?.templateId;
 return {name:d.name,problem:d.problem,success:d.success,risk:d.risk,review:d.review,goal:d.objective==='efficiency'?'standardize':'workflow',resource:'https://capabilitylab.vercel.app/playbooks/'+(Object.hasOwn(map,id)?'#'+map[id]:'' )};
}
