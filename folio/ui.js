'use strict';
const topics=[
 ['ethics','Ethical and Professional Standards','10–15',10],['quant','Quantitative Methods','11–14',1],['econ','Economics','6–9',2],['fsa','Financial Statement Analysis','11–14',4],['corp','Corporate Finance','6–9',3],['equity','Equities','11–14',5],['fixed','Fixed Income','11–14',6],['deriv','Derivatives and Risk Management','6–9',7],['alt','Alternative Investments','6–9',8],['portfolio','Portfolio Construction','8–12',9]
];
const starter=window.folioStarter.map((r,i)=>({id:'s'+i,topic:r[0],title:r[1],objective:r[2],lesson:r[3],worked:r[4],question:r[5],choices:r[6],correct:r[7],explanation:r[8]}));
const topic=id=>topics.find(t=>t[0]===id);
const main=document.querySelector('main'), status=document.querySelector('#status');
const key='folio.lms.2027.v1';
const defaults=()=>({completed:{},attempts:[],problems:[]});
let state=defaults(), quiz, timer, coffee=null, flashTimer;
function esc(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function msg(x){clearTimeout(flashTimer);status.textContent=x;flashTimer=setTimeout(()=>status.textContent='',4500);}
function uuid(){
 if(crypto.randomUUID)return crypto.randomUUID();
 const b=crypto.getRandomValues(new Uint8Array(16));
 b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
 const h=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
 return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join('-');
}
function cleanProblem(o,withId=true){
 const txt=(s,max)=>typeof s==='string'&&s.trim()&&s.trim().length<=max?s.trim():null;
 if(!o||!topic(o.topic)||!Array.isArray(o.choices)||o.choices.length!==3||!Number.isInteger(o.correct)||o.correct<0||o.correct>2)return null;
 const q=txt(o.question,900), e=txt(o.explanation,1100), c=o.choices.map(x=>txt(x,240)), t=txt(o.title,120);
 if(!q||!e||!t||c.some(x=>!x)||new Set(c.map(x=>x.toLowerCase())).size!==3)return null;
 const id=withId&&typeof o.id==='string'&&/^u-[a-f0-9-]{36}$/.test(o.id)?o.id:'u-'+uuid();
 return {id,topic:o.topic,title:t,question:q,choices:c,correct:o.correct,explanation:e};
}
try{
 const raw=JSON.parse(localStorage.getItem(key)||'null');
 if(raw){
  const valid=starter.filter(x=>raw.completed?.[x.id]===true).map(x=>[x.id,true]);
  state.completed=Object.fromEntries(valid);
  state.problems=(Array.isArray(raw.problems)?raw.problems:[]).slice(0,150).map(x=>cleanProblem(x)).filter(Boolean);
  state.attempts=(Array.isArray(raw.attempts)?raw.attempts:[]).filter(x=>x&&typeof x.id==='string'&&typeof x.ok==='boolean').slice(-500);
 }
}catch{msg('Saved progress could not be loaded. You can still use Folio.');}
function save(){try{localStorage.setItem(key,JSON.stringify(state));return true}catch{msg('Browser storage is unavailable or full. Changes are kept for this tab only.');return false;}}
function packProblem(q){
 const bytes=new TextEncoder().encode(JSON.stringify({version:1,problem:q}));
 return btoa(Array.from(bytes,x=>String.fromCharCode(x)).join('')).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
}
function unpackProblem(code){
 if(typeof code!=='string'||!/^[\w-]{20,14000}$/.test(code))return null;
 try{
  const bytes=Uint8Array.from(atob(code.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  return data?.version===1?cleanProblem(data.problem,false):null;
 }catch{return null;}
}
function shareView(code){
 const q=unpackProblem(code);
 if(!q)return head('SHARED PROBLEM','Problem unavailable','This link is incomplete or was not created by Folio.')+link('studio','Back to Problem Studio');
 return head('SHARED PRACTICE QUESTION',esc(q.title),'This question was contributed by another learner. Folio has not reviewed the answer.')+
 '<article class="card sheet"><p class="tag">'+esc(topic(q.topic)[1])+'</p><form data-form="shared">'+mc(q)+'<button class="primary">Check answer</button></form><div id="result" aria-live="polite"></div><div class="rule">'+button('save-shared','Save a copy to my bank')+' '+link('studio','Open my bank')+'</div></article>';
}
function download(name,data){const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})); const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function latest(){const m=new Map();state.attempts.forEach(a=>m.set(a.id,a.ok));return m;}
function bank(){return starter.concat(state.problems);}
function misses(){const m=latest();return bank().filter(x=>m.get(x.id)===false);}
const link=(href,label,cls='button')=>'<a class="'+cls+'" href="#'+href+'">'+label+'</a>';
const button=(action,label,cls='',value='')=>'<button type="button" class="'+cls+'" data-action="'+action+'" data-value="'+esc(value)+'">'+label+'</button>';
const head=(tag,title,copy)=>'<section class="head"><p class="eyebrow">'+tag+'</p><h1>'+title+'</h1><p class="muted">'+copy+'</p></section>';
const td=(id)=>starter.filter(x=>x.topic===id);
const countDone=()=>Object.keys(state.completed).length;
const route=()=>location.hash.replace(/^#/,'').split('/');
function home(){
 const next=starter.find(x=>!state.completed[x.id]);
 const acc=state.attempts.length?Math.round(100*state.attempts.filter(x=>x.ok).length/state.attempts.length)+'%':'—';
 return '<section class="hero"><div><p class="eyebrow">LEVEL I · 2027 TOPIC ROADMAP</p><h1>Learn it.<br>Then solve it.</h1><p>Work through short finance lessons, test your understanding, and turn mistakes into your next study session.</p><div class="bar">'+(next?link('lesson/'+next.id,'Continue learning','button primary'):link('learn','Open roadmap','button primary'))+link('practice','Start practice')+'</div></div><div class="metric"><p class="eyebrow">Your progress</p><strong>'+countDone()+' / '+starter.length+'</strong><progress aria-label="Learning progress" value="'+countDone()+'" max="'+Math.max(1,starter.length)+'"></progress><p>Starter lessons complete</p><p><b>'+acc+'</b> practice accuracy · <b>'+misses().length+'</b> to review</p></div></section>'+
 '<section><h2>Pick up where you are</h2><div class="grid"><article class="card"><span class="tag">01 · Learn</span><h3>See the whole roadmap</h3><p>Ten topic areas, exam weight ranges and your progress.</p>'+link('learn','Open roadmap')+'</article><article class="card"><span class="tag">02 · Apply</span><h3>Find the weak spots</h3><p>Start with a diagnostic, focus on a topic, or retry missed questions.</p>'+link('practice','Pick a practice mode')+'</article><article class="card"><span class="tag">03 · Create</span><h3>Write a better problem</h3><p>Create, test and export your own original questions.</p>'+link('studio','Open studio')+'</article></div></section>';
}
function roadmap(t){
 if(t){
  const items=td(t[0]);return head('LEVEL I · '+t[2]+'% EXAM WEIGHT',esc(t[1]),'Read the short lesson, work through the example, then answer without looking back.')+
   '<div class="bar">'+link('learn','← All topics')+link('practice/'+t[0],'Practice this topic')+link('library/'+t[3],'2026 book reference')+'</div><section class="card sheet">'+items.map(x=>'<div class="task"><a href="#lesson/'+x.id+'">'+esc(x.title)+'</a><span>'+(state.completed[x.id]?'Complete':'Not done')+'</span></div>').join('')+'</section>';
 }
 return head('ROADMAP · 2027','What to study next','The ten official 2027 topic areas are mapped here. The original lessons are a starter track, not full 2027 syllabus coverage.')+
  '<div class="grid">'+topics.map((t,i)=>{const n=td(t[0]),d=n.filter(x=>state.completed[x.id]).length;return '<article class="card"><span class="tag">'+String(i+1).padStart(2,'0')+' · '+t[2]+'%</span><h3>'+esc(t[1])+'</h3><p>'+d+' of '+n.length+' lessons complete</p><progress aria-label="'+esc(t[1])+' progress" value="'+d+'" max="'+Math.max(1,n.length)+'"></progress>'+link('learn/'+t[0],'Open topic')+'</article>';}).join('')+'</div>';
}
function mc(q,id=''){
 return '<fieldset class="question"><legend><strong>'+esc(q.question)+'</strong></legend>'+q.choices.map((x,j)=>'<label class="option"><input type="radio" required name="answer'+id+'" value="'+j+'"> '+esc(x)+'</label>').join('')+'</fieldset>';
}
function lesson(q){
 const following=td(q.topic)[td(q.topic).indexOf(q)+1];
 return head(esc(topic(q.topic)[1]),esc(q.title),esc(q.objective))+
 '<div class="split"><article class="card"><h2>Learn</h2><p>'+esc(q.lesson)+'</p><h2 class="rule">Worked example</h2><p class="case">'+esc(q.worked)+'</p><h2 class="rule">Check yourself</h2><form data-form="lesson" data-id="'+q.id+'">'+mc(q)+'<button class="primary">Check answer</button></form><div id="result" aria-live="polite"></div></article>'+
 '<aside class="card"><span class="tag">'+(state.completed[q.id]?'Complete':'In progress')+'</span><h2>Next step</h2><p>Mark complete after you can explain the answer in your own words.</p>'+button('complete',state.completed[q.id]?'Mark incomplete':'Mark complete','',q.id)+'<div class="bar">'+(following?link('lesson/'+following.id,'Next lesson →'):link('learn/'+q.topic,'Back to topic'))+'</div></aside></div>';
}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function randomQuestion(t){
 const pick=(min,max)=>min+Math.floor(Math.random()*(max-min+1));
 const types={
 quant:()=>{let p=pick(4,16)*100,r=pick(4,12);return ['Compound growth','Invest ₹'+p+' for two years at '+r+'% compounded annually. What is the future value?',p*(1+r/100)**2,p*(1+2*r/100),p*(1+r/100),'Compound the annual growth factor twice.'];},
 fixed:()=>{let f=pick(6,20)*100,y=pick(3,14);return ['Zero-coupon pricing','A zero-coupon bond pays ₹'+f+' in two years. Annual effective yield is '+y+'%. What is its price?',f/(1+y/100)**2,f/(1+y/100),f*(1+y/100)**2,'Discount the maturity cash flow for both years.'];},
 equity:()=>{let d=pick(2,12),g=pick(2,4),r=g+pick(4,12);return ['Dividend model','A firm just paid ₹'+d+' in dividends. Perpetual growth is '+g+'%; required return is '+r+'%. Find the value.',d*(1+g/100)/((r-g)/100),d/((r-g)/100),d*(1+g/100)/(r/100),'Use the next dividend, not the dividend just paid, and subtract growth from the discount rate.'];},
 fsa:()=>{let c=pick(12,24)*10,l=pick(6,10)*10,s=pick(1,4)*10;return ['Current ratio','Current assets are ₹'+c+' and current liabilities are ₹'+l+'. A ₹'+s+' payable is paid in cash. Find the new current ratio.',(c-s)/(l-s),c/l,(c-s)/l,'Cash and the payable both fall. Divide the updated balances.'];}
 };
 if(!types[t])return null;
 const [title,question,right,b,c,why]=types[t]();
 const fmt=x=>x.toFixed(2);
 const choices=shuffle([...new Set([right,b,c].map(fmt))]);
 if(choices.length!==3)return randomQuestion(t);
 return {id:'g-'+t+'-'+uuid(),topic:t,title,question,choices,correct:choices.indexOf(fmt(right)),explanation:why+' The answer is '+fmt(right)+'.'};
}
function start(mode,t){
 clearInterval(timer);
 const choices=bank().filter(x=>!t||x.topic===t);let list=[];
 if(mode==='diagnostic')list=topics.map(x=>shuffle(td(x[0]))[0]).filter(Boolean);
 if(mode==='topic')list=shuffle(choices).slice(0,10);
 if(mode==='timed')list=shuffle(choices).slice(0,20);
 if(mode==='review')list=misses();
 if(mode==='generated'){const q=randomQuestion(t);if(q)list=[q];}
 if(mode==='authored')list=state.problems.filter(x=>x.id===t);
 if(!list.length){msg('No questions are available for that selection yet.');return;}
 quiz={list,i:0,answers:[],mode,end:mode==='timed'?Date.now()+list.length*90_000:0,result:false};
 if(route()[0]!=='practice')history.replaceState(null,'','#practice');
 render();
}
function practice(t){
 if(quiz){
  if(quiz.result){
   const good=quiz.answers.filter(a=>a.ok).length;
   return head('SESSION COMPLETE',good+' / '+quiz.list.length+' correct',quiz.expired?'Time expired. Unanswered questions count as incorrect.':'Review the reasoning before you repeat this session.')+
   '<div class="bar">'+button('quit','Back to practice','primary')+button('start','Review misses','','review')+'</div><section class="sheet">'+quiz.list.map((q,i)=>{
    const a=quiz.answers.find(x=>x.i===i);
    return '<details class="card"><summary>'+(a?.ok?'Correct: ':a?'Incorrect: ':'Unanswered: ')+esc(q.title)+'</summary><p>'+esc(q.question)+'</p><p>Your answer: '+esc(a?q.choices[a.pick]:'No answer')+'</p><p><strong>Correct:</strong> '+esc(q.choices[q.correct])+'</p><p>'+esc(q.explanation)+'</p></details>';
   }).join('')+'</section>';
  }
  const q=quiz.list[quiz.i], a=quiz.answers.find(x=>x.i===quiz.i);
  return head('PRACTICE · '+(quiz.i+1)+' OF '+quiz.list.length,esc(q.title),esc(topic(q.topic)[1]))+
  '<article class="card sheet">'+(quiz.end?'<p class="eyebrow">TIME LEFT <span id="clock" class="number">—</span></p>':'')+
  (a?'<p>'+esc(q.question)+'</p><div class="feedback '+(a.ok?'':'warning')+'"><strong>'+(a.ok?'Correct.':'Not quite.')+'</strong> '+esc(q.choices[q.correct])+'<p>'+esc(q.explanation)+'</p></div>'+button('advance',quiz.i===quiz.list.length-1?'See results':'Next question','primary'):'<form data-form="answer">'+mc(q)+'<button class="primary">'+(quiz.end?'Save answer':'Check answer')+'</button></form>')+'</article>';
 }
 return head('PRACTICE LAB','Practice with a purpose','The diagnostic samples each topic. The timed drill is practice, not an official-length mock.')+
  '<div class="grid"><article class="card"><span class="tag">Placement</span><h3>Level I diagnostic</h3><p>One original question per topic with immediate feedback.</p>'+button('start','Start diagnostic','primary','diagnostic')+'</article>'+
  '<article class="card"><span class="tag">Pace</span><h3>Timed drill</h3><p>Up to 20 questions. 90 seconds per question on average; answers shown at the end.</p>'+button('start','Start timed drill','','timed')+'</article>'+
  '<article class="card"><span class="tag">Revision</span><h3>Retry missed questions</h3><p>'+misses().length+' to review from your latest answers.</p>'+button('start','Open review queue','','review')+'</article></div>'+
  '<div class="split rule"><article class="card"><h2>Pick a topic</h2><form data-form="topic"><label>Topic<select name="topic">'+topics.map(x=>'<option value="'+x[0]+'"'+(x[0]===t?' selected':'')+'>'+esc(x[1])+'</option>').join('')+'</select></label><button>Start topic practice</button></form></article>'+
  '<article class="card"><h2>New numbers</h2><form data-form="generated"><label>Problem template<select name="topic"><option value="quant">Compound growth</option><option value="fixed">Bond pricing</option><option value="equity">Dividend model</option><option value="fsa">Current ratio</option></select></label><button>Generate a problem</button></form></article></div>';
}
function studio(id){
 const q=state.problems.find(x=>x.id===id);
 return head('PROBLEM STUDIO',q?'Edit your problem':'Create a practice problem','Write your own scenario, three distinct answers and an explanation. Your bank stays in this browser unless you export it.')+
 '<div class="split"><form class="card" data-form="author" data-id="'+esc(q?.id||'')+'"><label>Title<input name="title" required maxlength="120" value="'+esc(q?.title)+'"></label><label>Topic<select name="topic">'+topics.map(x=>'<option value="'+x[0]+'"'+(q?.topic===x[0]?' selected':'')+'>'+esc(x[1])+'</option>').join('')+'</select></label><label>Question<textarea name="question" required maxlength="900">'+esc(q?.question)+'</textarea></label>'+
 ['A','B','C'].map((x,j)=>'<label>Choice '+x+'<input name="c'+j+'" required maxlength="240" value="'+esc(q?.choices[j])+'"></label>').join('')+
 '<label>Correct choice<select name="correct">'+['A','B','C'].map((x,j)=>'<option value="'+j+'"'+(q?.correct===j?' selected':'')+'>'+x+'</option>').join('')+'</select></label><label>Explanation<textarea name="explanation" required maxlength="1100">'+esc(q?.explanation)+'</textarea></label><button class="primary">'+(q?'Save edits':'Save problem')+'</button>'+(q?' '+link('studio','Cancel edit'):'')+'</form>'+
 '<aside class="card"><h2>Your bank</h2><p>'+state.problems.length+' / 150 problems stored.</p><div class="bar">'+button('export','Export questions')+'</div><label for="importfile">Import a Folio question bank</label><input type="file" id="importfile" accept="application/json,.json"><p class="small">Only share questions you wrote or have permission to share. A share link contains the question and solution; it does not publish to a feed.</p>'+
 state.problems.map(x=>'<div class="entry rule"><strong>'+esc(x.title)+'</strong><div class="bar">'+button('start','Practice','','authored/'+x.id)+link('studio/'+x.id,'Edit')+button('share-problem','Share link','',x.id)+button('remove','Delete','',x.id)+'</div></div>').join('')+'</aside></div>';
}
function library(v){
 const source='https://www.cfainstitute.org/sites/default/files/2027levelitopicoutline_online.pdf';
 const vols=window.folioVolumes, rows=window.folioBookIndex;
 const volume=vols.find(x=>x[0]===v);
 return head('SOURCE BOOK · 2026 EDITION',volume?esc(volume[1]):'Your book, indexed','The 2026 reading guide is separate from the updated 2027 teaching roadmap. No publisher PDF, excerpts or question-bank items are hosted.')+
 '<div class="bar">'+(volume?link('library','← All volumes'):'')+'<a class="button" href="'+source+'">Official 2027 outline ↗</a></div>'+
 (volume?'<div class="split"><section class="card"><h2>Vol. '+v+' · Reading map</h2><p>Page numbers are the printed pages from the existing 2026 guide. PDF viewer page numbers can differ.</p>'+rows.filter(x=>x[0]===v).map(x=>'<div class="task"><strong>'+esc(x[3])+'</strong><span>p. '+esc(x[2])+'</span></div>').join('')+'</section><aside class="card"><h2>Open your own copy</h2><p>Choose a PDF already on your device. It opens locally, isn’t uploaded, and isn’t added to the site.</p><form data-form="pdf"><label for="localpdf">Your PDF</label><input type="file" id="localpdf" accept="application/pdf,.pdf" required><button>Open PDF in new tab ↗</button></form></aside></div>':
 '<div class="card entry"><label for="booksearch">Search all '+rows.length+' module titles</label><input type="search" id="booksearch" placeholder="Try bond valuation"><div id="bookmatches" aria-live="polite"></div></div><div class="grid">'+vols.map(x=>'<article class="card"><span class="tag">Vol. '+x[0]+'</span><h3>'+esc(x[1])+'</h3><p>'+rows.filter(r=>r[0]===x[0]).length+' module references</p>'+link('library/'+x[0],'View reading map')+'</article>').join('')+'</div>');
}
function support(){return head('KEEP FOLIO FREE','Support the project','Lessons and practice are available without payment. Tips are entirely optional.')+
 (coffee?'<a class="button primary" href="'+esc(coffee)+'" target="_blank" rel="noopener noreferrer">Buy me a coffee ↗</a>':'<p class="card sheet">The owner hasn’t configured a support link in this local copy. No payment is collected here.</p>');}
function render(focus=false){
 const [view, id]=route(); clearInterval(timer);
 document.querySelectorAll('nav a').forEach(a=>{if(a.hash==='#'+view||(view==='lesson'&&a.hash==='#learn'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 const q=starter.find(x=>x.id===id);
 main.innerHTML=view==='learn'?roadmap(topic(id)):view==='lesson'&&q?lesson(q):view==='practice'?practice(id):view==='studio'?studio(id):view==='library'?library(Number(id)):view==='support'?support():view==='share'?shareView(id):home();
 if(focus)main.focus({preventScroll:true});
 if(view==='practice'&&quiz?.end&&!quiz.result) {
  const tick=()=>{if(!quiz||quiz.result)return;const n=Math.max(0,Math.ceil((quiz.end-Date.now())/1000)), el=document.querySelector('#clock');if(el)el.textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0');if(!n){quiz.expired=true;finish();}};
  timer=setInterval(tick,250);tick();
 }
}
function attempt(q,ok){
 if(q.id.startsWith('g-'))return;
 state.attempts.push({id:q.id,ok,when:Date.now()});state.attempts=state.attempts.slice(-500);save();
}
function finish(){quiz.result=true;clearInterval(timer);render(true);}
function advance(){if(++quiz.i>=quiz.list.length)finish();else render(true);}
main.addEventListener('click',e=>{
 const b=e.target.closest('button[data-action]');if(!b)return;
 const val=b.dataset.value;
 switch(b.dataset.action){
  case 'complete':if(state.completed[val])delete state.completed[val];else state.completed[val]=true;save();render();main.querySelector('[data-action="complete"]').focus();break;
  case 'start':start(...val.split('/'));break;
  case 'quit':quiz=null;render(true);break;
  case 'advance':advance();break;
  case 'remove':if(confirm('Delete this problem from your local bank?')){state.problems=state.problems.filter(x=>x.id!==val);state.attempts=state.attempts.filter(a=>a.id!==val);save();if(route()[1]===val)location.hash='studio';else render(true);}break;
  case 'share-problem':{
   const q=state.problems.find(x=>x.id===val);if(!q)return;
   const shared=new URL(location.href);shared.hash='share/'+packProblem(q);
   const old=document.querySelector('#share-copy');if(old)old.remove();
   const label=document.createElement('label');label.id='share-copy';label.textContent='Copy this link only if you have permission to share the question.';
   const input=document.createElement('input');input.type='url';input.readOnly=true;input.value=shared.href;label.append(input);b.closest('.entry').append(label);input.focus();input.select();
   break;
  }
  case 'save-shared':{
   const q=unpackProblem(route()[1]);if(!q)return;
   if(state.problems.length>=150){msg('Bank is full. Export and delete before adding more.');return;}
   if(state.problems.some(x=>x.question===q.question&&x.choices.join('|')===q.choices.join('|')&&x.correct===q.correct)){msg('That problem is already in your bank.');return;}
   state.problems.push(q);if(save())msg('Problem saved in your browser.');
   break;
  }
  case 'export':download('folio-question-bank.json',{version:1,problems:state.problems});break;
 }
});
main.addEventListener('submit',e=>{
 const f=e.target;if(!f.dataset.form)return;e.preventDefault();
 const d=new FormData(f);
 switch(f.dataset.form){
  case 'lesson':{const q=starter.find(x=>x.id===f.dataset.id);const ok=Number(d.get('answer'))===q.correct;attempt(q,ok);const el=document.querySelector('#result');el.className='feedback'+(ok?'':' warning');el.textContent=(ok?'Correct. ':'Not quite. ')+q.choices[q.correct]+'. '+q.explanation;break;}
  case 'shared':{const q=unpackProblem(route()[1]);if(!q)return;const ok=Number(d.get('answer'))===q.correct;const el=document.querySelector('#result');el.className='feedback'+(ok?'':' warning');el.textContent=(ok?'Correct. ':'Not quite. ')+q.choices[q.correct]+'. '+q.explanation;break;}
  case 'topic':start('topic',d.get('topic'));break;
  case 'generated':start('generated',d.get('topic'));break;
  case 'answer':{if(!quiz||quiz.result)return;if(quiz.end&&Date.now()>=quiz.end){quiz.expired=true;finish();return;}const q=quiz.list[quiz.i],pick=Number(d.get('answer')),ok=pick===q.correct;quiz.answers.push({i:quiz.i,pick,ok});attempt(q,ok);quiz.end?advance():render(true);break;}
  case 'author':{
   const o=cleanProblem({id:f.dataset.id,topic:d.get('topic'),title:d.get('title'),question:d.get('question'),choices:[d.get('c0'),d.get('c1'),d.get('c2')],correct:Number(d.get('correct')),explanation:d.get('explanation')});
   if(!o){msg('Fill all fields and use three distinct choices.');return;}
   const i=state.problems.findIndex(x=>x.id===o.id);
   if(i>=0){state.problems[i]=o;state.attempts=state.attempts.filter(a=>a.id!==o.id);}
   else if(state.problems.length<150)state.problems.push(o);else{msg('Bank is full. Export and delete before adding more.');return;}
   const ok=save();if(route()[1])location.hash='studio';else render(true);if(ok)msg('Problem saved in this browser.');break;
  }
  case 'pdf':{
   const file=document.querySelector('#localpdf').files[0];
   if(!file||!['application/pdf',''].includes(file.type)||!file.name.toLowerCase().endsWith('.pdf')){msg('Choose a PDF file.');return;}
   const u=URL.createObjectURL(new Blob([file],{type:'application/pdf'}));window.open(u,'_blank','noopener,noreferrer');setTimeout(()=>URL.revokeObjectURL(u),600000);break;
  }
 }
});
main.addEventListener('input',e=>{
 if(e.target.id!=='booksearch')return;
 const term=e.target.value.trim().toLowerCase(), el=document.querySelector('#bookmatches');
 if(term.length<2){el.innerHTML='';return;}
 const matches=window.folioBookIndex.filter(r=>r[3].toLowerCase().includes(term));
 el.innerHTML='<p>'+matches.length+' matching modules'+(matches.length>12?' · showing the first 12':'')+'</p>'+matches.slice(0,12).map(r=>'<div class="task"><a href="#library/'+r[0]+'">'+esc(r[3])+'</a><span>Vol. '+r[0]+' · p. '+r[2]+'</span></div>').join('');
});
main.addEventListener('change',async e=>{
 if(e.target.id!=='importfile')return;
 const f=e.target.files[0];
 if(!f||f.size>1_000_000){msg('Use a Folio JSON question bank under 1 MB.');return;}
 try{
  const data=JSON.parse(await f.text());
  if(data.version!==1||!Array.isArray(data.problems)||!data.problems.length||data.problems.length>150)throw Error();
  const list=data.problems.map(x=>cleanProblem(x,false));if(list.some(x=>!x))throw Error();
  if(state.problems.length+list.length>150){msg('Import would exceed the 150-question limit.');return;}
  state.problems.push(...list);const ok=save();render(true);if(ok)msg(list.length+' problem(s) imported.');
 }catch{msg('That file is not a valid Folio question bank.');}
});
window.addEventListener('hashchange',()=>{quiz=null;render(true);window.scrollTo(0,0);});
fetch('./settings.json').then(r=>r.json()).then(x=>{coffee=x.coffee;if(route()[0]==='support')render();}).catch(()=>{});
render();
