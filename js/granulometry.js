"use strict";
(function () {
  const root=document.querySelector("[data-bwg]");
  if(!root)return;
  const data={"before": [[0.0, 4.0074], [10.0291, 11.9853], [19.9855, 24.0074], [39.9709, 40.0], [60.0291, 54.0074], [80.0145, 65.0], [100.0, 73.0147], [150.0, 84.0074], [200.0, 90.9926], [300.0, 96.9853], [500.0, 100.0]], "after": [[0.0, 6.9853], [10.0291, 18.0147], [19.9855, 33.0147], [39.9709, 51.9853], [60.0291, 66.9853], [80.0145, 76.9853], [100.0, 85.0], [150.0, 93.0147], [200.0, 96.9853], [300.0, 99.0074], [500.0, 100.0]]};
  const $ = id => root.querySelector("#bwg-"+id);
  const svg = $("chart");
  const ns = "http://www.w3.org/2000/svg";
  const colors = {before:"#45c2df",after:"#ffcb39",rr:"#bd9dff",sw:"#57dfbc"};
  const texts = {"ru":{"preview":"Предпросмотр","eyebrow":"АНАЛИТИКА · ГРАНУЛОМЕТРИЯ ВГМ","title":"От факта к целевому составу","lead":"Интерактивная схема изменения размеров кусков горной массы.","scheme":"СХЕМА · ИЛЛЮСТРАЦИЯ ЭФФЕКТА","chartTitle":"Кривые гранулометрии","transition":"Было → стало","stageBefore":"Исходный","stageMove":"Сдвиг","stageAfter":"Целевой","compare":"Сравнение","median":"Медианный размер","mm":"мм","coarse":"Размер при проходе 80 %","before":"Исходный факт","after":"Целевой план","chartDesc":"График накопленного прохода по размеру куска. Исходные линии показаны голубым и жёлтым, модели — фиолетовым и зелёным.","hint":"Наведите на график, чтобы увидеть значения","unit":"Размер, мм","play":"Показать анимацию","start":"Было","end":"Целевой вариант","compareNote":"Модельные линии для исходного и целевого вариантов показаны одновременно. Штриховка различает варианты.","models":"МОДЕЛИ РАСПРЕДЕЛЕНИЯ","readTitle":"Как читать график","rrText":"Описывает накопленную долю материала через характерный размер и показатель формы кривой.","swText":"Учитывает медианный и предельный размеры, а также форму распределения.","highlight":"Выделить модель","allModels":"Обе модели","closeNote":"Модельные и исходные линии могут почти совпадать. Выберите модель, чтобы выделить её.","lineKey":"Штриховка моделей","contextTitle":"Взрываемость","contextText":"Целевой вариант показывает условные идеализированные условия. По этим кривым взрываемость не рассчитывается.","methodTitle":"Примечание к схеме","methodText":"Исходные линии сохранены из текущей иллюстрации сайта. Модели приближены к этим линиям, полевые замеры не использовались. Промежуточный переход служит только для визуального сравнения.","sources":"Источники по моделям","footer":"Локальный макет · сайт не изменён","pause":"Пауза","replay":"Повторить анимацию","transitionNote":"Переход между модельными кривыми показан только для наглядности.","xAxis":"Размер куска, мм","yAxis":"Проход, %","point":"Размер","passing":"проход","layers":"Слои графика","mode":"Режим графика","scale":"Масштаб","position":"Положение перехода","switchLang":"Switch to English"},"en":{"preview":"Preview","eyebrow":"ROCK FRAGMENT SIZE DISTRIBUTION","title":"From baseline to target distribution","lead":"An interactive illustration of changes in rock fragment sizes.","scheme":"SCHEMATIC · EFFECT ILLUSTRATION","chartTitle":"Fragment size curves","before":"Baseline","after":"Target plan","compare":"Compare curves","transition":"Before → after","stageBefore":"Baseline","stageMove":"Shift","stageAfter":"Target","chartDesc":"Cumulative passing against fragment size. Baseline is blue, target is yellow, and models are violet and green.","hint":"Hover over the chart to inspect values","unit":"Size, mm","play":"Play animation","pause":"Pause","replay":"Replay animation","start":"Before","end":"Target","compareNote":"Model curves for the baseline and target are shown together. Line styles distinguish the two states.","transitionNote":"The transition interpolates between the model curves for illustration only.","median":"Median size","coarse":"Size at 80% passing","mm":"mm","models":"DISTRIBUTION MODELS","readTitle":"Reading the chart","rrText":"Describes cumulative passing using a characteristic size and a shape parameter.","swText":"Uses the median size, upper size limit and a shape parameter.","lineKey":"Model line styles","highlight":"Highlight a model","allModels":"Both models","closeNote":"Model and baseline lines can nearly coincide. Select a model to highlight it.","contextTitle":"Blastability","contextText":"The target illustrates idealised conditions. Blastability is not calculated from these curves.","methodTitle":"About this illustration","methodText":"The baseline and target lines come from the current site illustration. Models are fitted to those lines, without field measurements. Intermediate positions are for visual comparison only.","sources":"Model references","footer":"Local preview · site unchanged","xAxis":"Fragment size, mm","yAxis":"Passing, %","point":"Size","passing":"passing","layers":"Chart layers","mode":"Chart mode","scale":"Chart scale","position":"Transition position","switchLang":"Switch to Russian"}};
  let lang=document.documentElement.lang==="en"?"en":"ru", mode="compare", selected="all", maxX=200, progress=0, reveal=1, frame=0, playing=false, hoverX=null, layout=null;
  const active = {before:true,after:true,rr:true,sw:true};
  const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
  const tr = k => texts[lang][k] || texts.ru[k] || k;
  const rr = (x,p) => x<=0 ? 0 : -Math.expm1(-Math.LN2*Math.pow(x/p[0],p[1]));
  const sw = (x,p) => {
    if(x<=0) return 0;
    if(x>=p[1]) return 1;
    const r=Math.log(p[1]/x)/Math.log(p[1]/p[0]);
    return 1/(1+Math.pow(Math.max(0,r),p[2]));
  };
  function fit(points,kind,median) {
    const fn=kind==="rr" ? rr : sw;
    const bounds = kind==="rr" ? [[5,200],[.25,5]] : [[5,200],[25,2500],[.35,6]];
    function loss(logp) {
      const p=logp.map(Math.exp);
      if(p.some((v,i)=>v<bounds[i][0]||v>bounds[i][1]) || (kind==="sw" && p[1]<=p[0]*1.05)) return Infinity;
      return points.reduce((s,q)=>s+Math.pow(fn(q[0],p)-q[1]/100,2),0);
    }
    const starts = kind==="rr" ? [[median,1.1],[median,1.6]] :
      [[median,350,1.5],[median,700,2],[median,1200,2.4]];
    let best=null, bestLoss=Infinity;
    starts.forEach(start=>{
      let p=start.map(Math.log), e=loss(p), step=.6;
      for(let iter=0;iter<250 && step>0.00001;iter++){
        let improved=false;
        for(let i=0;i<p.length;i++){
          for(const d of [-1,1]){
            const q=p.slice();q[i]+=d*step;
            const v=loss(q);
            if(v<e){p=q;e=v;improved=true;}
          }
        }
        if(!improved)step*=.5;
      }
      if(e<bestLoss){bestLoss=e;best=p.map(Math.exp);}
    });
    return best;
  }
  const fitted = {
    rr:{before:fit(data.before,"rr",54),after:fit(data.after,"rr",38)},
    sw:{before:fit(data.before,"sw",54),after:fit(data.after,"sw",38)}
  };
  function rawAt(points,x){
    if(x<=points[0][0])return points[0][1]/100;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      if(x<=b[0])return (a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]))/100;
    }
    return points[points.length-1][1]/100;
  }
  function rawQuantile(points,q){
    if(q<=points[0][1]/100)return points[0][0];
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],v=q*100;
      if(v<=b[1])return a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1]);
    }
    return points[points.length-1][0];
  }
  function movingRawPoints(){
    const q0=(data.before[0][1]*(1-progress)+data.after[0][1]*progress)/100;
    const qs=[q0,...data.before.map(p=>p[1]/100),...data.after.map(p=>p[1]/100),1]
      .filter(q=>q>=q0).sort((a,b)=>a-b);
    const pts=qs.map(q=>[rawQuantile(data.before,q)*(1-progress)+rawQuantile(data.after,q)*progress,q]);
    return pts;
  }
  function movingRawPath(L){return linePath(movingRawPoints(),L);}
  function bandPath(L){
    const a=data.before.map(p=>[p[0],p[1]/100]);
    const b=mode==="transition"?movingRawPoints():data.after.map(p=>[p[0],p[1]/100]);
    return linePath(a,L)+" "+linePath(b.slice().reverse(),L).replace(/^M/,"L")+" Z";
  }
  function updateMetrics(){
    for(const entry of [["p50",.5],["p80",.8]]){
      const id=entry[0],q=entry[1],a=rawQuantile(data.before,q),b=rawQuantile(data.after,q);
      const initial=Math.round(a),current=Math.round(mode==="compare"?b:a+(b-a)*progress);
      $(id+"-before").textContent=initial;
      $(id+"-now").textContent=current;
      const change=(current-initial)/initial*100;
      const value=new Intl.NumberFormat(lang==="ru"?"ru-RU":"en-US",{minimumFractionDigits:1,maximumFractionDigits:1}).format(Math.abs(change));
      $(id+"-delta").textContent=(change<0?"−":change>0?"+":"")+value+" %";
      $(id+"-bar").style.width=Math.min(100,current/initial*100)+"%";
    }
  }
  function updateStages(){
    const at=mode==="compare"?-1:progress<.12?0:progress>.88?2:1;
    root.querySelectorAll("[data-bwg-stage]").forEach((el,i)=>{
      if(i===at)el.setAttribute("aria-current","step");
      else el.removeAttribute("aria-current");
      el.classList.toggle("bwg-done",at>i);
    });
  }
  function quantile(kind,p,q){
    if(q<=0)return 0;
    if(kind==="rr")return p[0]*Math.pow(-Math.log1p(-Math.min(q,.999999))/Math.LN2,1/p[1]);
    return p[1]*Math.exp(-Math.log(p[1]/p[0])*Math.pow(1/q-1,1/p[2]));
  }
  function modelAt(kind,x,t){
    const f=kind==="rr" ? rr : sw;
    if(mode==="compare")return f(x,fitted[kind].before);
    const a=quantile(kind,fitted[kind].before,.5),b=quantile(kind,fitted[kind].after,.5);
    // Invert the interpolated quantile curve for the pointer readout.
    let lo=0,hi=.999999;
    for(let i=0;i<32;i++){
      const q=(lo+hi)/2;
      const v=quantile(kind,fitted[kind].before,q)*(1-t)+quantile(kind,fitted[kind].after,q)*t;
      if(v<x)lo=q;else hi=q;
    }
    return (lo+hi)/2;
  }
  function getLayout(){
    const w=Math.max(280,Math.round(svg.getBoundingClientRect().width||600));
    const h=w<360 ? 280 : w<600 ? 320 : 395;
    const l=41,r=13,t=25,b=h-39;
    return {w,h,l,r,t,b,x:x=>l+x/maxX*(w-l-r),y:y=>b-y*(b-t)};
  }
  function linePath(points,L){
    return points.map((p,i)=>(i?"L":"M")+L.x(p[0]).toFixed(2)+" "+L.y(p[1]).toFixed(2)).join(" ");
  }
  function curvePath(kind,state,L){
    const f=kind==="rr" ? rr : sw, pts=[];
    for(let i=0;i<=420;i++){
      const x=maxX*i/420;
      pts.push([x,f(x,fitted[kind][state])]);
    }
    return linePath(pts,L);
  }
  function movingPath(kind,L){
    const pts=[];
    for(let i=0;i<=500;i++){
      const q=i/500*.999999;
      const x=quantile(kind,fitted[kind].before,q)*(1-progress)+quantile(kind,fitted[kind].after,q)*progress;
      pts.push([x,q]);
      if(x>maxX*1.15)break;
    }
    return linePath(pts,L);
  }
  function path(d,color,width,opacity,dash){
    return '<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" opacity="'+opacity+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
  }
  function render(){
    const L=getLayout();layout=L;
    const {w,h,l,r,t,b,x,y}=L;
    svg.setAttribute("viewBox","0 0 "+w+" "+h);
    let s='<defs><linearGradient id="bwg-band-fill" x1="0%" y1="100%" x2="95%" y2="0%"><stop offset="0%" stop-color="#45c2df" stop-opacity=".05"/><stop offset="55%" stop-color="#66d6c6" stop-opacity=".36"/><stop offset="100%" stop-color="#ffcb39" stop-opacity=".43"/></linearGradient><radialGradient id="bwg-plot-surface" cx="85%" cy="10%" r="100%"><stop offset="0%" stop-color="#1b3440"/><stop offset="100%" stop-color="#0b151d"/></radialGradient><radialGradient id="bwg-point-halo"><stop offset="0%" stop-color="#ffcb39" stop-opacity=".7"/><stop offset="100%" stop-color="#ffcb39" stop-opacity="0"/></radialGradient><clipPath id="bwg-plot-clip"><rect x="'+(l-1)+'" y="'+(t-2)+'" width="'+(w-l-r+2)+'" height="'+(b-t+4)+'"/></clipPath><clipPath id="bwg-reveal-clip"><rect x="'+(l-1)+'" y="'+(t-2)+'" width="'+((w-l-r+2)*reveal)+'" height="'+(b-t+4)+'"/></clipPath><marker id="bwg-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="#ffcb39"/></marker></defs>';
    const text=(tx,ty,str,anchor,fill,size,weight)=>'<text x="'+tx+'" y="'+ty+'" text-anchor="'+(anchor||"middle")+'" fill="'+(fill||"#9fb3bf")+'" font-size="'+(size||11)+'" font-weight="'+(weight||500)+'" font-family="Inter, -apple-system, sans-serif" paint-order="stroke" stroke="#0b151d" stroke-width="3" stroke-linejoin="round">'+str+'</text>';
    s+='<rect x="'+l+'" y="'+t+'" width="'+(w-l-r)+'" height="'+(b-t)+'" rx="3" fill="url(#bwg-plot-surface)" opacity=".8"/>';
    s+=text(l,14,tr("yAxis"),"start","#c2d1d9",11,700);
    [0,.25,.5,.75,1].forEach(v=>{
      const yy=y(v);
      s+='<line x1="'+l+'" y1="'+yy+'" x2="'+(w-r)+'" y2="'+yy+'" stroke="#31444f" stroke-width="1"/>';
      s+=text(l-8,yy+4,Math.round(v*100),"end");
    });
    const steps=w<380 ? 4 : 5;
    for(let i=0;i<=steps;i++){
      const v=maxX*i/steps,xx=x(v);
      s+='<line x1="'+xx+'" y1="'+t+'" x2="'+xx+'" y2="'+b+'" stroke="#253944" stroke-width="1"/>';
      s+=text(xx,b+17,Math.round(v),i===0?"start":i===steps?"end":"middle");
    }
    s+=text((l+w-r)/2,h-4,tr("xAxis"),"middle","#c2d1d9",11,700);
    s+='<g clip-path="url(#bwg-plot-clip)"><g clip-path="url(#bwg-reveal-clip)">';
    if(active.before && active.after && (mode==="compare"||progress>.002)){
      s+='<path d="'+bandPath(L)+'" fill="url(#bwg-band-fill)" opacity="'+(selected==="all"?1:.5)+'"/>';
    }
    for(const state of ["before","after"]){
      if(!active[state])continue;
      const opacity=mode==="transition"?(state==="before"?.65:.34):(selected==="all"?.94:.38);
      s+=path(linePath(data[state].map(p=>[p[0],p[1]/100]),L),colors[state],state==="after"?3.8:3.2,opacity);
    }
    if(mode==="compare"){
      for(const kind of ["rr","sw"]){
        if(!active[kind])continue;
        const emphasized=selected===kind, dim=selected!=="all" && !emphasized;
        s+=path(curvePath(kind,"before",L),colors[kind],emphasized?3.5:2.5,dim?.25:.84,kind==="rr"?"8 6":"2 5");
        s+=path(curvePath(kind,"after",L),colors[kind],emphasized?3.5:(kind==="rr"?2.7:1.7),dim?.25:1,null);
      }
    }else{
      if(active.after){
        const d=movingRawPath(L);
        s+=path(d,colors.after,11,.12);
        s+=path(d,colors.after,4.2,1);
      }
      for(const kind of ["rr","sw"]){
        if(active[kind])s+=path(movingPath(kind,L),colors[kind],selected===kind?3.6:2.8,selected!=="all"&&selected!==kind?.3:1,kind==="sw"?"4 3":null);
      }
    }
    s+='</g>';
    [.5,.8].forEach(v=>{
      const yy=y(v);
      s+='<line x1="'+l+'" y1="'+yy+'" x2="'+(w-r)+'" y2="'+yy+'" stroke="#afc1cb" stroke-opacity=".30" stroke-dasharray="3 5"/>';
      if(reveal<.98)return;
      const a=rawQuantile(data.before,v),bq=rawQuantile(data.after,v);
      const cur=mode==="compare"?bq:a+(bq-a)*progress;
      const xa=x(a),xb=x(cur);
      if(active.before && active.after && xa-xb>8){
        s+='<line x1="'+(xa-5)+'" y1="'+yy+'" x2="'+(xb+5)+'" y2="'+yy+'" stroke="#ffcb39" stroke-width="2.1" marker-end="url(#bwg-arrow)"/>';
      }
      if(active.after)s+='<circle cx="'+xb+'" cy="'+yy+'" r="14" fill="url(#bwg-point-halo)"/>';
      if(active.before){
        s+='<circle cx="' +xa+'" cy="'+yy+'" r="5.5" fill="#45c2df" stroke="#0b151d" stroke-width="2"/>';
        if(xa-xb>23)s+=text(xa+8,yy-8,Math.round(a),"start","#65c8e3",13,800);
      }
      if(active.after){
        s+='<circle cx="'+xb+'" cy="'+yy+'" r="6" fill="#ffcb39" stroke="#0b151d" stroke-width="2"/>';
        if(xa-xb>23)s+=text(xb-8,yy+17,Math.round(cur),"end","#ffcb39",13,800);
      }
    });
    if(hoverX!==null){
      const xx=x(hoverX);
      s+='<line x1="'+xx+'" y1="'+t+'" x2="'+xx+'" y2="'+b+'" stroke="#e0eaf0" stroke-opacity=".65" stroke-dasharray="3 3"/>';
      for(const state of ["before","after"])if(active[state]){
        s+='<circle cx="'+xx+'" cy="'+y(rawAt(data[state],hoverX))+'" r="4" fill="'+colors[state]+'" stroke="#0a1219" stroke-width="1.5"/>';
      }
    }
    s+='</g>';
    [.5,.8].forEach(v=>{
      s+=text(w-r-3,y(v)-4,v===.5?"P50":"P80","end","#b3c5cf",10,700);
    });
    svg.innerHTML=s;
    updateReadout();updateMetrics();updateStages();
  }
  function updateReadout(){
    if(hoverX===null){$("readout").textContent=tr("hint");return;}
    const v=Math.round(hoverX);
    let parts=[tr("point")+" "+v+" "+tr("mm")];
    for(const state of ["before","after"])if(active[state]){
      parts.push((state==="before"?tr("before"):tr("after"))+" "+Math.round(rawAt(data[state],v)*100)+"%");
    }
    for(const kind of ["rr","sw"])if(active[kind]){
      if(mode==="compare"){
        parts.push((kind==="rr"?"RR":"SW")+" "+Math.round((kind==="rr"?rr:sw)(v,fitted[kind].before)*100)+" / "+Math.round((kind==="rr"?rr:sw)(v,fitted[kind].after)*100)+"%");
      }else parts.push((kind==="rr"?"RR":"SW")+" "+Math.round(modelAt(kind,v,progress)*100)+"%");
    }
    $("readout").textContent=parts.join(" · ");
  }
  function stop(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;playing=false;updatePlay();
  }
  function updatePlay(){
    $("play-label").textContent=tr(playing?"pause":progress>=1?"replay":"play");
    root.querySelector(".bwg-play-icon").textContent=playing?"Ⅱ":"▶";
  }
  function setProgress(p){
    progress=clamp(p,0,1);
    $("progress").value=Math.round(progress*100);
    $("progress-value").textContent=Math.round(progress*100)+" %";
    render();updatePlay();
  }
  function play(){
    if(playing){stop();return;}
    if(progress>=1){progress=0;reveal=0;}
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){
      reveal=1;setProgress(1);return;
    }
    const start=performance.now(),from=progress,fromReveal=reveal;
    const drawMs=1100*(1-fromReveal),moveMs=2600*(1-from),duration=drawMs+moveMs;
    playing=true;updatePlay();
    function tick(now){
      const elapsed=Math.max(0,now-start);
      if(elapsed<drawMs){
        reveal=fromReveal+(1-fromReveal)*clamp(elapsed/drawMs,0,1);
        progress=from;
      }else{
        reveal=1;
        const t=moveMs?clamp((elapsed-drawMs)/moveMs,0,1):1,e=t*t*(3-2*t);
        progress=from+(1-from)*e;
      }
      $("progress").value=Math.round(progress*100);
      $("progress-value").textContent=Math.round(progress*100)+" %";
      render();
      if(elapsed<duration && playing)frame=requestAnimationFrame(tick);
      else stop();
    }
    frame=requestAnimationFrame(tick);
  }
  function setMode(m,animate=true){
    stop();mode=m;hoverX=null;
    $("compare").setAttribute("aria-pressed",String(m==="compare"));
    $("transition").setAttribute("aria-pressed",String(m==="transition"));
    $("playback").hidden=m!=="transition";
    $("mode-note").textContent=tr(m==="compare"?"compareNote":"transitionNote");
    if(m==="transition"){reveal=animate?0:1;setProgress(animate?0:progress);if(animate)play();}else {reveal=1;render();}
  }
  root.querySelectorAll("[data-bwg-stage]").forEach(el=>el.addEventListener("click",()=>{
    setMode("transition",false);reveal=1;setProgress(Number(el.dataset.bwgStage));
  }));
  $("focus-model").addEventListener("change",e=>{selected=e.target.value;render();});
  $("compare").addEventListener("click",()=>setMode("compare"));
  $("transition").addEventListener("click",()=>setMode("transition"));
  $("play").addEventListener("click",play);
  $("progress").addEventListener("input",e=>{stop();reveal=1;setProgress(Number(e.target.value)/100);});
  function setScale(n){
    maxX=n;hoverX=null;
    $("focus").setAttribute("aria-pressed",String(n===200));
    $("full").setAttribute("aria-pressed",String(n===500));
    render();
  }
  $("focus").addEventListener("click",()=>setScale(200));
  $("full").addEventListener("click",()=>setScale(500));
  root.querySelectorAll("[data-bwg-layer]").forEach(btn=>btn.addEventListener("click",()=>{
    const k=btn.dataset.bwgLayer;active[k]=!active[k];btn.setAttribute("aria-pressed",String(active[k]));render();
  }));
  function pointer(e){
    if(!layout)return;
    const box=svg.getBoundingClientRect(),xx=(e.clientX-box.left)*layout.w/box.width;
    hoverX=xx<layout.l||xx>layout.w-layout.r ? null : (xx-layout.l)/(layout.w-layout.l-layout.r)*maxX;
    render();
  }
  svg.addEventListener("pointermove",e=>{if(e.pointerType==="mouse")pointer(e);});
  svg.addEventListener("pointerdown",pointer);
  svg.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse"){hoverX=null;render();}});
  function setLanguage(next){
    lang=next==="en"?"en":"ru";
    root.querySelectorAll("[data-bwg-text]").forEach(el=>{el.textContent=tr(el.dataset.bwgText);});
    root.querySelector(".bwg-layers").setAttribute("aria-label",tr("layers"));
    root.querySelector(".bwg-timeline").setAttribute("aria-label",lang==="ru"?"Этапы иллюстрации":"Illustration stages");
    root.querySelector(".bwg-chart-tools .bwg-seg").setAttribute("aria-label",tr("mode"));
    root.querySelector(".bwg-zoom").setAttribute("aria-label",tr("scale"));
    $("progress").setAttribute("aria-label",tr("position"));
    $("mode-note").textContent=tr(mode==="compare"?"compareNote":"transitionNote");
    updatePlay();render();
  }
  document.addEventListener("bw:langchange",e=>setLanguage(e.detail && e.detail.lang));
  let lastWidth=0;
  if("ResizeObserver" in window){
    new ResizeObserver(()=>{
      const width=Math.round(svg.getBoundingClientRect().width);
      if(width!==lastWidth){lastWidth=width;render();}
    }).observe(svg);
  }else window.addEventListener("resize",render);
  setLanguage(window.BW_LANG || document.documentElement.lang);
  setMode("compare");
  if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
    let interacted=false;
    root.addEventListener("click",()=>{interacted=true;},{once:true});
    if("IntersectionObserver" in window){
      const observer=new IntersectionObserver(entries=>{
        if(entries.some(entry=>entry.isIntersecting)){
          observer.disconnect();
          if(!interacted)setMode("transition");
        }
      },{threshold:.25});
      observer.observe(svg);
    }else setMode("transition");
  }
})();
