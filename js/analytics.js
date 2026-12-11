/* BlastWise — consent-gated, form-independent Yandex Metrica */
(function () {
  "use strict";
  var loaded = false;

  function load(id) {
    id = String(id || "").trim();
    if (!id || loaded) return false;
    loaded = true;

    if (typeof window.ym !== "function") {
      window.ym = function () {
        (window.ym.a = window.ym.a || []).push(arguments);
      };
      window.ym.l = 1 * new Date();
    }

    var script = document.createElement("script");
    script.async = true;
    script.src = "https://mc.yandex.ru/metrika/tag.js";
    script.onerror = function () { /* Forms and navigation remain independent. */ };
    document.head.appendChild(script);

    try {
      window.ym(id, "init", {
        clickmap: true,
        trackLinks: true,
        accurateTrackBounce: true,
        webvisor: false
      });
    } catch (error) { /* Analytics must never break the site. */ }
    return true;
  }

  function formSuccess(type, service) {
    var id = window.BW_CONFIG && window.BW_CONFIG.metrikaId;
    if (!loaded || !id || typeof window.ym !== "function") return;
    try {
      window.ym(id, "reachGoal", "form_success", {
        form_type: String(type || "contact"),
        service: String(service || ""),
        lang: String(window.BW_LANG || "ru")
      });
    } catch (error) { /* Email delivery is already complete. */ }
  }

  window.BW_ANALYTICS = { load: load, formSuccess: formSuccess };
})();
