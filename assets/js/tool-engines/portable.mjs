import {recommend} from './stack-advisor.mjs';
import {calculateROI} from './roi-engine.mjs';
import {scenarioCost} from './build-or-buy.mjs';
import {permissionControls,assess} from './workflow-studio.mjs';
import {validateInput} from './mcp-workshop.mjs';
export function createInterfaces(registry,rules,components){
 const handlers={recommend:v=>recommend(v,rules,components),calculate_roi:v=>calculateROI(v,v.workflows),scenario_cost:v=>scenarioCost(v.costs,v.period),permission_controls:v=>permissionControls(v),assess_workflow:v=>({issues:assess(v)})};
 return {list:()=>registry.interfaces.map(x=>({name:x.id,description:x.description,inputSchema:x.input,outputSchema:x.output,annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}})),invoke(name,input){const spec=registry.interfaces.find(x=>x.id===name);if(!spec||!Object.hasOwn(handlers,name))throw Error('Unknown interface');const issues=validateInput(spec.input,input);if(issues.length)throw Error(issues.join(' '));return handlers[name](input)}};
}
