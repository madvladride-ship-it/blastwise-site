(function(){
'use strict';
const $=id=>document.getElementById(id);
const en={
 'Главная':'Home','Калькулятор':'Calculator','Экспертиза':'Expertise','Калькулятор БВР':'BVR Calculator',
 'Горное рабочее пространство':'Mining workspace','Выберите направление':'Choose a workspace',
 'Замеры, геометрия блока и отчёты':'Measurements, block geometry and reports',
 'Экспертиза БВР и горных работ':'Drilling, blasting and mining expertise',
 'Аудит, планирование, обучение и консультации':'Audit, planning, training and consultations',
 'Рабочее пространство BlastWise':'BlastWise workspace',
 'Фактические замеры, модель блока и экспорт отчётов.':'Recorded measurements, block model and report exports.',
 'Аудит, горное планирование и обучение для предприятий.':'Audit, mine planning and training for enterprises.',
 'Расчёт':'Calculate','3D-модель':'3D model','История':'History','Подписка':'Subscription','Помощь':'Help',
 'Тип расчёта':'Calculation type','Вводные данные':'Input data','Рассчитать':'Calculate','Пример':'Example',
 'Открыть демо':'Open demo','Выйти из демо':'Exit demo','Результат':'Result','Печать / PDF':'Print / PDF',
 'Модель блока':'Block model','Условная геометрия по заданным размерам':'Illustrative geometry based on the given dimensions',
 'Сбросить вид':'Reset view','История расчётов':'Calculation history','Статус подписки':'Subscription status',
 'Оплата управляется действующим сервисом подписок.':'Payments are managed by the existing subscription service.',
 'Введите фактические данные, получите ответ API и выгрузите отчёт.':'Enter recorded data, receive the API response and export the report.',
 'Передать раздел в бот':'Send section to bot','Направления экспертизы':'Expertise areas',
 'Обсудить задачу':'Discuss a project','Опишите задачу предприятия в письме эксперту.':'Describe the enterprise project in an email to the expert.',
 'Веб-просмотр':'Web preview','Демо':'Demo','Telegram подключён':'Telegram connected',
 'Параметры скважин':'Borehole measurements','Объём блока':'Block volume','Гранулометрия':'Measured granulometry',
 'Фактическая выработка':'Recorded productivity','Быстрая сверка':'Volume comparison',
 'Количество скважин, шт.':'Borehole count','Средний диаметр, мм':'Mean diameter, mm',
 'Суммарная длина, м':'Total length, m','Объём по замерам, м³':'Surveyed volume, m³',
 'Длина, м':'Length, m','Ширина основания, м':'Base width, m','Ширина верха, м':'Top width, m','Высота, м':'Height, m',
 'Плотность, т/м³ · необязательно':'Density, t/m³ · optional','Пройдено, м':'Drilled length, m',
 'Станко-часы':'Rig hours','Смены':'Shifts','Размер; проход % · по строкам':'Size; passing % · one per line',
 'Объём прямоугольной модели':'Rectangular model volume','Разница замера и модели':'Survey minus model',
 'Разница относительно модели':'Difference relative to model','Скважин по журналу':'Recorded boreholes',
 'Средний измеренный диаметр':'Mean measured diameter','Суммарная длина по замерам':'Total recorded length',
 'Средняя длина скважины':'Mean borehole length','Объём по замерам':'Recorded volume',
 'Фактический выход на метр':'Recorded volume per metre','Объём':'Volume','Площадь основания':'Base area',
 'Угол откоса':'Slope angle','Площадь верха':'Top area','Площадь откоса':'Slope area',
 'Масса при заданной плотности':'Mass at given density','На станко-час':'Per rig hour','На смену':'Per shift',
 'Среднее время смены':'Mean shift time','м':'m','мм':'mm','м²':'m²','м³':'m³','м³/м':'m³/m','т':'t','°':'°',
 'м/ч':'m/h','м/смену':'m/shift','станко-ч/смену':'rig h/shift','шт.':'pcs','%':'%',
 'Дата':'Date','Показатель':'Metric','Значение':'Value','Единица':'Unit','Параметр':'Parameter',
 'Количество скважин':'Borehole count','Средний измеренный диаметр, мм':'Mean measured diameter, mm',
 'Длина по замерам, м':'Recorded length, m','Ширина верха, м':'Top width, m','Плотность, т/м³':'Density, t/m³',
 'Площадь основания, м²':'Base area, m²','Пог. м':'Linear m','Станко-часы':'Rig hours',
 'Размер, мм':'Size, mm','Проход, %':'Passing, %','Вводные':'Inputs','Исходные данные':'Inputs',
 'Визуализация':'Visualization','Результаты':'Results','BLASTWISE  /  ИНЖЕНЕРНЫЙ ОТЧЁТ':'BLASTWISE  /  ENGINEERING REPORT',
 'Визуализация условная. Результаты основаны на введённых данных.':'Visualization is illustrative. Results use the supplied data.',
 'Журнал параметров скважин':'Borehole log','Гранулометрия по замерам':'Measured granulometry',
 'Быстрая проверка объёма':'Quick volume comparison','План блока':'Block plan',
 'Полный аудит БВР':'Full BVR audit','Проверка процессов, отчётности и качества работ.':'Review of processes, reporting and work quality.',
 'Горное планирование и моделирование':'Mine planning and modelling','Краткосрочные и долгосрочные планы, модели и отчётность.':'Short- and long-term plans, models and reporting.',
 'Контроль качества':'Quality assurance','Организация контроля данных и проверок результатов.':'Organize data quality and review processes.',
 'Обучение инженеров':'Engineer training','Программы обучения и экспертные консультации.':'Training programs and expert consultations.',
 'API не подключён. Доступно только явно включённое демо.':'API is not connected. Only explicitly enabled demo is available.',
 'Для рабочего API откройте приложение из Telegram.':'Open the app from Telegram to use the live API.',
 'Проверка Telegram не настроена.':'Telegram verification is not configured.',
 'Рабочий API подключён.':'Live API is connected.','Демо-режим · результаты не сохраняются на сервере.':'Demo mode · results are not saved to the server.',
 'Нет сохранённых отчётов.':'No saved reports.','Статус доступен после входа через Telegram.':'Status is available after signing in through Telegram.',
 'Статус подписки не подключён к сервису бота.':'Subscription status is not connected to the bot service.',
 'Не удалось получить ответ. Проверьте подключение и повторите.':'Could not get a response. Check your connection and try again.',
 'Проверьте введённые данные.':'Check your input data.','Ответ API не соответствует контракту.':'The API response does not match the contract.',
 'Достигнут лимит запросов. Попробуйте позже.':'Request limit reached. Try again later.',
 'Отчёт API':'API report','Демонстрационный отчёт':'Demo report','Загрузка…':'Loading…',
 'Пока нет доступного статуса.':'Status is currently unavailable.','Пауза фона':'Pause background','Включить фон':'Play background',
 'ИИ':'AI','ИИ-помощник':'AI assistant','Спросить ИИ':'Ask AI','Ваш вопрос':'Your question','Отправить':'Send',
 'Записать голос':'Record voice','Остановить запись':'Stop recording','Отправить аудио':'Send audio',
 'ИИ подключён. Вопрос и запись будут переданы сервису BlastWise.':'AI is connected. Your question or recording will be sent to the BlastWise service.',
 'Для ИИ требуется подключение API и вход через Telegram.':'AI requires a configured API and Telegram sign-in.',
 'Запись идёт…':'Recording…','Запись готова к отправке.':'Recording ready to send.',
 'Микрофон недоступен.':'Microphone unavailable.','Запрос выходит за рамки доступной справки.':'This request is outside the available guidance.',
 'Напишите вопрос':'Type a question'
};
let lang='ru';try{lang=localStorage.getItem('bw-tma-lang')||(/^ru/i.test(navigator.language)?'ru':'en')}catch{}
if(!['ru','en'].includes(lang))lang='ru';
const tr=s=>lang==='en'?(en[s]||s):s;
const path=location.pathname,section=path.includes('/calc/')?'calc':path.includes('/expert/')?'expert':'home';
const params=new URLSearchParams(location.search),source=['bvr','calc'].includes(params.get('source'))?params.get('source'):'bvr';
const tg=window.Telegram?.WebApp,initData=tg?.initData||'';
const appName=source==='calc'?'tma-calc':'tma-bvr';
const state={config:null,session:null,demo:false,mode:'boreholes',panel:'form',result:null,demoHistory:[],model:{length:120,width:80,topWidth:55,height:12},angle:.6};
const modes={
 boreholes:{name:'Параметры скважин',icon:'▤',fields:[['count','Количество скважин, шт.',20,1,1000000],['diameter','Средний диаметр, мм',215,.01,5000],['drilledMeters','Суммарная длина, м',270,.01,1e8],['measuredVolume','Объём по замерам, м³',7200,0,1e10]]},
 volume:{name:'Объём блока',icon:'▧',fields:[['length','Длина, м',120,.01,100000],['width','Ширина основания, м',80,.01,100000],['topWidth','Ширина верха, м',55,.01,100000],['height','Высота, м',12,.01,100000],['density','Плотность, т/м³ · необязательно',2.7,.01,20,true]]},
 granulometry:{name:'Гранулометрия',icon:'◩'},
 productivity:{name:'Фактическая выработка',icon:'▥',fields:[['meters','Пройдено, м',2400,0,1e8],['rigHours','Станко-часы',100,.01,1e7],['shifts','Смены',10,1,1e7]]},
 check:{name:'Быстрая сверка',icon:'✓',fields:[['length','Длина, м',120,.01,100000],['width','Ширина основания, м',80,.01,100000],['height','Высота, м',12,.01,100000],['measuredVolume','Объём по замерам, м³',112000,0,1e10]]}
};
const services=[
 ['Полный аудит БВР','Проверка процессов, отчётности и качества работ.','▤'],
 ['Горное планирование и моделирование','Краткосрочные и долгосрочные планы, модели и отчётность.','▧'],
 ['Контроль качества','Организация контроля данных и проверок результатов.','✓'],
 ['Обучение инженеров','Программы обучения и экспертные консультации.','✦']
];
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function setText(id,s){$(id).textContent=tr(s)}
function translate(){
 document.documentElement.lang=lang;$('lang').value=lang;
 document.querySelectorAll('[data-i18n]').forEach(n=>n.textContent=tr(n.dataset.i18n));
 document.querySelectorAll('[data-route]').forEach(n=>{
  const route=n.dataset.route;n.href='/tma/'+(route==='home'?'':route+'/')+'?source='+source;
  if(route===section)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current');
 });
 setText('hero-title',section==='calc'?'Калькулятор БВР':section==='expert'?'Экспертиза БВР и горных работ':'Рабочее пространство BlastWise');
 setText('hero-lead',section==='calc'?'Фактические замеры, модель блока и экспорт отчётов.':section==='expert'?'Аудит, горное планирование и обучение для предприятий.':'Аудит, горное планирование и обучение для предприятий.');
 renderModes();renderServices();updateConnection();renderSession();
 if(state.result)renderResult(state.result);
}
function renderModes(){
 const box=$('modes');box.replaceChildren();
 for(const [key,m] of Object.entries(modes)){
  const b=el('button','choice');b.type='button';b.setAttribute('aria-pressed',String(key===state.mode));
  b.append(el('i','',m.icon),el('h3','',tr(m.name)));b.onclick=()=>{state.mode=key;state.result=null;$('result').hidden=true;renderModes();renderFields();clearError()};box.append(b);
 }
}
function renderServices(){
 const box=$('services');box.replaceChildren();for(const [title,desc,icon] of services){
  const c=el('article','card');c.append(el('div','eyebrow',icon),el('h3','',tr(title)),el('p','',tr(desc)));box.append(c);
 }
}
function field(key,label,value,min,max,optional=false){
 const w=el('label','field');w.append(el('span','',tr(label)));const i=el('input');i.type='number';i.step='any';i.min=min;i.max=max;i.required=!optional;i.value=value??'';i.dataset.key=key;w.append(i);return w;
}
function renderFields(saved){
 const box=$('fields');box.replaceChildren();setText('form-title',modes[state.mode].name);
 if(state.mode==='granulometry'){
  const w=el('label','field wide');w.append(el('span','',tr('Размер; проход % · по строкам')));
  const t=el('textarea');t.dataset.key='rows';t.value='10;10\n25;25\n50;50\n85;80\n120;95';t.required=true;w.append(t);box.append(w);
 }else for(const [key,label,value,min,max,optional] of modes[state.mode].fields)box.append(field(key,label,value,min,max,optional));
 if(saved)for(const i of box.querySelectorAll('[data-key]')){
  if(i.dataset.key==='rows'&&Array.isArray(saved.rows))i.value=saved.rows.map(r=>r.size+';'+r.pass).join('\n');
  else if(Object.hasOwn(saved,i.dataset.key))i.value=saved[i.dataset.key]??'';
 }
 if(['volume','check'].includes(state.mode))syncModelFromForm();
}
function inputs(){
 const out={};for(const i of $('fields').querySelectorAll('[data-key]')){
  if(i.dataset.key==='rows'){out.rows=i.value.trim().split(/\n+/).filter(Boolean).map(line=>{const [size,pass]=line.split(/[;\t]+/).map(x=>Number(x.trim().replace(',','.')));return {size,pass}})}
  else out[i.dataset.key]=i.value===''?null:i.valueAsNumber;
 }return out;
}
function clearError(){$('error').hidden=true;$('error').textContent=''}
function showError(s){$('error').textContent=tr(s);$('error').hidden=false}
async function request(path,method='GET',data){
 const headers={'x-bw-app':appName};if(initData)headers.authorization='tma '+initData;
 if(data!==undefined)headers['content-type']='application/json';
 const r=await fetch((window.BW_TMA_API||'')+path,{method,headers,...(data!==undefined?{body:JSON.stringify(data)}:{})});
 const j=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(j.error||'REQUEST_FAILED');e.status=r.status;throw e}return j;
}
function updateConnection(){
 const n=$('connection'),c=state.config;let msg='Загрузка…';
 if(c){if(state.demo)msg='Демо-режим · результаты не сохраняются на сервере.';
  else if(!c.apiConfigured)msg='API не подключён. Доступно только явно включённое демо.';
  else if(!c.telegramConfigured[source])msg='Проверка Telegram не настроена.';
  else if(!state.session)msg='Для рабочего API откройте приложение из Telegram.';
  else msg='Рабочий API подключён.'}
 n.textContent=tr(msg);n.classList.toggle('warn',!state.demo&&(!c||!c.apiConfigured||!state.session));
 $('demo').hidden=!c?.demoEnabled;$('demo').textContent=tr(state.demo?'Выйти из демо':'Открыть демо');
 $('calculate').disabled=!state.demo&&!(c?.apiConfigured&&state.session);
}
function renderSession(){
 $('session').textContent=state.session?state.session.name:tr('Веб-просмотр');
 $('plan-status').textContent=!state.session?tr('Статус доступен после входа через Telegram.'):
  tr('Статус подписки не подключён к сервису бота.');
}
async function init(){
 if(tg&&initData){tg.ready();tg.expand()}
 try{state.config=await request('/api/tma/config');
  if(initData&&state.config.telegramConfigured[source])try{state.session=await request('/api/tma/session')}catch{}
 }catch{}
 updateConnection();renderSession();updateChat();
 $('send-data').hidden=!(tg&&tg.platform&&tg.platform!=='unknown'&&!initData&&typeof tg.sendData==='function');
}
function svg(tag,attrs={},text){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;return n}
function drawModel(){
 const out=$('model');out.replaceChildren();const {length:l,width:w,topWidth:tw,height:h}=state.model;
 out.append(svg('rect',{x:0,y:0,width:520,height:300,rx:14,fill:'#0c1821'}));
 if(![l,w,tw,h].every(v=>Number.isFinite(v)&&v>0)||tw>w)return;
 const scale=1/Math.max(l,w,h),X=l*scale,Y=w*scale,T=tw*scale,Z=h*scale,c=Math.cos(state.angle),s=Math.sin(state.angle);
 const p=([x,y,z])=>[260+(x*c-y*s)*205,178+(x*s+y*c)*62-z*145];
 const v=[[-X/2,-Y/2,0],[X/2,-Y/2,0],[X/2,Y/2,0],[-X/2,Y/2,0],[-X/2,-T/2,Z],[X/2,-T/2,Z],[X/2,T/2,Z],[-X/2,T/2,Z]];
 for(let x=20;x<510;x+=24)out.append(svg('path',{d:'M'+x+' 20V280',stroke:'#273d49','stroke-width':.6}));
 for(let y=20;y<290;y+=24)out.append(svg('path',{d:'M20 '+y+'H500',stroke:'#273d49','stroke-width':.6}));
 const faces=[[[0,1,5,4],-c,'#315565'],[[1,2,6,5],s,'#476d76'],[[2,3,7,6],c,'#315565'],[[3,0,4,7],-s,'#476d76'],[[4,5,6,7],1,'#789b99']];
 for(const [ids,visible,color] of faces)if(visible>0.00001){
  out.append(svg('polygon',{points:ids.map(i=>p(v[i]).join(',')).join(' '),fill:color,stroke:'#b4e1dd','stroke-width':1.4}));
  if(ids[0]===4)for(let k=1;k<8;k++){const x=-X/2+X*k/8,y=-T/2+T*k/8;for(const [a,b] of [[[x,-T/2,Z],[x,T/2,Z]],[[-X/2,y,Z],[X/2,y,Z]]])out.append(svg('path',{d:'M'+p(a).join(',')+'L'+p(b).join(','),stroke:'#d3e6dc','stroke-width':.7,opacity:.4}))}
 }
 out.append(svg('text',{x:18,y:282,fill:'#ffda75','font-size':13},l+' × '+w+' × '+h+(lang==='ru'?' м':' m')));
}
function syncModelFromForm(){
 const d=inputs();if([d.length,d.width,d.height].every(v=>Number.isFinite(v)&&v>0)){state.model={length:d.length,width:d.width,topWidth:state.mode==='volume'?(d.topWidth??d.width):d.width,height:d.height};renderModelFields();drawModel()}
}
function renderModelFields(){
 const box=$('model-fields');box.replaceChildren();for(const [key,label] of [['length','Длина, м'],['width','Ширина основания, м'],['topWidth','Ширина верха, м'],['height','Высота, м']])box.append(field(key,label,state.model[key],.01,100000));
}
function drawCurve(r){
 const out=$('curve');out.replaceChildren();out.hidden=!r?.series?.length;if(out.hidden)return;
 const max=r.series.at(-1).x,x0=45,x1=460,y0=200,y1=20;
 for(let n=0;n<=100;n+=25){const y=y0-(y0-y1)*n/100;out.append(svg('path',{d:'M'+x0+' '+y+'H'+x1,stroke:'#344b58'}),svg('text',{x:38,y:y+4,'text-anchor':'end',fill:'#a9bac5','font-size':11},n+'%'))}
 const pts=r.series.map(a=>[x0+(x1-x0)*a.x/max,y0-(y0-y1)*a.y/100]);
 out.append(svg('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#a9ffff','stroke-width':3}));
 for(const [x,y] of pts)out.append(svg('circle',{cx:x,cy:y,r:4,fill:'#ffc72c'}));
}
function drawBackendVisual(source){
 const box=$('backend-visual');box.replaceChildren();box.hidden=true;if(!source||source.length>12000)return;
 let root;try{root=new DOMParser().parseFromString(source,'image/svg+xml').documentElement}catch{return}
 if(root.localName!=='svg'||root.querySelector('parsererror'))return;
 const tags=new Set(['svg','g','path','line','rect','circle','ellipse','polyline','polygon']);
 const nums=new Set(['x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','width','height','stroke-width','opacity']);
 let count=0;
 function copy(n){
  if(++count>300||!tags.has(n.localName)||!['http://www.w3.org/2000/svg',null].includes(n.namespaceURI))return null;
  const out=svg(n.localName);
  for(const a of n.attributes){
   if(a.namespaceURI)continue;const k=a.name,v=a.value;
   if((nums.has(k)&&v.length<32&&/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(v)&&Math.abs(Number(v))<=1e7)||
      (['fill','stroke'].includes(k)&&/^(?:none|#[\da-f]{3}|#[\da-f]{6})$/i.test(v))||
      (k==='viewBox'&&v.length<100&&/^[\d\s.,+-]+$/.test(v)&&v.trim().split(/[\s,]+/).length===4)||
      (k==='points'&&v.length<4000&&/^[\d\s.,+-]+$/.test(v))||
      (k==='d'&&v.length<8000&&/^[MmZzLlHhVvCcSsQqTtAa\d\s.,+-]+$/.test(v)))out.setAttribute(k,v);
  }
  for(const child of n.children){const c=copy(child);if(c)out.append(c)}return out;
 }
 const safe=copy(root);if(!safe||!safe.querySelector('path,line,rect,circle,ellipse,polyline,polygon'))return;
 if(!safe.hasAttribute('viewBox'))safe.setAttribute('viewBox','0 0 480 240');
 safe.removeAttribute('width');safe.removeAttribute('height');safe.setAttribute('role','img');safe.setAttribute('aria-label',tr('Визуализация'));
 box.append(safe);box.hidden=false;
}
function renderResult(r){
 $('result').hidden=false;$('result-source').textContent=tr(r.source==='demo'?'Демонстрационный отчёт':'Отчёт API');
 const box=$('metrics');box.replaceChildren();const fmt=new Intl.NumberFormat(lang,{maximumFractionDigits:3});
 for(const m of r.metrics){const c=el('div','metric');c.append(el('b','',fmt.format(m.value)+' '+tr(m.unit)),el('span','',tr(m.label)));box.append(c)}
 const notes=$('report-notes');notes.replaceChildren();
 for(const text of [...(r.notes||[]),r.resultText,r.ai].filter(Boolean))notes.append(el('p','',text));
 drawCurve(r);drawBackendVisual(r.svgSource);
}
function panel(p){
 state.panel=p;document.querySelectorAll('[data-panel]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.panel===p)));
 for(const k of ['form','model','history','plan','help'])$('panel-'+k).hidden=k!==p;
 $('chat-panel').hidden=p!=='ai';if(p==='ai')updateChat();
 if(p==='model'){renderModelFields();drawModel()}if(p==='history')loadHistory();
}
async function loadHistory(){
 const box=$('history-list');box.replaceChildren(el('p','',tr('Загрузка…')));let rows=[];
 try{if(state.demo)rows=state.demoHistory;else if(state.session)rows=(await request('/api/tma/history')).reports;
  box.replaceChildren();if(!rows.length)box.append(el('p','',tr('Нет сохранённых отчётов.')));
  for(const item of rows){const row=el('div','history-item'),b=el('button','',tr('Результат'));b.onclick=()=>{state.result=item.result;state.mode=item.result.mode;renderModes();renderFields(item.result.inputs);panel('form');renderResult(item.result)};row.append(el('span','',tr(modes[item.result.mode]?.name||'')+' · '+new Date(item.createdAt*1000).toLocaleString(lang)),b);box.append(row)}
 }catch{box.replaceChildren(el('p','',tr('Не удалось получить ответ. Проверьте подключение и повторите.')))}
}
$('measure-form').onsubmit=async e=>{
 e.preventDefault();clearError();const b=$('calculate');b.disabled=true;
 try{const data={mode:state.mode,inputs:inputs(),id:crypto.randomUUID(),lang};
  const r=await request(state.demo?'/api/tma/demo':'/api/tma/measurements','POST',data);
  state.result=r.result;if(state.demo)state.demoHistory.unshift({result:r.result,createdAt:Math.floor(Date.now()/1000)});
  renderResult(r.result);
 }catch(err){showError(err.status===400?'Проверьте введённые данные.':err.status===429?'Достигнут лимит запросов. Попробуйте позже.':err.status===502?'Ответ API не соответствует контракту.':'Не удалось получить ответ. Проверьте подключение и повторите.')}
 finally{updateConnection()}
};
$('fields').oninput=()=>{state.result=null;$('result').hidden=true;clearError();if(['volume','check'].includes(state.mode))syncModelFromForm()};
$('example').onclick=()=>{renderFields();state.result=null;$('result').hidden=true;clearError()};
$('demo').onclick=()=>{state.demo=!state.demo;state.result=null;$('result').hidden=true;clearError();updateConnection()};
$('excel').onclick=()=>{if(state.result)BWReport.download(state.result,tr,lang==='ru'?'ru-RU':'en-GB')};
$('pdf').onclick=()=>{if(state.result)BWReport.print(state.result,$('backend-visual').querySelector('svg')||(state.result.mode==='granulometry'?$('curve'):['volume','check'].includes(state.result.mode)?$('model'):null),tr,lang==='ru'?'ru-RU':'en-GB')};
document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>panel(b.dataset.panel));
$('model-fields').oninput=()=>{for(const i of $('model-fields').querySelectorAll('input'))state.model[i.dataset.key]=i.valueAsNumber;
 if(['volume','check'].includes(state.mode)){for(const i of $('fields').querySelectorAll('[data-key]'))if(Object.hasOwn(state.model,i.dataset.key))i.value=state.model[i.dataset.key];state.result=null;$('result').hidden=true}
 drawModel()};
let drag=null;$('model').onpointerdown=e=>{drag=e.clientX;$('model').setPointerCapture(e.pointerId)};
$('model').onpointermove=e=>{if(drag!==null){state.angle+=(e.clientX-drag)*.012;drag=e.clientX;drawModel()}};
for(const name of ['pointerup','pointercancel','lostpointercapture'])$('model').addEventListener(name,()=>drag=null);
$('model').onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();state.angle+=e.key==='ArrowLeft'?-.15:.15;drawModel()}};
$('rotate-left').onclick=()=>{state.angle-=.25;drawModel()};$('rotate-right').onclick=()=>{state.angle+=.25;drawModel()};
$('reset-model').onclick=()=>{state.angle=.6;drawModel()};
$('send-data').onclick=()=>{if(tg&&!initData&&typeof tg.sendData==='function')tg.sendData(JSON.stringify({type:'blastwise_tma',section,panel:state.panel}))};
$('lang').onchange=e=>{lang=e.target.value;try{localStorage.setItem('bw-tma-lang',lang)}catch{}translate()};
function updateChat(){
 const ready=!!(state.config?.aiConfigured&&state.session);
 $('chat-status').textContent=tr(ready?'ИИ подключён. Вопрос и запись будут переданы сервису BlastWise.':'Для ИИ требуется подключение API и вход через Telegram.');
 $('chat-send').disabled=!ready;$('chat-record').disabled=!ready;
 $('chat-input').placeholder=tr('Напишите вопрос');
}
function chatMessage(text,role){$('chat-log').append(el('div','chat-message '+role,text))}
async function sendChat(message,audio){
 const headers={'x-bw-app':appName,authorization:'tma '+initData};
 const body=audio?new FormData():JSON.stringify({message,app:section,lang});
 if(audio){body.append('audio',audio,'voice.webm');body.append('app',section);body.append('lang',lang)}
 else headers['content-type']='application/json';
 $('chat-send').disabled=true;$('chat-audio').disabled=true;
 try{
  const res=await fetch((window.BW_TMA_API||'')+'/api/tma/ai',{method:'POST',headers,body});
  const data=await res.json();if(!res.ok)throw Error(data.error);
  if(data.transcript)chatMessage(data.transcript,'user');else if(message)chatMessage(message,'user');
  chatMessage(data.answer,'assistant');
 }catch(e){$('chat-status').textContent=tr(e.message==='OUT_OF_SCOPE'?'Запрос выходит за рамки доступной справки.':'Не удалось получить ответ. Проверьте подключение и повторите.')}
 finally{$('chat-send').disabled=false;$('chat-audio').disabled=false}
}
$('chat-form').onsubmit=e=>{e.preventDefault();const m=$('chat-input').value.trim();if(m&&state.session&&state.config?.aiConfigured){$('chat-input').value='';sendChat(m)}};
let recorder=null,recorded=null,recordTimer=null,stream=null;
function stopRecording(){if(recorder?.state==='recording')recorder.stop()}
$('chat-record').onclick=async()=>{
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){$('chat-status').textContent=tr('Микрофон недоступен.');return}
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});const chunks=[];
  recorder=new MediaRecorder(stream);recorded=null;
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  recorder.onstop=()=>{clearTimeout(recordTimer);stream?.getTracks().forEach(t=>t.stop());stream=null;
   recorded=new Blob(chunks,{type:recorder.mimeType||'audio/webm'});$('chat-stop').hidden=true;$('chat-record').hidden=false;$('chat-audio').hidden=!recorded.size;
   $('chat-status').textContent=tr('Запись готова к отправке.')};
  recorder.start();$('chat-record').hidden=true;$('chat-stop').hidden=false;$('chat-audio').hidden=true;
  $('chat-status').textContent=tr('Запись идёт…');recordTimer=setTimeout(stopRecording,25000);
 }catch{stream?.getTracks().forEach(t=>t.stop());$('chat-status').textContent=tr('Микрофон недоступен.')}
};
$('chat-stop').onclick=stopRecording;
$('chat-audio').onclick=()=>{if(recorded){const a=recorded;recorded=null;$('chat-audio').hidden=true;sendChat('',a)}};
$('expert-ai').onclick=()=>{$('chat-panel').hidden=false;updateChat();$('chat-panel').scrollIntoView({behavior:'smooth'})};
window.addEventListener('pagehide',()=>{stopRecording();stream?.getTracks().forEach(t=>t.stop())});
const video=$('motion'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
function reveal(){const t=Math.min(1,Math.max(0,scrollY/550));document.documentElement.style.setProperty('--bw-quarry-opacity',String(t*.9));document.documentElement.style.setProperty('--bw-video-opacity',String(1-t*.7))}
addEventListener('scroll',reveal,{passive:true});reveal();
if(reduced.matches)video.pause();
$('motion-toggle').onclick=()=>{if(video.paused){video.play().catch(()=>{});$('motion-toggle').textContent='Ⅱ'}else{video.pause();$('motion-toggle').textContent='▶'}};
$(section).hidden=false;translate();renderFields();renderModelFields();drawModel();panel('form');init();
})();
