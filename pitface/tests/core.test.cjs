const test=require("node:test");
const assert=require("node:assert/strict");
const C=require("../js/core.js");
function image(w,h,pattern){
  const a=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const v=pattern(x,y),i=(y*w+x)*4;a[i]=a[i+1]=a[i+2]=v;a[i+3]=255;
  }
  return a;
}
test("validates ordered sizes and cumulative passing",()=>{
  assert.deepEqual(C.validateRows([{size:10,project:10,fact:null},{size:20,project:30,fact:40}]),[]);
  assert.ok(C.validateRows([{size:20,project:90,fact:101},{size:10,project:40,fact:5}]).length>=3);
});
test("interpolates within observations without extrapolation",()=>{
  const p=[[10,20],[30,80]];
  assert.equal(C.interpolate(p,20),50);
  assert.equal(C.interpolate(p,50,true),20);
  assert.equal(C.interpolate(p,100,true),null);
  assert.equal(C.interpolate(p,5),null);
});
test("fits both distribution models to synthetic points",()=>{
  for(const [kind,params] of [["rr",[55,1.3]],["sw",[55,420,2.1]]]){
    const p=[10,20,40,60,90,150,250,400].map(x=>[x,C.model(kind,x,params)]);
    const fit=C.fitModel(p,kind);
    assert.ok(fit&&fit.rmse<.1,kind+" RMSE "+fit?.rmse);
  }
  assert.equal(C.fitModel([[10,20],[20,40]],"rr"),null);
});
test("flat image yields no accepted regions",()=>{
  const out=C.analyzePixels(image(100,80,()=>120),100,80,1);
  assert.equal(out.objects.filter(o=>o.included).length,0);
  assert.equal(C.distribution(out.objects,[10,20]),null);
});
test("photo estimates depend on pixels and physical scale",()=>{
  const w=220,h=160;
  const pixels=image(w,h,(x,y)=>{
    const dx=x%35,dy=y%32;
    return dx<3||dy<3?25:120+((Math.floor(x/35)+Math.floor(y/32))%3)*35;
  });
  const a=C.analyzePixels(pixels,w,h,1,{minRadius:4,includeEdges:true});
  const b=C.analyzePixels(pixels,w,h,2,{minRadius:4,includeEdges:true});
  const valid=a.objects.filter(o=>o.included);
  assert.ok(valid.length>5,"accepted "+valid.length);
  assert.equal(b.objects[0].diameterMm,2*a.objects[0].diameterMm);
  assert.equal(a.boundary.length,w*h);
  const pass=C.distribution(a.objects,[5,20,40,100]);
  assert.ok(pass.every((v,i)=>i===0||v>=pass[i-1]));
  assert.ok(pass.every(v=>v>=0&&v<=100));
});
test("excluded areas and invalid scale are handled",()=>{
  const p=image(40,40,()=>100);
  assert.throws(()=>C.analyzePixels(p,40,40,0));
  const result=C.analyzePixels(p,40,40,1,{exclusions:[{x:0,y:0,w:1,h:1}]});
  assert.equal(result.objects.length,0);
});
test("pastes tab-separated and semicolon-separated tables",()=>{
  assert.deepEqual(C.parseTable("Размер\tПроект\tФакт\n20\t15,5\t10\n50\t40\t30"),[
    {size:20,project:15.5,fact:10},{size:50,project:40,fact:30}
  ]);
  assert.deepEqual(C.parseTable("20;15;10\n50;40;30"),[
    {size:20,project:15,fact:10},{size:50,project:40,fact:30}
  ]);
  assert.throws(()=>C.parseTable("20;90;10\n50;40;30"));
  assert.throws(()=>C.parseTable("20;15\n50;40"));
});
