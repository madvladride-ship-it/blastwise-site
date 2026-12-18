/* BlastWise — shared interactive behaviour */
(function () {
  "use strict";

  var CONFIG = {
    endpoint: "https://194-87-222-148.sslip.io/site-events",
    email: "info@blastwise.ru", // fallback for the mailto flow
    phoneHref: "tel:+79140096614",
    metrikaId: "115007829"
  };
  window.BW_CONFIG = CONFIG;

  function t(key) {
    var dict = (window.BW_I18N && window.BW_I18N[window.BW_LANG]) || {};
    return dict[key] || key;
  }
  window.BW_T = t;

  function emailFieldLabel(key) {
    var labelKey = "email_field_" + key;
    var label = t(labelKey);
    return label === labelKey ? key : label;
  }

  function localizedEmailBody(payload) {
    var body = {};
    Object.keys(payload).forEach(function (key) {
      if (key === "_subject" || key === "_template" || key === "_captcha" || key === "_gotcha") return;
      body[emailFieldLabel(key)] = key === "consent" ? t("email_consent_yes") : payload[key];
    });
    return body;
  }

  function sendSiteEvent(event) {
    return fetch(CONFIG.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(event),
      keepalive: true
    }).then(function (response) {
      if (!response.ok) throw new Error("Notification service unavailable");
      return response.json();
    });
  }

  function sendToEmail(payload) {
    return sendSiteEvent({ kind: "form", page: location.pathname, fields: payload });
  }

  function notifyAction(action) {
    var event = { kind: "click", page: location.pathname, action: action.slice(0, 100) };
    var data = new Blob([JSON.stringify(event)], { type: "text/plain;charset=UTF-8" });
    if (navigator.sendBeacon && navigator.sendBeacon(CONFIG.endpoint, data)) return;
    sendSiteEvent(event).catch(function () {});
  }

  function formErrorMessage(error) {
    if (error && error.status === 429) return t("formRateLimit");
    return error && error.status === 400 && error.message ? error.message : t("formError");
  }

  function loadAnalyticsWithConsent() {
    if (!window.BW_ANALYTICS) return;
    var accepted = false;
    try { accepted = localStorage.getItem("bw-cookies") === "ok"; } catch (error) {}
    if (accepted) window.BW_ANALYTICS.load(CONFIG.metrikaId);
  }

  /* /en/ pages sit one level deeper, so runtime asset paths need a prefix. */
  function assetPath(path) {
    var base = document.documentElement.getAttribute("data-static-lang") === "en" ? "../" : "";
    return base + path;
  }
  window.BW_ASSET = assetPath;

  /* Installed app and previously visited pages remain available offline. */
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register(assetPath("sw.js")).catch(function () {
        /* The site remains fully usable when service workers are unavailable. */
      });
    });
  }

  /* ---------- brand mentions: signs in headings and labels, clean body copy ---------- */
  var BRAND_RE = /(БластВайс|BlastWise)/g;

  function unwrapBrandMentions() {
    var mentions = document.querySelectorAll(".brand-mention");
    for (var i = mentions.length - 1; i >= 0; i--) {
      var el = mentions[i];
      var parent = el.parentNode;
      if (!parent) continue;
      parent.replaceChild(document.createTextNode(el.textContent), el);
      parent.normalize();
    }
  }

  function decorateBrandMentions() {
    unwrapBrandMentions();
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !node.nodeValue.match(BRAND_RE)) return NodeFilter.FILTER_REJECT;
        var parent = node.parentElement;
        if (!parent || parent.closest("script, style, noscript, textarea, p, li, .btn, .brand, .footer-brand-lockup, .biz-logo-lockup, .brand-style-media, [data-no-brand-mark]")) {
          return NodeFilter.FILTER_REJECT;
        }
        BRAND_RE.lastIndex = 0;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var value = node.nodeValue;
      var frag = document.createDocumentFragment();
      var last = 0;
      var match;
      BRAND_RE.lastIndex = 0;
      while ((match = BRAND_RE.exec(value)) !== null) {
        if (match.index > last) frag.appendChild(document.createTextNode(value.slice(last, match.index)));
        var wrap = document.createElement("span");
        wrap.className = "brand-mention";
        var mark = document.createElement("span");
        mark.className = "brand-mark brand-mark--inline";
        mark.setAttribute("aria-hidden", "true");
        mark.textContent = match[0] === "БластВайс" ? "БВ" : "BW";
        var label = document.createElement("span");
        label.className = "brand-mention-name";
        label.textContent = match[0];
        wrap.appendChild(mark);
        wrap.appendChild(label);
        frag.appendChild(wrap);
        last = match.index + match[0].length;
      }
      if (last < value.length) frag.appendChild(document.createTextNode(value.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  }
  window.BW_DECORATE_BRANDS = decorateBrandMentions;

  /* ---------- language toggle ---------- */
  function setLang(lang) {
    lang = lang === "en" ? "en" : "ru";
    window.BW_LANG = lang;
    try { localStorage.setItem("bw-lang", lang); } catch (e) {}
    var dict = window.BW_I18N[lang];

    document.documentElement.lang = lang;
    var titleKey = document.body.getAttribute("data-title-key");
    var descKey = document.body.getAttribute("data-desc-key");
    if (titleKey && dict[titleKey]) document.title = dict[titleKey];
    var meta = document.querySelector('meta[name="description"]');
    if (meta && descKey && dict[descKey]) meta.setAttribute("content", dict[descKey]);

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var value = dict[el.getAttribute("data-i18n")];
      if (value !== undefined) el.textContent = value;
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      var value = dict[el.getAttribute("data-i18n-placeholder")];
      if (value !== undefined) el.setAttribute("placeholder", value);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var value = dict[el.getAttribute("data-i18n-aria")];
      if (value !== undefined) el.setAttribute("aria-label", value);
    });
    document.querySelectorAll("[data-i18n-title]").forEach(function (el) {
      var value = dict[el.getAttribute("data-i18n-title")];
      if (value !== undefined) el.setAttribute("title", value);
    });
    document.querySelectorAll("[data-i18n-value]").forEach(function (el) {
      var value = dict[el.getAttribute("data-i18n-value")];
      if (value !== undefined) {
        el.setAttribute("value", value);
        if ("value" in el) el.value = value;
      }
    });
    document.querySelectorAll("[data-i18n-alt]").forEach(function (el) {
      var value = dict[el.getAttribute("data-i18n-alt")];
      if (value !== undefined) el.setAttribute("alt", value);
    });
    document.querySelectorAll("[data-lang]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-lang") === lang));
    });
    /* The standalone header button always shows the language it switches to. */
    document.querySelectorAll("[data-lang-toggle-label]").forEach(function (el) {
      el.textContent = lang === "en" ? "RU" : "EN";
    });
    decorateBrandMentions();
    document.dispatchEvent(new CustomEvent("bw:langchange", { detail: { lang: lang } }));
  }
  window.BW_SETLANG = setLang;

  /* Video tracks follow the site language: one BVR film and the topic library. */
  function videoSrcFor(el, lang) {
    if (el.id === "layer-video") {
      return assetPath("assets/reel-layers-" + lang + ".mp4");
    }
    if (el.id === "quarry-overview-video") {
      return assetPath("assets/quarry-overview/quarry-" + lang + ".mp4");
    }
    var topic = el.getAttribute("data-topic");
    return topic ? assetPath("assets/topic-" + topic + "-" + lang + ".mp4") : "";
  }
  document.addEventListener("bw:langchange", function (event) {
    var lang = event.detail && event.detail.lang === "en" ? "en" : "ru";
    document.querySelectorAll("video[data-lang-src]").forEach(function (video) {
      if (video.getAttribute("data-lang-src") === lang) return;
      var src = videoSrcFor(video, lang);
      if (!src) return;
      var topic = video.getAttribute("data-topic");
      var wasPlaying = !video.paused && !video.ended;
      video.setAttribute("data-lang-src", lang);
      video.pause();
      var wasLoaded = video.readyState > 0;
      video.removeAttribute("src");
      var source = video.querySelector("source");
      if (source) source.setAttribute("src", src);
      var poster = video.id === "layer-video" ? assetPath("assets/reel-layers-" + lang + "-poster.jpg") :
        video.id === "quarry-overview-video" ? assetPath("assets/quarry-overview/quarry-" + lang + ".jpg") :
        topic ? assetPath("assets/topic-" + topic + "-" + lang + ".jpg") : "";
      if (poster && video.hasAttribute("data-poster")) {
        video.dataset.poster = poster;
        if (video.dataset.posterLoaded) video.poster = poster;
      } else if (poster) video.poster = poster;
      if (wasLoaded || wasPlaying) video.load();
      if (wasPlaying) {
        var play = video.play();
        if (play && play.catch) play.catch(function () {});
      }
    });
  });

  /* ---------- Areas-of-work tabs ---------- */
  document.addEventListener("click", function (event) {
    var btn = event.target && event.target.closest ? event.target.closest("[data-scope-tab]") : null;
    if (!btn) return;
    var root = btn.closest(".scope-tabs");
    if (!root) return;
    var name = btn.getAttribute("data-scope-tab");
    root.querySelectorAll("[data-scope-tab]").forEach(function (tab) {
      var on = tab === btn;
      tab.classList.toggle("active", on);
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    root.querySelectorAll("[data-scope-panel]").forEach(function (panel) {
      var on = panel.getAttribute("data-scope-panel") === name;
      panel.hidden = !on;
      panel.classList.toggle("active", on);
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    var btn = event.target && event.target.closest ? event.target.closest("[data-scope-tab]") : null;
    if (!btn || !btn.closest(".scope-tablist")) return;
    var tabs = Array.prototype.slice.call(btn.closest(".scope-tablist").querySelectorAll("[data-scope-tab]"));
    var index = tabs.indexOf(btn);
    var step = event.key === "ArrowRight" ? 1 : -1;
    var next = tabs[(index + step + tabs.length) % tabs.length];
    if (next) { next.click(); next.focus(); }
    event.preventDefault();
  });

  function buildSharedUi() {
    if (document.querySelector("#quick-modal")) return;
    var modal = document.createElement("div");
    modal.className = "modal";
    modal.id = "quick-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML =
      '<div class="modal-dialog">' +
      '<button class="modal-close" type="button" data-i18n-aria="pres_close" aria-label="Close">&times;</button>' +
      '<h3 data-i18n="modalTitle"></h3>' +
      '<p data-i18n="modalLead"></p>' +
      '<form data-form data-booking-form>' +
      '<div class="hp" aria-hidden="true"><label data-i18n="hp_label">Не заполняйте это поле <input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></label></div>' +
      '<div class="form-grid">' +
      '<div class="field field--full"><label data-i18n="fService"></label>' +
      '<select name="service">' +
      '<option value="audit" data-i18n="serviceAudit"></option>' +
      '<option value="cycle" data-i18n="serviceCycle"></option>' +
      '<option value="contour" data-i18n="serviceContour"></option>' +
      '<option value="digital" data-i18n="serviceDigital"></option>' +
      '<option value="outsourcing" data-i18n="serviceOutsourcing"></option>' +
      '<option value="training" data-i18n="serviceTraining"></option>' +
      '<option value="mine-planning" data-i18n="serviceMinePlanning"></option>' +
      '<option value="other" data-i18n="serviceOther"></option>' +
      '</select></div>' +
      '<div class="field"><label data-i18n="book_date"></label><input name="date" type="date" required></div>' +
      '<div class="field"><label data-i18n="book_time"></label><select name="time" required><option value="" data-i18n="book_time_empty"></option></select></div>' +
      '<div class="field field--full"><label data-i18n="book_format"></label><select name="format" required>' +
      '<option value="online" data-i18n="book_format_online"></option>' +
      '<option value="site" data-i18n="book_format_site"></option>' +
      '<option value="call" data-i18n="book_format_call"></option>' +
      '</select></div>' +
      '<div class="field"><label data-i18n="fName"></label><input name="name" required data-i18n-placeholder="phName"></div>' +
      '<div class="field"><label data-i18n="fCompany"></label><input name="company" data-i18n-placeholder="phCompany"></div>' +
      '<div class="field"><label data-i18n="fPhone"></label><input name="phone" type="tel" required data-i18n-placeholder="phPhone"></div>' +
      '<div class="field"><label data-i18n="fEmail"></label><input name="email" type="email" data-i18n-placeholder="phEmail"></div>' +
      '<div class="field field--full"><label data-i18n="fMessage"></label><textarea name="message" data-i18n-placeholder="phMessage"></textarea></div>' +
      '</div>' +
      '<p class="form-note" data-i18n="formNote"></p>' +
      '<label class="consent"><input type="checkbox" name="consent" required><span data-i18n="consent_text"></span><a href="privacy.html" data-i18n="footer_privacy"></a></label>' +
      '<button class="btn btn-primary" type="submit" data-i18n="fSubmit"></button>' +
      '<div class="form-status" role="status"></div>' +
      '</form></div>';
    document.body.appendChild(modal);

    /* Compact package request: company phone + what the client wants to get */
    var lead = document.createElement("div");
    lead.className = "modal";
    lead.id = "lead-modal";
    lead.setAttribute("role", "dialog");
    lead.setAttribute("aria-modal", "true");
    lead.innerHTML =
      '<div class="modal-dialog">' +
      '<button class="modal-close" type="button" data-i18n-aria="pres_close" aria-label="Close">&times;</button>' +
      '<h3 data-i18n="lead_modal_title"></h3>' +
      '<p data-i18n="lead_modal_lead"></p>' +
      '<form data-form data-lead-form>' +
      '<input type="hidden" name="_subject" data-i18n-value="formSubject" value="">' +
      '<input type="hidden" name="_template" value="table">' +
      '<input type="hidden" name="_captcha" value="false">' +
      '<div class="hp" aria-hidden="true"><label data-i18n="hp_label">Не заполняйте это поле <input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></label></div>' +
      '<div class="form-grid">' +
      '<div class="field field--full"><label data-i18n="fService"></label>' +
      '<select name="service">' +
      '<option value="audit" data-i18n="serviceAudit"></option>' +
      '<option value="cycle" data-i18n="serviceCycle"></option>' +
      '<option value="mine-planning" data-i18n="serviceMinePlanning"></option>' +
      '<option value="other" data-i18n="serviceOther"></option>' +
      '</select></div>' +
      '<div class="field"><label data-i18n="lead_company"></label><input name="company" data-i18n-placeholder="phCompany"></div>' +
      '<div class="field"><label data-i18n="lead_phone"></label><input name="phone" type="tel" required data-i18n-placeholder="phPhone"></div>' +
      '<div class="field field--full"><label data-i18n="lead_goal"></label><textarea name="message" required data-i18n-placeholder="phGoal"></textarea></div>' +
      '</div>' +
      '<p class="form-note" data-i18n="lead_note"></p>' +
      '<label class="consent"><input type="checkbox" name="consent" required><span data-i18n="consent_text"></span><a href="privacy.html" data-i18n="footer_privacy"></a></label>' +
      '<button class="btn btn-primary" type="submit" data-i18n="fSubmit"></button>' +
      '<div class="form-status" role="status"></div>' +
      '</form></div>';
    document.body.appendChild(lead);

    /* Connect generated labels to their fields for assistive technology. */
    [modal, lead].forEach(function (root) {
      root.querySelectorAll(".field").forEach(function (field, index) {
        var label = field.querySelector("label");
        var control = field.querySelector("input, select, textarea");
        if (!label || !control) return;
        control.id = root.id + "-field-" + index;
        label.htmlFor = control.id;
      });
    });

    var leadOpener = null;
    function closeLead() {
      if (!lead.classList.contains("open")) return;
      lead.classList.remove("open");
      document.body.style.overflow = "";
      if (leadOpener) leadOpener.focus();
    }
    document.querySelectorAll("[data-lead-order]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        leadOpener = btn;
        var select = lead.querySelector('[name="service"]');
        if (select) select.value = btn.getAttribute("data-service") || "other";
        var subject = lead.querySelector('[name="_subject"]');
        if (subject) {
          var label = select && select.options[select.selectedIndex] ? select.options[select.selectedIndex].text : "";
          subject.value = t("formSubject") + " — " + label;
        }
        lead.classList.add("open");
        document.body.style.overflow = "hidden";
        var phone = lead.querySelector('[name="phone"]');
        if (phone) phone.focus();
      });
    });
    lead.addEventListener("click", function (e) {
      if (e.target === lead) closeLead();
    });
    var leadClose = lead.querySelector(".modal-close");
    if (leadClose) leadClose.addEventListener("click", closeLead);
    document.addEventListener("keydown", function (e) {
      var activeModal = document.querySelector(".modal.open");
      if (!activeModal) return;
      if (e.key === "Escape" && activeModal === lead) {
        closeLead();
        e.preventDefault();
        return;
      }
      if (e.key !== "Tab") return;
      var focusable = Array.prototype.slice.call(activeModal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(function (el) {
        return el.getClientRects().length > 0;
      });
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        last.focus();
        e.preventDefault();
      } else if (!e.shiftKey && document.activeElement === last) {
        first.focus();
        e.preventDefault();
      }
    });

    /* ---------- Slide-window presentation with arrow navigation ---------- */
    var DECKS = [
      { id: "deck1", folder: "blastability", key: "pres_deck1", count: 15 },
      { id: "deck2", folder: "minetomill", key: "pres_deck2", count: 16 },
      { id: "deck3", folder: "contour", key: "pres_deck3", count: 16 },
      { id: "deck4", folder: "esi", key: "pres_deck4", count: 16 },
      { id: "deck5", folder: "oes", key: "pres_deck5", count: 2 },
      { id: "deck6", folder: "economics", key: "pres_deck6", count: 8 }
    ];
    var pres = document.createElement("div");
    pres.className = "modal pres-modal";
    pres.id = "presentation-modal";
    pres.setAttribute("role", "dialog");
    pres.setAttribute("aria-modal", "true");
    pres.innerHTML =
      '<div class="pres-dialog">' +
      '<div class="pres-top"><div>' +
      '<h3 data-i18n="pres_title"></h3>' +
      '<label class="pres-pick"><span data-i18n="pres_pick"></span><select class="pres-select"></select></label>' +
      '</div><button class="modal-close" type="button" data-i18n-aria="pres_close" aria-label="Close">&times;</button></div>' +
      '<div class="pres-stage">' +
      '<button class="pres-arrow pres-prev" type="button" data-i18n-aria="pres_prev" aria-label="Previous">&#8249;</button>' +
      '<img class="pres-slide" alt="" loading="lazy">' +
      '<button class="pres-arrow pres-next" type="button" data-i18n-aria="pres_next" aria-label="Next">&#8250;</button>' +
      '</div>' +
      '<div class="pres-bottom"><span class="pres-counter"></span><div class="pres-thumbs"></div>' +
      '<span class="pres-hint" data-i18n="pres_hint"></span></div>' +
      '</div>';
    document.body.appendChild(pres);

    var presSelect = pres.querySelector(".pres-select");
    var presImg = pres.querySelector(".pres-slide");
    var presCounter = pres.querySelector(".pres-counter");
    var presThumbs = pres.querySelector(".pres-thumbs");
    var presIndex = 1;
    var presDeck = DECKS[0];
    var presKeys = null;

    DECKS.forEach(function (d) {
      var option = document.createElement("option");
      option.value = d.id;
      option.textContent = t(d.key);
      option.setAttribute("data-i18n", d.key);
      presSelect.appendChild(option);
    });

    function presPad(n) { return n < 10 ? "0" + n : String(n); }
    function presSrc(deck, n) {
      return assetPath("assets/slides/" + deck.folder + "/slide-" + presPad(n) + ".jpg");
    }
    function presRender() {
      presImg.src = presSrc(presDeck, presIndex);
      presImg.alt = t(presDeck.key) + " — " + t("pres_counter") + " " + presIndex;
      presCounter.textContent = t("pres_counter") + " " + presIndex + " " + t("pres_of") + " " + presDeck.count;
      Array.prototype.forEach.call(presThumbs.children, function (b, i) {
        var on = i === presIndex - 1;
        b.classList.toggle("active", on);
        if (on) b.setAttribute("aria-current", "true");
        else b.removeAttribute("aria-current");
      });
      if (presIndex < presDeck.count) {
        var next = new Image();
        next.src = presSrc(presDeck, presIndex + 1);
      }
    }
    function presSetDeck(id) {
      presDeck = DECKS.filter(function (d) { return d.id === id; })[0] || DECKS[0];
      presIndex = 1;
      presSelect.value = presDeck.id;
      presThumbs.innerHTML = "";
      for (var n = 1; n <= presDeck.count; n++) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "pres-thumb";
        b.setAttribute("data-index", String(n));
        b.setAttribute("aria-label", t("pres_counter") + " " + n);
        b.innerHTML = '<img src="' + presSrc(presDeck, n) + '" alt="" loading="lazy">';
        presThumbs.appendChild(b);
      }
      presRender();
    }
    function presGo(step) {
      presIndex = Math.max(1, Math.min(presDeck.count, presIndex + step));
      presRender();
    }
    var presOpener = null;
    function presClose() {
      if (!pres.classList.contains("open")) return;
      pres.classList.remove("open");
      document.body.style.overflow = "";
      if (presOpener) presOpener.focus();
      if (presKeys) {
        document.removeEventListener("keydown", presKeys);
        presKeys = null;
      }
    }
    function presOpen(id) {
      presOpener = document.activeElement;
      presSetDeck(id || "deck1");
      pres.classList.add("open");
      document.body.style.overflow = "hidden";
      presKeys = function (e) {
        if (e.key === "ArrowRight") { presGo(1); e.preventDefault(); }
        else if (e.key === "ArrowLeft") { presGo(-1); e.preventDefault(); }
        else if (e.key === "Escape") { presClose(); }
      };
      document.addEventListener("keydown", presKeys);
      pres.querySelector(".pres-next").focus();
    }
    presSelect.addEventListener("change", function () { presSetDeck(presSelect.value); });
    pres.querySelector(".pres-prev").addEventListener("click", function () { presGo(-1); });
    pres.querySelector(".pres-next").addEventListener("click", function () { presGo(1); });
    pres.querySelector(".modal-close").addEventListener("click", presClose);
    pres.addEventListener("click", function (e) { if (e.target === pres) presClose(); });
    presThumbs.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-index]") : null;
      if (b) { presIndex = parseInt(b.getAttribute("data-index"), 10); presRender(); }
    });
    document.addEventListener("bw:langchange", function () {
      Array.prototype.forEach.call(presSelect.options, function (o) {
        o.textContent = t(o.getAttribute("data-i18n"));
      });
      Array.prototype.forEach.call(presThumbs.children, function (b, i) {
        b.setAttribute("aria-label", t("pres_counter") + " " + (i + 1));
      });
      presRender();
    });
    document.querySelectorAll("[data-presentation]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        presOpen(btn.getAttribute("data-deck") || "deck1");
      });
    });
  }

  /* ---------- interactive mine-to-mill chain ---------- */
  function initChainMap() {
    var map = document.querySelector("[data-chain-map]");
    if (!map) return;
    var buttons = Array.prototype.slice.call(map.querySelectorAll("[data-chain-index]"));
    var titleEl = map.querySelector("[data-chain-title-target]");
    var detailEl = map.querySelector("[data-chain-detail-target]");
    var effectEl = map.querySelector("[data-chain-effect-target]");
    var labelEl = map.querySelector("[data-chain-label-target]");
    var active = 2;

    function render() {
      var i = active;
      if (titleEl) titleEl.textContent = t("chain_t" + i);
      if (detailEl) detailEl.textContent = t("chain_d" + i);
      if (effectEl) effectEl.textContent = t("chain_e" + i);
      if (labelEl) labelEl.textContent = t("chain_detail_label");
      buttons.forEach(function (btn) {
        var on = Number(btn.getAttribute("data-chain-index")) === i;
        btn.classList.toggle("active", on);
        btn.setAttribute("aria-pressed", String(on));
      });
    }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        active = Number(btn.getAttribute("data-chain-index"));
        render();
      });
    });
    document.addEventListener("bw:langchange", render);
    render();
  }

  /* ---------- illustrative effect calculator ---------- */
  function initCalculator() {
    var box = document.querySelector("[data-calc]");
    if (!box) return;
    var cost = box.querySelector("[data-calc-cost]");
    var percent = box.querySelector("[data-calc-percent]");
    var result = box.querySelector("[data-calc-result]");
    var percentOut = box.querySelector("[data-calc-percent-out]");
    var bar = box.querySelector("[data-calc-bar]");
    if (!cost || !percent || !result) return;

    function render() {
      var c = Number(cost.value) || 0;
      var p = Number(percent.value) || 0;
      var mln = Math.round(c * p * 10);
      var locale = window.BW_LANG === "en" ? "en-US" : "ru-RU";
      result.textContent = new Intl.NumberFormat(locale).format(mln);
      if (percentOut) percentOut.textContent = p.toFixed(1).replace(".", locale === "ru-RU" ? "," : ".");
      if (bar) bar.style.width = Math.max(2, Math.min(100, p / 4 * 100)) + "%";
    }

    cost.addEventListener("input", render);
    percent.addEventListener("input", render);
    document.addEventListener("bw:langchange", render);
    render();
  }


  /* Fetch video fragments on demand and append them as they arrive. */
  function initStreamPlayers() {
    var streams = {"planning-ru":{"1080":{"count":13,"mime":"video/mp4; codecs=\"avc1.640028\"","duration":66},"720":{"count":7,"mime":"video/mp4; codecs=\"avc1.64001f\"","duration":66}},"quarry-ru":{"1080":{"count":7,"mime":"video/mp4; codecs=\"avc1.640028,mp4a.40.2\"","duration":13.2},"720":{"count":4,"mime":"video/mp4; codecs=\"avc1.64001f,mp4a.40.2\"","duration":13.2}}};
    function fetchPart(key, index) {
      var n = String(index).padStart(3, "0");
      return fetch("/assets/streams/" + key + "/part-" + n + ".bin").then(function (response) {
        if (!response.ok) throw new Error("Video download failed");
        return response.arrayBuffer();
      });
    }
    function append(buffer, bytes) {
      return new Promise(function (resolve, reject) {
        function done() { buffer.removeEventListener("error", failed); resolve(); }
        function failed() { buffer.removeEventListener("updateend", done); reject(new Error("Video decode failed")); }
        buffer.addEventListener("updateend", done, { once: true });
        buffer.addEventListener("error", failed, { once: true });
        try { buffer.appendBuffer(bytes); } catch (e) {
          buffer.removeEventListener("updateend", done);
          buffer.removeEventListener("error", failed);
          reject(e);
        }
      });
    }
    document.querySelectorAll("video[data-stream-id]").forEach(function (video) {
      var button = video.parentElement.querySelector("[data-stream-play]");
      var name = video.dataset.streamId;
      if (!button || !streams[name]) return;
      var active = false, objectUrl = null;
      function fail() {
        active = false;
        button.hidden = false;
        button.disabled = false;
        button.removeAttribute("aria-busy");
        video.pause();
        video.removeAttribute("src");
        video.load();
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = null;
      }
      video.addEventListener("playing", function () {
        button.hidden = true;
        button.disabled = false;
        button.removeAttribute("aria-busy");
      });
      video.addEventListener("error", fail);
      button.addEventListener("click", function () {
        if (active) return;
        active = true;
        button.disabled = true;
        button.setAttribute("aria-busy", "true");
        var quality = window.matchMedia("(max-width: 700px)").matches ? "720" : "1080";
        var key = name + "-" + quality, info = streams[name][quality];
        if (window.MediaSource && MediaSource.isTypeSupported(info.mime)) {
          var source = new MediaSource();
          objectUrl = URL.createObjectURL(source);
          video.src = objectUrl;
          source.addEventListener("sourceopen", function () {
            (async function () {
              var buffer = source.addSourceBuffer(info.mime);
              source.duration = info.duration;
              for (var i = 0; i < info.count; i++) await append(buffer, await fetchPart(key, i));
              if (source.readyState === "open") source.endOfStream();
            })().catch(fail);
          }, { once: true });
          video.play().catch(function (error) {
            if (error.name !== "NotAllowedError" && error.name !== "AbortError") fail();
            else { button.disabled = false; button.removeAttribute("aria-busy"); active = false; }
          });
        } else {
          (async function () {
            var parts = [];
            for (var i = 0; i < info.count; i++) parts.push(await fetchPart(key, i));
            objectUrl = URL.createObjectURL(new Blob(parts, { type: "video/mp4" }));
            video.src = objectUrl;
            button.hidden = true;
            video.play().catch(function () {});
          })().catch(fail);
        }
      });
    });
  }

  function initLazyVideoPosters() {
    var videos = document.querySelectorAll("video[data-poster]");
    if (!videos.length) return;
    function load(video) {
      if (video.dataset.poster) video.poster = video.dataset.poster;
      video.dataset.posterLoaded = "true";
    }
    if (!("IntersectionObserver" in window)) {
      videos.forEach(load);
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        load(entry.target);
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "500px 0px" });
    videos.forEach(function (video) { observer.observe(video); });
  }

  /* Feature films: poster first, play only in view; native controls stay available. */
  function initFeatureVideos() {
    var videos = Array.prototype.slice.call(document.querySelectorAll("video[data-feature-video]"));
    if (!videos.length) return;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    var allowed = !reduced && !(conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "")));
    if (!("IntersectionObserver" in window)) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var video = entry.target;
        if (!entry.isIntersecting) {
          video.dataset.autoPaused = "true";
          video.pause();
          return;
        }
        if (allowed && !video.dataset.userPaused) {
          var play = video.play();
          if (play && play.catch) play.catch(function () {});
        }
      });
    }, { rootMargin: "180px 0px", threshold: 0.2 });

    videos.forEach(function (video) {
      video.addEventListener("pause", function () {
        if (video.dataset.autoPaused) {
          delete video.dataset.autoPaused;
        } else if (!video.ended && video.readyState > 0) {
          video.dataset.userPaused = "true";
        }
      });
      video.addEventListener("play", function () {
        delete video.dataset.userPaused;
        delete video.dataset.autoPaused;
      });
      observer.observe(video);
    });
  }

  /* ---------- field photo gallery: accessible lightbox ---------- */
  function initPhotoLightbox() {
    var grid = document.querySelector(".site-gallery");
    if (!grid) return;
    var links = Array.prototype.slice.call(grid.querySelectorAll("[data-gallery-item]"));
    if (!links.length) return;

    var box = document.createElement("div");
    box.className = "photo-lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-hidden", "true");
    box.setAttribute("aria-label", t("gallery_title"));
    box.innerHTML =
      '<button class="lightbox-close" type="button" aria-label="' + t("close") + '">&times;</button>' +
      '<button class="lightbox-nav lightbox-prev" type="button" aria-label="' + t("gallery_prev") + '">&#8249;</button>' +
      '<figure><img alt=""><figcaption></figcaption></figure>' +
      '<button class="lightbox-nav lightbox-next" type="button" aria-label="' + t("gallery_next") + '">&#8250;</button>';
    document.body.appendChild(box);

    var img = box.querySelector("img");
    var caption = box.querySelector("figcaption");
    var closeBtn = box.querySelector(".lightbox-close");
    var prevBtn = box.querySelector(".lightbox-prev");
    var nextBtn = box.querySelector(".lightbox-next");
    var index = 0;
    var lastFocus = null;

    function itemData(i) {
      var link = links[i];
      var source = link.querySelector("img");
      var figure = link.closest(".field-card");
      var label = figure ? figure.querySelector("span") : null;
      return {
        src: link.getAttribute("href"),
        alt: source ? source.getAttribute("alt") : "",
        text: label ? label.textContent : ""
      };
    }

    function render(i) {
      index = (i + links.length) % links.length;
      var data = itemData(index);
      img.setAttribute("src", data.src);
      img.setAttribute("alt", data.alt);
      caption.textContent = data.text;
    }

    function open(i) {
      lastFocus = (document.activeElement && document.activeElement !== document.body)
        ? document.activeElement
        : links[i];
      render(i);
      box.classList.add("open");
      box.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      closeBtn.focus();
    }

    function close() {
      box.classList.remove("open");
      box.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function step(delta) { render(index + delta); }

    links.forEach(function (link, i) {
      link.addEventListener("click", function (event) {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        open(i);
      });
    });
    closeBtn.addEventListener("click", close);
    prevBtn.addEventListener("click", function () { step(-1); });
    nextBtn.addEventListener("click", function () { step(1); });
    box.addEventListener("click", function (event) {
      if (event.target === box) close();
    });

    document.addEventListener("keydown", function (event) {
      if (!box.classList.contains("open")) return;
      var focusable = [closeBtn, prevBtn, nextBtn];
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        step(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        step(1);
      } else if (event.key === "Tab") {
        var at = focusable.indexOf(document.activeElement);
        if (at === -1) {
          event.preventDefault();
          (event.shiftKey ? focusable[focusable.length - 1] : focusable[0]).focus();
        } else if (event.shiftKey && at === 0) {
          event.preventDefault();
          focusable[focusable.length - 1].focus();
        } else if (!event.shiftKey && at === focusable.length - 1) {
          event.preventDefault();
          focusable[0].focus();
        }
      }
    });

    var startX = null;
    box.addEventListener("touchstart", function (event) {
      if (event.touches.length === 1) startX = event.touches[0].clientX;
    }, { passive: true });
    box.addEventListener("touchend", function (event) {
      if (startX === null || !event.changedTouches.length) return;
      var dx = event.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  /* Background films share one playback path and keep a moving poster as fallback. */
  function initBackgroundVideos() {
    var hero = document.getElementById("hero-blast-video");
    var background = document.getElementById("blast-video-bg");
    var targets = [hero, background].filter(Boolean);
    var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var heroInView = !!hero;

    function enabled() { return !motion.matches; }
    function stop(video) {
      if (!video) return;
      video.pause();
      video.classList.remove("is-playing");
    }
    function play(video) {
      if (!video || document.hidden || !enabled() ||
          (video === hero && !heroInView) || (video === background && hero && heroInView)) {
        stop(video);
        return;
      }
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");
      if (!video.paused && video.readyState >= 2) video.classList.add("is-playing");
      if (video.paused) {
        try {
          var p = video.play();
          if (p && p.catch) p.catch(function () { video.classList.remove("is-playing"); });
        } catch (e) { video.classList.remove("is-playing"); }
      }
    }
    function resume() { targets.forEach(play); }
    function update() {
      document.documentElement.dataset.cloudMotion = enabled() ? "on" : "off";
      document.dispatchEvent(new CustomEvent("bw:cloudmotionchange"));
      resume();
    }
    targets.forEach(function (video) {
      video.addEventListener("playing", function () { video.classList.add("is-playing"); });
      ["pause", "error", "emptied"].forEach(function (event) {
        video.addEventListener(event, function () { video.classList.remove("is-playing"); });
      });
      video.addEventListener("canplay", function () { play(video); });
    });
    if (hero && "IntersectionObserver" in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          heroInView = entry.isIntersecting;
          resume();
        });
      }, { threshold: 0 });
      observer.observe(hero.closest(".hero--cover") || hero);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) targets.forEach(stop);
      else resume();
    });
    window.addEventListener("pageshow", resume);
    window.addEventListener("online", resume);
    ["pointerdown", "touchstart", "keydown"].forEach(function (event) {
      document.addEventListener(event, resume, { passive: true });
    });
    if (motion.addEventListener) motion.addEventListener("change", update);
    else if (motion.addListener) motion.addListener(update);
    update();
  }

  document.addEventListener("DOMContentLoaded", function () {
    buildSharedUi();
    /* Enlarge contact QR codes for scanning on another phone. */
    document.addEventListener("click", function (event) {
      var link = event.target.closest("a[href*='blastwise-contact.vcf']");
      if (!link || !link.querySelector("img.qr-code") || !window.HTMLDialogElement) return;
      event.preventDefault();
      var dialog = document.getElementById("contact-qr-dialog");
      if (!dialog) {
        dialog = document.createElement("dialog");
        dialog.id = "contact-qr-dialog";
        dialog.className = "contact-qr-dialog";
        var en = window.BW_LANG === "en";
        dialog.innerHTML = '<button type="button" class="contact-qr-close" aria-label="Close">×</button>' +
          '<h2>' + (en ? "Contact QR code" : "QR-код контакта") + '</h2>' +
          '<img alt="QR" src="' + assetPath("assets/contact-qr-compact.png") + '">' +
          '<p>' + (en ? "Scan with your camera, then add the contact." : "Наведите камеру на QR-код и добавьте контакт в телефон.") + '</p>' +
          '<a class="btn btn-accent" type="text/vcard" href="' + assetPath("assets/blastwise-contact.vcf") + '">' +
          (en ? "Save contact on this device" : "Сохранить контакт на этом устройстве") + '</a>';
        document.body.appendChild(dialog);
        dialog.querySelector("button").addEventListener("click", function () { dialog.close(); });
        dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
      }
      if (!dialog.open) dialog.showModal();
    });
    /* Report deliberate contact and request actions without collecting form fields on clicks. */
    document.addEventListener("click", function (event) {
      var target = event.target.closest("button, a[href]");
      if (!target || target.disabled || target.closest(".cookie, .burger, .modal-close")) return;
      var href = target.getAttribute("href") || "";
      var isAction = target.matches(".btn, .btn-link, .header-cta, [data-quick-order], [data-lead-order], [data-book-ics], [data-book-mail]") ||
        /^(tel:|mailto:|https:\/\/t\.me\/)/i.test(href) || /blastwise-contact\.vcf/i.test(href);
      if (!isAction) return;
      if (target.closest("form") && target.type === "submit") return;
      var label = (target.innerText || target.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim();
      var service = target.getAttribute("data-service");
      if (!label) label = /\.vcf/i.test(href) ? "Сохранить контакт" : "Контакт";
      notifyAction(label + (service ? " · " + service : ""));
    }, true);

    /* Static pages carry their own language (/ for RU, /en/ for EN). */
    var forcedLang = document.documentElement.getAttribute("data-static-lang");
    var saved = forcedLang || "ru";
    if (!forcedLang) {
      try { saved = localStorage.getItem("bw-lang") || "ru"; } catch (e) {}
      var requestedLang = new URLSearchParams(window.location.search).get("lang");
      if (requestedLang === "en" || requestedLang === "ru") saved = requestedLang;
    }
    setLang(saved);
    initPhotoLightbox();
    initLazyVideoPosters();
    initStreamPlayers();
    initFeatureVideos();
    initBackgroundVideos();

    /* Arriving from a video or topic card: preselect the training service. */
    function applyBookingQuery() {
      var form = document.querySelector("form[data-booking-form]");
      if (!form || !window.location.search) return;
      var params = new URLSearchParams(window.location.search);
      var service = params.get("service");
      var select = form.querySelector('[name="service"]');
      if (service && select) {
        var found = Array.prototype.some.call(select.options, function (option) {
          return option.value === service;
        });
        if (found) select.value = service;
      }
      var topic = params.get("topic");
      var message = form.querySelector('[name="message"]');
      if (!topic || !message) return;
      var key = "topic_" + topic;
      form.setAttribute("data-topic-key", key);
      form.setAttribute("data-topic-message", t("book_topic") + t(key));
      message.value = form.getAttribute("data-topic-message");
    }
    applyBookingQuery();
    document.addEventListener("bw:langchange", function () {
      var form = document.querySelector("form[data-booking-form][data-topic-key]");
      if (!form) return;
      var message = form.querySelector('[name="message"]');
      if (!message) return;
      var previous = form.getAttribute("data-topic-message");
      if (previous && message.value !== previous) return;
      var next = t("book_topic") + t(form.getAttribute("data-topic-key"));
      form.setAttribute("data-topic-message", next);
      message.value = next;
    });

    document.querySelectorAll("[data-lang]").forEach(function (btn) {
      btn.addEventListener("click", function () { setLang(btn.getAttribute("data-lang")); });
    });

    /* ---------- pilot-block report slides (source: supplied PDF) ---------- */
    var reportSlider = document.querySelector("[data-report-slider]");
    if (reportSlider) {
      var reportSlides = Array.prototype.slice.call(reportSlider.querySelectorAll("[data-report-slide]"));
      var reportCounter = reportSlider.querySelector("[data-report-counter]");
      var reportIndex = 0;
      function showReportSlide(next) {
        if (!reportSlides.length) return;
        reportIndex = (next + reportSlides.length) % reportSlides.length;
        reportSlides.forEach(function (slide, i) {
          slide.classList.toggle("is-active", i === reportIndex);
          slide.setAttribute("aria-hidden", String(i !== reportIndex));
        });
        if (reportCounter) reportCounter.textContent = (reportIndex + 1) + " / " + reportSlides.length;
      }
      var prev = reportSlider.querySelector("[data-report-prev]");
      var next = reportSlider.querySelector("[data-report-next]");
      if (prev) prev.addEventListener("click", function () { showReportSlide(reportIndex - 1); });
      if (next) next.addEventListener("click", function () { showReportSlide(reportIndex + 1); });
      showReportSlide(0);
    }

    /* ---------- mobile menu ---------- */
    var burger = document.querySelector(".burger");
    var nav = document.querySelector(".main-nav");
    if (burger && nav) {
      function setMenu(open, restoreFocus) {
        nav.classList.toggle("open", open);
        burger.setAttribute("aria-expanded", String(open));
        if (!open && restoreFocus) burger.focus();
      }
      setMenu(false, false);
      burger.addEventListener("click", function () {
        setMenu(!nav.classList.contains("open"), false);
      });
      nav.querySelectorAll("a, button").forEach(function (item) {
        item.addEventListener("click", function () { setMenu(false, false); });
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && nav.classList.contains("open")) setMenu(false, true);
      });
      var swipeStart = null;
      var header = burger.closest(".site-header");
      if (header) {
        header.addEventListener("touchstart", function (event) {
          if (event.touches.length !== 1) return;
          var touch = event.touches[0];
          swipeStart = { x: touch.clientX, y: touch.clientY };
        }, { passive: true });
        header.addEventListener("touchend", function (event) {
          if (!swipeStart || !event.changedTouches.length) return;
          var touch = event.changedTouches[0], dx = touch.clientX - swipeStart.x, dy = touch.clientY - swipeStart.y;
          if (window.matchMedia("(max-width: 900px)").matches && swipeStart.x > 25 &&
              swipeStart.x < window.innerWidth - 25 && Math.abs(dx) > 65 && Math.abs(dy) < 40) {
            setMenu(dx > 0, false);
          }
          swipeStart = null;
        }, { passive: true });
        header.addEventListener("touchcancel", function () { swipeStart = null; }, { passive: true });
      }

      document.addEventListener("click", function (event) {
        if (nav.classList.contains("open") && !nav.contains(event.target) && !burger.contains(event.target)) {
          setMenu(false, false);
        }
      });
    }

    /* ---------- FAQ ---------- */
    document.querySelectorAll(".faq-q").forEach(function (q) {
      q.addEventListener("click", function () {
        q.parentElement.classList.toggle("open");
      });
    });

    initChainMap();
    initCalculator();

    /* ---------- reveal on scroll ---------- */
    var reveals = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && reveals.length) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      reveals.forEach(function (el) { observer.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add("visible"); });
    }

    /* ---------- video showcase buttons ---------- */
    document.querySelectorAll("[data-video-play]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var video = document.getElementById(btn.getAttribute("data-video-play"));
        if (!video) return;
        if (video.scrollIntoView) video.scrollIntoView({ block: "center", behavior: "smooth" });
        var play = video.play();
        if (play && play.catch) play.catch(function () {});
      });
    });

    /* ---------- quick order modal ---------- */
    var modal = document.querySelector("#quick-modal");
    var modalService = modal && modal.querySelector('[name="service"]');
    var quickOpener = null;
    function closeModal() {
      if (!modal || !modal.classList.contains("open")) return;
      modal.classList.remove("open");
      document.body.style.overflow = "";
      if (quickOpener) quickOpener.focus();
    }
    document.querySelectorAll("[data-quick-order]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        if (!modal) return;
        e.preventDefault();
        quickOpener = btn;
        if (modalService) {
          modalService.value = btn.getAttribute("data-service") || "other";
        }
        modal.classList.add("open");
        document.body.style.overflow = "hidden";
        var first = modal.querySelector('[name="date"]');
        if (first) first.focus();
      });
    });
    if (modal) {
      modal.addEventListener("click", function (e) {
        if (e.target === modal) closeModal();
      });
      var close = modal.querySelector(".modal-close");
      if (close) close.addEventListener("click", closeModal);
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") closeModal();
      });
    }

    /* ---------- booking: slots, local record, ICS and email ---------- */
    function initBooking() {
      var slots = [];
      for (var h = 9; h < 18; h++) {
        slots.push(String(h).padStart(2, "0") + ":00");
        slots.push(String(h).padStart(2, "0") + ":30");
      }
      var now = new Date();
      var today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      document.querySelectorAll('input[name="date"]').forEach(function (input) {
        input.min = today;
        if (!input.value) input.value = today;
      });

      function fillTimes(form) {
        var select = form.querySelector('[name="time"]');
        if (!select) return;
        var keep = select.value;
        select.innerHTML = '<option value="">' + t("book_time_empty") + "</option>";
        slots.forEach(function (slot) {
          var option = document.createElement("option");
          option.value = slot;
          option.textContent = slot;
          select.appendChild(option);
        });
        select.value = keep;
      }
      document.querySelectorAll("form[data-booking-form]").forEach(fillTimes);
      document.addEventListener("bw:langchange", function () {
        document.querySelectorAll("form[data-booking-form]").forEach(fillTimes);
      });

      function pad(n) { return String(n).padStart(2, "0"); }
      function makeIcs(rec) {
        var day = rec.date.replace(/-/g, "");
        var startMin = parseInt(rec.time.slice(0, 2), 10) * 60 + parseInt(rec.time.slice(3, 5), 10);
        var endMin = startMin + 45;
        var start = day + "T" + rec.time.replace(":", "") + "00";
        var end = day + "T" + pad(Math.floor(endMin / 60)) + pad(endMin % 60) + "00";
        var esc = function (s) { return String(s).replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n"); };
        return [
          "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BlastWise//Booking//RU", "CALSCALE:GREGORIAN",
          "BEGIN:VEVENT", "UID:" + rec.id + "@blastwise.ru", "DTSTAMP:" + start,
          "DTSTART:" + start, "DTEND:" + end,
          "SUMMARY:" + esc("BlastWise — " + rec.serviceLabel),
          "DESCRIPTION:" + esc(rec.formatLabel + " | " + rec.name + " | " + rec.phone),
          "END:VEVENT", "END:VCALENDAR"
        ].join("\r\n");
      }
      function mailBody(rec) {
        return [
          t("book_id") + ": " + rec.id,
          t("book_service") + ": " + rec.serviceLabel,
          t("book_date") + ": " + rec.date,
          t("book_time") + ": " + rec.time + " (MSK)",
          t("book_format") + ": " + rec.formatLabel,
          t("book_name") + ": " + rec.name,
          t("book_company") + ": " + rec.company,
          t("book_phone") + ": " + rec.phone,
          t("book_email") + ": " + rec.email,
          t("book_message") + ": " + rec.message
        ].join("\n");
      }

      document.querySelectorAll("form[data-booking-form]").forEach(function (form) {
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          if (!form.reportValidity()) return;
          var gotcha = form.querySelector('[name="_gotcha"]');
          if (gotcha && gotcha.value) return;

          var fd = new FormData(form);
          var serviceSelect = form.querySelector('[name="service"]');
          var formatSelect = form.querySelector('[name="format"]');
          var rec = {
            id: "BW-" + Date.now().toString(36).toUpperCase().slice(-6),
            service: String(fd.get("service") || ""),
            serviceLabel: serviceSelect ? serviceSelect.options[serviceSelect.selectedIndex].text : "",
            date: String(fd.get("date") || ""),
            time: String(fd.get("time") || ""),
            format: String(fd.get("format") || ""),
            formatLabel: formatSelect ? formatSelect.options[formatSelect.selectedIndex].text : "",
            name: String(fd.get("name") || ""),
            company: String(fd.get("company") || ""),
            phone: String(fd.get("phone") || ""),
            email: String(fd.get("email") || ""),
            message: String(fd.get("message") || ""),
            created: new Date().toISOString()
          };
          var status = form.querySelector(".form-status");
          var submitButton = form.querySelector('[type="submit"]');
          var payload = {
            _subject: t("book_title") + " — " + rec.id + " — BlastWise",
            _template: "table",
            _captcha: "false",
            booking_id: rec.id,
            service: rec.serviceLabel,
            date: rec.date,
            time: rec.time + " (MSK)",
            format: rec.formatLabel,
            name: rec.name,
            company: rec.company,
            phone: rec.phone,
            email: rec.email,
            message: rec.message,
            source_page: window.location.href,
            consent: "on"
          };

          if (submitButton) submitButton.disabled = true;
          if (status) {
            status.className = "form-status";
            status.textContent = t("formSending");
          }

          sendToEmail(payload).then(function () {
            window.BW_ANALYTICS && window.BW_ANALYTICS.formSuccess("booking", rec.service);
            try {
              var saved = JSON.parse(localStorage.getItem("bw-bookings") || "[]");
              saved.push(rec);
              localStorage.setItem("bw-bookings", JSON.stringify(saved.slice(-20)));
            } catch (err) {}

            var icsText = makeIcs(rec);
            var icsUrl = URL.createObjectURL(new Blob([icsText], { type: "text/calendar;charset=utf-8" }));
            var icsName = "blastwise-" + rec.id + ".ics";
            var mailto = "mailto:" + CONFIG.email +
              "?subject=" + encodeURIComponent(t("book_title") + " — " + rec.id) +
              "&body=" + encodeURIComponent(mailBody(rec));
            function downloadIcs() {
              var link = document.createElement("a");
              link.href = icsUrl;
              link.download = icsName;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            }

            var card = form.closest(".booking-form-card");
            var success = card && card.querySelector(".booking-success");
            if (success) {
              success.querySelector("[data-booking-id]").textContent = rec.id;
              form.hidden = true;
              success.hidden = false;
              success.querySelector("[data-book-ics]").onclick = downloadIcs;
              success.querySelector("[data-book-mail]").onclick = function () { window.location.href = mailto; };
              success.scrollIntoView({ behavior: "smooth", block: "center" });
            } else {
              downloadIcs();
              if (status) {
                status.className = "form-status success";
                status.textContent = t("book_success") + " " + rec.id + " · " + t("book_ics");
              }
            }
            setTimeout(function () { URL.revokeObjectURL(icsUrl); }, 60000);
          }).catch(function (error) {
            if (status) {
              status.className = "form-status error";
              status.textContent = formErrorMessage(error);
            }
          }).then(function () {
            if (submitButton) submitButton.disabled = false;
          });
        });
      });
    }
    initBooking();

    /* ---------- forms ---------- */
    document.querySelectorAll("form[data-form]:not([data-booking-form])").forEach(function (form) {
      var status = form.querySelector(".form-status");
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!form.reportValidity()) return;
        var gotcha = form.querySelector('[name="_gotcha"]');
        if (gotcha && gotcha.value) return;

        var data = new FormData(form);
        var payload = {};
        var lines = [];
        data.forEach(function (value, key) {
          if (key === "_gotcha") return;
          var text = String(value);
          if (!text) return;
          payload[key] = text;
          lines.push(emailFieldLabel(key) + ": " + (key === "consent" ? t("email_consent_yes") : text));
        });
        if (!payload._subject) payload._subject = t("formSubject");
        if (!payload._template) payload._template = "table";
        if (!payload._captcha) payload._captcha = "false";
        payload.source_page = window.location.href;
        var body = lines.join("\n");
        var submitButton = form.querySelector('[type="submit"]');

        if (status) {
          status.className = "form-status";
          status.textContent = t("formSending");
        }
        if (CONFIG.endpoint) {
          if (submitButton) submitButton.disabled = true;
          sendToEmail(payload).then(function () {
            window.BW_ANALYTICS && window.BW_ANALYTICS.formSuccess(form.hasAttribute("data-lead-form") ? "lead" : "contact", payload.service || "");
            form.reset();
            if (status) {
              status.className = "form-status success";
              status.textContent = form.hasAttribute("data-lead-form") ? t("lead_success") : t("formSuccess");
            }
            var owner = form.closest(".modal");
            if (owner) {
              owner.classList.remove("open");
              document.body.style.overflow = "";
            }
          }).catch(function (error) {
            if (status) {
              status.className = "form-status error";
              status.textContent = formErrorMessage(error);
            }
          }).then(function () {
            if (submitButton) submitButton.disabled = false;
          });
        } else {
          var subject = t("formSubject");
          window.location.href = "mailto:" + CONFIG.email +
            "?subject=" + encodeURIComponent(subject) +
            "&body=" + encodeURIComponent(body);
          if (status) {
            status.className = "form-status success";
            status.textContent = t("formMailto");
          }
        }
      });
    });

    /* ---------- cookie banner ---------- */
    var cookie = document.querySelector(".cookie");
    var accepted = false;
    try { accepted = localStorage.getItem("bw-cookies") === "ok"; } catch (e) {}
    if (cookie && accepted) cookie.hidden = true;
    loadAnalyticsWithConsent();
    if (cookie) {
      var accept = cookie.querySelector("button");
      if (accept) accept.addEventListener("click", function () {
        try { localStorage.setItem("bw-cookies", "ok"); } catch (e) {}
        cookie.hidden = true;
        loadAnalyticsWithConsent();
      });
    }
  });
})();
