/* Optional Yandex Metrica: disabled until an ID is entered in config.js. */
(function () {
  "use strict";
  var config = window.BLASTWISE_CONFIG || {};
  var id = typeof config.metrikaId === "string" ? config.metrikaId.trim() : "";
  if (!id) return;

  var key = "blastwise-analytics-consent";
  var consent = "";
  try { consent = localStorage.getItem(key) || ""; } catch (error) {}

  function loadCounter() {
    if (document.getElementById("yandex-metrika")) return;
    window.ym = window.ym || function () {
      (window.ym.a = window.ym.a || []).push(arguments);
    };
    window.ym.l = Number(new Date());
    var script = document.createElement("script");
    script.id = "yandex-metrika";
    script.async = true;
    script.src = "https://mc.yandex.ru/metrika/tag.js";
    script.onload = function () {
      window.ym(Number(id), "init", {
        clickmap: true,
        trackLinks: true,
        accurateTrackBounce: true,
        webvisor: false
      });
    };
    document.head.appendChild(script);
  }

  if (consent === "accepted") {
    loadCounter();
    return;
  }
  if (consent === "declined") return;

  var lang = document.documentElement.lang.toLowerCase() === "en" ? "en" : "ru";
  var panel = document.createElement("div");
  panel.className = "analytics-consent";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", lang === "ru" ? "Настройки аналитики" : "Analytics settings");

  var text = document.createElement("p");
  text.textContent = lang === "ru"
    ? "После подключения Яндекс Метрики используются обезличенные данные о посещениях. Загружать счётчик?"
    : "Once Yandex Metrica is connected, anonymous visit data is used. Load the counter?";
  var actions = document.createElement("div");
  var accept = document.createElement("button");
  var decline = document.createElement("button");
  accept.type = decline.type = "button";
  accept.className = "btn btn-accent";
  decline.className = "btn btn-secondary";
  accept.textContent = lang === "ru" ? "Принять" : "Accept";
  decline.textContent = lang === "ru" ? "Отклонить" : "Decline";

  function choose(value) {
    try { localStorage.setItem(key, value); } catch (error) {}
    panel.remove();
    if (value === "accepted") loadCounter();
  }
  accept.addEventListener("click", function () { choose("accepted"); });
  decline.addEventListener("click", function () { choose("declined"); });
  actions.append(accept, decline);
  panel.append(text, actions);
  document.body.appendChild(panel);
})();
