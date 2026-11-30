/* PROTOTIPO — descartable. Corre encima de la copia exacta de www.ridge.com.ar
 * (prototype/site). Pregunta: ¿cómo queda la tienda real con menos texto,
 * el "muro de clientes" (reseñas con fotos) y las redes más visibles?
 *
 *   ?p=1 (por defecto) → propuesta     ?p=0 → la web como está hoy
 *
 * Reseñas y fotos DE EJEMPLO: se reemplazan por las reales antes de publicar.
 */
(function () {
  var params = new URLSearchParams(location.search);
  var on = params.get("p") !== "0";

  /* ---------------- datos de ejemplo ---------------- */
  var CDN = "https://dcdn-us.mitiendanube.com/stores/008/278/783/products/";
  var P = {
    hero: CDN + "hero-home-e3da11b1e2a36da1e417901699029611-1024-1024.webp",
    share: CDN + "ridge-share-7e480f494bf9e7e5d417948466168598-1024-1024.jpg",
    red1: CDN + "designer-8-7ffbbaee7fe9b94c5317903752892685-1024-1024.png",
    red2: CDN + "2-foto-8d8eeb11da2e960e9b17946069150523-1024-1024.png",
    red3: CDN + "3-foto-4883aa2206d57e636017946069151152-1024-1024.png",
  };
  // Las reseñas salen de reviews.json (ver ese archivo). Fotos en /clientes/.
  var FALLBACK = [P.red2, P.hero, P.red1, P.share, P.red3];
  var REVIEWS = [];
  var AVG = 0;
  function loadReviews(data) {
    REVIEWS = (data.resenas || []).map(function (r, i) {
      return {
        name: r.nombre, city: r.ciudad, car: r.vehiculo, stars: Number(r.estrellas) || 5,
        title: r.titulo, body: r.texto,
        photo: r.foto ? "/clientes/" + r.foto : FALLBACK[i % FALLBACK.length],
        fallback: FALLBACK[i % FALLBACK.length],
      };
    });
    AVG = REVIEWS.reduce(function (s, r) { return s + r.stars; }, 0) / (REVIEWS.length || 1);
  }
  var IG = { url: "https://instagram.com/ridge.arg", handle: "@ridge.arg" };
  var TT = { url: "https://www.tiktok.com/@Ridge.arg", handle: "@ridge.arg" };

  /* ---------------- helpers ---------------- */
  function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function stars(n, size) {
    var out = "";
    for (var i = 0; i < 5; i++) {
      var f = i < Math.round(n);
      out += '<svg width="' + (size || 14) + '" height="' + (size || 14) + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.7l-5.8 3 1.1-6.5-4.7-4.6 6.5-.9L12 2.8z" fill="' + (f ? "#F5A623" : "none") + '" stroke="' + (f ? "#F5A623" : "#7E8E9F") + '" stroke-width="1.2"/></svg>';
    }
    return '<span class="pt-stars" aria-label="' + n + ' de 5">' + out + "</span>";
  }
  var ICON_IG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>';
  var ICON_TT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M16.6 3c.4 2.3 1.8 3.7 4 3.9v3.2c-1.5.1-2.9-.3-4-1.1v6.3c0 3.6-2.9 5.7-5.8 5.7A5.7 5.7 0 0 1 5 15.3c0-3.6 3.3-6.1 6.8-5.5v3.3c-1.6-.4-3.4.6-3.4 2.3 0 1.4 1.1 2.4 2.4 2.4 1.5 0 2.5-1 2.5-2.9V3h3.3z"/></svg>';

  function summary() {
    return '<div class="pt-summary"><span class="pt-summary__avg">' + AVG.toFixed(1) + "</span><div>" + stars(AVG) +
      '<span class="pt-summary__count">' + REVIEWS.length + " reseñas de clientes</span></div></div>";
  }

  function wall(compact) {
    var tiles = REVIEWS.map(function (r, i) {
      return '<button type="button" class="pt-tile' + "" + '">' +
        '<img src="' + esc(r.photo) + '" alt="" loading="lazy" data-fallback="' + esc(r.fallback) + '" onerror="this.onerror=null;this.src=this.dataset.fallback">' +
        '<span class="pt-tile__shade"></span>' +
        '<span class="pt-tile__text">' + stars(r.stars, 12) +
        '<strong class="pt-tile__title">' + esc(r.title) + "</strong>" +
        '<span class="pt-tile__body">“' + esc(r.body) + "”</span>" +
        '<span class="pt-tile__who">' + esc(r.name) + " · " + esc(r.city) + " · " + esc(r.car) + "</span></span></button>";
    }).join("");
    tiles += '<a class="pt-tile pt-tile--cta" href="' + IG.url + '" target="_blank" rel="noopener">' + ICON_IG +
      "<strong>Subí tu foto con #RidgeArg</strong><span>" + IG.handle + "</span></a>";
    return '<div class="pt-wall' + (compact ? " pt-wall--compact" : "") + '">' + tiles + "</div>";
  }

  function wireTiles(root) {
    root.querySelectorAll("button.pt-tile").forEach(function (b) {
      b.addEventListener("click", function () { b.classList.toggle("is-open"); });
    });
  }

  /* ---------------- HOME ---------------- */
  function home() {
    var about = document.getElementById("ns-section-nosotros");
    var quick = document.getElementById("ns-section-quick_buy");
    if (!about || !quick) return;

    // 1) Menos texto: Quiénes somos / Valores / Historia (~250 palabras) pasan
    //    a vivir solo en /nosotros/. En el home queda una línea + link.
    about.style.display = "none";
    // Hoy "Comprá rápido" está oculto en el home (header.css): sin texto de
    // marca, lo mostramos para que el home tenga los productos a la vista.
    quick.classList.add("pt-show");

    // 2) Muro de clientes, debajo de "Comprá rápido".
    var section = el(
      '<section class="pt-section" id="resenas">' +
        '<div class="pt-head"><div><span class="rp-kicker">En la ruta con Ridge</span>' +
        '<h2 class="pt-h2">Fotos de quienes ya nos compraron</h2></div>' + summary() + "</div>" +
        wall(false) +
      "</section>"
    );
    quick.after(section);
    wireTiles(section);

    // 3) Marca en una línea + redes.
    var brand = el(
      '<section class="pt-section pt-brand">' +
        '<p class="pt-brand__line">Somos un equipo argentino de off-road. Hacemos pocos accesorios, pero que aguanten el barro de verdad.</p>' +
        '<div class="pt-brand__row"><a class="pt-link" href="/nosotros/">Conocé nuestra historia →</a>' +
        '<div class="pt-social">' +
          '<a href="' + IG.url + '" target="_blank" rel="noopener" aria-label="Instagram">' + ICON_IG + "</a>" +
          '<a href="' + TT.url + '" target="_blank" rel="noopener" aria-label="TikTok">' + ICON_TT + "</a>" +
          "<span>Seguinos en " + IG.handle + "</span></div></div>" +
      "</section>"
    );
    section.after(brand);
  }

  /* ---------------- PRODUCTO (solo la red tiene reseñas) ---------------- */
  function product() {
    if (!/\/productos\/red-para-caja\/?$/.test(location.pathname)) return;
    var name = document.querySelector(".js-product-name");
    if (name && !document.querySelector(".pt-rating")) {
      name.after(el('<a class="pt-rating" href="#resenas">' + stars(AVG) + "<span><strong>" + AVG.toFixed(1) +
        "</strong> · " + REVIEWS.length + " reseñas</span></a>"));
    }

    // Descripción más corta: 3 bullets; las 6 tarjetas de "Conocé el producto"
    // quedan dentro de un desplegable.
    var desc = document.querySelector(".js-product-description");
    if (desc && !document.querySelector(".pt-bullets")) {
      desc.style.display = "none";
      desc.after(el('<ul class="pt-bullets">' +
        "<li>Se estira al doble: sujeta desde una mochila hasta un sillón.</li>" +
        "<li>12 mosquetones de acero que no se sueltan en el ripio.</li>" +
        "<li>Se pone en segundos, sin herramientas.</li></ul>"));
    }

    var features = document.querySelector(".ridge-features");
    if (!features) return false;
    var list = features.querySelector(".ridge-features__list");
    if (list && !features.querySelector(".pt-details")) {
      var det = el('<details class="pt-details"><summary>Detalle técnico, materiales e instalación <span>+</span></summary></details>');
      list.before(det);
      det.appendChild(list);
    }

    var reviews = el(
      '<section class="pt-section pt-section--product" id="resenas">' +
        '<div class="pt-head"><div><span class="rp-kicker">Reseñas</span>' +
        '<h2 class="pt-h2">Lo que dicen los que ya la usan</h2></div>' + summary() + "</div>" +
        wall(true) +
      "</section>"
    );
    features.before(reviews);
    wireTiles(reviews);
    return true;
  }

  /* ---------------- barra de prototipo ---------------- */
  function bar() {
    var url = new URL(location.href);
    url.searchParams.set("p", on ? "0" : "1");
    var b = el('<a class="pt-bar" href="' + url.pathname + url.search + '">' +
      "<strong>" + (on ? "PROPUESTA · muro de clientes" : "HOY · como está publicada") + "</strong>" +
      "<span>tocá para ver " + (on ? "la web de hoy" : "la propuesta") + "</span></a>");
    document.body.appendChild(b);
    // Mantener ?p= al navegar entre páginas de la copia.
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href^='/']");
      if (!a || a.classList.contains("pt-bar")) return;
      var u = new URL(a.href);
      if (!on) { u.searchParams.set("p", "0"); a.href = u.pathname + u.search + u.hash; }
    }, true);
  }

  bar();
  if (!on) return;
  fetch("/reviews.json", { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(function (data) { loadReviews(data); start(); });

  function start() {
    document.documentElement.classList.add("pt-on");
    home();
    // ridge.js arma "Conocé el producto" después de cargar: esperar a que exista.
    if (product() === false) {
      var tries = 0;
      var t = setInterval(function () { if (product() !== false || ++tries > 40) clearInterval(t); }, 150);
    }
  }
})();
/* Solo para capturas automáticas: ?shot=<selector> baja hasta ese elemento. */
(function () {
  var q = new URLSearchParams(location.search);
  if (q.has("tall")) {
    var st = document.createElement("style");
    st.textContent = ".ridge-hero{min-height:880px!important;height:880px!important}";
    document.head.appendChild(st);
  }
  var s = q.get("shot");
  if (s) setTimeout(function () { var e = document.querySelector(s); if (e) e.scrollIntoView(); }, 3000);
})();
