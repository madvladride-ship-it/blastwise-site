/* BlastWise — animated blast-cloud background */
(function () {
  "use strict";

  var canvas = document.getElementById("blast-cloud");
  if (!canvas) return;

  var ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  var dpr = 1, w = 0, h = 0, raf = null, last = 0;
  var particles = [];

  function sprite(color) {
    var c = document.createElement("canvas");
    c.width = c.height = 128;
    var x = c.getContext("2d");
    var g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, color.replace("ALPHA", "0.95"));
    g.addColorStop(0.42, color.replace("ALPHA", "0.42"));
    g.addColorStop(1, color.replace("ALPHA", "0"));
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return c;
  }

  var sprites = {
    dust: sprite("rgba(184,199,211,ALPHA)"),
    steel: sprite("rgba(56,172,204,ALPHA)"),
    warm: sprite("rgba(255,199,44,ALPHA)")
  };

  function rand(a, b) { return a + Math.random() * (b - a); }

  function makeParticle(i) {
    var warm = i % 11 === 0;
    var steel = i % 5 === 0;
    return {
      x: rand(0.42, 0.92) * w,
      y: rand(0.58, 1.12) * h,
      r: rand(90, 300) * Math.min(1.25, Math.max(0.7, w / 1200)),
      vx: rand(-0.10, 0.16),
      vy: rand(-0.34, -0.10),
      phase: rand(0, Math.PI * 2),
      spin: rand(-0.00025, 0.00025),
      alpha: rand(0.08, 0.24),
      kind: warm ? "warm" : steel ? "steel" : "dust"
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = Math.max(window.innerHeight, document.documentElement.scrollHeight < window.innerHeight ? window.innerHeight : window.innerHeight);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = Math.max(18, Math.min(34, Math.round(w / 48)));
    particles = Array.from({ length: count }, function (_, i) { return makeParticle(i); });
    draw(0);
  }

  function draw(dt) {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";

    particles.forEach(function (p) {
      if (dt) {
        p.phase += dt * 0.001;
        p.x += p.vx * dt + Math.sin(p.phase) * 0.035 * dt;
        p.y += p.vy * dt;
        p.r += dt * 0.012;
        if (p.y + p.r < -60 || p.x < -p.r - 80 || p.x > w + p.r + 80) {
          Object.assign(p, makeParticle(particles.indexOf(p)));
          p.y = h + rand(20, 180);
        }
      }
      var breathe = 0.86 + Math.sin(p.phase) * 0.14;
      ctx.save();
      ctx.globalAlpha = p.alpha * breathe;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.phase * 0.2);
      var img = sprites[p.kind];
      ctx.drawImage(img, -p.r, -p.r, p.r * 2, p.r * 2);
      ctx.restore();
    });

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    var dt = Math.min(34, now - last || 16);
    last = now;
    draw(dt);
    raf = requestAnimationFrame(loop);
  }

  resize();
  raf = requestAnimationFrame(loop);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
    } else if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  });

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 180);
  });

  var video = document.getElementById("blast-video-bg");
  if (video) {
    function startVideo() {
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");
      var play;
      try { play = video.play(); } catch (e) { return; }
      if (play && play.catch) play.catch(function () {});
    }
    startVideo();
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        video.pause();
      } else {
        startVideo();
      }
    });
    document.addEventListener("touchstart", startVideo, { passive: true, once: true });
    document.addEventListener("pointerdown", startVideo, { passive: true, once: true });
  }
})();
