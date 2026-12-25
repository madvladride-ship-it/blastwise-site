/* Метрика на страницах /telegram/: включается только после согласия, общего со всем сайтом (bw-cookies). */
(function () {
  "use strict";
  var ID = "115007829"; // тот же счётчик, что CONFIG.metrikaId в js/main.js
  var box = document.querySelector(".cookie");
  function accepted() {
    try { return localStorage.getItem("bw-cookies") === "ok"; } catch (e) { return false; }
  }
  function load() { if (window.BW_ANALYTICS) window.BW_ANALYTICS.load(ID); }
  if (accepted()) return load();
  if (!box) return;
  box.hidden = false;
  box.querySelector("button").addEventListener("click", function () {
    try { localStorage.setItem("bw-cookies", "ok"); } catch (e) {}
    box.hidden = true;
    load();
  });
})();
