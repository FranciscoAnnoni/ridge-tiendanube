/*
 * Ridge — capa de comportamiento sobre Ipanema (variante F aprobada).
 *
 * - El carrito es el panel lateral nativo (#modal-cart). Lo usamos como fuente
 *   de verdad: la cantidad de cada producto se lee de sus líneas.
 * - "Agregar" fija la cantidad, no duplica: si el producto ya está en el
 *   carrito, el botón pasa a "En el carrito · Ver" y el −/+ edita la línea.
 * - Tarjetas de listado: badge "N en carrito" y −/+ en lugar de "Agregar".
 * - Hero del home: tarjeta de oferta hidratada con el producto real.
 */
(function () {
  "use strict";

  var LOGO_SVG = '{{LOGO}}';
  var LOCK_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" stroke-width="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  // Las fotos de los listados cargan en diferido: tomamos una del srcset.
  function imageUrl(img) {
    var set = img.getAttribute("data-srcset") || img.getAttribute("srcset") || "";
    var pick = null;
    set.split(",").forEach(function (part) {
      var bits = part.trim().split(/\s+/);
      var w = parseInt(bits[1], 10) || 0;
      if (bits[0] && (!pick || (w >= 240 && (pick.w < 240 || w < pick.w)) || (pick.w < 240 && w > pick.w))) pick = { url: bits[0], w: w };
    });
    var url = pick ? pick.url : img.currentSrc || img.src;
    return url && url.indexOf("//") === 0 ? "https:" + url : url;
  }

  var isMobile = function () {
    return window.matchMedia("(max-width: 767px)").matches;
  };

  // ------------------------------------------------------------ loading
  // Mismo comportamiento que AppLoader + NavigationTransitionProvider del
  // sitio: visible al entrar (mínimo 550 ms) y al cambiar de página. Al agregar
  // al carrito NO: alcanza con el "Agregando…" del botón y el carrito que se abre.
  // El overlay (#ridge-loader) ya viene en el HTML.
  var loader = document.getElementById("ridge-loader");
  // En la carga inicial el overlay está visible desde que arrancó la navegación.
  var loaderShownAt = Date.now() - (window.performance && performance.now ? performance.now() : 0);
  function showLoader() {
    if (!loader) return;
    loader.classList.remove("rl--hidden", "rl--leaving");
    loader.classList.add("rl--show");
    loaderShownAt = Date.now();
  }
  function hideLoader(minVisible) {
    if (!loader) return;
    var wait = Math.max(0, (minVisible || 0) - (Date.now() - loaderShownAt));
    setTimeout(function () {
      loader.classList.add("rl--leaving");
      setTimeout(function () {
        loader.classList.add("rl--hidden");
        loader.classList.remove("rl--show");
      }, 300);
    }, wait);
  }

  // ------------------------------------------------------------ carrito
  function cartLine(productId) {
    return document.querySelector('#modal-cart [data-store="cart-item-' + productId + '"]');
  }

  function cartQty(productId) {
    var line = cartLine(productId);
    if (!line) return 0;
    var input = line.querySelector(".js-cart-quantity-input");
    return input ? parseInt(input.value, 10) || 0 : 0;
  }

  function setCartQty(productId, qty) {
    var line = cartLine(productId);
    if (!line || !window.LS) return;
    var itemId = line.getAttribute("data-item-id");
    if (qty <= 0) window.LS.removeItem(itemId, true);
    else window.LS.changeQuantity(itemId, qty, true);
  }

  function openCart() {
    var trigger = document.querySelector('#ajax-cart [data-target="#modal-cart"], [data-component="cart-button"] [data-target="#modal-cart"]');
    if (trigger) trigger.click();
  }

  // Se llama después de cada cambio del carrito (el tema dispara
  // `cart.updated` y re-renderiza el panel un momento después).
  var listeners = [];
  function onCartChange(fn) {
    listeners.push(fn);
  }
  function refresh() {
    listeners.forEach(function (fn) {
      try {
        fn();
      } catch (e) {
        /* seguimos con el resto */
      }
    });
  }
  document.addEventListener("cart.updated", function () {
    setTimeout(refresh, 400);
    setTimeout(refresh, 1200);
  });
  // Por si el panel se re-renderiza sin evento (cambios de cantidad).
  var modal = document.querySelector("#modal-cart");
  if (modal && "MutationObserver" in window) {
    var pending = null;
    new MutationObserver(function () {
      clearTimeout(pending);
      pending = setTimeout(refresh, 150);
    }).observe(modal, { childList: true, subtree: true, attributes: true, attributeFilter: ["value"] });
  }

  function stepperHtml(qty) {
    return (
      '<div class="ridge-stepper">' +
      '<button type="button" class="ridge-stepper__btn" data-ridge-step="-1" aria-label="Restar uno">−</button>' +
      '<span class="ridge-stepper__val">' + qty + "</span>" +
      '<button type="button" class="ridge-stepper__btn" data-ridge-step="1" aria-label="Sumar uno">+</button>' +
      "</div>"
    );
  }

  // ------------------------------------------------------------ logo
  function paintLogo() {
    document.querySelectorAll(".header-logo a, [data-store='head-logo'] a, .js-logo-text, .logo-text-container a").forEach(function (a) {
      if (a.querySelector(".ridge-logo") || a.querySelector("img")) return;
      a.innerHTML = LOGO_SVG;
    });
    var footer = document.querySelector(".section-footer .footer-content");
    if (footer && !footer.querySelector(".ridge-footer-logo")) {
      var logo = document.createElement("div");
      logo.className = "ridge-footer-logo";
      logo.innerHTML = LOGO_SVG;
      footer.insertBefore(logo, footer.firstChild);
    }
  }

  // ------------------------------------------------------------ tarjetas
  function decorateItems() {
    document.querySelectorAll(".js-item-product[data-product-id]").forEach(function (item) {
      var id = item.getAttribute("data-product-id");
      var qty = cartQty(id);
      var submit = item.querySelector(".js-item-submit-container.product-item-quick-shop-container, .product-item-quick-shop-container");

      // Etiqueta del botón nativo: "Agregar" en vez de "Comprar" (en la lista
      // chica del home mobile, solo "+").
      var compact = isMobile() && document.body.classList.contains("template-home");
      var label = compact ? "+" : isMobile() ? "+ Agregar" : "Agregar";
      item.querySelectorAll('input.js-addtocart[type="submit"]').forEach(function (btn) {
        if (btn.value === "Comprar") btn.value = label;
      });
      item.querySelectorAll(".js-addtocart-text .btn").forEach(function (el) {
        if (el.textContent.trim() === "Comprar") el.textContent = label;
      });

      var badge = item.querySelector(".ridge-badge");
      var step = item.querySelector(".ridge-item-cart");
      var isCatalog = document.body.classList.contains("template-category");
      if (qty > 0) {
        item.classList.add("ridge-in-cart");
        if (!badge) {
          badge = document.createElement("span");
          badge.className = "ridge-badge";
          var img = item.querySelector(".product-item-image-container");
          if (img) img.appendChild(badge);
        }
        badge.textContent = qty + " en carrito";
        if (!step && submit && !isCatalog) {
          step = document.createElement("div");
          step.className = "ridge-item-cart";
          submit.parentNode.insertBefore(step, submit.nextSibling);
        }
        if (step) step.innerHTML = '<span class="ridge-item-cart__label">✓ En el carrito</span>' + stepperHtml(qty);
      } else {
        item.classList.remove("ridge-in-cart");
        if (badge) badge.remove();
        if (step) step.remove();
      }

      // Sin precio cargado o sin stock = bloqueada: se ve (en blanco y negro)
      // pero no se entra. La etiqueta "Sin stock" de Tiendanube viene con
      // display:none inline cuando sí hay stock.
      var noPrice = !item.querySelector(".js-price-display");
      var noStock = Array.prototype.some.call(item.querySelectorAll(".product-item-no-stock"), function (l) {
        return l.style.display !== "none";
      });
      var locked = noPrice || noStock;
      item.classList.toggle("ridge-noprice", noPrice);
      item.classList.toggle("ridge-locked", locked);
      if (locked) {
        item.setAttribute("aria-disabled", "true");
        item.querySelectorAll("a, input, button").forEach(function (el) {
          el.setAttribute("tabindex", "-1");
        });
        var imgWrap = item.querySelector(".product-item-image-container");
        if (imgWrap && !imgWrap.querySelector(".ridge-lock")) {
          var lock = document.createElement("span");
          lock.className = "ridge-lock";
          lock.innerHTML = LOCK_SVG;
          imgWrap.appendChild(lock);
        }
        var infoBox = item.querySelector(".product-item-information");
        if (infoBox && !infoBox.querySelector(".ridge-lock-note")) {
          var note = document.createElement("span");
          note.className = "ridge-lock-note";
          note.innerHTML = LOCK_SVG + (noStock ? "Out of stock" : "No disponible por ahora");
          infoBox.appendChild(note);
        }
      }

      // Toda la card lleva al producto (salvo el botón / el −/+), si no está bloqueada.
      if (!item.classList.contains("ridge-clickable")) {
        item.classList.add("ridge-clickable");
        item.addEventListener("click", function (e) {
          if (item.classList.contains("ridge-locked")) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          if (e.target.closest("form, button, input, .ridge-item-cart, .ridge-actions, a")) return;
          var a = item.querySelector("a[href*='/productos/']");
          if (a) window.location.href = a.href;
        }, true);
      }

      // Oferta: etiqueta "-13%" sobre la foto y "-13%" en vez de "13% OFF".
      var pct = item.querySelector(".js-offer-percentage");
      var off = pct && pct.textContent.trim();
      var discountEl = item.querySelector(".product-item-discount");
      if (off && discountEl && getComputedStyle(discountEl).display !== "none") {
        discountEl.textContent = "-" + off + "%";
        var imgBox = item.querySelector(".product-item-image-container");
        if (imgBox && !imgBox.querySelector(".ridge-off")) {
          var tag = document.createElement("span");
          tag.className = "ridge-off";
          tag.textContent = "-" + off + "%";
          imgBox.appendChild(tag);
        }
      }

      // Listado: [−/+ si está en el carrito] + botón "Ver".
      if (isCatalog && !locked) {
        var info = item.querySelector(".product-item-information");
        var link = item.querySelector("a.product-item-link, a[href*='/productos/']");
        var actions = item.querySelector(".ridge-actions");
        if (info && link && !actions) {
          actions = document.createElement("div");
          actions.className = "ridge-actions";
          info.appendChild(actions);
        }
        if (!item.querySelector(".ridge-chev")) {
          var chev = document.createElement("span");
          chev.className = "ridge-chev";
          chev.setAttribute("aria-hidden", "true");
          chev.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
          item.appendChild(chev);
        }
        if (actions && actions.getAttribute("data-qty") !== String(qty)) {
          actions.setAttribute("data-qty", String(qty));
          actions.innerHTML = (qty > 0 ? stepperHtml(qty) : "") + '<a class="ridge-ver" href="' + link.href + '">Ver</a>';
        }
      }
    });
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-ridge-step]");
    if (!btn) return;
    var holder = btn.closest("[data-product-id]");
    if (!holder) return;
    e.preventDefault();
    var id = holder.getAttribute("data-product-id");
    setCartQty(id, cartQty(id) + parseInt(btn.getAttribute("data-ridge-step"), 10));
  });

  // ------------------------------------------------------------ detalle
  function productPage() {
    var form = document.querySelector("#product_form.js-product-form");
    if (!form) return;
    var idInput = form.querySelector('input[name="add_to_cart"]');
    if (!idInput) return;
    var id = idInput.value;
    form.setAttribute("data-product-id", id);
    var qtyInput = form.querySelector(".js-quantity-input");
    var buy = form.querySelector(".buy-button-container");
    if (!buy) return;

    // Sin stock (.nostock) o sin precio (.contact = "Consultar precio", que
    // lleva a Contacto): igual que en las cards, "Out of stock" o "No disponible
    // por ahora".
    var native = buy.querySelector('input.js-addtocart[type="submit"]');
    if (native && (native.classList.contains("nostock") || native.classList.contains("contact"))) {
      document.body.classList.add("ridge-product-unavailable");
      native.value = native.classList.contains("nostock") ? "Out of stock" : "No disponible por ahora";
      native.disabled = true;
      native.setAttribute("aria-disabled", "true");
      form.addEventListener("submit", function (e) {
        e.preventDefault();
      }, true);
      return;
    }

    var inCartBtn = document.createElement("button");
    inCartBtn.type = "button";
    inCartBtn.className = "ridge-incart-btn";
    inCartBtn.innerHTML = '<span class="ridge-check">✓</span> En el carrito · Ver';
    inCartBtn.addEventListener("click", openCart);
    buy.parentNode.insertBefore(inCartBtn, buy.nextSibling);

    var label = isMobile() ? "Agregar" : "Agregar al carrito";
    var submit = buy.querySelector('input[type="submit"]');
    if (submit) submit.value = label;
    buy.querySelectorAll(".js-addtocart-text").forEach(function (el) {
      el.textContent = label;
    });

    var justAdded = false;
    // El tema agrega por AJAX desde el click del botón (no siempre hay submit).
    function markAdded() {
      justAdded = true;
    }
    form.addEventListener("submit", markAdded, true);
    form.addEventListener("click", function (e) {
      if (e.target.closest('input.js-addtocart[type="submit"], .js-addtocart')) markAdded();
    }, true);

    function sync() {
      var qty = cartQty(id);
      form.classList.toggle("ridge-in-cart", qty > 0);
      if (qty > 0 && qtyInput) qtyInput.value = qty;
      if (qty > 0 && justAdded) {
        justAdded = false;
        openCart();
      }
    }
    onCartChange(sync);
    sync();

    // Con el producto en el carrito, el −/+ edita la línea del carrito.
    form.addEventListener(
      "click",
      function (e) {
        var up = e.target.closest(".js-quantity-up");
        var down = e.target.closest(".js-quantity-down");
        if (!up && !down) return;
        var qty = cartQty(id);
        if (qty <= 0) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        var next = Math.max(1, qty + (up ? 1 : -1));
        if (qtyInput) qtyInput.value = next;
        setCartQty(id, next);
      },
      true
    );
  }

  // ------------------------------------------------------------ detalle: "Conocé el producto"
  // La descripción del producto trae un párrafo de intro y después bloques
  // <h3>Título</h3><p>texto</p>. Cada bloque se convierte en una card con ícono,
  // como la sección de características del sitio original.
  var FEATURE_ICONS = {
    stretch: '<path d="M4 12h16M4 12l3-3M4 12l3 3M20 12l-3-3M20 12l-3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M8 12c1-3 2-3 3 0s2 3 3 0 2-3 3 0" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/>',
    strength: '<path d="M10 14a5 5 0 007.07 0l1.5-1.5a5 5 0 00-7.07-7.07l-1 1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/><path d="M14 10a5 5 0 00-7.07 0l-1.5 1.5a5 5 0 007.07 7.07l1-1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/>',
    material: '<rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M3 9l6 6M3 15l3 3M9 3l6 6M15 3l6 6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" fill="none"/>',
    versatility: '<path d="M3 17l5-7 3.5 4.5L15 10l6 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="17" cy="7" r="2" stroke="currentColor" stroke-width="1.5" fill="none"/>',
    install: '<circle cx="12" cy="13" r="8" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M12 13l3-3M12 9V7M9 3h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/>',
    durability: '<path d="M7 16a4 4 0 010-8 5 5 0 019.6-1.5A4 4 0 0118 16H7z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" fill="none"/><path d="M8 19l-1 2M12 19l-1 2M16 19l-1 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/>',
  };
  function featureIcon(title) {
    var t = title.toLowerCase();
    var key =
      /elastic|estir/.test(t) ? "stretch" :
      /fuerza|resist|carga/.test(t) ? "strength" :
      /material|tela|acero/.test(t) ? "material" :
      /versat|uso/.test(t) ? "versatility" :
      /instal|coloc/.test(t) ? "install" :
      /durab|clima/.test(t) ? "durability" : "material";
    return '<span class="ridge-feature__icon"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">' + FEATURE_ICONS[key] + "</svg></span>";
  }

  function productDetail() {
    var info = document.querySelector(".js-product-info");
    if (!info || info.querySelector(".ridge-kicker-cat")) return;

    info.classList.add("ridge-kicker-cat");

    // "13% OFF" -> "-13%", como en el sitio.
    var offer = info.querySelector(".js-offer-label");
    if (offer) {
      var m = offer.textContent.match(/(\d+)\s*%/);
      if (m) offer.textContent = "-" + m[1] + "%";
    }

    var content = info.querySelector(".js-product-description");
    var descBlock = info.querySelector(".product-info-description");
    if (!content || !descBlock) return;
    var features = [];
    var current = null;
    Array.prototype.slice.call(content.children).forEach(function (el) {
      if (/^H[2-4]$/.test(el.tagName)) {
        current = { title: el.textContent.trim(), body: [] };
        features.push(current);
        el.remove();
      } else if (current) {
        current.body.push(el.outerHTML);
        el.remove();
      }
    });
    if (!features.length) return;

    var section = document.createElement("section");
    section.className = "ridge-features";
    section.innerHTML =
      '<h2 class="ridge-kicker">Conocé el producto</h2><div class="ridge-features__list">' +
      features
        .map(function (f) {
          return (
            '<article class="ridge-feature"><div class="ridge-feature__head">' + featureIcon(f.title) +
            '<h3 class="ridge-feature__title"></h3></div><div class="ridge-feature__body">' + f.body.join("") + "</div></article>"
          );
        })
        .join("") +
      "</div>" +
      '<div class="ridge-closing"><p class="ridge-closing__title">¿Listo para tu próximo viaje?</p>' +
      '<p class="ridge-closing__text">Sumalo a tu equipamiento y salí a la ruta.</p>' +
      '<button type="button" class="ridge-cta ridge-closing__btn">Agregar <span class="ridge-cta__arrow" aria-hidden="true">→</span></button></div>';
    // Los títulos van como texto (no HTML) por las dudas.
    var titles = section.querySelectorAll(".ridge-feature__title");
    features.forEach(function (f, i) {
      titles[i].textContent = f.title;
    });
    var product = document.querySelector("#single-product");
    (product || descBlock).parentNode.insertBefore(section, (product || descBlock).nextSibling);

    // El botón de cierre hace lo mismo que el "Agregar" del detalle.
    section.querySelector(".ridge-closing__btn").addEventListener("click", function () {
      var form = document.querySelector("#product_form");
      if (form && form.classList.contains("ridge-in-cart")) return openCart();
      var submit = form && form.querySelector('input.js-addtocart[type="submit"]');
      if (submit) submit.click();
    });
  }

  // ------------------------------------------------------------ garantía
  // Sello "Garantía de 30 días" debajo del botón de compra y de la línea de
  // envíos / compra protegida / devoluciones. La imagen la pasa build.mjs.
  function productGuarantee() {
    var src = (window.RIDGE || {}).guaranteeImg;
    var row = document.querySelector(".template-product .product-purchase-info");
    if (!src || !row || document.querySelector(".ridge-guarantee")) return;
    var box = document.createElement("div");
    box.className = "ridge-guarantee";
    box.innerHTML =
      '<img src="' + src + '" alt="Garantía de 30 días de devolución" width="360" height="360" loading="lazy" decoding="async">';
    row.parentNode.insertBefore(box, row.nextSibling);
  }

  // ------------------------------------------------------------ reseñas
  // Estrellas bajo el título, 3 bullets en lugar del párrafo de descripción,
  // "Conocé el producto" en un desplegable y el muro de reseñas antes. Los
  // datos vienen de reviews.json: bullets en window.RIDGE, el HTML de las
  // reseñas en <template id="rv-product"> (bloque CSS del detalle).
  function productReviews() {
    var R = window.RIDGE || {};
    var name = document.querySelector(".js-product-name[data-store^='product-name-']");
    if (!name || document.querySelector(".rv-rating")) return;
    var id = Number(name.getAttribute("data-store").replace("product-name-", ""));
    var bullets = R.bullets && R.bullets[id];
    if (bullets && bullets.length) {
      var desc = document.querySelector(".js-product-description");
      if (desc) {
        var ul = document.createElement("ul");
        ul.className = "rv-bullets";
        bullets.forEach(function (b) {
          var li = document.createElement("li");
          li.textContent = b;
          ul.appendChild(li);
        });
        desc.parentNode.insertBefore(ul, desc);
        document.body.classList.add("rv-has-bullets");
      }
      var list = document.querySelector(".ridge-features .ridge-features__list");
      if (list) {
        var det = document.createElement("details");
        det.className = "rv-details";
        det.innerHTML = "<summary>Detalle técnico, materiales e instalación <span>+</span></summary>";
        list.parentNode.insertBefore(det, list);
        det.appendChild(list);
      }
    }
    var tpl = document.getElementById("rv-product");
    if (!tpl || (R.reviewProductIds || []).indexOf(id) < 0) return;
    var parts = tpl.content;
    name.parentNode.insertBefore(parts.querySelector(".rv-rating").cloneNode(true), name.nextSibling);
    var wall = parts.querySelector(".rv-section").cloneNode(true);
    var features = document.querySelector(".ridge-features");
    var single = document.querySelector("#single-product");
    if (features) features.parentNode.insertBefore(wall, features);
    else if (single) single.parentNode.insertBefore(wall, single.nextSibling);
  }

  // Carrusel de reseñas en el celular: el punto activo sigue a la tarjeta visible.
  document.addEventListener(
    "scroll",
    function (e) {
      var list = e.target;
      if (!list.classList || !list.classList.contains("rv-list")) return;
      var card = list.querySelector(".rv-card");
      var dots = list.parentNode.querySelectorAll(".rv-dots span");
      if (!card || !dots.length) return;
      var i = Math.round(list.scrollLeft / (card.offsetWidth + 12));
      dots.forEach(function (d, j) {
        d.classList.toggle("is-on", j === Math.min(i, dots.length - 1));
      });
    },
    true
  );

  // Fotos de clientes: sin menú contextual ("guardar imagen") sobre las reseñas.
  document.addEventListener("contextmenu", function (e) {
    if (e.target.closest && e.target.closest(".rv-card")) e.preventDefault();
  });

  // ------------------------------------------------------------ menú
  // Con pocos productos no hay subcategorías: en el menú del celular
  // "Productos" abre directo el listado en vez del subpanel de categorías.
  function flatMenu() {
    document.querySelectorAll("#nav-hamburger .item-with-subitems").forEach(function (item) {
      var btn = item.querySelector(":scope > button.nav-list-link");
      if (!btn) return;
      var link = document.createElement("a");
      link.className = "nav-list-link";
      link.href = "/productos/";
      link.textContent = btn.childNodes[0] ? btn.childNodes[0].textContent.trim() : "Productos";
      item.innerHTML = "";
      item.appendChild(link);
      item.classList.remove("item-with-subitems");
    });
  }

  // ------------------------------------------------------------ header propio
  function ridgeHeader() {
    var root = document.documentElement;
    var burger = document.querySelector(".rh__burger");
    var overlay = document.querySelector(".rh-overlay");
    var panel = document.querySelector(".rh-panel");
    var cartBtn = document.querySelector(".rh__cart");
    if (!burger || !panel) return;

    function setOpen(open) {
      root.classList.toggle("rh-open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    }
    burger.addEventListener("click", function () {
      setOpen(!root.classList.contains("rh-open"));
    });
    if (overlay) overlay.addEventListener("click", function () { setOpen(false); });
    panel.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setOpen(false);
    });
    if (cartBtn) {
      cartBtn.addEventListener("click", function () {
        setOpen(false);
        openCart();
      });
    }
  }

  // Contador del carrito: lo toma del widget nativo (oculto) de Tiendanube.
  function syncBadge() {
    var native = document.querySelector(".js-cart-widget-amount");
    var badge = document.querySelector(".rh__badge");
    if (!badge) return;
    var n = native ? parseInt(native.textContent, 10) || 0 : 0;
    badge.textContent = n;
    badge.hidden = n <= 0;
    var title = document.querySelector("#modal-cart .modal-title");
    if (title) title.innerHTML = "Tu carrito" + (n > 0 ? ' <span class="ridge-cart-count">(' + n + ")</span>" : "");
  }

  // ------------------------------------------------------------ envío gratis
  // Barra del prototipo: "Te faltan $X para el envío gratis" (+ zona si hay). El
  // monto sale de la promoción de envío gratis de Tiendanube (data-pricemin, en
  // centavos); si no hay promoción activa, de RIDGE.freeShippingFrom (build.mjs).
  function parseMoney(text) {
    var clean = String(text || "").replace(/[^\d,]/g, "").replace(",", ".");
    return parseFloat(clean) || 0;
  }
  function money(n) {
    return "$ " + Math.round(n).toLocaleString("es-AR");
  }
  function freeShippingBar() {
    var modal = document.querySelector("#modal-cart");
    if (!modal) return;
    var anchor = modal.querySelector(".cart-subtotals-container");
    if (!anchor) return;
    var bar = modal.querySelector(".ridge-progress");
    var nativeMin = parseInt((document.querySelector(".js-ship-free-min") || { getAttribute: function () {} }).getAttribute("data-pricemin"), 10) / 100 || 0;
    var threshold = nativeMin || (window.RIDGE && window.RIDGE.freeShippingFrom) || 0;
    var zone = window.RIDGE && window.RIDGE.freeShippingZone ? " en " + window.RIDGE.freeShippingZone : "";
    var subtotal = parseMoney((modal.querySelector(".js-ajax-cart-total") || {}).textContent);
    var hasItems = modal.querySelectorAll(".js-cart-item").length > 0;
    if (!threshold || !hasItems) {
      if (bar) bar.remove();
      return;
    }
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "ridge-progress";
      anchor.parentNode.insertBefore(bar, anchor);
    }
    var missing = threshold - subtotal;
    var pct = Math.max(0, Math.min(100, (subtotal / threshold) * 100));
    bar.innerHTML =
      '<p class="ridge-progress__text">' +
      (missing > 0
        ? "Te faltan <strong>" + money(missing) + '</strong> para el <strong class="ridge-accent">envío gratis' + zone + "</strong>"
        : '<strong class="ridge-accent">¡Tenés envío gratis' + zone + "!</strong>") +
      '</p><div class="ridge-progress__track"><div class="ridge-progress__fill" style="width:' + pct + '%"></div></div>';
    // La barra nativa (si Tiendanube la muestra) queda oculta para no duplicar.
    modal.querySelectorAll(".js-ship-free-rest").forEach(function (el) {
      el.style.display = "none";
    });
  }

  // ------------------------------------------------------------ hero
  function hero() {
    // Alto del hero fijo en píxeles: en el teléfono la barra del navegador
    // aparece/desaparece al scrollear y cambia el alto de la pantalla; si el
    // hero lo siguiera, la foto (cover) se re-escalaría y se vería un zoom.
    // Solo se recalcula si cambia el ancho (girar el teléfono).
    var heroEl = document.querySelector(".ridge-hero");
    if (heroEl) {
      var lastW = 0;
      var lockHeight = function () {
        if (window.innerWidth === lastW) return;
        lastW = window.innerWidth;
        heroEl.style.setProperty("--ridge-hero-h", window.innerHeight + "px");
      };
      lockHeight();
      window.addEventListener("resize", lockHeight);
    }

    var card = document.querySelector(".ridge-feat");
    if (!card) return;
    var id = card.getAttribute("data-product-id");
    var item = document.querySelector('.js-item-product[data-product-id="' + id + '"]');
    if (!item) {
      card.style.display = "none";
      return;
    }
    var link = item.querySelector("a[href*='/productos/']");
    var img = item.querySelector("img.product-item-image, img");
    var name = item.querySelector(".js-item-name");
    var price = item.querySelector(".js-price-display");
    var compare = item.querySelector(".js-compare-price-display");
    // Las estrellas (.ridge-feat__rating) llevan a las reseñas, no al producto.
    card.querySelectorAll("a:not(.ridge-feat__rating)").forEach(function (a) {
      if (link) a.href = link.href;
    });
    var cardImg = card.querySelector("img");
    if (img) cardImg.src = imageUrl(img);
    if (name) card.querySelector(".ridge-feat__name").textContent = name.textContent.trim();
    if (price) card.querySelector(".ridge-feat__price strong").textContent = price.textContent.trim();
    var cmp = card.querySelector(".ridge-feat__price s");
    if (compare && compare.textContent.trim() && getComputedStyle(compare).display !== "none") cmp.textContent = compare.textContent.trim();
    else cmp.remove();
    card.classList.remove("ridge-feat--pending");

    var btn = card.querySelector(".ridge-feat__btn");
    var waiting = false;
    function sync() {
      var qty = cartQty(id);
      btn.querySelector(".ridge-feat__label").textContent = qty > 0 ? "✓ " + qty + " · Ver carrito" : "Agregar";
      if (qty > 0 && waiting) {
        waiting = false;
        openCart();
      }
    }
    btn.addEventListener("click", function () {
      if (cartQty(id) > 0) return openCart();
      var add = item.querySelector('input.js-addtocart[type="submit"]');
      if (!add) {
        if (link) window.location.href = link.href;
        return;
      }
      waiting = true;
      btn.querySelector(".ridge-feat__label").textContent = "Agregando…";
      add.click();
    });
    onCartChange(sync);
    sync();
  }

  // ------------------------------------------------------------ precios
  // Tiendanube muestra "$34.990,00"; en Ridge va "$ 34.990" (sin centavos en cero).
  var PRICE_SELECTORS =
    ".js-price-display, .js-compare-price-display, .product-item-price, .js-ajax-cart-total, .js-cart-subtotal, .js-cart-item-subtotal, .ridge-feat__price strong, .ridge-feat__price s, .js-payment-discount-price-product, .js-installment-price, .js-cart-total, .js-cart-item-subtotal-compare-price, .js-payment-discount-price-cart, .js-ship-free-min-price";
  function formatPrices() {
    document.querySelectorAll(PRICE_SELECTORS).forEach(function (el) {
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      var node;
      while ((node = walker.nextNode())) {
        var next = node.nodeValue.replace(/\$\s?([\d.]+),00\b/g, "$$ $1");
        if (next !== node.nodeValue) node.nodeValue = next;
      }
    });
  }

  // ------------------------------------------------------------ textos
  function copy() {
    // Título y bajada del listado: los pone el CSS (sin salto al cargar).
  }

  // La banda de "Envíos a todo el país…" se esconde apenas se scrollea.
  function scrollBand() {
    var root = document.documentElement;
    var update = function () {
      root.classList.toggle("ridge-scrolled", window.scrollY > 10);
      barHeight();
      clearTimeout(t); t = setTimeout(barHeight, 400); // la barra de la Red para caja entra con transición
    };
    // Celu: cuánto tapa la barra fija de "Agregar" (#rdgSticky o la nativa), para que
    // el WhatsApp flotante se ubique por encima (ver --ridge-bar-h en ridge.css).
    var t, last = -1;
    var barHeight = function () {
      var h = 0;
      if (window.innerWidth <= 767) {
        ["#rdgSticky.on", ".template-product .product-actions"].forEach(function (sel) {
          var b = document.querySelector(sel);
          if (!b || getComputedStyle(b).position !== "fixed") return;
          var r = b.getBoundingClientRect();
          if (r.height && r.top < window.innerHeight) h = Math.max(h, window.innerHeight - r.top);
        });
      }
      h = Math.round(h);
      if (h !== last) { last = h; root.style.setProperty("--ridge-bar-h", h + "px"); }
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  // ------------------------------------------------------------ después del loading
  // Si se llega con un #ancla, se vuelve a posicionar cuando el loading ya se fue.
  function afterBoot() {
    if (!location.hash) return;
    var target = document.getElementById(location.hash.slice(1));
    // Instantáneo y todavía debajo del loading: al desvanecerse ya se ve Nosotros.
    if (target) target.scrollIntoView({ behavior: "instant", block: "start" });
  }

  // ------------------------------------------------------------ páginas
  var MARK_SVG = '{{MARK}}';
  function contentPages() {
    document.querySelectorAll(".rp-mark").forEach(function (el) {
      if (!el.firstChild) el.innerHTML = MARK_SVG;
    });
    // FaqAccordion: se abre una pregunta por vez.
    var items = document.querySelectorAll(".rp-faq__item");
    items.forEach(function (item) {
      var q = item.querySelector(".rp-faq__q");
      if (!q || q.getAttribute("role")) return;
      q.setAttribute("role", "button");
      q.setAttribute("tabindex", "0");
      q.setAttribute("aria-expanded", "false");
      function toggle() {
        var open = !item.classList.contains("is-open");
        items.forEach(function (other) {
          other.classList.remove("is-open");
          var oq = other.querySelector(".rp-faq__q");
          if (oq) oq.setAttribute("aria-expanded", "false");
        });
        item.classList.toggle("is-open", open);
        q.setAttribute("aria-expanded", open ? "true" : "false");
      }
      q.addEventListener("click", toggle);
      q.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle();
        }
      });
    });
  }

  // Loading al navegar entre páginas del sitio (los botones del carrito no lo muestran).
  function loaderTriggers() {
    document.addEventListener(
      "click",
      function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var add = e.target.closest('input.js-addtocart[type="submit"], .ridge-feat__btn, .js-cart-quantity-btn, .js-cart-item-remove');
        if (add) return;
        var a = e.target.closest("a[href]");
        if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
        // Fotos de la galería: abren el zoom (fancybox), no cambian de página.
        if (a.hasAttribute("data-fancybox") || /\.(webp|jpe?g|png|gif|avif)(\?|$)/i.test(a.getAttribute("href"))) return;
        var url;
        try {
          url = new URL(a.href, location.href);
        } catch (err) {
          return;
        }
        if (url.origin !== location.origin) return;
        if (url.pathname === location.pathname && url.search === location.search) return;
        if (a.getAttribute("href").charAt(0) === "#" || /^(mailto|tel|javascript):/.test(a.getAttribute("href"))) return;
        showLoader();
      },
      true
    );
    // Volver con el botón "atrás" no recarga la página: sacamos el overlay.
    window.addEventListener("pageshow", function (e) {
      if (e.persisted) hideLoader(0);
    });
  }

  function init() {
    document.documentElement.classList.add("ridge");
    loaderTriggers();
    contentPages();
    paintLogo();
    ridgeHeader();
    syncBadge();
    freeShippingBar();
    copy();
    scrollBand();
    productPage();
    productDetail();
    productReviews();
    productGuarantee();
    hero();
    onCartChange(decorateItems);
    onCartChange(formatPrices);
    onCartChange(syncBadge);
    onCartChange(freeShippingBar);
    decorateItems();
    formatPrices();
    // Listados con scroll infinito agregan tarjetas después.
    var grid = document.querySelector(".js-product-table, .js-infinite-grid, [data-store='category-grid']");
    if (grid && "MutationObserver" in window) {
      new MutationObserver(function () {
        decorateItems();
      }).observe(grid, { childList: true });
    }
    // Se va cuando está todo listo: JS aplicado + fuentes cargadas (así el
    // cambio de fuente no se ve como un salto) y al menos 550 ms, como en el sitio.
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 2500); })]).then(function () {
      var root = document.documentElement;
      // 550 ms desde que empezó la navegación y, como mínimo, 250 ms más en esta
      // página (para que la montaña se vea antes de desvanecerse).
      var wait = Math.max(250, 550 - (Date.now() - loaderShownAt));
      setTimeout(function () {
        afterBoot();
        root.classList.add("ridge-ready");
        loaderShownAt = 0;
        hideLoader(0);
        setTimeout(function () {
          root.classList.add("ridge-done");
        }, 300);
      }, wait);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
