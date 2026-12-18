(function(){
'use strict';
const $=id=>document.getElementById(id);
const en={
 'Параметры БВР (скважина)':'BVR parameters (hole)','План блока':'Block plan','Кусковатость (Куз-Рам)':'Fragmentation (Kuz-Ram)',
 'Журнал скважин (факт)':'Borehole log (actual)','Объём блока (геометрия)':'Block volume (geometry)','Гранулометрия (замеры)':'Granulometry (measured)','Быстрая сверка объёмов':'Quick volume check',
 'Диаметр долота, мм':'Bit diameter, mm','Коэффициент разбуривания k':'Overdrill factor k','Плотность ВВ, кг/м³':'Explosive density, kg/m³','Высота уступа H, м':'Bench height H, m','Перебур, м':'Subdrill, m','Сетка a (между скважинами), м':'Spacing a (between holes), m','Удельный расход q, кг/м³':'Powder factor q, kg/m³','Спаренные/смещённые, %':'Paired/offset, %','Потери скважин, %':'Hole losses, %',
 'Объём блока, м³':'Block volume, m³','Сетка a, м':'Spacing a, m','Станков, шт.':'Rigs, pcs','Проходка станка, м/смену':'Rig rate, m/shift','Смен в сутки':'Shifts per day',
 'Индекс BI':'BI index','Удельный расход q0, кг/м³':'Powder factor q0, kg/m³','Забойка, диаметров':'Stemming, diameters','Сближение рядов m=a/b':'Row ratio m=a/b','Плотность ВВ, г/см³':'Explosive density, g/cm³','Точность бурения, м':'Drilling accuracy, m',
 'Диаметр заряда':'Charge diameter','Ёмкость 1 п.м.':'Linear charge','Глубина скважины':'Hole depth','Расстояние между рядами b':'Row spacing b','Масса заряда':'Charge mass','Длина заряда':'Charge length','Забойка':'Stemming','Забойка в диаметрах':'Stemming in diameters','Выход ВГМ на скважину':'Rock volume per hole','Выход ВГМ на 1 п.м.':'Rock volume per meter',
 'Скважин (без потерь)':'Holes (no losses)','Метраж (без потерь)':'Meters (no losses)','Скважин (с потерями)':'Holes (with losses)','Метраж (с потерями)':'Meters (with losses)','ВВ на блок':'Explosives per block','Смен (с потерями)':'Shifts (with losses)','Дней (с потерями)':'Days (with losses)',
 'Диаметр скважины':'Hole diameter','Сетка a × b':'Pattern a × b','q факт (с перебуром)':'Actual q (with subdrill)','Средний кусок Xm':'Mean fragment Xm','Однородность n':'Uniformity n',
 'кг/м':'kg/m','кг':'kg','дн.':'days','смен':'shifts','п.м.':'m','кг/м³':'kg/m³','г/см³':'g/cm³',
 'Показать оплату':'Show payment options','Оплата / подписка':'Payment / subscription','Связаться':'Contact','Открыть бота':'Open bot','Тарифы':'Plans',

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
const state={config:null,session:null,demo:false,mode:'bvr',panel:'form',result:null,demoHistory:[],model:{length:120,width:80,topWidth:55,height:12},angle:.6};
const modes={
 bvr:{name:'Параметры БВР (скважина)',icon:'◉',fields:[['bit_d_mm','Диаметр долота, мм',216,50,500],['overdrill_k','Коэффициент разбуривания k',1.05,.5,2],['evv_density','Плотность ВВ, кг/м³',800,200,2000],['bench_h','Высота уступа H, м',15,1,100],['subdrill','Перебур, м',1.5,0,30],['hole_spacing','Сетка a (между скважинами), м',5,.5,50],['spec_q','Удельный расход q, кг/м³',0.45,.05,5],['paired_pct','Спаренные/смещённые, %',1,0,100],['loss_pct','Потери скважин, %',5,0,100]]},
 block_plan:{name:'План блока',icon:'▦',fields:[['volume','Объём блока, м³',200000,1,1e9],['bench_h','Высота уступа H, м',15,1,100],['subdrill','Перебур, м',1.5,0,30],['hole_spacing','Сетка a, м',5,.5,50],['spec_q','Удельный расход q, кг/м³',0.45,.05,5],['rigs','Станков, шт.',2,0,500],['rig_m_per_shift','Проходка станка, м/смену',120,0,10000],['shifts_per_day','Смен в сутки',2,.1,24],['paired_pct','Спаренные/смещённые, %',1,0,100],['loss_pct','Потери скважин, %',5,0,100]]},
 kuzram:{name:'Кусковатость (Куз-Рам)',icon:'◩',fields:[['bit_d_mm','Диаметр долота, мм',216,50,500],['bench_h','Высота уступа H, м',15,1,100],['bi','Индекс BI',55,5,200],['q0','Удельный расход q0, кг/м³',0.45,.05,5],['overdrill_k','Коэффициент разбуривания k',1.05,.5,2],['stem_k','Забойка, диаметров',10,1,40],['m','Сближение рядов m=a/b',1.15,.5,3],['density_g_cm3','Плотность ВВ, г/см³',1.2,.3,2],['rws','RWS',72,10,200],['drill_error','Точность бурения, м',0.1,0,1]]},
 boreholes:{name:'Журнал скважин (факт)',icon:'▤',fields:[['count','Количество скважин, шт.',20,1,1000000],['diameter','Средний диаметр, мм',215,.01,5000],['drilledMeters','Суммарная длина, м',270,.01,1e8],['measuredVolume','Объём по замерам, м³',7200,0,1e10]]},
 volume:{name:'Объём блока (геометрия)',icon:'▧',fields:[['length','Длина, м',120,.01,100000],['width','Ширина основания, м',80,.01,100000],['topWidth','Ширина верха, м',55,.01,100000],['height','Высота, м',12,.01,100000],['density','Плотность, т/м³ · необязательно',2.7,.01,20,true]]},
 granulometry:{name:'Гранулометрия (замеры)',icon:'◫'},
 productivity:{name:'Фактическая выработка',icon:'▥',fields:[['meters','Пройдено, м',2400,0,1e8],['rigHours','Станко-часы',100,.01,1e7],['shifts','Смены',10,1,1e7]]},
 check:{name:'Быстрая сверка объёмов',icon:'✓',fields:[['length','Длина, м',120,.01,100000],['width','Ширина основания, м',80,.01,100000],['height','Высота, м',12,.01,100000],['measuredVolume','Объём по замерам, м³',112000,0,1e10]]}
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

// Local BVR calc core (ported from /opt/blastwise-calc/calc.py) for reliable Telegram/static mode.
const PI_SHEET=3.14, SQRT3=Math.sqrt(3);
function roundHalfUp(x,nd=0){const f=10**nd;return Math.floor(Math.abs(x)*f+0.5)/f*(x>=0?1:-1)}
function mround(x,step){if(!step) return x; return Math.floor(x/step+0.5)*step}
function rowSpacing(a,rounded=true){const b=SQRT3*a/2; return rounded?roundHalfUp(b,1):b}
function nnum(v,min,max){return typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max}
function mm(label,value,unit){return {label,value:Math.round(value*1000)/1000,unit}}
function localBvr(inp){
 const bit=+inp.bit_d_mm,k=+inp.overdrill_k,rho=+inp.evv_density,H=+inp.bench_h,sub=+inp.subdrill,a=+inp.hole_spacing,q=+inp.spec_q;
 const paired=inp.paired_pct==null?1:+inp.paired_pct, loss=inp.loss_pct==null?5:+inp.loss_pct;
 if(![ [bit,50,500],[k,.5,2],[rho,200,2000],[H,1,100],[sub,0,30],[a,.5,50],[q,.05,5],[paired,0,100],[loss,0,100] ].every(x=>nnum(x[0],x[1],x[2]))) return null;
 const dCharge=k*bit; const capacity=PI_SHEET*dCharge/2/1000*dCharge/2/1000*rho; const depth=H+sub; const b=rowSpacing(a,true);
 const mass=mround(a*b*q*H,null); const chargeH=mass/capacity; const stem=depth-chargeH; const yieldPm=H*a*b/(depth+depth*(paired+loss)/100);
 const vgmHole=a*b*H; const stemInD=stem/(dCharge/1000);
 const notes=[]; if(stem<2)notes.push('Забойка мала — риск выброса. Проверьте конструкцию заряда.'); if(stem>Math.max(6,H*0.45))notes.push('Забойка велика — возможен недовзрыв верха.'); if(stemInD<15)notes.push('Забойка менее 15 диаметров заряда — проверьте по условиям.'); if(a/b<0.75||a/b>1.5)notes.push('Соотношение a/b нестандартное. Проверьте по породе и схеме СИ.');
 return {mode:'bvr',inputs:inp,metrics:[mm('Диаметр заряда',dCharge,'мм'),mm('Ёмкость 1 п.м.',capacity,'кг/м'),mm('Глубина скважины',depth,'м'),mm('Расстояние между рядами b',b,'м'),mm('Масса заряда',mass,'кг'),mm('Длина заряда',chargeH,'м'),mm('Забойка',stem,'м'),mm('Забойка в диаметрах',stemInD,'d'),mm('Выход ВГМ на скважину',vgmHole,'м³'),mm('Выход ВГМ на 1 п.м.',yieldPm,'м³/м')],notes,
 resultText:[`BlastWise — расчёт БВР (параметры скважины)`,`d долота=${bit} мм, k=${k}, ρ ВВ=${rho} кг/м³`,`H=${H} м, перебур=${sub} м, a=${a} м, b=${b} м, q=${q} кг/м³`,`d заряда=${dCharge.toFixed(1)} мм, ёмкость=${capacity.toFixed(2)} кг/м, глубина=${depth.toFixed(2)} м`,`Масса заряда=${mass.toFixed(1)} кг, длина заряда=${chargeH.toFixed(2)} м, забойка=${stem.toFixed(2)} м (${stemInD.toFixed(1)} d)`,`Выход ВГМ: ${vgmHole.toFixed(1)} м³/скв, ${yieldPm.toFixed(2)} м³/п.м.`,`Предварительный расчёт. Окончательное решение — после проекта/паспорта БВР и фактических данных.`].join('\n'),source:'local'};
}
function localBlock(inp){
 const volume=+inp.volume,H=+inp.bench_h,sub=+inp.subdrill,a=+inp.hole_spacing,q=+inp.spec_q,rigs=+inp.rigs,rigM=+inp.rig_m_per_shift,spd=+inp.shifts_per_day||2,paired=inp.paired_pct==null?1:+inp.paired_pct,loss=inp.loss_pct==null?5:+inp.loss_pct;
 if(![ [volume,1,1e9],[H,1,100],[sub,0,30],[a,.5,50],[q,.05,5],[rigs,0,500],[rigM,0,10000],[spd,.1,24],[paired,0,100],[loss,0,100] ].every(x=>nnum(x[0],x[1],x[2]))) return null;
 const depth=H+sub,b=rowSpacing(a,true),yieldBase=b*a*H/depth,meters=volume/yieldBase,wells=meters/depth,extra=depth*(paired+loss)/100,yieldLoss=H*a*b/(depth+extra),metersLoss=volume/yieldLoss,capacity=rigs*rigM;
 const notes=[]; if(!rigs||!rigM) notes.push('Производительность станков не задана — срок бурения не рассчитан.');
 const metrics=[mm('Глубина скважины',depth,'м'),mm('Расстояние между рядами b',b,'м'),mm('Скважин (без потерь)',Math.ceil(wells-1e-9),'шт.'),mm('Метраж (без потерь)',meters,'п.м.'),mm('Скважин (с потерями)',Math.ceil(metersLoss/depth-1e-9),'шт.'),mm('Метраж (с потерями)',metersLoss,'п.м.'),mm('ВВ на блок',q*volume/1000,'т')];
 if(capacity>0){metrics.push(mm('Смен (с потерями)',metersLoss/capacity,'смен')); metrics.push(mm('Дней (с потерями)',metersLoss/capacity/spd,'дн.'));}
 return {mode:'block_plan',inputs:inp,metrics,notes,resultText:[`BlastWise — план блока`,`V=${volume} м³, H=${H} м, перебур=${sub} м, a=${a} м, b=${b} м, q=${q} кг/м³`,`Глубина=${depth.toFixed(2)} м`,`Скважин ${Math.ceil(wells-1e-9)} / ${Math.ceil(metersLoss/depth-1e-9)} (с потерями)`,`Метраж ${meters.toFixed(0)} / ${metersLoss.toFixed(0)} п.м.`,`ВВ ${(q*volume/1000).toFixed(2)} т`,capacity>0?`Срок: ${(metersLoss/capacity).toFixed(1)} смен / ${(metersLoss/capacity/spd).toFixed(1)} дн.`:'',`Предварительный расчёт. Окончательное решение — после проекта/паспорта БВР.`].filter(Boolean).join('\n'),source:'local'};
}
function localKuzram(inp){
 const bit=+inp.bit_d_mm,H=+inp.bench_h,bi=+inp.bi,q0=+inp.q0,overK=inp.overdrill_k==null?1.05:+inp.overdrill_k,stemK=inp.stem_k==null?10:+inp.stem_k,m=inp.m==null?1.15:+inp.m,rho=inp.density_g_cm3==null?1.2:+inp.density_g_cm3,rws=inp.rws==null?72:+inp.rws,drillErr=inp.drill_error==null?0.1:+inp.drill_error;
 if(![ [bit,50,500],[H,1,100],[bi,5,200],[q0,.05,5],[overK,.5,2],[stemK,1,40],[m,.5,3],[rho,.3,2],[rws,10,200],[drillErr,0,1] ].every(x=>nnum(x[0],x[1],x[2]))) return null;
 const d=bit*overK, stem=stemK*d/1000; if(H-stem<=0) return {error:'Забойка не меньше высоты уступа.'};
 const c=rho*d*d/1273.0; const core=c*(H-stem)/(q0*H)/m; const b=Math.sqrt(core); const a=c*(H-stem)/(q0*H)/b; const sub=0.3*b; const chargeLen=H-stem+sub; const qMass=c*chargeLen; const qFact=chargeLen*c/(b*a*H);
 const vol=H*b*a; const xm=0.12*bi/100*Math.pow(vol/qMass,0.8)*Math.pow(qMass,0.167)*Math.pow(115/rws,0.633)*1000;
 const mA=a/b; const n=(2.2-14*(b/d))*Math.sqrt(1+(mA-1)/2)*(1-drillErr/b)*((H-stem)/H); if(n<=0||!Number.isFinite(n)) return {error:'Коэффициент однородности n <= 0: модель неприменима.'};
 const xc=xm/Math.pow(0.693,1/n); const p80=xc*Math.pow(-Math.log(0.2),1/n);
 const notes=[]; if(n<0.8) notes.push('Низкая однородность n — ожидается широкий разброс кусковатости.'); if(p80>800) notes.push('P80 высокий — возможен негабарит, проверьте сетку/q.');
 return {mode:'kuzram',inputs:inp,metrics:[mm('Диаметр скважины',d,'мм'),mm('Забойка',stem,'м'),mm('Сетка a × b',a,'м'),mm('Расстояние между рядами b',b,'м'),mm('Перебур',sub,'м'),mm('Масса заряда',qMass,'кг'),mm('q факт (с перебуром)',qFact,'кг/м³'),mm('Средний кусок Xm',xm,'мм'),mm('P80',p80,'мм'),mm('Однородность n',n,'')],notes,
 resultText:[`BlastWise — гранулометрия Куз-Рам (предварительно)`,`d=${bit} мм (скв ${d.toFixed(1)} мм), H=${H} м, BI=${bi}, q0=${q0} кг/м³`,`Сетка a×b=${a.toFixed(2)}×${b.toFixed(2)} м, перебур=${sub.toFixed(2)} м, забойка=${stem.toFixed(2)} м`,`Масса заряда=${qMass.toFixed(1)} кг, q факт=${qFact.toFixed(3)} кг/м³`,`Xm=${xm.toFixed(0)} мм, P80=${p80.toFixed(0)} мм, n=${n.toFixed(2)}`,`Предварительный расчёт. Окончательное решение — после проекта/паспорта БВР и фактических данных.`].join('\n'),source:'local'};
}
function localCalc(mode,inp){
 if(mode==='bvr') return localBvr(inp);
 if(mode==='block_plan') return localBlock(inp);
 if(mode==='kuzram') return localKuzram(inp);
 return null;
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
const FREE_LIMIT = 4;
function getUsed(){ return Number(localStorage.getItem('bw_tma_used')||'0'); }
function setUsed(v){ localStorage.setItem('bw_tma_used', String(v)); }
function freeLeft(){ return Math.max(0, FREE_LIMIT - getUsed()); }
function canUse(){ return getUsed() < FREE_LIMIT; }
function markUsed(){ if(!canUse()) return false; setUsed(getUsed()+1); return true; }

function renderSession(){
 $('session').textContent=state.session?state.session.name:tr('Веб-просмотр');
 const el=$('plan-status');
 const left = freeLeft();
 const common = `
  <p><b>${tr('Тарифы')}</b></p>
  <p>• ${lang==='en'?'Monthly':'Месяц'}: <b>1 500 ₽</b></p>
  <p>• ${lang==='en'?'Yearly':'Год'}: <b>9 000 ₽</b> <span style="opacity:.8">(${lang==='en'?'50% discount':'скидка 50%'})</span></p>
  <p style="margin-top:8px">${lang==='en'?`Free uses left: <b>${left}</b> of ${FREE_LIMIT}`:`Бесплатных расчётов осталось: <b>${left}</b> из ${FREE_LIMIT}`}</p>
  <p style="margin-top:8px">${lang==='en'?'To activate subscription after free limit, open the bot (payment handled by existing bots).':'После бесплатного лимита для оформления подписки откройте бота (оплата через действующих ботов, их работа не меняется).'} </p>
  <div class="actions" style="margin-top:10px">
    <a class="primary" href="https://t.me/BlastWise_bot" target="_blank" rel="noopener">${tr('Открыть бота')}</a>
    <a href="mailto:info@blastwise.ru?subject=BlastWise%20subscription">${tr('Связаться')}</a>
  </div>`;
 el.innerHTML = common;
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
 e.preventDefault();clearError();
 if(!canUse()){
   showError(lang==='en'?`Free limit reached (${FREE_LIMIT} calculations). Open the bot to subscribe: 1,500 ₽/month or 9,000 ₽/year (50% off).`:`Бесплатный лимит исчерпан (${FREE_LIMIT} расчёта). Откройте бота для оформления подписки: 1 500 ₽/мес или 9 000 ₽/год (скидка 50%).`);
   panel('plan'); renderSession(); return;
 }
 const b=$('calculate');b.disabled=true;
 try{const data={mode:state.mode,inputs:inputs(),id:crypto.randomUUID(),lang};
  // Prefer server (so limits/history/Telegram auth are enforced). Fallback to local BVR core for static/offline mode.
  let r=null, usedLocal=false;
  try{
    r=await request(state.demo?'/api/tma/demo':'/api/tma/measurements','POST',data);
  }catch(err){
    const canLocal=['bvr','block_plan','kuzram','boreholes','volume','granulometry','productivity','check'].includes(state.mode);
    const local=canLocal?localCalc(state.mode,data.inputs):null;
    if(local && !local.error){ r={result:local}; usedLocal=true; }
    else if(local && local.error){ showError(local.error); return; }
    else { throw err; }
  }
  state.result=r.result;
  if(state.demo && !usedLocal) state.demoHistory.unshift({result:r.result,createdAt:Math.floor(Date.now()/1000)});
  markUsed(); renderSession();
  if(usedLocal) $('connection').textContent = tr('Локальный расчёт (без сервера). Для истории/лимитов откройте через Telegram API.');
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
