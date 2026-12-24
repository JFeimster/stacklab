import {el} from '../core.mjs';

export function button(label,action,primary=false) {
  const b=el('button',label,'btn '+(primary?'primary':'secondary'));
  b.type='button';
  b.addEventListener('click',action);
  return b;
}

export function choice(parent,label,options,value,change) {
  const wrap=el('label',undefined,'field'), control=el('select');
  for(const [key,text] of Object.entries(options)){
    const option=el('option',text);
    option.value=key;
    control.append(option);
  }
  control.value=value;
  control.addEventListener('change',()=>change(control.value));
  wrap.append(el('span',label),control);
  parent.append(wrap);
  return control;
}

export function field(parent,label,value,change,{type='text',rows=0,min=0,max=1e9,step='any'}={}) {
  const wrap=el('label',undefined,'field'), input=el(rows?'textarea':'input');
  if(rows)input.rows=rows;
  else input.type=type;
  if(type==='number')Object.assign(input,{min,max,step});
  if(type==='checkbox')input.checked=value;
  else input.value=value??'';
  input.addEventListener('input',()=>{
    if(type==='number'&&input.validity.badInput){change(null);return}
    if(type==='number'&&input.value!==''){
      change(input.validity.valid?Number(input.value):null);return;
    }
    change(type==='checkbox'?input.checked:input.value);
  });
  wrap.append(el('span',label),input);
  if(type==='checkbox')wrap.classList.add('dev-check');
  parent.append(wrap);
  return input;
}

export function boundFields(parent,labels,model,changed,compact=[]) {
  for(const [key,label] of Object.entries(labels)) field(parent,label,model[key],value=>{
    model[key]=value;
    changed();
  },{rows:compact.includes(key)?0:2});
}

export function panel(parent,title) {
  const box=el('section',undefined,'panel panel-body dev-section');
  box.append(el('h3',title));
  parent.append(box);
  return box;
}

export function actions(parent,...controls) {
  const block=el('div',undefined,'actions dev-actions');
  block.append(...controls);
  parent.append(block);
  return block;
}

export function list(parent,items,ordered=false) {
  const content=el(ordered?'ol':'ul');
  for(const item of items)content.append(el('li',item));
  if(items.length)parent.append(content);
  return content;
}

export function link(text,href,style) {
  const a=el('a',text,style);
  a.href=href;
  return a;
}
