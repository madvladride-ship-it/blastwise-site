(function(){
  "use strict";
  const C=PitFaceCore, store=PitFaceStore, $=id=>document.getElementById(id);
  const clone=v=>structuredClone(v), esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const number=v=>v===""||v===null||v===undefined?null:Number(v);
  const format=(v,d=1)=>Number.isFinite(v)?new Intl.NumberFormat("ru-RU",{maximumFractionDigits:d}).format(v):"—";
  const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
  const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
  const blankRows=()=>[20,50,100,200,300,500,700].map(size=>({size,project:null,fact:null}));
  const defaultState=()=>({version:2,site:"",date:today(),limit:300,rows:clone(PitFaceExample),factSource:"example",projectSource:"example",
    users:[{id:"operator",name:"Оператор",role:"Инженер"}],activeUser:"operator",photo:null});
  let state=defaultState(),draft=clone(state.rows),dirty=false,view="analysis",reports=[],selectedReport=null;
  let mode="compare",progress=0,animation=0,fitKey="",fits={},chartGeom=null,toastTimer,saveTimer,saveQueue=Promise.resolve();
  let photoImage=null,photoImageKey="",overlay=null,markMode="",marks=[],job=0,processing=false,overlayLoading=false,reportFilter="active",draftFactEdited=false,editingUserId=null;
  const titles={analysis:"Гранулометрия",photo:"Фотоанализ",reports:"Отчёты",metrics:"Метрики",settings:"Настройки",users:"Пользователи"};
  const sourceNames={example:"Пример · иллюстрация",manual:"Ручной ввод",photo:"Фотооценка · требует проверки",none:"Нет данных"};
  const msg=(el,text,error=false)=>{el.textContent=text;el.classList.toggle("error",error);};
  function toast(text){$("toast").textContent=text;$("toast").hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").hidden=true,3200);}
  function scheduleSave(){
    clearTimeout(saveTimer);
    saveTimer=setTimeout(flushSave,180);
  }
  function flushSave(){
    if(!saveTimer)return;
    clearTimeout(saveTimer);saveTimer=null;
    const snapshot=clone({state,draft,dirty,draftFactEdited});
    saveQueue=saveQueue.catch(()=>{}).then(()=>store.put("workspace","current",snapshot)).catch(()=>toast("Не удалось сохранить данные. Скачайте резервную копию."));
  }
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")flushSave();});
  function showView(name,updateHash=true){
    if(!titles[name])return;
    view=name;
    document.querySelectorAll(".view").forEach(el=>el.hidden=el.id!=="view-"+name);
    document.querySelectorAll(".nav").forEach(el=>{
      const active=el.dataset.view===name;el.classList.toggle("active",active);
      if(active)el.setAttribute("aria-current","page");else el.removeAttribute("aria-current");
    });
    $("crumb").textContent=titles[name];
    if(updateHash&&location.hash!=="#"+name)history.replaceState(null,"","#"+name);
    if(name==="analysis"){renderAnalysis();requestAnimationFrame(renderChart);}
    if(name==="photo")renderPhoto();
    if(name==="reports")renderReports();
    if(name==="metrics")renderSummary();
    if(name==="users")renderUsers();
    window.scrollTo({top:0,behavior:"instant"});
  }
  document.addEventListener("click",e=>{
    const button=e.target.closest("[data-view]");
    if(button){e.preventDefault();showView(button.dataset.view);}
  });
  document.querySelector(".brand").addEventListener("click",e=>{e.preventDefault();showView("analysis");});
  window.addEventListener("hashchange",()=>showView(location.hash.slice(1)||"analysis",false));
  function operator(){return state.users.find(u=>u.id===state.activeUser)||state.users[0];}
  function renderProfile(){
    const u=operator();$("profile-name").textContent=u?.name||"Оператор";$("avatar").textContent=(u?.name||"О").trim().charAt(0).toUpperCase();
  }
  function renderRows(){
    const tbody=$("data-rows");tbody.replaceChildren();
    draft.forEach((r,i)=>{
      const tr=document.createElement("tr");
      for(const key of ["size","project","fact"]){
        const td=document.createElement("td"),input=document.createElement("input");
        input.type="number";input.step="any";input.min=key==="size"?"0.001":"0";if(key!=="size")input.max="100";
        input.value=r[key]??"";input.setAttribute("aria-label",["Размер, мм","Проект, %","Факт, %"][["size","project","fact"].indexOf(key)] + ", строка "+(i+1));
        input.addEventListener("input",()=>{draft[i][key]=number(input.value);dirty=true;if(key==="fact")draftFactEdited=true;msg($("data-message"),"Есть неприменённые изменения.");scheduleSave();});
        td.append(input);tr.append(td);
      }
      const td=document.createElement("td"),del=document.createElement("button");
      del.type="button";del.className="remove-row";del.textContent="×";del.title="Удалить строку";del.setAttribute("aria-label","Удалить строку "+(i+1));
      del.addEventListener("click",()=>{if(draft.length<=2){msg($("data-message"),"Оставьте минимум две строки.",true);return;}draft.splice(i,1);dirty=true;renderRows();scheduleSave();});
      td.append(del);tr.append(td);tbody.append(tr);
    });
  }
  function renderFields(){
    $("measure-site").value=state.site;$("measure-date").value=state.date;$("measure-limit").value=state.limit??"";
    renderRows();
  }
  for(const [el,key] of [["measure-site","site"],["measure-date","date"],["measure-limit","limit"]]){
    $(el).addEventListener("input",()=>{state[key]=key==="limit"?number($(el).value):$(el).value;scheduleSave();});
  }
  function applyData(){
    const errors=C.validateRows(draft);
    if(errors.length){msg($("data-message"),errors[0],true);return false;}
    if(!C.points(draft,"project").length&&!C.points(draft,"fact").length){
      msg($("data-message"),"Введите значения проекта или факта.",true);return false;
    }
    const projectChanged=JSON.stringify(draft.map(r=>[r.size,r.project]))!==JSON.stringify(state.rows.map(r=>[r.size,r.project]));
    const factChanged=JSON.stringify(draft.map(r=>[r.size,r.fact]))!==JSON.stringify(state.rows.map(r=>[r.size,r.fact]));
    if(factChanged&&state.factSource==="photo"&&state.photo?.needsAnalysis&&!draftFactEdited){
      msg($("data-message"),"Повторите фотоанализ или введите фактические значения вручную.",true);return false;
    }
    if(projectChanged)state.projectSource=C.points(draft,"project").length?"manual":"none";
    if(factChanged){
      if(state.factSource==="photo"&&state.photo?.result&&!draftFactEdited){
        const vals=C.distribution(state.photo.result.objects,draft.map(r=>r.size));
        if(vals)draft.forEach((r,i)=>r.fact=Math.round(vals[i]*10)/10);
      }else state.factSource=C.points(draft,"fact").length?"manual":"none";
    }
    state.rows=clone(draft);dirty=false;draftFactEdited=false;fitKey="";stopAnimation();renderAnalysis();
    msg($("data-message"),"Значения применены.");scheduleSave();return true;
  }
  $("apply-data").addEventListener("click",applyData);
  $("paste-data").addEventListener("click",()=>{$("paste-message").textContent="";$("paste-dialog").showModal();});
  $("apply-paste").addEventListener("click",()=>{
    try{
      draft=C.parseTable($("paste-text").value);dirty=true;draftFactEdited=true;
      renderRows();scheduleSave();$("paste-dialog").close();$("paste-text").value="";
      msg($("data-message"),"Таблица вставлена. Нажмите «Применить значения».");
    }catch(e){msg($("paste-message"),e.message,true);}
  });
  $("add-row").addEventListener("click",()=>{
    if(draft.length>=100){msg($("data-message"),"Максимум 100 строк.",true);return;}
    const last=Number(draft.at(-1)?.size)||0;draft.push({size:last?last*2:10,project:null,fact:null});dirty=true;renderRows();scheduleSave();
  });
  $("load-example").addEventListener("click",()=>{
    if(!confirm("Заменить текущие значения демонстрационным примером?"))return;
    draft=clone(PitFaceExample);state.rows=clone(draft);state.factSource=state.projectSource="example";state.photo=null;
    resetPhotoRuntime();dirty=false;draftFactEdited=false;fitKey="";renderRows();renderAnalysis();scheduleSave();toast("Загружен иллюстративный пример.");
  });
  $("new-measurement").addEventListener("click",()=>{
    if(!confirm("Начать новый замер? Текущий черновик будет заменён. Сохранённые отчёты останутся."))return;
    state.rows=blankRows();draft=clone(state.rows);state.factSource=state.projectSource="none";state.photo=null;
    state.site="";state.date=today();state.limit=700;resetPhotoRuntime();dirty=false;draftFactEdited=false;fitKey="";stopAnimation();
    renderFields();renderAnalysis();msg($("data-message"),"Новый замер.");scheduleSave();
  });
  function renderAnalysis(){
    const source=state.factSource||"none";
    $("source-text").textContent=sourceNames[source]||sourceNames.none;
    if(state.projectSource==="example"&&source!=="example")$("source-text").textContent+=" · проект из примера";
    $("source-badge").dataset.source=source;
    $("measurement-note").textContent=source==="photo"?(state.photo?.needsAnalysis?"Параметры снимка изменены. Повторите фотоанализ перед сохранением отчёта.":"Фотофакт оценивается по площади областей на плоском снимке. Сопоставимость с проектной кривой требует проверки."):
      source==="example"?"Демонстрационные значения взяты из иллюстрации и не являются полевыми замерами.":"";
    renderMetricCards();renderChart();
  }
  function quantile(rows,key,q){return C.interpolate(C.points(rows,key),q,true);}
  function metricHtml(label,f,p,unit){
    const round=v=>Number.isFinite(v)?(unit==="мм"?Math.round(v):Math.round(v*10)/10):null;
    const a=round(f),b=round(p),delta=a!==null&&b!==null&&a!==0?(b-a)/a*100:null;
    return '<div class="metric"><div class="metric-label">'+esc(label)+'</div><div class="metric-value"><span class="fact-value">'+format(a,unit==="мм"?0:1)+'</span><span class="arrow">→</span><span>'+format(b,unit==="мм"?0:1)+'</span><small>'+esc(unit)+'</small></div><div class="metric-delta">'+(delta===null?"Нет сравнения":(delta>0?"+":"")+format(delta,1)+" %")+'</div></div>';
  }
  function renderMetricCards(){
    const rows=state.rows,limit=state.limit;
    const over=key=>{const v=C.interpolate(C.points(rows,key),limit);return v===null?null:100-v;};
    $("metric-cards").innerHTML=metricHtml("P50 · факт → проект",quantile(rows,"fact",50),quantile(rows,"project",50),"мм")+
      metricHtml("P80 · факт → проект",quantile(rows,"fact",80),quantile(rows,"project",80),"мм")+
      metricHtml("Негабарит > "+format(limit,0)+" мм",over("fact"),over("project"),"%");
  }
  function getFits(){
    const key=JSON.stringify(state.rows);
    if(key!==fitKey){
      fits={};
      for(const k of ["fact","project"]){
        const ps=C.points(state.rows,k);
        fits[k]={rr:C.fitModel(ps,"rr"),sw:C.fitModel(ps,"sw")};
      }
      fitKey=key;
    }
    return fits;
  }
  const svgEl=(tag,attrs,text)=>{const el=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el;};
  function niceMax(n){const p=Math.pow(10,Math.floor(Math.log10(Math.max(1,n))));return Math.ceil(n/(p/2))*(p/2);}
  function renderChart(){
    if($("view-analysis").hidden)return;
    const svg=$("chart"),fact=C.points(state.rows,"fact"),project=C.points(state.rows,"project");
    const has=fact.length>=2||project.length>=2;
    $("chart-empty").hidden=has;svg.style.visibility=has?"visible":"hidden";
    if(!has){svg.replaceChildren();return;}
    const width=Math.max(300,Math.round(svg.getBoundingClientRect().width||700)),height=width<500?282:355;
    const left=width<500?39:45,right=13,top=23,bottom=height-40;
    const maxX=niceMax(Math.max(...state.rows.map(r=>r.size).filter(Number.isFinite),1));
    const X=x=>left+x/maxX*(width-left-right),Y=y=>bottom-y/100*(bottom-top);
    chartGeom={width,height,left,right,top,bottom,maxX,X,Y};
    svg.setAttribute("viewBox","0 0 "+width+" "+height);svg.replaceChildren();
    const add=(tag,attrs,text)=>{const e=svgEl(tag,attrs,text);svg.append(e);return e;};
    const defs=svgEl("defs",{}),grad=svgEl("linearGradient",{id:"chart-band",x1:"0",y1:"1",x2:"1",y2:"0"});
    grad.append(svgEl("stop",{offset:"0%","stop-color":"#58cee7","stop-opacity":".12"}),svgEl("stop",{offset:"100%","stop-color":"#ffc72c","stop-opacity":".26"}));defs.append(grad);svg.append(defs);
    for(const y of [0,25,50,75,100]){
      add("line",{x1:left,y1:Y(y),x2:width-right,y2:Y(y),stroke:"#304653","stroke-width":1,"stroke-dasharray":y===50||y===75?"4 4":"none"});
      add("text",{x:left-6,y:Y(y)+4,fill:"#a9b8c2","font-size":11,"text-anchor":"end"},y);
    }
    const ticks=width<500?4:5;
    for(let i=0;i<=ticks;i++){
      const v=maxX*i/ticks;
      add("line",{x1:X(v),y1:top,x2:X(v),y2:bottom,stroke:"#273b47","stroke-width":1});
      add("text",{x:X(v),y:bottom+17,fill:"#a9b8c2","font-size":11,"text-anchor":i===0?"start":i===ticks?"end":"middle"},format(v,0));
    }
    add("text",{x:left,y:14,fill:"#c7d7df","font-size":11,"font-weight":700},"Проход, %");
    add("text",{x:(left+width-right)/2,y:height-6,fill:"#c7d7df","font-size":11,"font-weight":700,"text-anchor":"middle"},"Размер, мм");
    const path=ps=>ps.map((p,i)=>(i?"L":"M")+X(p[0]).toFixed(2)+" "+Y(p[1]).toFixed(2)).join(" ");
    const draw=(ps,color,w,dash,opacity=1)=>{
      if(ps.length<2)return;
      add("path",{d:path(ps),fill:"none",stroke:color,"stroke-width":w,"stroke-linejoin":"round","stroke-linecap":"round","stroke-dasharray":dash||"none",opacity});
    };
    const common=[...new Set([...fact,...project].map(p=>p[0]))].sort((a,b)=>a-b)
      .map(x=>[x,C.interpolate(fact,x),C.interpolate(project,x)]).filter(p=>p[1]!==null&&p[2]!==null);
    if(mode==="compare"&&common.length>1){
      const a=common.map(p=>[p[0],p[1]]),b=common.slice().reverse().map(p=>[p[0],p[2]]);
      add("path",{d:path(a)+" "+path(b).replace(/^M/,"L")+" Z",fill:"url(#chart-band)"});
    }
    const f=getFits(),colors={fact:"#58cee7",project:"#ffc72c"};
    for(const kind of ["rr","sw"]){
      if(!$(kind==="rr"?"show-rr":"show-sw").checked)continue;
      for(const key of ["fact","project"]){
        const fit=f[key][kind];if(!fit)continue;
        if(mode==="transition")continue;
        const ps=key==="fact"?fact:project;if(ps.length<3)continue;
        const lo=ps[0][0],hi=ps.at(-1)[0],curve=[];
        for(let i=0;i<=120;i++){const x=lo+(hi-lo)*i/120;curve.push([x,C.model(kind,x,fit.parameters)]);}
        draw(curve,kind==="rr"?"#bd9dff":"#64deb8",2,kind==="rr"?"8 5":"2 5",key==="fact"?.55:.95);
      }
    }
    if(mode==="transition"&&common.length>1){
      draw(fact,colors.fact,2,null,.45);draw(project,colors.project,2,null,.45);
      draw(common.map(p=>[p[0],p[1]*(1-progress)+p[2]*progress]),colors.project,4);
      for(const kind of ["rr","sw"]){
        if(!$(kind==="rr"?"show-rr":"show-sw").checked||!f.fact[kind]||!f.project[kind])continue;
        const curve=[];
        for(let i=0;i<=120;i++){
          const x=common[0][0]+(common.at(-1)[0]-common[0][0])*i/120;
          curve.push([x,C.model(kind,x,f.fact[kind].parameters)*(1-progress)+C.model(kind,x,f.project[kind].parameters)*progress]);
        }
        draw(curve,kind==="rr"?"#bd9dff":"#64deb8",2,kind==="rr"?"8 5":"2 5");
      }
    }else{
      draw(fact,colors.fact,3.2);draw(project,colors.project,3.4);
      for(const key of ["fact","project"])for(const [x,y] of key==="fact"?fact:project)
        add("circle",{cx:X(x),cy:Y(y),r:3,fill:colors[key],stroke:"#10202a","stroke-width":1});
    }
    for(const q of [50,80]){
      const fy=C.interpolate(fact,q,true),py=C.interpolate(project,q,true),yy=Y(q);
      add("line",{x1:left,y1:yy,x2:width-right,y2:yy,stroke:"#a9b8c2","stroke-opacity":".28","stroke-dasharray":"3 5"});
      if(fy!==null&&py!==null&&Math.abs(X(fy)-X(py))>22){
        const x1=X(fy),x2=X(py),dir=Math.sign(x2-x1),tip=x2-dir*4;
        add("line",{x1:x1-dir*3,y1:yy,x2:tip-dir*5,y2:yy,stroke:"#ffc72c","stroke-width":1.8});
        add("path",{d:"M"+tip+" "+yy+" L"+(tip-dir*7)+" "+(yy-4)+" L"+(tip-dir*7)+" "+(yy+4)+" Z",fill:"#ffc72c"});
      }
      add("text",{x:width-right-3,y:yy-4,fill:"#a9b8c2","font-size":10,"text-anchor":"end"},"P"+q);
    }
    add("g",{id:"cursor-layer","pointer-events":"none"});
    const errors=[];
    for(const key of ["fact","project"])for(const kind of ["rr","sw"])if(f[key][kind])
      errors.push((key==="fact"?"Факт":"Проект")+" "+(kind==="rr"?"RR":"SW")+" · RMSE "+format(f[key][kind].rmse,1)+" п.п.");
    $("model-note").textContent=errors.length?"Модели приближены к точкам. "+errors.join(" / "):"Для подбора моделей нужны минимум три точки.";
  }
  $("chart").addEventListener("pointermove",e=>{
    if(!chartGeom)return;
    const g=chartGeom,box=$("chart").getBoundingClientRect(),x=(e.clientX-box.left)*g.width/box.width;
    const layer=$("cursor-layer");if(!layer)return;layer.replaceChildren();
    if(x<g.left||x>g.width-g.right)return;
    const size=(x-g.left)/(g.width-g.left-g.right)*g.maxX;
    layer.append(svgEl("line",{x1:x,x2:x,y1:g.top,y2:g.bottom,stroke:"#eef4f7","stroke-dasharray":"3 4"}));
    const a=C.interpolate(C.points(state.rows,"fact"),size),b=C.interpolate(C.points(state.rows,"project"),size);
    $("chart-readout").textContent="Размер "+format(size,0)+" мм · факт "+format(a,1)+" % · проект "+format(b,1)+" %";
  });
  $("chart").addEventListener("pointerleave",()=>{
    $("cursor-layer")?.replaceChildren();$("chart-readout").textContent="Наведите на график, чтобы увидеть значения.";
  });
  function stopAnimation(){if(animation)cancelAnimationFrame(animation);animation=0;$("play-transition").textContent="▶ Анимация";}
  function setMode(m){
    stopAnimation();mode=m;
    $("mode-compare").setAttribute("aria-pressed",String(m==="compare"));
    $("mode-transition").setAttribute("aria-pressed",String(m==="transition"));
    $("transition-controls").hidden=m!=="transition";
    if(m==="transition"){progress=0;$("progress").value=0;$("progress-value").textContent="0 %";}
    renderChart();
  }
  $("mode-compare").addEventListener("click",()=>setMode("compare"));
  $("mode-transition").addEventListener("click",()=>setMode("transition"));
  $("progress").addEventListener("input",()=>{stopAnimation();progress=Number($("progress").value)/100;$("progress-value").textContent=$("progress").value+" %";renderChart();});
  $("play-transition").addEventListener("click",()=>{
    if(animation){stopAnimation();return;}
    if(progress>=1)progress=0;
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){progress=1;$("progress").value=100;$("progress-value").textContent="100 %";renderChart();return;}
    const start=performance.now(),from=progress,duration=2300*(1-from);
    $("play-transition").textContent="Ⅱ Пауза";
    function tick(now){
      const t=Math.min(1,(now-start)/duration),ease=t*t*(3-2*t);
      progress=from+(1-from)*ease;$("progress").value=Math.round(progress*100);$("progress-value").textContent=Math.round(progress*100)+" %";renderChart();
      if(t<1)animation=requestAnimationFrame(tick);else stopAnimation();
    }
    animation=requestAnimationFrame(tick);
  });
  for(const key of ["show-rr","show-sw"])$(key).addEventListener("change",renderChart);
  if("ResizeObserver" in window){
    let last=0;new ResizeObserver(()=>{const w=Math.round($("chart").getBoundingClientRect().width);if(w>0&&w!==last){last=w;renderChart();}}).observe($("chart"));
  }else window.addEventListener("resize",renderChart);
  function resetPhotoRuntime(){
    job++;processing=false;photoImage=null;photoImageKey="";overlay=null;overlayLoading=false;markMode="";marks=[];
  }
  function photoMessage(text,error=false){msg($("photo-message"),text,error);}
  function photoOptions(){
    const p=state.photo;
    if(!p)return;
    p.referenceLength=Number($("reference-length").value)||0;
    p.sensitivity=Number($("sensitivity").value)/100;
    p.minRadius=Number($("min-radius").value)||5;
    p.includeEdges=$("include-edges").checked;
    p.needsAnalysis=true;$("sensitivity-value").textContent=format(p.sensitivity*100,0)+" %";
    updatePhotoButtons();scheduleSave();
  }
  function updatePhotoButtons(){
    const p=state.photo,ready=p&&p.calibration.length===2&&p.referenceLength>0&&p.minRadius>=3&&p.minRadius<=24;
    $("analyze-photo").disabled=!ready||processing;
    $("analyze-photo").textContent=processing?"Обработка…":"Обработать снимок";
    $("calibrate").disabled=processing;$("exclude").disabled=processing||!p;$("clear-exclusions").disabled=processing||!p?.exclusions.length;
    $("replace-photo").disabled=processing;
    for(const key of ["reference-length","sensitivity","min-radius","include-edges","apply-coordinates","coord-x1","coord-y1","coord-x2","coord-y2"])$(key).disabled=processing;
  }
  function ensurePhotoImage(){
    const p=state.photo;
    if(!p)return Promise.resolve(null);
    if(photoImage&&photoImageKey===p.dataUrl)return Promise.resolve(photoImage);
    return new Promise((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>{if(state.photo===p){photoImage=img;photoImageKey=p.dataUrl;}resolve(img);};
      img.onerror=()=>reject(new Error("Не удалось открыть сохранённый снимок."));
      img.src=p.dataUrl;
    });
  }
  function canvasSize(img){
    const scale=Math.min(1,720/Math.max(img.naturalWidth,img.naturalHeight));
    return [Math.max(5,Math.round(img.naturalWidth*scale)),Math.max(5,Math.round(img.naturalHeight*scale))];
  }
  function drawPhoto(){
    const canvas=$("photo-canvas"),p=state.photo;
    if(!p||!photoImage)return;
    const [w,h]=canvasSize(photoImage);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const ctx=canvas.getContext("2d");ctx.drawImage(photoImage,0,0,w,h);
    if(overlay&&overlay.width===w&&overlay.height===h)ctx.drawImage(overlay,0,0);
    ctx.save();ctx.lineWidth=Math.max(2,w/300);ctx.font="bold "+Math.max(12,w/45)+"px system-ui";
    for(const r of p.exclusions){
      ctx.fillStyle="rgba(255,77,77,.18)";ctx.strokeStyle="#ff8c83";
      ctx.fillRect(r.x*w,r.y*h,r.w*w,r.h*h);ctx.strokeRect(r.x*w,r.y*h,r.w*w,r.h*h);
    }
    const points=markMode==="calibrate"?marks:p.calibration;
    if(points.length){
      ctx.strokeStyle="#ffc72c";ctx.fillStyle="#ffc72c";
      if(points.length===2){ctx.beginPath();ctx.moveTo(points[0].x*w,points[0].y*h);ctx.lineTo(points[1].x*w,points[1].y*h);ctx.stroke();}
      for(const q of points){ctx.beginPath();ctx.arc(q.x*w,q.y*h,Math.max(4,w/125),0,Math.PI*2);ctx.fill();}
    }
    if(markMode==="exclude")for(const q of marks){ctx.fillStyle="#ff8c83";ctx.beginPath();ctx.arc(q.x*w,q.y*h,5,0,Math.PI*2);ctx.fill();}
    ctx.restore();
    canvas.classList.toggle("marking",!!markMode);
  }
  function markHelp(){
    const help=$("canvas-help");help.hidden=!markMode;
    $("calibration-coordinates").hidden=markMode!=="calibrate";
    help.textContent=markMode==="calibrate"?"Отметьте две точки известного отрезка на снимке. Длина задаётся справа.":
      markMode==="exclude"?"Отметьте два противоположных угла области, которую нужно исключить.":"";
  }
  function renderPhoto(){
    const p=state.photo;
    $("drop-zone").hidden=!!p;$("canvas-wrap").hidden=!p;$("photo-actions").hidden=!p;
    $("photo-status").textContent=p?(p.result?"Фото оценено":"Снимок загружен"):"Нет снимка";
    $("reference-length").value=p?.referenceLength||"";
    $("sensitivity").value=Math.round((p?.sensitivity||1)*100);
    $("min-radius").value=p?.minRadius||5;$("include-edges").checked=!!p?.includeEdges;
    $("sensitivity-value").textContent=$("sensitivity").value+" %";
    $("photo-result").hidden=!p?.result;
    if(p?.result){
      const included=p.result.objects.filter(o=>o.included).length;
      $("photo-summary").innerHTML="<p>Учтено областей: <b>"+included+"</b></p><p>Доля площади снимка: <b>"+format(p.result.coverage*100,1)+" %</b></p>"+
        "<p>"+(p.needsAnalysis?"Параметры изменены. Повторите обработку.":"Фотооценка перенесена в график при наличии корректных размеров.")+"</p>";
    }
    updatePhotoButtons();markHelp();
    if(p)ensurePhotoImage().then(img=>{if(img&&state.photo===p){drawPhoto();if(p.result&&!p.needsAnalysis&&!overlay&&!processing)restoreOverlay(p,img);}}).catch(e=>photoMessage(e.message,true));
    else photoMessage("Для анализа нужен снимок с известным масштабом.");
  }
  async function loadPhoto(file){
    if(!file)return;
    if(!["image/jpeg","image/png","image/webp"].includes(file.type)){photoMessage("Выберите JPG, PNG или WebP.",true);return;}
    if(file.size>25*1024*1024){photoMessage("Файл превышает 25 МБ.",true);return;}
    const url=URL.createObjectURL(file);
    try{
      const img=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error("Не удалось прочитать изображение."));i.src=url;});
      if(img.naturalWidth<5||img.naturalHeight<5)throw new Error("Снимок слишком мал.");
      const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement("canvas");
      c.width=Math.round(img.naturalWidth*scale);c.height=Math.round(img.naturalHeight*scale);
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      const dataUrl=c.toDataURL("image/jpeg",.88);
      resetPhotoRuntime();
      if(state.factSource==="photo"){
        state.rows.forEach(r=>r.fact=null);draft.forEach(r=>r.fact=null);state.factSource="none";fitKey="";
      }
      state.photo={dataUrl,name:file.name.slice(0,160),originalWidth:img.naturalWidth,originalHeight:img.naturalHeight,
        calibration:[],referenceLength:0,sensitivity:1,minRadius:5,includeEdges:false,exclusions:[],result:null,needsAnalysis:true};
      photoImage=null;overlay=null;markMode="calibrate";marks=[];
      renderPhoto();renderAnalysis();scheduleSave();photoMessage("Отметьте две точки масштаба на снимке.");
    }catch(e){photoMessage(e.message,true);}finally{URL.revokeObjectURL(url);}
  }
  $("drop-zone").addEventListener("click",()=>$("photo-file").click());
  $("replace-photo").addEventListener("click",()=>$("photo-file").click());
  $("photo-file").addEventListener("change",e=>{loadPhoto(e.target.files[0]);e.target.value="";});
  for(const name of ["drop-zone","canvas-wrap"]){
    const el=$(name);
    for(const type of ["dragenter","dragover"])el.addEventListener(type,e=>{e.preventDefault();el.classList.add("dragging");});
    for(const type of ["dragleave","drop"])el.addEventListener(type,e=>{e.preventDefault();el.classList.remove("dragging");});
    el.addEventListener("drop",e=>loadPhoto(e.dataTransfer.files[0]));
  }
  for(const key of ["reference-length","sensitivity","min-radius","include-edges"]){
    $(key).addEventListener(key==="sensitivity"?"input":"change",()=>{
      photoOptions();if(state.photo?.result)photoMessage("Параметры изменены. Повторите обработку.");
      renderPhoto();
      if(key==="reference-length"&&state.photo?.calibration.length===2&&state.photo.referenceLength>0)runPhoto();
    });
  }
  $("calibrate").addEventListener("click",()=>{markMode="calibrate";marks=[];markHelp();drawPhoto();});
  $("exclude").addEventListener("click",()=>{markMode="exclude";marks=[];markHelp();drawPhoto();});
  $("clear-exclusions").addEventListener("click",()=>{
    if(!state.photo)return;state.photo.exclusions=[];state.photo.needsAnalysis=true;markMode="";marks=[];overlay=null;
    drawPhoto();renderPhoto();photoMessage("Исключения удалены. Повторите обработку.");scheduleSave();
  });
  function completeCalibration(a,b){
    const p=state.photo;if(!p||!photoImage)return;
    const [w,h]=canvasSize(photoImage);
    if(Math.hypot((a.x-b.x)*w,(a.y-b.y)*h)<4){
      marks=[];photoMessage("Точки масштаба слишком близко друг к другу.",true);drawPhoto();return;
    }
    p.calibration=[a,b];p.needsAnalysis=true;markMode="";marks=[];overlay=null;drawPhoto();markHelp();scheduleSave();
    if(p.referenceLength>0)runPhoto();else photoMessage("Укажите длину эталона.");
  }
  $("apply-coordinates").addEventListener("click",()=>{
    const v=["coord-x1","coord-y1","coord-x2","coord-y2"].map(k=>number($(k).value));
    if(v.some(n=>n===null||!Number.isFinite(n)||n<0||n>100)){
      photoMessage("Введите четыре координаты от 0 до 100 %.",true);return;
    }
    completeCalibration({x:v[0]/100,y:v[1]/100},{x:v[2]/100,y:v[3]/100});
  });
  $("photo-canvas").addEventListener("pointerup",e=>{
    if(!markMode||!state.photo||!photoImage||processing)return;
    const box=e.currentTarget.getBoundingClientRect();
    const q={x:C.clamp((e.clientX-box.left)/box.width,0,1),y:C.clamp((e.clientY-box.top)/box.height,0,1)};
    marks.push(q);
    if(marks.length<2){drawPhoto();return;}
    const [a,b]=marks,p=state.photo;
    if(markMode==="calibrate"){
      completeCalibration(a,b);
    }else{
      const r={x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)};
      if(r.w>.005&&r.h>.005&&p.exclusions.length<50){p.exclusions.push(r);p.needsAnalysis=true;overlay=null;}
      markMode="";marks=[];drawPhoto();renderPhoto();photoMessage("Повторите обработку с учётом исключения.");scheduleSave();
    }
  });
  function runWorker(pixels,w,h,scale,options){
    return new Promise((resolve,reject)=>{
      let worker;
      try{worker=new Worker("js/analysis-worker.js");}catch(e){reject(e);return;}
      const timer=setTimeout(()=>{worker.terminate();reject(new Error("Время обработки истекло."));},60000);
      worker.onmessage=e=>{clearTimeout(timer);worker.terminate();if(e.data.error)reject(new Error(e.data.error));else resolve(e.data.result);};
      worker.onerror=()=>{clearTimeout(timer);worker.terminate();reject(new Error("Фоновая обработка недоступна."));};
      worker.postMessage({pixels:pixels.buffer,width:w,height:h,mmPerPixel:scale,options},[pixels.buffer]);
    });
  }
  function makeOverlay(boundary,w,h){
    const c=document.createElement("canvas");c.width=w;c.height=h;
    const ctx=c.getContext("2d"),im=ctx.createImageData(w,h);
    for(let i=0;i<boundary.length;i++){
      if(!boundary[i])continue;
      const j=i*4;im.data[j]=boundary[i]===1?169:255;im.data[j+1]=boundary[i]===1?255:140;
      im.data[j+2]=boundary[i]===1?255:131;im.data[j+3]=190;
    }
    ctx.putImageData(im,0,0);return c;
  }
  async function restoreOverlay(p,img){
    if(overlayLoading)return;overlayLoading=true;
    try{
      const [w,h]=canvasSize(img),[a,b]=p.calibration;
      if(!a||!b)return;
      const scale=p.referenceLength/Math.hypot((a.x-b.x)*w,(a.y-b.y)*h);
      if(!Number.isFinite(scale)||scale<=0)return;
      const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);
      const read=()=>ctx.getImageData(0,0,w,h).data;
      const opts={sensitivity:p.sensitivity,minRadius:p.minRadius,includeEdges:p.includeEdges,exclusions:p.exclusions};
      let result;
      try{result=await runWorker(read(),w,h,scale,opts);}catch{result=C.analyzePixels(read(),w,h,scale,opts);}
      if(state.photo===p&&!p.needsAnalysis&&!processing){overlay=makeOverlay(result.boundary,w,h);drawPhoto();}
    }catch{photoMessage("Не удалось восстановить границы. Повторите обработку.",true);}
    finally{overlayLoading=false;}
  }
  async function runPhoto(){
    const p=state.photo;if(!p||p.calibration.length!==2||processing)return;
    if(!(p.referenceLength>0)||p.minRadius<3||p.minRadius>24){photoMessage("Проверьте длину эталона и минимальный радиус.",true);return;}
    const token=++job;processing=true;updatePhotoButtons();photoMessage("Выделяем области на снимке…");
    try{
      const img=await ensurePhotoImage();if(token!==job||state.photo!==p)return;
      const [w,h]=canvasSize(img),[a,b]=p.calibration,dist=Math.hypot((a.x-b.x)*w,(a.y-b.y)*h),scale=p.referenceLength/dist;
      if(!Number.isFinite(scale)||scale<=0)throw new Error("Некорректный масштаб.");
      const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);
      const read=()=>ctx.getImageData(0,0,w,h).data;
      const options={sensitivity:p.sensitivity,minRadius:p.minRadius,includeEdges:p.includeEdges,exclusions:p.exclusions};
      let result;
      try{result=await runWorker(read(),w,h,scale,options);}
      catch{await new Promise(r=>setTimeout(r,20));result=C.analyzePixels(read(),w,h,scale,options);}
      if(token!==job||state.photo!==p)return;
      overlay=makeOverlay(result.boundary,w,h);
      p.result={objects:result.objects,coverage:result.coverage,threshold:result.threshold,width:w,height:h,mmPerPixel:scale};
      p.needsAnalysis=false;
      const values=C.distribution(result.objects,draft.map(r=>r.size));
      const errors=C.validateRows(draft.map(r=>({...r,fact:null})));
      if(!values){photoMessage("Не найдено пригодных областей. Проверьте снимок, масштаб и параметры.",true);}
      else if(errors.length){photoMessage("Фото обработано. Исправьте таблицу проекта перед переносом.",true);}
      else{
        const projectChanged=JSON.stringify(draft.map(r=>[r.size,r.project]))!==JSON.stringify(state.rows.map(r=>[r.size,r.project]));
        if(projectChanged)state.projectSource=C.points(draft,"project").length?"manual":"none";
        draft.forEach((r,i)=>r.fact=Math.round(values[i]*10)/10);
        state.rows=clone(draft);state.factSource="photo";dirty=false;draftFactEdited=false;fitKey="";
        renderRows();renderAnalysis();
        photoMessage("Фотооценка перенесена в график. Проверьте границы и значения.");
        if(result.coverage<.2)photoMessage("Покрытие низкое. Проверьте границы и исключения перед использованием.",true);
      }
      drawPhoto();renderPhoto();scheduleSave();
    }catch(e){photoMessage(e.message||"Не удалось обработать снимок.",true);}
    finally{if(token===job){processing=false;updatePhotoButtons();}}
  }
  $("analyze-photo").addEventListener("click",runPhoto);
  function reportSource(r){return r.legacy?"Старый макет":r.factSource==="example"||r.projectSource==="example"?"Пример":sourceNames[r.factSource]||"Нет данных";}
  function isExample(r){return r.legacy||r.factSource==="example"||r.projectSource==="example";}
  function validLimit(){return Number.isFinite(state.limit)&&state.limit>0;}
  $("save-report").addEventListener("click",async()=>{
    if(dirty&&!applyData())return;
    if(state.factSource==="photo"&&state.photo?.needsAnalysis){
      msg($("data-message"),"Повторите фотоанализ перед сохранением отчёта.",true);return;
    }
    if(!state.site.trim()){msg($("data-message"),"Укажите объект или участок.",true);$("measure-site").focus();return;}
    if(!state.date||!validLimit()){msg($("data-message"),"Укажите дату и положительный порог негабарита.",true);return;}
    if(C.points(state.rows,"project").length<2||C.points(state.rows,"fact").length<2){
      msg($("data-message"),"Для отчёта нужны минимум две точки проекта и факта.",true);return;
    }
    const report={...clone(state),id:id(),created:new Date().toISOString(),operator:clone(operator())};
    delete report.users;delete report.activeUser;
    try{await store.put("reports",report.id,report);reports=await store.all("reports");toast("Отчёт сохранён на устройстве.");renderSummary();}
    catch{toast("Не удалось сохранить отчёт. Проверьте место в хранилище.");}
  });
  const fmtDate=d=>/^\d{4}-\d{2}-\d{2}/.test(d||"")?d.slice(0,10).split("-").reverse().join("."):String(d||"—");
  async function renderReports(){
    try{reports=await store.all("reports");}catch{toast("Не удалось прочитать отчёты.");return;}
    const query=$("report-search").value.trim().toLocaleLowerCase("ru");
    const list=reports.slice().sort((a,b)=>(b.created||"").localeCompare(a.created||""))
      .filter(r=>(reportFilter==="all"||(reportFilter==="archive")===!!r.archived)&&(String(r.site||"")+" "+String(r.operator?.name||"")).toLocaleLowerCase("ru").includes(query));
    const body=$("report-list");body.replaceChildren();
    if(!list.length){const tr=document.createElement("tr");tr.innerHTML='<td colspan="5">Отчётов пока нет.</td>';body.append(tr);}
    for(const r of list){
      const tr=document.createElement("tr");
      tr.innerHTML="<td>"+esc(fmtDate(r.date))+"</td><td>"+esc(r.site||"Без участка")+"</td><td>"+esc(reportSource(r))+
        "</td><td>"+format(quantile(r.rows||[],"fact",80),0)+" мм</td><td></td>";
      const button=document.createElement("button");button.className="btn small";button.textContent="Открыть";
      button.addEventListener("click",()=>showReport(r.id));tr.lastElementChild.append(button);body.append(tr);
    }
  }
  $("report-search").addEventListener("input",renderReports);
  document.querySelectorAll("[data-filter]").forEach(b=>b.addEventListener("click",()=>{
    reportFilter=b.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
    $("report-detail").hidden=true;selectedReport=null;renderReports();
  }));
  $("archive-report").addEventListener("click",async()=>{
    const r=reports.find(x=>x.id===selectedReport);if(!r)return;
    try{r.archived=!r.archived;await store.put("reports",r.id,r);$("report-detail").hidden=true;selectedReport=null;
      await renderReports();toast(r.archived?"Отчёт в архиве.":"Отчёт возвращён из архива.");}
    catch{toast("Не удалось изменить отчёт.");}
  });
  function rowsTable(rows){
    return '<div class="table-scroll"><table class="list-table"><thead><tr><th>Размер, мм</th><th>Проект, %</th><th>Факт, %</th></tr></thead><tbody>'+
      rows.map(r=>"<tr><td>"+format(r.size)+"</td><td>"+format(r.project)+"</td><td>"+format(r.fact)+"</td></tr>").join("")+"</tbody></table></div>";
  }
  function reportChart(rows){
    const fact=C.points(rows,"fact"),project=C.points(rows,"project"),max=Math.max(1,...fact.map(p=>p[0]),...project.map(p=>p[0]));
    if(fact.length<2&&project.length<2)return "";
    const X=x=>45+x/max*545,Y=y=>240-y*2.15;
    let svg='<svg class="report-plot" viewBox="0 0 620 280" role="img" aria-label="График проекта и факта"><rect width="620" height="280" rx="8" fill="#f3f7f9"/>';
    for(const y of [0,25,50,75,100]){
      svg+='<line x1="45" x2="590" y1="'+Y(y)+'" y2="'+Y(y)+'" stroke="#b8c5cc"/><text x="37" y="'+(Y(y)+4)+'" text-anchor="end" font-size="12" fill="#304653">'+y+'</text>';
    }
    for(let i=0;i<=5;i++){
      const v=max*i/5;svg+='<text x="'+X(v)+'" y="257" text-anchor="middle" font-size="11" fill="#304653">'+format(v,0)+'</text>';
    }
    for(const [ps,color] of [[fact,"#167d9c"],[project,"#af7900"]]){
      if(ps.length<2)continue;
      const d=ps.map((p,i)=>(i?"L":"M")+X(p[0]).toFixed(2)+" "+Y(p[1]).toFixed(2)).join(" ");
      svg+='<path d="'+d+'" stroke="'+color+'" stroke-width="3" stroke-linejoin="round" fill="none"/>';
    }
    return svg+'<text x="45" y="14" font-size="11" fill="#304653">Проход, %</text><text x="315" y="275" text-anchor="middle" font-size="11" fill="#304653">Размер, мм</text>'+
      '<text x="422" y="14" font-size="11" fill="#167d9c">Факт</text><text x="477" y="14" font-size="11" fill="#956700">Проект</text></svg>';
  }
  function reportMarkup(r){
    const rows=r.rows||[],f=quantile(rows,"fact",80),p=quantile(rows,"project",80);
    return "<p><b>Объект</b> "+esc(r.site||"—")+"</p><p><b>Дата</b> "+esc(fmtDate(r.date))+
      "</p><p><b>Оператор</b> "+esc(r.operator?.name||"—")+"</p><p><b>Источник</b> "+esc(reportSource(r))+
      "</p><p><b>P80, факт → проект</b> "+format(f,0)+" → "+format(p,0)+" мм</p>"+
      reportChart(rows)+(rows.length?rowsTable(rows):"<p>В старом макете числовые данные не сохранялись.</p>")+
      (r.factSource==="photo"&&safePhoto(r.photo)?'<img class="report-photo" src="'+esc(r.photo.dataUrl)+'" alt="Снимок замера"><p>Фотооценка площади требует проверки и не заменяет ситовой анализ.</p>':"");
  }
  function showReport(key){
    const r=reports.find(x=>x.id===key);if(!r)return;
    selectedReport=key;$("report-content").innerHTML=reportMarkup(r);
    $("report-detail").hidden=false;$("restore-report").disabled=!!r.legacy||!r.rows?.length;$("archive-report").textContent=r.archived?"Вернуть из архива":"В архив";
    $("report-detail").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"});
  }
  $("close-report").addEventListener("click",()=>{$("report-detail").hidden=true;selectedReport=null;});
  $("restore-report").addEventListener("click",()=>{
    const r=reports.find(x=>x.id===selectedReport);if(!r?.rows?.length)return;
    if(!confirm("Открыть отчёт в редакторе и заменить текущий черновик?"))return;
    const users=state.users,activeUser=state.activeUser;
    resetPhotoRuntime();state={...clone(r),version:2,users,activeUser};delete state.id;delete state.created;delete state.operator;delete state.archived;
    draft=clone(state.rows);dirty=false;draftFactEdited=false;fitKey="";stopAnimation();
    renderFields();renderProfile();showView("analysis");scheduleSave();toast("Отчёт открыт в редакторе.");
  });
  function download(name,content,type){
    const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement("a");
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  function csvCell(v){
    let s=String(v??"");if(typeof v==="number")s=String(v).replace(".",",");
    else if(/^[\s]*[=+\-@]/.test(s))s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  }
  $("export-report").addEventListener("click",()=>{
    const r=reports.find(x=>x.id===selectedReport);if(!r)return;
    const lines=[["Объект",r.site],["Дата",r.date],["Оператор",r.operator?.name||""],["Источник",reportSource(r)],
      ["Негабарит больше, мм",r.limit],[],["Размер, мм","Проект, %","Факт, %"],...(r.rows||[]).map(x=>[x.size,x.project,x.fact])];
    download("BlastWise-замер-"+String(r.date||"report").replace(/[^0-9-]/g,"")+".csv","\ufeff"+lines.map(a=>a.map(csvCell).join(";")).join("\r\n"),"text/csv;charset=utf-8");
  });
  $("print-report").addEventListener("click",()=>{
    const r=reports.find(x=>x.id===selectedReport);if(!r)return;
    $("print-area").innerHTML="<h1>BlastWise · Отчёт гранулометрии</h1>"+reportMarkup(r);
    window.print();
  });
  async function renderSummary(){
    try{reports=await store.all("reports");}catch{return;}
    const real=reports.filter(r=>!isExample(r)),p80=real.map(r=>quantile(r.rows||[],"fact",80)).filter(Number.isFinite);
    const photos=real.filter(r=>r.factSource==="photo").length,mean=p80.length?p80.reduce((a,b)=>a+b,0)/p80.length:null;
    const tile=(label,value,unit)=>'<div class="metric"><div class="metric-label">'+esc(label)+'</div><div class="metric-value">'+format(value,0)+' <small>'+esc(unit)+'</small></div></div>';
    $("summary-metrics").innerHTML=tile("Отчёты",real.length,"шт.")+tile("С фотооценкой",photos,"шт.")+tile("Средний P80",mean,"мм");
  }
  function renderUsers(){
    const list=$("user-list");list.replaceChildren();
    for(const u of state.users){
      const row=document.createElement("div");row.className="user-row";
      row.innerHTML="<div><b>"+esc(u.name)+"</b><small>"+esc(u.role)+"</small></div>";
      const actions=document.createElement("div");actions.className="actions";
      const edit=document.createElement("button");edit.className="btn small ghost";edit.textContent="Изменить";
      edit.addEventListener("click",()=>{editingUserId=u.id;$("user-name").value=u.name;$("user-role").value=u.role;$("user-name").focus();});
      const b=document.createElement("button");b.className="btn small";b.textContent=u.id===operator()?.id?"Активен":"Выбрать";
      b.disabled=u.id===operator()?.id;b.addEventListener("click",()=>{state.activeUser=u.id;renderUsers();renderProfile();scheduleSave();});
      actions.append(edit,b);row.append(actions);list.append(row);
    }
    const u=operator();editingUserId=u?.id||null;$("user-name").value=u?.name||"";$("user-role").value=u?.role||"";
  }
  $("new-user").addEventListener("click",()=>{
    editingUserId=null;$("user-name").value="";$("user-role").value="";$("user-name").focus();
    msg($("user-message"),"Введите данные нового профиля.");
  });
  $("user-form").addEventListener("submit",e=>{
    e.preventDefault();const name=$("user-name").value.trim(),role=$("user-role").value.trim();
    if(!name||!role){msg($("user-message"),"Заполните имя и роль.",true);return;}
    const same=state.users.find(x=>x.name.toLocaleLowerCase("ru")===name.toLocaleLowerCase("ru")&&x.id!==editingUserId);
    if(same){msg($("user-message"),"Профиль с таким именем уже существует.",true);return;}
    let u=state.users.find(x=>x.id===editingUserId);
    if(u){u.name=name;u.role=role;}else{
      if(state.users.length>=100){msg($("user-message"),"Достигнут лимит профилей.",true);return;}
      u={id:id(),name,role};state.users.push(u);
    }
    state.activeUser=u.id;renderUsers();renderProfile();scheduleSave();msg($("user-message"),"Профиль сохранён.");
  });
  function safePhoto(p){
    if(!p||typeof p.dataUrl!=="string"||p.dataUrl.length>8000000||!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=\r\n]+$/.test(p.dataUrl))return null;
    const coords=a=>Array.isArray(a)?a.filter(q=>q&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&q.x>=0&&q.x<=1&&q.y>=0&&q.y<=1).slice(0,2):[];
    const exclusions=Array.isArray(p.exclusions)?p.exclusions.filter(q=>q&&[q.x,q.y,q.w,q.h].every(Number.isFinite)&&q.x>=0&&q.y>=0&&q.w>0&&q.h>0&&q.x+q.w<=1.00001&&q.y+q.h<=1.00001).slice(0,50):[];
    let result=null;
    if(p.result&&Array.isArray(p.result.objects)&&p.result.objects.length<=2500){
      const objects=p.result.objects.filter(o=>o&&Number.isFinite(o.areaPx)&&o.areaPx>0&&Number.isFinite(o.diameterMm)&&o.diameterMm>0)
        .map(o=>({id:Number(o.id)||0,areaPx:o.areaPx,diameterMm:o.diameterMm,included:!!o.included,touchesEdge:!!o.touchesEdge}));
      result={objects,coverage:Math.max(0,Math.min(1,Number(p.result.coverage)||0)),threshold:Number(p.result.threshold)||0,
        width:Number(p.result.width)||0,height:Number(p.result.height)||0,mmPerPixel:Number(p.result.mmPerPixel)||0};
    }
    return {dataUrl:p.dataUrl,name:String(p.name||"Снимок").slice(0,160),originalWidth:Number(p.originalWidth)||0,originalHeight:Number(p.originalHeight)||0,
      calibration:coords(p.calibration),referenceLength:Math.max(0,Number(p.referenceLength)||0),sensitivity:C.clamp(Number(p.sensitivity)||1,.55,1.6),
      minRadius:C.clamp(Number(p.minRadius)||5,3,24),includeEdges:!!p.includeEdges,exclusions,result,needsAnalysis:!!p.needsAnalysis};
  }
  function safeRows(rows){
    if(!Array.isArray(rows)||rows.length>100)throw new Error("Некорректная таблица.");
    const out=rows.map(r=>({size:typeof r?.size==="number"?r.size:null,project:typeof r?.project==="number"?r.project:null,fact:typeof r?.fact==="number"?r.fact:null}));
    if(C.validateRows(out).length)throw new Error("В таблице есть некорректные значения.");
    return out;
  }
  function safeDraft(rows){
    if(!Array.isArray(rows)||rows.length>100)throw new Error("Некорректный черновик.");
    const n=v=>typeof v==="number"&&Number.isFinite(v)?v:null;
    return rows.map(r=>({size:n(r?.size),project:n(r?.project),fact:n(r?.fact)}));
  }
  function safeState(s){
    if(!s||s.version!==2)throw new Error("Неподдерживаемый формат копии.");
    const rows=safeRows(s.rows);if(rows.length<2)throw new Error("Недостаточно строк.");
    const users=Array.isArray(s.users)?s.users.slice(0,100).filter(u=>u&&typeof u.name==="string"&&u.name.trim()).map(u=>({
      id:String(u.id||id()).slice(0,80),name:u.name.slice(0,80),role:String(u.role||"Инженер").slice(0,60)})):[];
    if(!users.length)users.push({id:"operator",name:"Оператор",role:"Инженер"});
    const source=v=>["example","manual","photo","none"].includes(v)?v:"none";
    return {version:2,site:String(s.site||"").slice(0,100),date:/^\d{4}-\d{2}-\d{2}$/.test(s.date||"")?s.date:today(),
      limit:Number.isFinite(s.limit)&&s.limit>0?s.limit:700,rows,factSource:source(s.factSource),projectSource:source(s.projectSource),
      users,activeUser:users.some(u=>u.id===s.activeUser)?s.activeUser:users[0].id,photo:safePhoto(s.photo)};
  }
  const reportEmail="info@blastwise.ru";
  const mailEndpoint="https://194-87-222-148.sslip.io/pitface-report";
  let mailSnapshot=null,mailBusy=false;
  function openMail(r){
    if(!r||r.legacy||!["manual","photo"].includes(r.factSource)||C.points(r.rows||[],"fact").length<2){
      toast("Сначала внесите фактические данные или обработайте снимок.");return;
    }
    if(r.factSource==="photo"&&(!r.photo?.result||r.photo.needsAnalysis)){
      toast("Повторите фотоанализ перед отправкой.");return;
    }
    mailSnapshot=clone(r);
    $("mail-address").value=reportEmail;$("mail-photo").checked=false;
    $("mail-photo-label").hidden=!(r.factSource==="photo"&&safePhoto(r.photo));
    msg($("mail-message"),"");$("mail-submit").disabled=false;
    $("mail-dialog").showModal();
  }
  $("mail-current").addEventListener("click",()=>{if(!dirty||applyData())openMail(state);});
  $("mail-report").addEventListener("click",()=>openMail(reports.find(r=>r.id===selectedReport)));
  $("mail-cancel").addEventListener("click",()=>{if(!mailBusy)$("mail-dialog").close();});
  $("mail-dialog").addEventListener("cancel",e=>{if(mailBusy)e.preventDefault();});
  $("mail-form").addEventListener("submit",async e=>{
    e.preventDefault();if(mailBusy||!mailSnapshot)return;
    const address=$("mail-address").value.trim().toLowerCase();
    if(address!==reportEmail){msg($("mail-message"),"Отправка подключена только к "+reportEmail+".",true);return;}
    if(!["blast-wise.ru","www.blast-wise.ru"].includes(location.hostname)){
      msg($("mail-message"),"Отправка доступна на опубликованном сайте blast-wise.ru.",true);return;
    }
    const r=mailSnapshot,rows=r.rows.filter(x=>Number.isFinite(x.size)&&Number.isFinite(x.fact)).map(x=>({size:x.size,fact:x.fact,project:r.projectSource==="manual"?x.project:null}));
    const payload={email:address,site:r.site,date:r.date,limit:r.limit,source:r.factSource,rows,
      photo:$("mail-photo").checked&&r.factSource==="photo"?r.photo.dataUrl:null};
    mailBusy=true;$("mail-submit").disabled=true;$("mail-cancel").disabled=true;msg($("mail-message"),"Передаём отчёт…");
    try{
      const response=await fetch(mailEndpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(30000)});
      const result=await response.json();
      if(!response.ok||!result.ok)throw new Error(result.message||"Не удалось отправить отчёт.");
      msg($("mail-message"),"Сервис доставки принял отчёт для "+reportEmail+".");
      toast("Отчёт передан в сервис доставки.");
      $("mail-submit").disabled=true;
    }catch(error){
      msg($("mail-message"),["TimeoutError","TypeError"].includes(error.name)?"Ответ не получен. Проверьте почту перед повторной отправкой.":error.message||"Не удалось отправить отчёт.",true);
    }finally{mailBusy=false;$("mail-cancel").disabled=false;
      if(!$("mail-message").textContent.startsWith("Сервис доставки принял"))$("mail-submit").disabled=false;
    }
  });
  $("backup").addEventListener("click",async()=>{
    try{
      const data={format:"blastwise-pitface-backup",version:2,exported:new Date().toISOString(),workspace:clone(state),draft:clone(draft),dirty,draftFactEdited,reports:await store.all("reports")};
      if(data.reports.length>1000)throw new Error("Слишком много отчётов для одной копии.");
      const json=JSON.stringify(data);
      if(new Blob([json]).size>512*1024*1024)throw new Error("Копия превышает 512 МБ.");
      download("BlastWise-PitFace-"+today()+".json",json,"application/json");
      msg($("settings-message"),"Резервная копия подготовлена.");
    }catch(err){msg($("settings-message"),err.message||"Не удалось создать копию.",true);}
  });
  $("restore-backup").addEventListener("click",()=>$("backup-file").click());
  $("backup-file").addEventListener("change",async e=>{
    const f=e.target.files[0];e.target.value="";if(!f)return;
    try{
      if(f.size>512*1024*1024)throw new Error("Копия превышает 512 МБ.");
      const data=JSON.parse(await f.text());
      if(data.format!=="blastwise-pitface-backup"||data.version!==2||!Array.isArray(data.reports)||data.reports.length>1000)throw new Error("Неверный формат копии.");
      const next=safeState(data.workspace),nextDraft=data.draft?safeDraft(data.draft):clone(next.rows);
      const incoming=data.reports.map(r=>{
        if(r.legacy)return {id:String(r.id||id()).slice(0,80),legacy:true,site:String(r.site||"").slice(0,100),date:String(r.date||"").slice(0,20),created:String(r.created||"").slice(0,32),rows:[],factSource:"example",projectSource:"example"};
        const clean=safeState({...r,users:[r.operator||{id:"operator",name:"Оператор",role:"Инженер"}],activeUser:r.operator?.id});
        return {...clean,id:String(r.id||id()).slice(0,80),created:String(r.created||"").slice(0,32),operator:clean.users[0],archived:!!r.archived};
      });
      if(!confirm("Заменить текущий черновик и обновить совпадающие отчёты из копии?"))return;
      for(const r of incoming)await store.put("reports",r.id,r);
      resetPhotoRuntime();state=next;draft=nextDraft;dirty=!!data.dirty;draftFactEdited=!!data.draftFactEdited;fitKey="";stopAnimation();
      renderFields();renderProfile();renderAnalysis();reports=await store.all("reports");scheduleSave();
      msg($("settings-message"),"Копия восстановлена.");toast("Резервная копия восстановлена.");
    }catch(err){msg($("settings-message"),err.message||"Не удалось прочитать копию.",true);}
  });
  async function init(){
    await store.open();
    try{
      const saved=await store.get("workspace","current");
      if(saved?.state){
        state=safeState(saved.state);draft=saved.draft? safeDraft(saved.draft):clone(state.rows);dirty=!!saved.dirty;draftFactEdited=!!saved.draftFactEdited;
      }else{
        // Preserve the old prototype's report metadata when it exists on this origin.
        try{
          const old=JSON.parse(localStorage.getItem("pitface-reports")||"[]");
          if(Array.isArray(old))for(const r of old.slice(0,1000)){
            const key="legacy-"+id();
            await store.put("reports",key,{id:key,legacy:true,site:String(r.area||"").slice(0,100),date:String(r.date||"").slice(0,20),created:"",rows:[],factSource:"example",projectSource:"example"});
          }
          const cfg=JSON.parse(localStorage.getItem("pitface-config")||"{}");
          if(Number(cfg.oversize)>0)state.limit=Number(cfg.oversize);
        }catch{}
        scheduleSave();flushSave();await saveQueue;
      }
      reports=await store.all("reports");
    }catch{toast("Не удалось прочитать сохранённые данные.");}
    renderFields();renderProfile();renderAnalysis();
    const requested=location.hash.slice(1);showView(titles[requested]?requested:"analysis",false);
    if(!store.persistent)toast("Хранилище недоступно. Данные сохраняются только до закрытия страницы.");
  }
  init();
})();
