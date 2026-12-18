import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { validateReport, makeForm, sendReport, handlePitface } from "../server/pitface-mail.mjs";

const valid = () => ({email:"info@blastwise.ru",site:"Участок 1",date:"2026-12-18",limit:700,
  source:"manual",rows:[{size:20,fact:12,project:10},{size:100,fact:75,project:70}],photo:null});

test("validates report and rejects invalid recipient, order and attachments",()=>{
  assert.equal(validateReport(valid()).rows.length,2);
  assert.throws(()=>validateReport({...valid(),email:"other@example.com"}));
  assert.throws(()=>validateReport({...valid(),rows:[{size:20,fact:80},{size:10,fact:90}]}));
  assert.throws(()=>validateReport({...valid(),rows:[{size:20,fact:80},{size:100,fact:20}]}));
  assert.throws(()=>validateReport({...valid(),source:"photo",photo:"data:image/jpeg;base64,YmFk"}));
});
test("constructs provider form with optional photo without exposing key",async()=>{
  const jpeg=Buffer.from([0xff,0xd8,0xff,0xe0,0x00,0xff,0xd9]).toString("base64");
  const report=validateReport({...valid(),source:"photo",photo:"data:image/jpeg;base64,"+jpeg});
  assert.equal(makeForm(report).get("attachments").type,"image/jpeg");
  let called=false;
  await sendReport(report,"test-key",async(url,options)=>{
    called=true;assert.equal(url,"https://api.formtomail.ru/send");
    assert.equal(options.headers.Authorization,"Bearer test-key");
    assert.equal(options.body.get("title"),"BlastWise — отчёт PitFace");
    return {ok:true,json:async()=>({statusCode:200})};
  });
  assert.equal(called,true);
});
test("HTTP endpoint checks origin and forwards only validated reports",async()=>{
  let sends=0;
  const server=http.createServer((req,res)=>handlePitface(req,res,{},async()=>{sends++;}));
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const url="http://127.0.0.1:"+server.address().port+"/pitface-report";
  try{
    const options={method:"POST",headers:{Origin:"https://blast-wise.ru","Content-Type":"application/json"},body:JSON.stringify(valid())};
    assert.equal((await fetch(url,{...options,headers:{...options.headers,Origin:"https://example.com"}})).status,403);
    assert.equal((await fetch(url,{method:"OPTIONS",headers:{Origin:"https://blast-wise.ru"}})).status,204);
    assert.equal((await fetch(url,{...options,body:JSON.stringify({...valid(),email:"bad@example.com"})})).status,400);
    assert.equal((await fetch(url,options)).status,200);assert.equal(sends,1);
  }finally{await new Promise(resolve=>server.close(resolve));}
});
