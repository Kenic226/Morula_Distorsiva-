/* ══════════════════════════════════════════════════════════════════
   MORULA — shared.js
   Comportamiento visual heredado del manual de marca: cursor
   personalizado, blobs de fondo animados en canvas y "reveal on
   scroll". Se activa solo en páginas públicas (portafolio y
   proyecto) — el panel de administración no lo usa porque
   necesita un cursor real para trabajar con formularios.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  function initCursor() {
    var cur = document.getElementById('cur');
    var ring = document.getElementById('cur-ring');
    if (!cur || !ring) return;
    // Respeta a quien prefiere menos movimiento / usa touch: no forzamos cursor custom.
    if (window.matchMedia('(pointer: coarse)').matches) {
      cur.style.display = 'none'; ring.style.display = 'none';
      return;
    }
    var mx = 0, my = 0, rx = 0, ry = 0;
    document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; });
    (function loop() {
      cur.style.left = mx + 'px'; cur.style.top = my + 'px';
      rx += (mx - rx) * .11; ry += (my - ry) * .11;
      ring.style.left = rx + 'px'; ring.style.top = ry + 'px';
      requestAnimationFrame(loop);
    })();
  }

  function initBlobs() {
    var canvas = document.getElementById('blob-canvas');
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var ctx = canvas.getContext('2d');
    var W, H, mouse = { x: 0, y: 0 };
    function resize() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; }
    resize(); window.addEventListener('resize', resize);
    document.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; });

    var blobs = [
      { x: .82, y: .12, r: 220, t: 0, speed: .55, color: '#86fa01', alpha: .5 },
      { x: .12, y: .78, r: 180, t: 2.5, speed: .4, color: '#7B2FBE', alpha: .4 },
      { x: .6, y: .55, r: 140, t: 5, speed: .35, color: '#86fa01', alpha: .18 },
      { x: .25, y: .2, r: 100, t: 8, speed: .5, color: '#9d4fe0', alpha: .22 },
      { x: .88, y: .7, r: 120, t: 3.5, speed: .45, color: '#86fa01', alpha: .16 }
    ];

    function blobPath(cx, cy, r, t) {
      ctx.beginPath();
      var pts = 8;
      for (var i = 0; i <= pts; i++) {
        var a = (Math.PI * 2 * i) / pts;
        var wave = r * (1 + .28 * Math.sin(a * 3 + t) + .14 * Math.cos(a * 5 + t * 1.3));
        var px = cx + wave * Math.cos(a), py = cy + wave * Math.sin(a);
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      var sx = window.scrollY;
      blobs.forEach(function (b, i) {
        b.t += .012 * b.speed;
        var mx2 = mouse.x / W - .5, my2 = (mouse.y + sx) / (H * 3) - .5;
        var bx = W * (b.x + .04 * Math.sin(b.t + i) + mx2 * .03);
        var by = H * (b.y + .035 * Math.cos(b.t * 1.2 + i) + my2 * .03) - sx * .12;
        ctx.save();
        blobPath(bx, by, b.r, b.t);
        ctx.fillStyle = b.color;
        ctx.globalAlpha = b.alpha * (0.7 + 0.3 * Math.sin(b.t * .8));
        ctx.filter = 'blur(40px)';
        ctx.fill();
        ctx.restore();
      });
      requestAnimationFrame(draw);
    }
    draw();
  }

  function initReveal() {
    var els = document.querySelectorAll('.rev');
    if (!els.length) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('vis'); });
    }, { threshold: .1 });
    els.forEach(function (el) { io.observe(el); });
  }

  function initCanonical() {
    var link = document.getElementById('canonical-link');
    if (!link) return;
    // Por defecto, la URL sin parámetros. proyecto.html la sobreescribe
    // con su slug real una vez que sabe qué proyecto está mostrando.
    if (!link.getAttribute('href')) link.href = location.origin + location.pathname;
  }

  document.addEventListener('DOMContentLoaded', function () {
    initCursor();
    initBlobs();
    initReveal();
    initCanonical();
    window.MorulaReveal = initReveal; // re-exponer para contenido cargado dinámicamente
  });
})();
