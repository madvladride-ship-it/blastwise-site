import { createSign } from "node:crypto";

const b64 = value => Buffer.from(typeof value === "string" ? value : JSON.stringify(value)).toString("base64url");

async function jsonRequest(url, options = {}, fetcher = fetch) {
  const response = await fetcher(url, { ...options, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error("Search console API unavailable");
  return response.json();
}

export function googleAssertion(account, now = Math.floor(Date.now() / 1000)) {
  const header = b64({ alg: "RS256", typ: "JWT" });
  const payload = b64({
    iss: account.client_email,
    scope: "https://www.googleapis.com/auth/webmasters.readonly",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600
  });
  const sign = createSign("RSA-SHA256");
  sign.update(header + "." + payload);
  return header + "." + payload + "." + sign.sign(account.private_key, "base64url");
}

export function aggregateYandexQueries(rows, from, to) {
  return (rows || []).map(row => {
    const name = row.text_indicator?.value || "";
    const totals = (row.statistics || []).filter(item => item.date >= from && item.date <= to)
      .reduce((acc, item) => {
        if (item.field === "CLICKS") acc.clicks += Number(item.value || 0);
        if (item.field === "IMPRESSIONS") acc.impressions += Number(item.value || 0);
        return acc;
      }, { clicks: 0, impressions: 0 });
    return { name, ...totals };
  }).filter(row => row.name && (row.clicks || row.impressions))
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions);
}

async function googleQueries(period, env, fetcher) {
  const account = JSON.parse(env.GOOGLE_SEARCH_CONSOLE_SERVICE_ACCOUNT_JSON);
  const assertion = googleAssertion(account);
  const token = await jsonRequest("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion })
  }, fetcher);
  if (!token.access_token) throw new Error("Missing access token");
  const property = env.GOOGLE_SEARCH_CONSOLE_PROPERTY || "https://blast-wise.ru/";
  const result = await jsonRequest(
    "https://www.googleapis.com/webmasters/v3/sites/" + encodeURIComponent(property) + "/searchAnalytics/query",
    {
      method: "POST",
      headers: { Authorization: "Bearer " + token.access_token, "Content-Type": "application/json" },
      body: JSON.stringify({ startDate: period.date1, endDate: period.date2, dimensions: ["query"], rowLimit: 20, dataState: "all" })
    }, fetcher
  );
  return (result.rows || []).map(row => ({
    name: row.keys?.[0] || "", clicks: Number(row.clicks || 0), impressions: Number(row.impressions || 0)
  })).filter(row => row.name);
}

async function yandexQueries(period, env, fetcher) {
  const headers = { Authorization: "OAuth " + env.YANDEX_WEBMASTER_OAUTH_TOKEN, "Content-Type": "application/json" };
  const base = "https://api.webmaster.yandex.net/v4";
  const user = await jsonRequest(base + "/user", { headers }, fetcher);
  if (!user.user_id) throw new Error("Missing Webmaster user");
  const hosts = await jsonRequest(base + "/user/" + encodeURIComponent(user.user_id) + "/hosts", { headers }, fetcher);
  const host = (hosts.hosts || []).find(item => item.verified && /^https:\/\/blast-wise\.ru\/?$/i.test(item.ascii_host_url || ""));
  if (!host) throw new Error("Verified Webmaster host unavailable");
  const result = await jsonRequest(
    base + "/user/" + encodeURIComponent(user.user_id) + "/hosts/" + encodeURIComponent(host.host_id) + "/query-analytics/list",
    { method: "POST", headers, body: JSON.stringify({
      offset: 0, limit: 500, device_type_indicator: "ALL", search_location: "WEB_LOCATION", text_indicator: "QUERY"
    }) }, fetcher
  );
  return aggregateYandexQueries(result.text_indicator_to_statistics, period.date1, period.date2).slice(0, 20);
}

export async function loadSearchConsole(period, env = process.env, fetcher = fetch) {
  async function load(configured, query) {
    if (!configured) return { status: "unconfigured", rows: [] };
    try { return { status: "ok", rows: await query(period, env, fetcher) }; }
    catch { return { status: "unavailable", rows: [] }; }
  }
  const [google, yandex] = await Promise.all([
    load(env.GOOGLE_SEARCH_CONSOLE_SERVICE_ACCOUNT_JSON, googleQueries),
    load(env.YANDEX_WEBMASTER_OAUTH_TOKEN, yandexQueries)
  ]);
  return { google, yandex };
}
