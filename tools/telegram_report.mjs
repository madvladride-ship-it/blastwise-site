import { loadSearchConsole } from "./search_console.mjs";

const number = new Intl.NumberFormat("ru-RU");
const percent = value => `${value.toFixed(1).replace(".", ",")}%`;
const list = (title, rows, unit) => [
  title,
  ...(rows.length
    ? rows.slice(0, 10).map((row, index) => `${index + 1}. ${row.name || "не определено"} — ${number.format(row.value)} ${unit}`)
    : ["—"])
].join("\n");

export function formatDelta(current, previous) {
  const delta = current - previous;
  const sign = delta > 0 ? "+" : "";
  if (!previous) return `${sign}${number.format(delta)} · н/д`;
  return `${sign}${number.format(delta)} · ${sign}${percent(delta / previous * 100)}`;
}

export function splitTelegram(text, limit = 4000) {
  const lines = String(text).split("\n");
  const parts = [];
  let current = "";
  for (const line of lines) {
    if (line.length > limit - 40) throw new Error("A report line exceeds the Telegram chunk limit");
    const candidate = current ? `${current}\n${line}` : line;
    if (candidate.length > limit - 40) {
      parts.push(current);
      current = line;
    } else current = candidate;
  }
  if (current) parts.push(current);
  return parts.map((part, index) => parts.length === 1 ? part : `BlastWise · часть ${index + 1}/${parts.length}\n${part}`);
}

export function formatDaily(data) {
  const totals = data.totals;
  const visits = data.visits.map((visit, index) => {
    const pages = visit.pages.slice(0, 10);
    const rest = visit.pages.length - pages.length;
    return `${index + 1}. ${visit.time} · ${visit.city || "город не определён"} · ${visit.device || "устройство не определено"}\nИсточник: ${visit.source || "не определён"} · глубина ${visit.depth} · ${visit.duration} c\nСтраницы: ${pages.join(" → ") || "—"}${rest > 0 ? ` → и ещё ${rest} страницы` : ""}`;
  });
  return [
    `BlastWise · активность за ${data.from.slice(0, 10)}`,
    `Период: ${data.from}–${data.to} (Москва)`,
    `Посетители: ${number.format(totals.users)}`,
    `Визиты: ${number.format(totals.visits)}`,
    `Просмотры: ${number.format(totals.pageviews)}`,
    `Заявки: ${number.format(totals.leads)}`,
    ...(data.siteHealth ? formatSiteHealth(data.siteHealth) : []),
    list("Источники:", data.sources, "визитов"),
    list("Страницы:", data.pages, "просмотров"),
    ...formatBreakdowns(data.breakdowns),
    ...formatSearchConsole(data.searchConsole),
    "Детализация визитов:",
    ...(visits.length ? visits : [data.detailWarning ? "Детализация недоступна." : "Визитов не было."]),
    data.detailWarning || "",
    data.omittedVisits > 0 ? `Не показано визитов: ${data.omittedVisits}.` : ""
  ].filter(Boolean).join("\n");
}

const SITE_CHECKS = [
  { path: "/", label: "RU главная", metadata: true },
  { path: "/services.html", label: "RU услуги", metadata: true },
  { path: "/expertise.html", label: "RU экспертиза", metadata: true },
  { path: "/en/", label: "EN home", metadata: true },
  { path: "/en/services.html", label: "EN services", metadata: true },
  { path: "/en/expertise.html", label: "EN expertise", metadata: true },
  { path: "/mine-planning.html", label: "RU планирование", metadata: true },
  { path: "/press.html", label: "RU пресса", metadata: true },
  { path: "/robots.txt", label: "robots.txt" },
  { path: "/sitemap.xml", label: "sitemap.xml" }
];

export async function checkSiteHealth(fetcher = fetch) {
  const origin = "https://blast-wise.ru";
  const pages = await Promise.all(SITE_CHECKS.map(async check => {
    try {
      const response = await fetcher(`${origin}${check.path}`, {
        redirect: "follow",
        signal: AbortSignal.timeout(15000),
        headers: { "User-Agent": "BlastWise-SiteHealth/1.0" }
      });
      const body = await response.text();
      const issues = [];
      if (!response.ok) issues.push(`HTTP ${response.status}`);
      if (check.metadata && !/<title>\s*[^<]+<\/title>/i.test(body)) issues.push("нет title");
      if (check.metadata && !/<meta\s+name=["']description["']\s+content=["'][^"']+/i.test(body)) issues.push("нет description");
      if (check.path.endsWith("sitemap.xml") && !/<urlset\b/i.test(body)) issues.push("не распознан XML sitemap");
      if (check.path.endsWith("robots.txt") && !/^Sitemap:\s*https:\/\/blast-wise\.ru\/sitemap\.xml/im.test(body)) issues.push("не найдена ссылка на sitemap");
      return { label: check.label, ok: response.ok && issues.length === 0, detail: issues.join(", ") || `${response.status}` };
    } catch (error) {
      return { label: check.label, ok: false, detail: error?.name === "TimeoutError" ? "таймаут" : "нет ответа" };
    }
  }));

  let formService;
  try {
    const response = await fetcher("https://api.formtomail.ru/send", {
      method: "OPTIONS",
      signal: AbortSignal.timeout(15000)
    });
    formService = { label: "FormToMail", ok: response.ok, detail: `${response.status}` };
  } catch (error) {
    formService = { label: "FormToMail", ok: false, detail: error?.name === "TimeoutError" ? "таймаут" : "нет ответа" };
  }
  return [...pages, formService];
}

function formatSiteHealth(checks) {
  const passed = checks.filter(check => check.ok).length;
  return [
    `Сайт и SEO-проверка: ${passed}/${checks.length} проверок доступны`,
    ...checks.filter(check => !check.ok).map(check => `⚠ ${check.label}: ${check.detail}`)
  ];
}

export function formatWeekly(data) {
  const current = data.current;
  const previous = data.previous;
  const conversion = current.visits ? current.leads / current.visits * 100 : 0;
  const previousConversion = previous.visits ? previous.leads / previous.visits * 100 : 0;
  return [
    `BlastWise · неделя ${data.from}–${data.to}`,
    `Посетители: ${current.users} (${formatDelta(current.users, previous.users)})`,
    `Визиты: ${current.visits} (${formatDelta(current.visits, previous.visits)})`,
    `Просмотры: ${current.pageviews} (${formatDelta(current.pageviews, previous.pageviews)})`,
    `Заявки: ${current.leads} (${formatDelta(current.leads, previous.leads)})`,
    `Конверсия: ${percent(conversion)} · предыдущая неделя ${percent(previousConversion)}`,
    list("Источники:", data.sources, "визитов"),
    list("Страницы:", data.pages, "просмотров"),
    ...formatBreakdowns(data.breakdowns),
    ...formatSearchConsole(data.searchConsole)
  ].join("\n");
}

function formatSearchConsole(consoles) {
  if (!consoles) return [];
  return [["Google Search Console", consoles.google], ["Яндекс Вебмастер", consoles.yandex]].flatMap(([label, result]) => {
    if (!result || result.status === "unconfigured") return [label + ": не подключён к отчёту."];
    if (result.status !== "ok") return [label + ": данные временно недоступны."];
    const rows = result.rows.map(row => ({ ...row, name: safeDimensionName(row.name) })).filter(row => row.name);
    return [label + " · запросы (данные могут запаздывать):",
      ...(rows.length ? rows.slice(0, 10).map((row, i) =>
        `${i + 1}. ${row.name} · клики ${number.format(row.clicks)} · показы ${number.format(row.impressions)}`) : ["—"])];
  });
}

function formatBreakdowns(breakdowns) {
  if (!breakdowns) return [];
  const sections = [
    ["Страны:", breakdowns.countries],
    ["Регионы:", breakdowns.regions],
    ["Города:", breakdowns.cities],
    ["Устройства:", breakdowns.devices],
    ["Операционные системы:", breakdowns.systems],
    ["Браузеры:", breakdowns.browsers],
    ["Домены переходов:", breakdowns.referrers],
    ["Поисковики:", breakdowns.engines],
    ["Поисковые запросы:", breakdowns.phrases]
  ];
  return [
    ...sections.filter(([, rows]) => rows?.length).map(([title, rows]) => list(title, rows, "визитов")),
    ...(breakdowns.unavailable?.length ? ["Часть разрезов недоступна: " + breakdowns.unavailable.join(", ")] : []),
    "География приблизительна. Поисковые фразы отображаются, когда поисковик их передаёт."
  ];
}

const BASE_METRICS = "ym:s:users,ym:s:visits,ym:s:pageviews";
const FORBIDDEN_LOG_FIELDS = /^(?:ym:[a-z]+:)?(?:ipAddress|clientID|counterUserIDHash)$/i;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function request(url, options = {}, asText = false) {
  const delays = [5000, 20000, 60000];
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(url, options);
    if (response.ok) return asText ? response.text() : response.json();
    const body = await response.text();
    let retryAfter = 0;
    try { retryAfter = Number(JSON.parse(body).parameters?.retry_after || 0) * 1000; } catch {}
    const temporary = response.status === 429 || response.status >= 500;
    if (!temporary || attempt >= delays.length) throw new Error(`API request failed with HTTP ${response.status}`);
    await sleep(Math.max(delays[attempt], retryAfter));
  }
}

export function fetchJson(url, options = {}) { return request(url, options, false); }
export function fetchText(url, options = {}) { return request(url, options, true); }

function moscowDate(date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(date);
}

function shiftIsoDay(iso, days) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function reportPeriod(type, now = new Date()) {
  const today = moscowDate(now);
  if (type === "daily") {
    const day = shiftIsoDay(today, -1);
    return { date1: day, date2: day, from: `${day} 00:00`, to: `${day} 23:59` };
  }
  if (type === "weekly") {
    const currentMonday = shiftIsoDay(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
    const from = shiftIsoDay(currentMonday, -7);
    return {
      date1: from,
      date2: shiftIsoDay(from, 6),
      previousDate1: shiftIsoDay(from, -7),
      previousDate2: shiftIsoDay(from, -1),
      from,
      to: shiftIsoDay(from, 6)
    };
  }
  throw new Error("Report type must be daily or weekly");
}

function metrikaHeaders(env) {
  return { Authorization: `OAuth ${env.YANDEX_METRIKA_OAUTH_TOKEN}`, Accept: "application/json" };
}

export async function report(period, dimensions = "", env = process.env, metrics = null, limit = "10000") {
  const goalId = String(env.YANDEX_METRIKA_GOAL_ID || "");
  if (!/^\d+$/.test(goalId)) throw new Error("Invalid Yandex Metrica goal ID");
  if (!metrics) metrics = `${BASE_METRICS},ym:s:goal${goalId}reaches`;
  const params = new URLSearchParams({
    ids: env.YANDEX_METRIKA_COUNTER_ID,
    date1: period.date1,
    date2: period.date2,
    metrics,
    dimensions: dimensions || "",
    lang: "ru",
    limit,
    accuracy: "full"
  });
  return fetchJson(`https://api-metrika.yandex.net/stat/v1/data.json?${params}`, {
    headers: metrikaHeaders(env)
  });
}

function parseTsv(text) {
  const lines = String(text).split(/\r?\n/).filter(line => line.length > 0);
  if (!lines.length) return [];
  const headers = lines[0].split("\t");
  return lines.slice(1).map(line => {
    const values = line.split("\t");
    return Object.fromEntries(headers.map((header, index) => [header, values[index] || ""]));
  });
}

export async function downloadLogs(source, from, to, fields, env = process.env) {
  const requestedFields = Array.isArray(fields) ? fields : String(fields).split(",");
  if (requestedFields.some(field => FORBIDDEN_LOG_FIELDS.test(field.trim()))) {
    throw new Error("A forbidden visitor identifier was requested from Logs API");
  }
  const counterId = env.YANDEX_METRIKA_COUNTER_ID;
  const base = `https://api-metrika.yandex.net/management/v1/counter/${counterId}`;
  const params = new URLSearchParams({
    date1: from,
    date2: to,
    source,
    fields: requestedFields.join(",")
  });
  const created = await fetchJson(`${base}/logrequests?${params}`, {
    method: "POST",
    headers: metrikaHeaders(env)
  });
  let logRequest = created.log_request || created;
  const requestId = logRequest.request_id;
  if (requestId === undefined || requestId === null) throw new Error("Logs API did not return a request ID");

  for (let poll = 0; logRequest.status !== "processed"; poll += 1) {
    if (["failed", "canceled", "cancelled"].includes(logRequest.status)) throw new Error("Logs API request was not processed");
    if (poll >= 72) throw new Error("Logs API processing timed out");
    await sleep(5000);
    const status = await fetchJson(`${base}/logrequest/${requestId}`, { headers: metrikaHeaders(env) });
    logRequest = status.log_request || status;
  }

  const rows = [];
  for (const part of logRequest.parts || []) {
    const partNumber = part.part_number;
    const text = await fetchText(`${base}/logrequest/${requestId}/part/${partNumber}/download`, {
      headers: metrikaHeaders(env)
    });
    rows.push(...parseTsv(text));
  }
  await fetchJson(`${base}/logrequest/${requestId}/clean`, {
    method: "POST",
    headers: metrikaHeaders(env)
  });
  return rows;
}

function metricTotals(json) {
  let values = Array.isArray(json.totals) ? json.totals : null;
  if (!values) {
    values = [0, 1, 2, 3].map(index => (json.data || []).reduce((sum, row) => sum + Number(row.metrics?.[0]?.[index] || 0), 0));
  }
  return {
    users: Number(values[0] || 0),
    visits: Number(values[1] || 0),
    pageviews: Number(values[2] || 0),
    leads: Number(values[3] || 0)
  };
}

function dimensionRows(json) {
  return (json.data || []).map(row => ({
    name: (row.dimensions || []).map(dimension => dimension.name).filter(Boolean).join(" / "),
    value: Number(row.metrics?.[0]?.[0] || 0)
  })).sort((a, b) => b.value - a.value);
}

export function safeDimensionName(value) {
  const text = String(value || "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
  if (!text || /@|https?:\/\/|\+?\d[\d ()-]{7,}\d/i.test(text)) return "";
  return text.slice(0, 100);
}

async function loadBreakdowns(period, env) {
  const dimensions = {
    countries: "ym:s:regionCountry",
    regions: "ym:s:regionArea",
    cities: "ym:s:regionCity",
    devices: "ym:s:deviceCategory",
    systems: "ym:s:operatingSystemRoot",
    browsers: "ym:s:browser",
    referrers: "ym:s:refererDomain",
    engines: "ym:s:lastSearchEngineRoot",
    phrases: "ym:s:lastSearchPhrase,ym:s:lastSearchEngineRoot"
  };
  const labels = {
    countries: "страны", regions: "регионы", cities: "города", devices: "устройства",
    systems: "ОС", browsers: "браузеры", referrers: "домены", engines: "поисковики", phrases: "фразы"
  };
  const result = { unavailable: [] };
  // Keep the number of simultaneous requests low for the reporting API.
  const entries = Object.entries(dimensions);
  for (let i = 0; i < entries.length; i += 2) {
    await Promise.all(entries.slice(i, i + 2).map(async ([key, dimension]) => {
      try {
        const json = await report(period, dimension, env, "ym:s:visits", "30");
        result[key] = dimensionRows(json).map(row => ({
          name: safeDimensionName(row.name), value: row.value
        })).filter(row => row.name && row.value > 0).slice(0, 10);
      } catch {
        result[key] = [];
        result.unavailable.push(labels[key]);
      }
    }));
  }
  return result;
}

function watchIds(value) {
  return String(value || "").match(/\d+/g) || [];
}

function safePagePath(value) {
  try {
    const url = new URL(value, "https://blast-wise.ru");
    return url.pathname || "/";
  } catch {
    return String(value || "").split(/[?#]/, 1)[0] || "/";
  }
}

function dailyVisits(visitRows, hitRows) {
  const hitsByWatch = new Map();
  for (const hit of hitRows) {
    const id = String(hit["ym:pv:watchID"] || "");
    if (!id) continue;
    if (!hitsByWatch.has(id)) hitsByWatch.set(id, []);
    hitsByWatch.get(id).push({
      time: String(hit["ym:pv:dateTime"] || ""),
      page: safePagePath(hit["ym:pv:URL"]).slice(0, 120)
    });
  }
  const sorted = [...visitRows].sort((a, b) => String(a["ym:s:dateTime"] || "").localeCompare(String(b["ym:s:dateTime"] || "")));
  const visits = sorted.map(row => {
    const pages = watchIds(row["ym:s:watchIDs"])
      .flatMap(id => hitsByWatch.get(id) || [])
      .sort((a, b) => a.time.localeCompare(b.time))
      .map(hit => hit.page);
    return {
      time: String(row["ym:s:dateTime"] || "").slice(11, 16) || "время не определено",
      city: row["ym:s:regionCity"] || "",
      device: row["ym:s:deviceCategory"] || "",
      source: row["ym:s:lastTrafficSource"] || "",
      pages,
      depth: Number(row["ym:s:pageViews"] || pages.length || 0),
      duration: Number(row["ym:s:visitDuration"] || 0)
    };
  });
  return { visits, omittedVisits: Math.max(0, sorted.length - visits.length) };
}

export async function loadDaily(period, env = process.env) {
  const totalsJson = await report(period, "", env);
  const sourcesJson = await report(period, "ym:s:lastTrafficSource", env, "ym:s:visits");
  const pagesJson = await report(period, "ym:s:startURLPath", env, "ym:s:pageviews");
  let details = { visits: [], omittedVisits: 0 };
  let detailWarning = "";
  try {
    const visitRows = await downloadLogs("visits", period.date1, period.date2, [
      "ym:s:visitID", "ym:s:dateTime", "ym:s:watchIDs", "ym:s:regionCity",
      "ym:s:deviceCategory", "ym:s:lastTrafficSource", "ym:s:pageViews", "ym:s:visitDuration"
    ], env);
    const hitRows = await downloadLogs("hits", period.date1, period.date2, [
      "ym:pv:watchID", "ym:pv:dateTime", "ym:pv:URL"
    ], env);
    details = dailyVisits(visitRows, hitRows);
  } catch {
    detailWarning = "Детализация отдельных визитов недоступна. Сводные данные показаны выше.";
  }
  return {
    from: period.from,
    to: period.to,
    totals: metricTotals(totalsJson),
    sources: dimensionRows(sourcesJson),
    pages: dimensionRows(pagesJson),
    breakdowns: await loadBreakdowns(period, env),
    searchConsole: await loadSearchConsole(period, env),
    ...details,
    detailWarning
  };
}

export async function loadWeekly(period, env = process.env) {
  const previousPeriod = { date1: period.previousDate1, date2: period.previousDate2 };
  const currentJson = await report(period, "", env);
  const previousJson = await report(previousPeriod, "", env);
  const sourcesJson = await report(period, "ym:s:lastTrafficSource", env, "ym:s:visits");
  const pagesJson = await report(period, "ym:s:startURLPath", env, "ym:s:pageviews");
  const breakdowns = await loadBreakdowns(period, env);
  return {
    from: period.from,
    to: period.to,
    current: metricTotals(currentJson),
    previous: metricTotals(previousJson),
    sources: dimensionRows(sourcesJson),
    pages: dimensionRows(pagesJson),
    cities: breakdowns.cities,
    devices: breakdowns.devices,
    searchConsole: await loadSearchConsole(period, env),
    breakdowns
  };
}

export async function sendTelegram(text, env = process.env) {
  for (const part of splitTelegram(text)) {
    const result = await fetchJson(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: part, disable_web_page_preview: true })
    });
    if (!result.ok) throw new Error("Telegram rejected the report");
  }
}

export async function main(env = process.env) {
  const required = [
    "TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID", "YANDEX_METRIKA_OAUTH_TOKEN",
    "YANDEX_METRIKA_COUNTER_ID", "YANDEX_METRIKA_GOAL_ID"
  ];
  const missing = required.filter(name => !env[name]);
  if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  const type = process.argv.find(arg => arg.startsWith("--type="))?.slice(7) || "daily";
  const period = reportPeriod(type);
  const data = type === "daily" ? await loadDaily(period, env) : await loadWeekly(period, env);
  if (type === "daily") data.siteHealth = await checkSiteHealth();
  if (process.argv.includes("--check")) {
    console.log(JSON.stringify({
      type, metricsAvailable: true,
      detailAvailable: type !== "daily" || !data.detailWarning,
      breakdownsUnavailable: data.breakdowns?.unavailable || [],
      googleSearchConsole: data.searchConsole?.google?.status || "unconfigured",
      yandexWebmaster: data.searchConsole?.yandex?.status || "unconfigured",
      siteHealthFailures: data.siteHealth?.filter(item => !item.ok).map(item => item.label) || []
    }));
    return;
  }
  const text = type === "daily" ? formatDaily(data) : formatWeekly(data);
  await sendTelegram(text, env);
  console.log(`BlastWise ${type} report delivered`);
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  main().catch(error => {
    const message = String(error && error.message || "Unknown report error")
      .replace(/bot\d{8,12}:[A-Za-z0-9_-]{30,}/g, "bot[hidden]")
      .replace(/OAuth\s+\S+/g, "OAuth [hidden]");
    console.error(message);
    process.exitCode = 1;
  });
}
