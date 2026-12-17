import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { reportPeriod, formatDelta, splitTelegram, safeDimensionName, formatDaily, formatWeekly, report, checkSiteHealth } from "./telegram_report.mjs";
import { aggregateYandexQueries, googleAssertion, loadSearchConsole } from "./search_console.mjs";

test("Moscow report periods use complete days and weeks", () => {
  const now = new Date("2026-12-17T10:00:00Z");
  assert.equal(reportPeriod("daily", now).date1, "2026-12-16");
  const week = reportPeriod("weekly", now);
  assert.deepEqual([week.date1, week.date2, week.previousDate1, week.previousDate2],
    ["2026-12-07", "2026-12-13", "2026-11-30", "2026-12-06"]);
});
test("reports split safely and redact search terms containing contact information", () => {
  const parts = splitTelegram(Array.from({ length: 20 }, (_, i) => "line " + i).join("\n"), 100);
  assert.ok(parts.length > 1 && parts.every(p => p.length <= 100));
  assert.equal(safeDimensionName("email@example.com"), "");
  assert.equal(safeDimensionName("+7 914 009 66 14"), "");
  assert.equal(safeDimensionName("BlastWise"), "BlastWise");
  assert.equal(formatDelta(4, 2), "+2 · +100,0%");
});
test("daily and weekly output covers available breakdowns", () => {
  const totals = { users: 2, visits: 3, pageviews: 4, leads: 1 };
  const shared = { from: "2026-12-16", to: "2026-12-16", sources: [], pages: [],
    breakdowns: { cities: [{ name: "Иркутск", value: 3 }], browsers: [{ name: "Safari", value: 2 }] },
    searchConsole: { google: { status: "unconfigured", rows: [] }, yandex: { status: "ok", rows: [{ name: "BlastWise", clicks: 2, impressions: 9 }] } } };
  const daily = formatDaily({ ...shared, totals, visits: [] });
  const weekly = formatWeekly({ ...shared, current: totals, previous: totals });
  for (const text of [daily, weekly]) {
    assert.match(text, /Иркутск/); assert.match(text, /Safari/); assert.match(text, /BlastWise · клики 2/);
  }
});
test("Metrica requests use the configured numeric goal", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async url => {
      const parsed = new URL(url);
      assert.match(parsed.searchParams.get("metrics"), /ym:s:goal123reaches/);
      return { ok: true, json: async () => ({ totals: [1,2,3,4] }) };
    };
    assert.deepEqual((await report({ date1: "2026-12-01", date2: "2026-12-01" }, "", {
      YANDEX_METRIKA_GOAL_ID: "123", YANDEX_METRIKA_COUNTER_ID: "456", YANDEX_METRIKA_OAUTH_TOKEN: "test"
    })).totals, [1,2,3,4]);
  } finally { globalThis.fetch = original; }
});
test("Yandex search statistics respect the reporting period", () => {
  const rows = aggregateYandexQueries([{ text_indicator: { value: "BlastWise" }, statistics: [
    { date: "2026-12-15", field: "CLICKS", value: 8 },
    { date: "2026-12-16", field: "CLICKS", value: 2 },
    { date: "2026-12-16", field: "IMPRESSIONS", value: 10 }
  ] }], "2026-12-16", "2026-12-16");
  assert.deepEqual(rows, [{ name: "BlastWise", clicks: 2, impressions: 10 }]);
});
test("search console integrations work with mock responses", async () => {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const account = { client_email: "test@example.com", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) };
  assert.equal(googleAssertion(account, 1000).split(".").length, 3);
  const responses = async url => {
    let data;
    if (url.includes("oauth2.googleapis")) data = { access_token: "mock" };
    else if (url.includes("googleapis.com")) data = { rows: [{ keys: ["BlastWise"], clicks: 2, impressions: 10 }] };
    else if (url.endsWith("/user")) data = { user_id: 1 };
    else if (url.endsWith("/hosts")) data = { hosts: [{ verified: true, ascii_host_url: "https://blast-wise.ru/", host_id: "https:blast-wise.ru:443" }] };
    else data = { text_indicator_to_statistics: [{ text_indicator: { value: "БластВайс" }, statistics: [{ date: "2026-12-16", field: "CLICKS", value: 1 }] }] };
    return { ok: true, json: async () => data };
  };
  const result = await loadSearchConsole({ date1: "2026-12-16", date2: "2026-12-16" }, {
    GOOGLE_SEARCH_CONSOLE_SERVICE_ACCOUNT_JSON: JSON.stringify(account), YANDEX_WEBMASTER_OAUTH_TOKEN: "mock"
  }, responses);
  assert.equal(result.google.status, "ok"); assert.equal(result.google.rows[0].clicks, 2);
  assert.equal(result.yandex.status, "ok"); assert.equal(result.yandex.rows[0].clicks, 1);
  assert.equal((await loadSearchConsole({}, {}, responses)).google.status, "unconfigured");
});
test("site health reports failures without throwing", async () => {
  const checks = await checkSiteHealth(async () => ({ ok: false, status: 503, text: async () => "" }));
  assert.ok(checks.every(c => !c.ok));
});
