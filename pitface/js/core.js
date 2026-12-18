(function (root) {
  "use strict";
  const finite = n => typeof n === "number" && Number.isFinite(n);
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const present = n => n !== null && n !== "" && n !== undefined;
  function validateRows(rows) {
    const errors = [];
    let lastSize = 0, lastProject = -Infinity, lastFact = -Infinity;
    rows.forEach((r, i) => {
      if (!finite(r.size) || r.size <= lastSize || r.size <= 0) errors.push("Строка " + (i + 1) + ": размеры должны возрастать.");
      if (finite(r.size)) lastSize = r.size;
      for (const key of ["project", "fact"]) {
        const v = r[key];
        if (!present(v)) continue;
        if (!finite(v) || v < 0 || v > 100) errors.push("Строка " + (i + 1) + ": процент должен быть от 0 до 100.");
        const last = key === "project" ? lastProject : lastFact;
        if (v < last) errors.push("Строка " + (i + 1) + ": накопленный проход не должен уменьшаться.");
        if (key === "project") lastProject = v; else lastFact = v;
      }
    });
    return [...new Set(errors)];
  }
  function parseTable(text) {
    const lines=String(text).trim().split(/\r?\n/).filter(s=>s.trim());
    if(!lines.length||lines.length>101)throw new Error("Вставьте от 2 до 100 строк.");
    if(/[a-zа-яё]/i.test(lines[0]))lines.shift();
    const rows=lines.map((line,i)=>{
      const cells=line.split(line.includes("\t")?"\t":";").map(s=>s.trim().replace(/\s*%$/,"").replace(",","."));
      if(cells.length!==3)throw new Error("Строка "+(i+1)+": нужны три столбца.");
      const read=s=>s===""?null:Number(s);
      return {size:read(cells[0]),project:read(cells[1]),fact:read(cells[2])};
    });
    if(rows.length<2)throw new Error("Нужны минимум две строки.");
    const errors=validateRows(rows);if(errors.length)throw new Error(errors[0]);
    return rows;
  }
  function points(rows, key) {
    return rows.filter(r => finite(r.size) && r.size > 0 && finite(r[key]) && r[key] >= 0 && r[key] <= 100)
      .map(r => [r.size, r[key]]).sort((a,b) => a[0]-b[0]);
  }
  function interpolate(ps, value, inverse = false) {
    if (!ps.length || !finite(value)) return null;
    const a = inverse ? 1 : 0, b = 1-a;
    if (value < ps[0][a] || value > ps[ps.length-1][a]) return null;
    for (let i=0;i<ps.length;i++) {
      if (value === ps[i][a]) return ps[i][b];
      if (i && value < ps[i][a]) {
        const p=ps[i-1], q=ps[i], d=q[a]-p[a];
        return d ? p[b]+(q[b]-p[b])*(value-p[a])/d : p[b];
      }
    }
    return null;
  }
  function model(kind, x, p) {
    if (x <= 0) return 0;
    if (kind === "rr") return 100 * -Math.expm1(-Math.LN2*Math.pow(x/p[0],p[1]));
    if (x >= p[1]) return 100;
    const ratio = Math.log(p[1]/x)/Math.log(p[1]/p[0]);
    return 100/(1+Math.pow(Math.max(0,ratio),p[2]));
  }
  function fitModel(ps, kind) {
    if (ps.length < 3) return null;
    const lo=ps[0][0]/5, hi=ps[ps.length-1][0]*5;
    const median=interpolate(ps,50,true) || ps[Math.floor(ps.length/2)][0];
    const bounds=kind==="rr" ? [[lo,hi],[.25,6]] : [[lo,hi],[lo*1.01,hi*10],[.3,8]];
    const starts=kind==="rr" ? [[median,1.2],[median,2]] :
      [[median,Math.max(median*2,ps.at(-1)[0]),1.5],[median,Math.max(median*3,ps.at(-1)[0]*2),2.5]];
    function loss(lp) {
      const p=lp.map(Math.exp);
      if (p.some((v,i)=>v<bounds[i][0]||v>bounds[i][1]) || (kind==="sw" && p[1]<=p[0]*1.001)) return Infinity;
      return ps.reduce((s,q)=>s+Math.pow((model(kind,q[0],p)-q[1])/100,2),0);
    }
    let best=null, error=Infinity;
    for(const start of starts) {
      let p=start.map(Math.log), e=loss(p), step=.6;
      for(let j=0;j<180 && step>1e-5;j++) {
        let changed=false;
        for(let i=0;i<p.length;i++) for(const d of [-1,1]) {
          const q=p.slice();q[i]+=d*step;const v=loss(q);
          if(v<e){p=q;e=v;changed=true;}
        }
        if(!changed)step*=.5;
      }
      if(e<error){error=e;best=p.map(Math.exp);}
    }
    return best ? {parameters:best,rmse:100*Math.sqrt(error/ps.length)} : null;
  }
  function distribution(objects, sizes) {
    const valid=objects.filter(o=>o.included && finite(o.diameterMm) && o.areaPx>0);
    const total=valid.reduce((s,o)=>s+o.areaPx,0);
    if(!total)return null;
    return sizes.map(size=>100*valid.reduce((s,o)=>s+(o.diameterMm<=size?o.areaPx:0),0)/total);
  }
  // Estimate two-dimensional regions from image contrast. The result requires review.
  function analyzePixels(rgba, w, h, mmPerPixel, options={}) {
    if(!Number.isInteger(w)||!Number.isInteger(h)||w<5||h<5||rgba.length!==w*h*4||!finite(mmPerPixel)||mmPerPixel<=0)
      throw new Error("Некорректное изображение или масштаб.");
    const n=w*h, gray=new Float32Array(n), tmp=new Float32Array(n), blur=new Float32Array(n);
    for(let i=0;i<n;i++)gray[i]=.2126*rgba[i*4]+.7152*rgba[i*4+1]+.0722*rgba[i*4+2];
    // Separable box smoothing.
    const rad=2;
    for(let y=0;y<h;y++) {
      let sum=0;
      for(let x=-rad;x<=rad;x++)sum+=gray[y*w+clamp(x,0,w-1)];
      for(let x=0;x<w;x++){
        tmp[y*w+x]=sum/(2*rad+1);
        sum+=gray[y*w+clamp(x+rad+1,0,w-1)]-gray[y*w+clamp(x-rad,0,w-1)];
      }
    }
    for(let x=0;x<w;x++) {
      let sum=0;
      for(let y=-rad;y<=rad;y++)sum+=tmp[clamp(y,0,h-1)*w+x];
      for(let y=0;y<h;y++){
        blur[y*w+x]=sum/(2*rad+1);
        sum+=tmp[clamp(y+rad+1,0,h-1)*w+x]-tmp[clamp(y-rad,0,h-1)*w+x];
      }
    }
    const grad=new Uint8Array(n), hist=new Uint32Array(256), mask=new Uint8Array(n);
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const i=y*w+x;
      const gx=-blur[i-w-1]+blur[i-w+1]-2*blur[i-1]+2*blur[i+1]-blur[i+w-1]+blur[i+w+1];
      const gy=-blur[i-w-1]-2*blur[i-w]-blur[i-w+1]+blur[i+w-1]+2*blur[i+w]+blur[i+w+1];
      const v=Math.min(255,Math.round(Math.hypot(gx,gy)/4));grad[i]=v;hist[v]++;
    }
    let total=(w-2)*(h-2), sum=0, left=0, weight=0, best=0, threshold=20;
    for(let i=0;i<256;i++)sum+=i*hist[i];
    for(let i=0;i<255;i++){
      weight+=hist[i];left+=i*hist[i];if(!weight||weight===total)continue;
      const variance=weight*(total-weight)*Math.pow(left/weight-(sum-left)/(total-weight),2);
      if(variance>best){best=variance;threshold=i;}
    }
    const sensitivity=clamp(Number(options.sensitivity)||1,.55,1.6);
    threshold=Math.max(9,threshold/sensitivity);
    for(const rect of options.exclusions||[]) {
      const x0=clamp(Math.floor(rect.x*w),0,w),x1=clamp(Math.ceil((rect.x+rect.w)*w),0,w);
      const y0=clamp(Math.floor(rect.y*h),0,h),y1=clamp(Math.ceil((rect.y+rect.h)*h),0,h);
      for(let y=y0;y<y1;y++)mask.fill(1,y*w+x0,y*w+x1);
    }
    const dist=new Float32Array(n);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=y*w+x;
      dist[i]=x===0||y===0||x===w-1||y===h-1||mask[i]||grad[i]>=threshold?0:1e6;
    }
    for(let y=1;y<h;y++)for(let x=1;x<w-1;x++){
      const i=y*w+x;dist[i]=Math.min(dist[i],dist[i-1]+3,dist[i-w]+3,dist[i-w-1]+4,dist[i-w+1]+4);
    }
    for(let y=h-2;y>=0;y--)for(let x=w-2;x>=1;x--){
      const i=y*w+x;dist[i]=Math.min(dist[i],dist[i+1]+3,dist[i+w]+3,dist[i+w-1]+4,dist[i+w+1]+4);
    }
    const minRadius=clamp(Number(options.minRadius)||5,3,24), candidates=[];
    for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
      const i=y*w+x,d=dist[i];if(d<minRadius*3||mask[i])continue;
      let peak=true;
      for(let dy=-2;dy<=2 && peak;dy++)for(let dx=-2;dx<=2;dx++){
        if(dist[i+dy*w+dx]>d){peak=false;break;}
      }
      if(peak)candidates.push(i);
    }
    candidates.sort((a,b)=>dist[b]-dist[a]);
    const occupied=new Uint8Array(n), seeds=[];
    for(const i of candidates) {
      if(occupied[i])continue;
      const x=i%w,y=Math.floor(i/w),r=clamp(Math.round(dist[i]/3*.85),minRadius,32);
      seeds.push(i);
      for(let yy=Math.max(1,y-r);yy<=Math.min(h-2,y+r);yy++)for(let xx=Math.max(1,x-r);xx<=Math.min(w-2,x+r);xx++){
        if((xx-x)*(xx-x)+(yy-y)*(yy-y)<=r*r)occupied[yy*w+xx]=1;
      }
      if(seeds.length>=2500)break;
    }
    if(!seeds.length)return {objects:[],boundary:new Uint8Array(n),coverage:0,threshold};
    const labels=new Int32Array(n), heapI=[],heapP=[];
    function push(i,p){
      let k=heapI.length;heapI.push(i);heapP.push(p);
      while(k){const parent=(k-1)>>1;if(heapP[parent]>=p)break;
        heapI[k]=heapI[parent];heapP[k]=heapP[parent];k=parent;}
      heapI[k]=i;heapP[k]=p;
    }
    function pop(){
      const out=heapI[0],lastI=heapI.pop(),lastP=heapP.pop();
      if(heapI.length){let k=0;
        while(true){let c=k*2+1;if(c>=heapI.length)break;
          if(c+1<heapI.length&&heapP[c+1]>heapP[c])c++;
          if(heapP[c]<=lastP)break;
          heapI[k]=heapI[c];heapP[k]=heapP[c];k=c;}
        heapI[k]=lastI;heapP[k]=lastP;
      }
      return out;
    }
    seeds.forEach((i,k)=>{labels[i]=k+1;push(i,dist[i]);});
    while(heapI.length){
      const i=pop(),x=i%w,y=Math.floor(i/w),label=labels[i];
      for(const j of [x>0?i-1:-1,x<w-1?i+1:-1,y>0?i-w:-1,y<h-1?i+w:-1]){
        if(j>=0&&!mask[j]&&!labels[j]){labels[j]=label;push(j,dist[j]);}
      }
    }
    const areas=new Uint32Array(seeds.length+1), edge=new Uint8Array(seeds.length+1), boundary=new Uint8Array(n);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=y*w+x,l=labels[i];if(!l)continue;
      areas[l]++;
      if(x===0||y===0||x===w-1||y===h-1||mask[i-1]||mask[i+1]||mask[i-w]||mask[i+w])edge[l]=1;
      if((x>0&&labels[i-1]!==l)||(y>0&&labels[i-w]!==l))boundary[i]=1;
    }
    const objects=[];
    for(let id=1;id<areas.length;id++){
      const areaPx=areas[id];if(!areaPx)continue;
      const included=areaPx>=Math.PI*minRadius*minRadius && areaPx<n*.25 && (!edge[id]||options.includeEdges===true);
      objects.push({id,areaPx,diameterMm:Math.sqrt(4*areaPx/Math.PI)*mmPerPixel,included,touchesEdge:!!edge[id]});
    }
    const used=objects.filter(o=>o.included).reduce((s,o)=>s+o.areaPx,0);
    const accepted=new Uint8Array(seeds.length+1);
    objects.forEach(o=>{if(o.included)accepted[o.id]=1;});
    for(let i=0;i<n;i++)if(boundary[i])boundary[i]=accepted[labels[i]]?1:2;
    return {objects,boundary,coverage:used/n,threshold};
  }
  const api={finite,clamp,validateRows,parseTable,points,interpolate,model,fitModel,distribution,analyzePixels};
  root.PitFaceCore=api;
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof globalThis!=="undefined"?globalThis:this);
