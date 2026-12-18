import { Buffer } from "node:buffer";

const origins = new Set(["https://blast-wise.ru", "https://www.blast-wise.ru"]);
const maxBody = 5 * 1024 * 1024;
const limits = new Map();
let inFlight = 0;
const address = "info@blastwise.ru";
const clean = (v, max) => String(v ?? "").replace(/[\x00-\x1f\x7f]/g, " ").trim().slice(0, max);
const finite = n => typeof n === "number" && Number.isFinite(n);

export function validateReport(input) {
  if (!input || input.email?.trim().toLowerCase() !== address) throw Error("Отправка подключена только к info@blastwise.ru.");
  if (!["manual", "photo"].includes(input.source)) throw Error("Укажите фактические данные.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date || "")) throw Error("Проверьте дату замера.");
  if (!finite(input.limit) || input.limit <= 0 || input.limit > 1e7) throw Error("Проверьте порог негабарита.");
  if (!Array.isArray(input.rows) || input.rows.length < 2 || input.rows.length > 100) throw Error("Нужны от 2 до 100 строк.");
  let lastSize = 0, lastFact = -1, lastProject = -1;
  const rows = input.rows.map(row => {
    if (!row || !finite(row.size) || row.size <= lastSize || row.size > 1e7 ||
      !finite(row.fact) || row.fact < lastFact || row.fact < 0 || row.fact > 100)
      throw Error("Проверьте размеры и накопленный проход.");
    if (row.project !== null && row.project !== undefined) {
      if (!finite(row.project) || row.project < lastProject || row.project < 0 || row.project > 100)
        throw Error("Проверьте проектные значения.");
      lastProject = row.project;
    }
    lastSize = row.size; lastFact = row.fact;
    return {size:row.size, fact:row.fact, project:row.project ?? null};
  });
  let photo = null;
  if (input.photo != null) {
    if (input.source !== "photo" || typeof input.photo !== "string" ||
      input.photo.length > 4 * 1024 * 1024 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(input.photo))
      throw Error("Недопустимый формат снимка.");
    photo = Buffer.from(input.photo.slice("data:image/jpeg;base64,".length), "base64");
    if (photo.length < 4 || photo[0] !== 0xff || photo[1] !== 0xd8 || photo[2] !== 0xff ||
      photo.at(-2) !== 0xff || photo.at(-1) !== 0xd9) throw Error("Не удалось прочитать снимок.");
  }
  return {site:clean(input.site,100),date:input.date,limit:input.limit,source:input.source,rows,photo};
}

export function makeForm(report) {
  const number = n => n === null ? "—" : String(n).replace(".", ",");
  const table = ["Размер, мм | Факт, % | Проект, %", ...report.rows.map(r =>
    [number(r.size),number(r.fact),number(r.project)].join(" | "))].join("\n");
  const body = {
    "Объект": report.site || "Не указан", "Дата": report.date,
    "Источник": report.source === "photo" ? "Фотооценка, требует проверки" : "Ручной ввод",
    "Порог негабарита, мм": String(report.limit), "Накопленный проход": table,
    "Получатель": address
  };
  const form = new FormData();
  form.append("title", "BlastWise — отчёт PitFace");
  form.append("body", JSON.stringify(body));
  form.append("honeypot", "");
  if (report.photo) form.append("attachments", new File([report.photo], "pitface-photo.jpg", {type:"image/jpeg"}));
  return form;
}

export async function sendReport(report, key, fetcher = fetch) {
  if (!key) throw Error("Сервис доставки не настроен.");
  const response = await fetcher("https://api.formtomail.ru/send", {
    method:"POST", headers:{Authorization:"Bearer " + key, Accept:"application/json"},
    body:makeForm(report), signal:AbortSignal.timeout(18000)
  });
  if (!response.ok) throw Error("Сервис доставки недоступен.");
  const result = await response.json();
  if (result.statusCode !== 200) throw Error("Сервис доставки не принял отчёт.");
}

function allow(ip) {
  const now=Date.now();
  for (const [k,v] of limits) if (now-v.start>=3600000) limits.delete(k);
  const take=(key, window, max)=>{
    let v=limits.get(key);
    if (!v || now-v.start>=window) { v={start:now,count:0};limits.set(key,v); }
    if (v.count>=max) return false;
    v.count++; return true;
  };
  return take("global",3600000,40) && take("ip:"+ip,600000,5);
}

export async function handlePitface(req, res, env, sender = sendReport) {
  const origin=req.headers.origin;
  const reply=(status,data)=>{
    res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",
      ...(origins.has(origin)?{"Access-Control-Allow-Origin":origin,"Vary":"Origin"}:{})});
    res.end(JSON.stringify(data));
  };
  if (!origins.has(origin)) return reply(403,{ok:false,message:"Недопустимый источник."});
  if (req.method==="OPTIONS") {
    res.writeHead(204,{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS",
      "Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"600","Vary":"Origin"});
    return res.end();
  }
  if (req.method!=="POST") return reply(405,{ok:false,message:"Метод не поддерживается."});
  if (!(req.headers["content-type"]||"").toLowerCase().startsWith("application/json"))
    return reply(415,{ok:false,message:"Ожидается JSON."});
  if (Number(req.headers["content-length"]||0)>maxBody) return reply(413,{ok:false,message:"Отчёт слишком большой."});
  let report;
  try {
    let size=0; const chunks=[];
    for await (const chunk of req) {
      size+=chunk.length;
      if (size>maxBody) return reply(413,{ok:false,message:"Отчёт слишком большой."});
      chunks.push(chunk);
    }
    report=validateReport(JSON.parse(Buffer.concat(chunks).toString("utf8")));
  } catch (error) {
    return reply(400,{ok:false,message: error instanceof SyntaxError ? "Некорректный запрос." : clean(error.message,150)});
  }
  const ip=clean(req.headers["x-real-ip"]||req.socket.remoteAddress,80);
  if (!allow(ip) || inFlight>=4) return reply(429,{ok:false,message:"Слишком много попыток. Попробуйте позже."});
  inFlight++;
  try {
    await sender(report,env.FORMTOMAIL_KEY);
    return reply(200,{ok:true});
  } catch {
    return reply(503,{ok:false,message:"Сервис доставки не ответил. Проверьте почту перед повторной отправкой."});
  } finally { inFlight--; }
}
