import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { handlePitface } from "./pitface-mail.mjs";

const env = process.env;
const spool = env.SPOOL_DIR || "/var/lib/blastwise-site-events";
const origins = new Set(["https://blast-wise.ru", "https://www.blast-wise.ru"]);
const labels = {
  _subject:"Тема", booking_id:"Номер заявки", service:"Направление", date:"Дата",
  time:"Время", format:"Формат", name:"Имя", company:"Компания", phone:"Телефон",
  email:"Email", message:"Сообщение", consent:"Согласие", source_page:"Страница"
};
const allowedFields = Object.keys(labels);
const rate = new Map(), recent = new Map();
let busy = false;
function clean(value, max=200) {
  return String(value ?? "").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g,"").trim().slice(0,max);
}
function page(value) {
  const p = clean(value, 200).split(/[?#]/)[0];
  return /^\/[a-zA-Z0-9_./%-]*$/.test(p) ? p : "/";
}
function allowedRate(ip, kind) {
  const now=Date.now(), duration=kind==="form"?600000:60000, limit=kind==="form"?5:25;
  const globalKey="global|"+kind, globalLimit=kind==="form"?100:500;
  let total=rate.get(globalKey);
  if (!total || now-total.start>=3600000) {
    total={start:now,count:0}; rate.set(globalKey,total);
  }
  if (total.count>=globalLimit) return false;
  const key=ip+"|"+kind, entry=rate.get(key);
  if (!entry || now-entry.start>=duration) { rate.set(key,{start:now,count:1}); total.count++; return true; }
  if (entry.count>=limit) return false;
  entry.count++; total.count++; return true;
}
async function save(file, record) {
  const tmp=file+".tmp";
  await fs.writeFile(tmp,JSON.stringify(record),{mode:0o600});
  await fs.rename(tmp,file);
}
function reply(res, status, data, origin) {
  res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",
    ...(origin?{"Access-Control-Allow-Origin":origin,"Vary":"Origin"}:{})});
  res.end(JSON.stringify(data));
}
async function deliverEmail(record) {
  const response=await fetch("https://api.formtomail.ru/send",{
    method:"POST",headers:{"Authorization":"Bearer "+env.FORMTOMAIL_KEY,"Content-Type":"application/json","Accept":"application/json"},
    body:JSON.stringify({title:record.subject,body:record.body,honeypot:""}),signal:AbortSignal.timeout(15000)
  });
  if (!response.ok) throw Error("email HTTP "+response.status);
}
async function deliverTelegram(record) {
  const response=await fetch("https://api.telegram.org/bot"+env.TELEGRAM_BOT_TOKEN+"/sendMessage",{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({chat_id:env.ADMIN_TELEGRAM_ID,text:record.subject+"\n\n"+Object.entries(record.body).map(([k,v])=>k+": "+v).join("\n").slice(0,3500),disable_web_page_preview:true}),
    signal:AbortSignal.timeout(15000)
  });
  if (!response.ok) throw Error("telegram HTTP "+response.status);
  const result=await response.json();
  if (!result.ok) throw Error("telegram rejected");
}
async function drain() {
  if (busy) return;
  busy=true;
  try {
    const files=(await fs.readdir(spool)).filter(f=>f.endsWith(".json")).sort();
    for (const name of files.slice(0,20)) {
      const file=path.join(spool,name);
      let rec;
      try { rec=JSON.parse(await fs.readFile(file,"utf8")); } catch { continue; }
      if (Date.now()-rec.created>48*3600000) { await fs.unlink(file); console.error("expired notification",name); continue; }
      if (rec.next && rec.next>Date.now()) continue;
      try {
        if (!rec.email) { await deliverEmail(rec); rec.email=true; await save(file,rec); }
        if (!rec.telegram) { await deliverTelegram(rec); rec.telegram=true; await save(file,rec); }
        await fs.unlink(file);
        console.log("notification delivered",rec.kind,name);
      } catch (error) {
        rec.attempts=(rec.attempts||0)+1;
        rec.next=Date.now()+Math.min(3600000,15000*2**Math.min(rec.attempts,8));
        await save(file,rec);
        console.error("notification retry",rec.kind,name,clean(error.message,80));
      }
    }
  } catch (error) { console.error("queue error",clean(error.message,80)); }
  finally { busy=false; }
}
if (!env.FORMTOMAIL_KEY || !env.TELEGRAM_BOT_TOKEN || !env.ADMIN_TELEGRAM_ID) {
  throw Error("Notification configuration is incomplete");
}
await fs.mkdir(spool,{recursive:true,mode:0o700});
const server=http.createServer(async (req,res)=>{
  if (req.url==="/pitface-report") return handlePitface(req,res,env).catch(()=>{if(!res.headersSent)reply(res,500,{ok:false});});
  const origin=req.headers.origin;
  if (req.url!=="/site-events" || !origins.has(origin)) return reply(res,403,{ok:false});
  if (req.method==="OPTIONS") {
    res.writeHead(204,{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS",
      "Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"600","Vary":"Origin"}); return res.end();
  }
  if (req.method!=="POST") return reply(res,405,{ok:false},origin);
  let chunks=[], size=0;
  try {
    for await (const chunk of req) {
      size+=chunk.length;
      if (size>20000) return reply(res,413,{ok:false},origin);
      chunks.push(chunk);
    }
    const input=JSON.parse(Buffer.concat(chunks).toString("utf8"));
    const kind=input.kind;
    if (kind!=="click" && kind!=="form") return reply(res,400,{ok:false},origin);
    const ip=clean(req.headers["x-real-ip"] || req.socket.remoteAddress,80);
    if (!allowedRate(ip,kind)) return reply(res,429,{ok:false},origin);
    const currentPage=page(input.page);
    const action=clean(input.action,100).replace(/\s+/g," ");
    if (kind==="click") {
      if (!action) return reply(res,400,{ok:false},origin);
      const key=ip+"|"+currentPage+"|"+action;
      if (Date.now()-(recent.get(key)||0)<3000) return reply(res,202,{ok:true,duplicate:true},origin);
      recent.set(key,Date.now());
    }
    let body;
    if (kind==="form") {
      if (!input.fields || input.fields.consent!=="on") return reply(res,400,{ok:false},origin);
      body={};
      for (const key of allowedFields) {
        const value=clean(input.fields[key],key==="message"?1500:250);
        if (value && key!=="source_page") body[labels[key]]=value;
      }
      body["Страница"]=currentPage;
    } else body={"Действие":action,"Страница":currentPage};
    const subject=kind==="form" ? "BlastWise — заявка с сайта" : "BlastWise — действие на сайте";
    const record={kind,subject,body,created:Date.now(),email:false,telegram:false};
    const name=String(record.created)+"-"+crypto.randomUUID()+".json";
    await save(path.join(spool,name),record);
    reply(res,202,{ok:true},origin);
    void drain();
  } catch { if (!res.headersSent) reply(res,400,{ok:false},origin); }
});
setInterval(()=>{
  const now=Date.now();
  for (const [k,v] of rate) if (now-v.start>3600000) rate.delete(k);
  for (const [k,v] of recent) if (now-v>60000) recent.delete(k);
  void drain();
},30000).unref();
server.listen(Number(env.PORT||3101),"127.0.0.1",()=>{ console.log("site events listening"); void drain(); });
