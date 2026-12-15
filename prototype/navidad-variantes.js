/* PROTOTIPO — descartable. 4 alternativas de detalles navideños sobre la copia
 * local de la tienda (rama navidad). Pregunta: ¿qué nieve, qué botón y qué
 * "detalle piola" (trineo / Santa / adornos) queda mejor?
 *
 *   ?v=A  Trineo que cruza      nieve suave en toda la página + Santa en trineo que pasa por arriba
 *   ?v=B  Santa en la esquina   nieve densa solo en el hero, acumulada abajo + Santa que se asoma
 *   ?v=C  Envuelto para regalo  botón con cinta y moño + copos grandes de cristal + bolas colgando
 *   ?v=D  Nieve que se acumula  copitos chicos + nieve apilada arriba de las tarjetas + gorro en el logo
 *
 * Se elige con la barra de abajo (o ← →). Queda guardado al cambiar de página.
 */
(function () {
  var KEYS = ["A", "B", "C", "D"];
  var NAMES = { A: "Trineo que cruza", B: "Santa en la esquina", C: "Envuelto para regalo", D: "Nieve que se acumula" };
  var q = new URLSearchParams(location.search).get("v");
  var v = KEYS.indexOf(q) >= 0 ? q : localStorage.getItem("xv") || "A";
  localStorage.setItem("xv", v);
  var html = document.documentElement;
  html.classList.add("xv-" + v.toLowerCase());

  function el(h) { var d = document.createElement("div"); d.innerHTML = h.trim(); return d.firstChild; }
  function ready(fn) { document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", fn) : fn(); }
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- nieve en canvas ----------------
     opts: count, min, max (radio px), speed, wind, host (elemento o null = pantalla),
     crystal (dibuja copos de 6 puntas en vez de puntitos). */
  function snow(opts) {
    if (reduced) return;
    var c = document.createElement("canvas");
    c.className = "xv-snow" + (opts.host ? " xv-snow--in" : "");
    (opts.host || document.body).appendChild(c);
    var ctx = c.getContext("2d"), W, H, dpr = Math.min(devicePixelRatio || 1, 2), flakes = [];
    function size() {
      var r = opts.host ? opts.host.getBoundingClientRect() : { width: innerWidth, height: innerHeight };
      W = r.width; H = r.height; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function flake(top) {
      var z = Math.random(); // 0 = lejos (chico, lento, borroso), 1 = cerca
      return {
        x: Math.random() * W, y: top ? -10 : Math.random() * H, z: z,
        r: opts.min + (opts.max - opts.min) * z * z,
        vy: (0.25 + z * 0.9) * opts.speed, ph: Math.random() * 6.28, sw: 0.4 + Math.random() * 0.8,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.02, a: 0.35 + z * 0.6,
      };
    }
    size(); addEventListener("resize", size);
    var count = innerWidth < 768 ? Math.round(opts.count * 0.6) : opts.count;
    for (var i = 0; i < count; i++) flakes.push(flake(false));
    function crystal(f) {
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
      ctx.strokeStyle = "rgba(255,255,255," + f.a + ")"; ctx.lineWidth = Math.max(1, f.r / 6); ctx.lineCap = "round";
      ctx.beginPath();
      for (var k = 0; k < 6; k++) {
        ctx.moveTo(0, 0); ctx.lineTo(0, -f.r);
        ctx.moveTo(0, -f.r * 0.55); ctx.lineTo(f.r * 0.28, -f.r * 0.78);
        ctx.moveTo(0, -f.r * 0.55); ctx.lineTo(-f.r * 0.28, -f.r * 0.78);
        ctx.rotate(Math.PI / 3);
      }
      ctx.stroke(); ctx.restore();
    }
    var t = 0;
    (function frame() {
      t += 0.016;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy; f.x += Math.sin(t * f.sw + f.ph) * 0.35 * (0.5 + f.z) + opts.wind; f.rot += f.vr;
        if (f.y > H + 10 || f.x < -20 || f.x > W + 20) { flakes[i] = flake(true); continue; }
        if (opts.crystal && f.r > 5) { crystal(f); continue; }
        var g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        g.addColorStop(0, "rgba(255,255,255," + f.a + ")"); g.addColorStop(0.6, "rgba(255,255,255," + f.a * 0.6 + ")"); g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.29); ctx.fill();
      }
      requestAnimationFrame(frame);
    })();
  }

  /* ---------------- dibujos ---------------- */
  var SLEIGH =
    '<svg viewBox="0 0 260 70" aria-hidden="true">' +
    // riendas
    '<path d="M70 38 C 100 30, 120 30, 150 36" stroke="#e9a23b" stroke-width="1.2" fill="none" opacity=".8"/>' +
    // dos renos
    [0, 48].map(function (dx) {
      return '<g transform="translate(' + dx + ' 0)" fill="#e9a23b">' +
        '<ellipse cx="22" cy="40" rx="15" ry="6.5"/>' +
        '<path d="M34 37 l6 -9 l4 1 l-5 10z"/><ellipse cx="44" cy="27" rx="5" ry="3.6"/>' +
        '<path d="M42 24 l-2 -8 M42 20 l-4 -2 M45 24 l2 -8 M46 19 l4 -2" stroke="#e9a23b" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
        '<path class="xv-legs" d="M12 44 l-6 10 M17 45 l-2 11 M28 45 l5 10 M32 44 l8 8" stroke="#e9a23b" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M8 38 l-5 -3" stroke="#e9a23b" stroke-width="2" stroke-linecap="round"/>' +
        (dx === 0 ? '<circle cx="48" cy="27.5" r="2.2" fill="#ff3b4e" class="xv-nose"/>' : "") +
        "</g>";
    }).join("") +
    // trineo + Santa
    '<g transform="translate(140 0)">' +
    '<path d="M8 46 h70 c8 0 12 -6 12 -12" stroke="#e9a23b" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
    '<path d="M14 44 l4 -16 h46 l8 16z" fill="#d7263d"/><path d="M18 28 h46" stroke="#e9a23b" stroke-width="2"/>' +
    '<path d="M60 28 c6 -8 18 -10 22 -4" stroke="#d7263d" stroke-width="5" fill="none" stroke-linecap="round"/>' +
    '<circle cx="34" cy="18" r="10" fill="#d7263d"/><circle cx="34" cy="14" r="5" fill="#f3c9a5"/>' +
    '<path d="M28 16 q6 9 12 0" fill="#fff"/><path d="M29 11 l5 -10 l7 6z" fill="#d7263d"/><circle cx="41" cy="7" r="2.2" fill="#fff"/>' +
    '<rect x="44" y="16" width="12" height="12" rx="1.5" fill="#1f8a4c"/><path d="M50 16 v12 M44 22 h12" stroke="#e9a23b" stroke-width="1.6"/>' +
    "</g></svg>";

  var SANTA_FACE =
    '<svg viewBox="0 0 120 120" aria-hidden="true">' +
    '<path d="M22 58 C 26 18, 88 10, 100 46 L 104 60 Z" fill="#d7263d"/>' +
    '<path d="M96 44 C 108 46, 114 58, 110 70" stroke="#d7263d" stroke-width="12" fill="none" stroke-linecap="round"/>' +
    '<circle cx="110" cy="74" r="8" fill="#fff"/>' +
    '<rect x="16" y="54" width="92" height="16" rx="8" fill="#fff"/>' +
    '<ellipse cx="60" cy="84" rx="30" ry="22" fill="#f3c9a5"/>' +
    '<circle cx="49" cy="80" r="3.4" fill="#1b1b1b" class="xv-eye"/><circle cx="71" cy="80" r="3.4" fill="#1b1b1b" class="xv-eye"/>' +
    '<circle cx="42" cy="90" r="5" fill="#f19a9a" opacity=".7"/><circle cx="78" cy="90" r="5" fill="#f19a9a" opacity=".7"/>' +
    '<path d="M26 92 C 26 130, 94 130, 94 92 C 84 100, 72 96, 60 104 C 48 96, 36 100, 26 92Z" fill="#fff"/>' +
    '<circle cx="60" cy="90" r="5" fill="#e9837a"/>' +
    "</svg>";

  var HAT =
    '<svg viewBox="0 0 40 30" aria-hidden="true"><path d="M5 22 C 8 6, 26 0, 34 12 L 30 22Z" fill="#d7263d"/>' +
    '<circle cx="35" cy="14" r="4" fill="#fff"/><rect x="2" y="20" width="31" height="8" rx="4" fill="#fff"/></svg>';

  function ornament(color, len, delay) {
    return '<span class="xv-orn" style="--len:' + len + 'px;--d:' + delay + 's"><i></i>' +
      '<svg viewBox="0 0 30 36" aria-hidden="true"><rect x="11" y="0" width="8" height="6" rx="1.5" fill="#e9a23b"/>' +
      '<circle cx="15" cy="20" r="14" fill="' + color + '"/><path d="M3 17 q12 6 24 0" stroke="#fff" stroke-opacity=".55" stroke-width="2.2" fill="none"/>' +
      '<circle cx="10" cy="14" r="3.5" fill="#fff" opacity=".45"/></svg></span>';
  }

  /* ---------------- variantes ---------------- */
  var V = {
    A: function () {
      snow({ count: 70, min: 0.8, max: 3.2, speed: 0.9, wind: 0.15 });
      var s = el('<div class="xv-sleigh">' + SLEIGH + "</div>");
      document.body.appendChild(s);
    },
    B: function () {
      var hero = document.querySelector(".ridge-hero");
      if (hero) {
        snow({ count: 130, min: 1, max: 4, speed: 1.1, wind: 0.3, host: hero });
        hero.appendChild(el('<svg class="xv-drift" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40 V22 C 30 10, 60 26, 95 16 S 160 6, 200 18 S 270 30, 310 14 S 370 8, 400 20 V40Z" fill="#f4f7fb"/><path d="M0 40 V30 C 50 22, 110 34, 170 26 S 290 20, 400 30 V40Z" fill="#dfe7f0"/></svg>'));
      } else {
        snow({ count: 40, min: 0.8, max: 2.6, speed: 0.8, wind: 0.2 });
      }
      var santa = el('<button type="button" class="xv-santa" aria-label="¡Jo jo jo!">' + SANTA_FACE +
        '<span class="xv-bubble">¡Jo jo jo! <b>5% OFF</b> por Navidad</span></button>');
      santa.addEventListener("click", function () { santa.classList.toggle("is-talk"); });
      document.body.appendChild(santa);
      setTimeout(function () { santa.classList.add("is-in"); }, 1200);
      setTimeout(function () { santa.classList.add("is-talk"); }, 2200);
      setTimeout(function () { santa.classList.remove("is-talk"); }, 7000);
    },
    C: function () {
      snow({ count: 34, min: 2, max: 9, speed: 0.55, wind: 0.1, crystal: true });
      document.body.appendChild(el('<div class="xv-orns" aria-hidden="true">' +
        ornament("#d7263d", 34, 0) + ornament("#e9a23b", 62, 0.6) + ornament("#1f8a4c", 22, 1.1) + ornament("#3a8dde", 48, 0.3) + "</div>"));
    },
    D: function () {
      snow({ count: 90, min: 0.6, max: 2.2, speed: 0.7, wind: 0.05 });
      var logo = document.querySelector(".rh__logo");
      if (logo) logo.appendChild(el('<span class="xv-hat">' + HAT + "</span>"));
      // Nieve apilada arriba de las tarjetas (se repasa: la landing y el tema dibujan tarde).
      var CAP = '<svg class="xv-cap" viewBox="0 0 300 22" preserveAspectRatio="none" aria-hidden="true"><path d="M0 22 V10 C 14 2, 30 12, 46 6 S 80 0, 98 8 S 130 14, 150 6 S 190 0, 210 8 S 250 14, 268 5 S 292 4, 300 10 V22Z" fill="#f4f7fb"/><path d="M8 22 c10 6 20 -2 30 6 M120 22 c4 8 14 4 16 10 M232 22 c6 4 12 0 14 8" stroke="#f4f7fb" stroke-width="7" stroke-linecap="round" fill="none"/></svg>';
      function caps() {
        document.querySelectorAll(".ridge-feat, .js-item-product, #rdgBuy .of, .rv-card, .ridge-closing").forEach(function (c) {
          if (c.querySelector(":scope > .xv-cap")) return;
          c.classList.add("xv-capped"); c.insertAdjacentHTML("afterbegin", CAP);
        });
      }
      var n = 0, t = setInterval(function () { caps(); if (++n > 15) clearInterval(t); }, 400);
    },
  };

  /* ---------------- barra para cambiar de alternativa ---------------- */
  function bar() {
    var i = KEYS.indexOf(v);
    var b = el('<div class="xv-bar" role="toolbar" aria-label="Alternativas (prototipo)">' +
      '<button type="button" data-d="-1" aria-label="Anterior">←</button>' +
      "<span><b>" + v + "</b> · " + NAMES[v] + " <small>(" + (i + 1) + "/4)</small></span>" +
      '<button type="button" data-d="1" aria-label="Siguiente">→</button></div>');
    function go(d) {
      var k = KEYS[(i + d + KEYS.length) % KEYS.length];
      localStorage.setItem("xv", k);
      var u = new URL(location.href); u.searchParams.set("v", k); location.replace(u);
    }
    b.addEventListener("click", function (e) { var x = e.target.closest("button"); if (x) go(Number(x.dataset.d)); });
    addEventListener("keydown", function (e) {
      if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    });
    document.body.appendChild(b);
  }

  ready(function () {
    if (!html.classList.contains("xmas")) return;
    V[v]();
    bar();
  });
})();
