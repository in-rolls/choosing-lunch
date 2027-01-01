'use strict';
const card=document.querySelector('#card'), statusBar=document.querySelector('#status');
const exit=document.querySelector('#exit'), started=Date.now();
const deck=study.decks[Math.floor(Math.random()*study.decks.length)];
const qs=study.questions;
const steps=['start',...Object.keys(qs).flatMap(k=>{
  if(k==='B1')return ['intro','B1','B2','B3','B4','B5','B6'];
  if(k==='C7')return deck.identity_order;
  return k==='C8'?[]:[k];
})];
const answers=new Map();
const value=k=>answers.get(k)?.codes[0];
function shown(k){
  if(k==='C4')return value('C3')===1;
  if(k==='C6')return [1,3].includes(value('C5'));
  return true;
}
function el(tag,text='',parent=card,cls=''){
  const x=document.createElement(tag);
  x.textContent=text;x.className=cls;parent.append(x);return x;
}
function button(text,parent,action,cls=''){
  const b=el('button',text,parent,cls);b.type='button';b.onclick=action;return b;
}
function reset(){
  card.replaceChildren();statusBar.replaceChildren();delete card.dataset.id;
  card.focus();window.scrollTo(0,0);
}
function finish(done=false){
  reset();answers.clear();exit.hidden=true;
  el('h1',done?'Thank you for trying the survey.':'Thanks for your time.');
  if(done){
    el('p','We wanted to know whether changing a restaurant’s name affects where people would eat. We also varied prices, walking times, customer ratings, kitchen practices and hygiene ratings. A name alone cannot tell us who owns a restaurant or cooks there.');
    el('p','Time taken, including breaks: '+Math.round((Date.now()-started)/1000)+' seconds.');
  }
  el('p','Your answers have been cleared. Nothing was submitted.');
  button('Start again',card,()=>location.reload(),'primary');
}
exit.onclick=()=>finish();
window.addEventListener('pagehide',()=>{answers.clear();reset()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
function meal(parent,profile){
  const photo=el('span','',parent,'meal view'+profile.photo+' tile'+study.dishes.indexOf(profile.dish));
  photo.setAttribute('role','img');
  photo.setAttribute('aria-label',profile.dish);
}
function kitchen(parent,profile){
  const [menu,utensils]=profile.kitchen.split(' · ');
  const line=el('div','',parent,'practice');
  el('b',menu,line);
  if(utensils)el('span',utensils,line);
}
function render(index){
  if(index===steps.length)return finish(true);
  reset();
  const id=steps[index],pair=/^B[1-6]$/.test(id), round=Number(id.slice(1));
  card.dataset.id=id;
  const section=id==='intro'?'B':id[0];
  el('span',study.sections[section]||'Questionnaire preview',statusBar);
  if(pair)el('span','Choice '+round+' of 6',statusBar);
  if(id==='intro'){
    el('h1','Imagine you’re buying lunch for yourself.');
    el('p','You’ll see six pairs of restaurants. The dish changes each time. Both places offer the same portion. Stars show customer ratings out of five.');
    el('p','The food hygiene score comes from an inspection. Five is best. Places marked “Veg & non-veg” also cook meat.');
    el('p','Choose where you’d eat with your own money. You can always choose Neither.');
    const nav=el('div','',card,'nav');
    button('← Back',nav,()=>render(index-1));
    button('See the first pair →',nav,()=>render(index+1),'primary');return;
  }
  if(id==='start'){
    el('h1','Help us test restaurant ads',card,'intro');
    el('p','Imagine picking a place nearby for lunch. The ads are fictional and you won’t place an order. Later we’ll ask about food habits and personal background.');
    el('p','Use sample answers. Nothing is saved or submitted. You can skip questions or stop at any time.',card,'scene');
  }
  const q=id==='start'?{kind:'one',prompt:'Would you like to take part?',options:['Yes','No']}:qs[pair?'B1':id];
  if(id==='B7'||id==='B8'){
    const p=deck.cards[deck.rating_row-1];
    el('span','One more look · '+(id==='B7'?'1':'2')+' of 2',statusBar);
    const info=el('div','',card,'scene');
    meal(info,p);
    el('strong',p.name+' · ₹'+p.price+' · Hygiene '+p.hygiene+'/5',info);
    el('div',p.dish+' · '+p.walk+' min walk · '+p.stars+' ★',info);
    kitchen(info,p);
  }
  el(id==='start'?'h2':'h1',q.prompt).id='prompt';
  if(pair)el('p',deck.cards[2*round-2].dish+' for one · Same portion at both places',card,'note');
  if(id==='C1')el('p','Some questions ask about caste and religion. You can skip any of them.',card,'note');
  if(id==='A2')el('p','Count meals you ate there. Leave out takeaway and delivery.',card,'note');
  const many=q.kind==='many', prior=answers.get(id);
  if(many)el('p','Select all that apply.',card,'note');
  const form=el('form');form.autocomplete='off';form.setAttribute('aria-labelledby','prompt');
  const grid=pair?el('div','',form,'comparison'):null;
  const list=el('div','',form,'list'),controls=[];
  let field,other;
  function choice(code,label,parent,profile){
    const box=el('label','',parent,profile?'place':'choice');
    if(profile)meal(box,profile);
    const top=profile?el('div','',box,'pick'):box;
    const c=el('input','',top);c.type=many?'checkbox':'radio';c.name='choice';c.value=code;
    c.checked=prior?.codes.includes(code)||false;controls.push(c);
    el('span',profile?'Pick '+label.slice(-1):label,top);
    if(profile){
      const info=el('div','',box,'info');
      el('strong',profile.name,info);
      const stars=el('span',profile.stars+' ★',info,'stars');
      stars.setAttribute('aria-label','Customer rating '+profile.stars+' out of 5');
      el('span',profile.walk+' min walk',info,'walk');
      el('span',profile.dish,info,'dish');
      el('b','₹'+profile.price,info,'price');
      const score=el('span','Food hygiene ',info,'score');
      el('b',profile.hygiene+'/5 · '+study.hygiene[profile.hygiene],score);
      kitchen(box,profile);
    }
    c.onchange=()=>{
      if(field)field.value='';
      if(many && c.checked)for(const x of controls){
        if(x!==c && (exclusive(code)||exclusive(+x.value)))x.checked=false;
      }
      if(other){
        other.hidden=!controls.some(x=>x.checked && q.options[x.value-1]==='Other');
        if(other.hidden)other.value='';
      }
    };
  }
  const exclusive=n=>n<0||(id==='C1'&&n===9);
  if(['state','text','integer'].includes(q.kind)){
    field=el(q.kind==='state'?'select':'input','',list);
    field.setAttribute('aria-labelledby','prompt');
    if(q.kind==='state'){
      field.add(new Option('Choose a state or territory',''));
      for(const option of q.options)field.add(new Option(option,option));
    }else if(q.kind==='integer'){
      field.type='number';field.min=18;field.max=120;field.inputMode='numeric';
    }else{field.type='text';field.maxLength=240;field.placeholder='Optional';}
    field.value=prior?.text||'';
    field.oninput=()=>controls.forEach(x=>x.checked=false);
  }else{
    for(const code of deck.menus[id]||q.options.map((_,i)=>i+1)){
      const profile=pair&&code<3?deck.cards[2*(round-1)+code-1]:null;
      choice(code,q.options[code-1],profile?grid:list,profile);
    }
    if(q.options.includes('Other')){
      other=el('input','',list);other.type='text';other.maxLength=160;
      other.placeholder='Other (optional)';other.setAttribute('aria-label',other.placeholder);
      other.value=prior?.text||'';other.hidden=!prior?.codes.includes(q.options.indexOf('Other')+1);
    }
  }
  if(index>1)choice(-99,'Prefer not to answer',el('div','',form,'aux'));
  const error=el('div','',form,'error');error.role='alert';
  const nav=el('div','',form,'nav');
  if(index)button('← Back',nav,()=>{
    let i=index-1;while(!shown(steps[i]))i--;render(i);
  });
  function move(skip){
    const codes=skip?[-97]:controls.filter(x=>x.checked).map(x=>Number(x.value));
    const text=skip?'':(field?.value||other?.value||'').trim();
    if(!codes.length&&!text&&q.kind!=='text'){error.textContent='Choose an answer to continue.';return}
    answers.set(id,{codes,text});
    if(index<2 && codes[0]!==1)return finish();
    if(id==='A3' && ![value('A2'),value('A3')].some(n=>n>1))return finish();
    for(const key of ['C4','C6'])if(!shown(key))answers.delete(key);
    let i=index+1;while(!shown(steps[i]))i++;render(i);
  }
  if(index>1)button('Skip',nav,()=>move(true));
  el('button',id==='E2'?'Finish':'Continue →',nav,'primary').type='submit';
  form.onsubmit=e=>{e.preventDefault();move(false)};
}
render(location.hash==='#ads'?steps.indexOf('B1'):0);
