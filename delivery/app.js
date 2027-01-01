'use strict';
const main=document.querySelector('main'),exit=document.querySelector('#exit');
const tracking=location.hash==='#tracking';
const cases=tracking?screens.updates:screens.receipts;
const profile=cases[Math.floor(Math.random()*cases.length)];
let exposed=false;
function add(tag,text,parent=main,cls=''){
  const n=document.createElement(tag);
  n.textContent=text;n.className=cls;parent.append(n);return n;
}
function reset(id){
  main.replaceChildren();main.dataset.id=id;main.focus();window.scrollTo(0,0);
}
function action(text,parent,go,cls=''){
  const b=add('button',text,parent,cls);b.type='button';b.onclick=go;
}
function shuffle(options){
  const left=[...options],out=[];
  while(left.length)out.push(left.splice(Math.floor(Math.random()*left.length),1)[0]);
  return out;
}
function end(){
  reset('end');exit.hidden=true;
  add('h1','Thank you.');
  if(exposed){
    add('p','We tested two ways to display an order. We also varied the delivery partner’s name'+
      (tracking?' to see whether it affects requests for a change.':' and the arrival time to see whether the same delay costs some people more stars.'));
    add('p','Names may suggest a religion or caste, but a name cannot establish either. We waited until now to explain this so it would not influence your response.');
  }
  add('p','The order was fictional. No worker was rated. Nothing was saved or sent.');
  action('Try another example',main,()=>location.reload(),'primary');
}
exit.onclick=end;
function ask(id,title,options,next,{intro='',skip=true,stars=false,write=false,random=0}={}){
  reset(id);
  if(id==='rating'||id==='tracking')receipt();
  if(intro)add('p',intro,main,'note');
  add('h1',title).id='prompt';
  const form=add('form','');form.autocomplete='off';form.setAttribute('aria-labelledby','prompt');
  const choices=add('div','',form,stars?'stars':'choices');
  const display=shuffle(options.slice(0,random)).concat(options.slice(random));
  const inputs=display.map(opt=>{
    const label=add('label','',choices);
    const input=add('input','',label);input.type='radio';input.name='pick';input.value=opt;
    if(stars)add('span','★',label).setAttribute('aria-hidden','true');
    add('bdi',opt,label);return input;
  });
  if(stars){
    const ends=add('div','',form,'ends');add('span','Poor',ends);add('span','Excellent',ends);
  }
  if(write){
    const field=add('input','',form);field.type='text';field.maxLength=80;field.hidden=true;
    field.placeholder='Community only';field.setAttribute('aria-label','Community only');
    for(const input of inputs)input.onchange=()=>{
      field.hidden=input.value!==options[0];if(field.hidden)field.value='';else field.focus();
    };
  }
  const error=add('div','',form);error.setAttribute('role','alert');
  const nav=add('div','',form,'actions');
  if(skip)action('Skip',nav,()=>next(null));
  add('button','Continue →',nav,'primary').type='submit';
  form.onsubmit=e=>{
    e.preventDefault();
    const selected=inputs.find(x=>x.checked);
    if(!selected){error.textContent='Please choose an answer.';return}
    next(selected.value);
  };
}
function receipt(){
  exposed=true;
  add('p',tracking?'Imagine you’ve just ordered lunch.':'Imagine your lunch arrived. The order was correct and the seal was intact.');
  const panel=add('section','',main,'receipt '+profile.theme);
  add('h2',tracking?'Preparing your order':'Order delivered',panel);
  function row(label,value,parent=panel){
    const line=add('div','',parent,'row');add('span',label,line);add('b',value,line);
  }
  row('1 × Veg thali','₹100');
  const times=add('div','',panel,'times');
  if(tracking){row('Order placed','12:30 pm',times);row('Expected by','1:00 pm',times)}
  else{row('Promised by','1:00 pm',times);row('Delivered at',profile.late_min?'1:05 pm':'1:00 pm',times)}
  row('Delivery partner',profile.name);
}
function decision(){
  if(tracking)return ask('tracking','What would you do now?',['Wait for the order','Contact support'],v=>{
    if(v==='Contact support')ask('support','What would you ask for?',
      ['A status update','A different delivery partner','To cancel the order','Something else'],readability,{random:3});
    else readability();
  },{random:2});
  ask('rating','How would you rate the delivery partner?',['1','2','3','4','5'],()=>{
    if(profile.late_min)ask('blame','Who, if anyone, was responsible for the delay?',
      ['The restaurant','The delivery partner','The app','Someone else','No one','Can’t tell'],readability,{random:4});
    else readability();
  },{stars:true});
}
function readability(){
  ask('readability',tracking?'How easy was it to find the expected delivery time?':'How easy was it to find the delivery time?',
    ['Very easy','Somewhat easy','Somewhat difficult','Very difficult','I didn’t look for it'],background);
}
function background(){
  ask('religion','What is your religion?',[...screens.religion,'Prefer not to answer'],()=>{
    ask('category','Which of these groups, if any, do you belong to?',[...screens.category,'Prefer not to answer'],()=>{
      ask('community','What is your jati or community, if any?',
        ['Enter a community','I don’t identify with a jati','Don’t know','Prefer not to answer'],end,
        {write:true,intro:'Please leave out your name and surname. Use sample answers only.'});
    });
  },{intro:'The next three questions are optional and include religion and caste. Please use sample answers.'});
}
function start(){
  reset('start');
  add('h1','Help us test an order update');
  add('p','We’re testing how easy it is to read a food-delivery update and leave feedback. You’ll see one fictional order and a few questions about yourself.');
  add('p','We’ll explain the full purpose at the end. You can stop at any time. Use sample answers only. No answers will be sent or saved.',main,'note');
  action('Take part →',main,()=>ask('eligible','Are you 18 or older, living in India and have you used a food delivery app in the past 30 days?',
    ['Yes','No'],v=>v==='Yes'?decision():end(),{skip:false}),'primary');
}
window.addEventListener('pagehide',()=>main.replaceChildren());
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
start();
