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

  var LOGO_SVG =
    '<svg viewBox="0 0 1123.67 226.06" role="img" aria-label="Ridge" fill="currentColor" class="ridge-logo"><path d="M793.58,173.73c-12.13,5.18-24.09,6.22-37.02,6.13l-67.24-.48.28-79.21-.32-60.73,80.57-.15c16.88-.03,32.28,7.16,44.67,18.21,15.11,15.09,21.71,35.56,20.35,57.1-1.68,26.55-16.96,49.06-41.29,59.14ZM796.66,116.01c3.91-24.4-12.51-45.78-36.35-47.71-11.08-.9-21.92-.06-33.28-.29l.05,81.61,32.1-.14c18.93-.08,34.34-13.82,37.49-33.46Z"/><path d="M608.98,179.18l-44.67-.02-27.46-42.7h-25.96s.08,42.32.08,42.32l-38.32-.1-.72-139.27,77.49-.41c13.55-.07,26.15,3,37.5,9.91,11.31,7.39,18.06,18.91,19.13,32.6,2.42,23.72-8.14,41.07-30.93,48.68l33.87,48.99ZM561.92,100.42c6-7.74,5.96-18.5.06-25.91-5.11-5.07-11.67-7.67-18.86-7.72l-32.4-.19v41.28s34.63-.29,34.63-.29c6.2-.05,11.8-2.88,16.57-7.18Z"/><path d="M1046.6,121.83l-.11,29.12,77.18.12-.25,30.21-116.34-.7-.08-110.84c0-11.05-.64-21.16-.2-31.75l114.21-1.24.19,29.5-74.51.33-.12,25.81,66.39.09v29.35s-66.36.02-66.36.02Z"/><path d="M947.31,144.8l-.02-41.81,38.28.24v60.95c-20.39,16.05-52.18,20.32-76.78,17.18-33.44-4.26-58.98-26.65-64.43-61.28-5.31-33.74,13.13-65.38,44.27-77.09,11.89-4.47,23.87-6.77,36.81-6.36,24.19.76,49.53,6.96,64.8,28.03l-26.71,19.94c-7.9-6.3-15.7-11.82-25.26-14.6-11.85-3.44-24.02-3.11-35,2.28-13.09,6.41-21.75,18.59-22.63,33.38-1.23,20.56,10.66,38.2,29.91,43.75,12.34,3.56,24.96,1.65,36.76-4.6Z"/><rect x="575.62" y="90.2" width="139.99" height="38.51" transform="translate(536 755.04) rotate(-89.99)"/><path d="M179.03,140.48l-14.94-67.07-48.41,66.1-63.18,86.48-52.5-.37,44.61-56.42,72.69-89.86L181.9,0l25.38,80.7,9.08,31.22c6.12-4.12,7.94-11.56,15.27-14.31-15.14,21.61-31.89,41.34-48.47,62.42-2.16-6.75-2.6-12.69-4.13-19.56Z"/><path d="M312.45,188.79l-10.02-51.55-12.04-60.13-92.07,133.46-10.76,15.49-48.51-.4,51.21-66.52,43.1-54.58L309.06,10.85l15.85,49.3,15.95,53.93,25.65-29.92,69.18,120.55c.34.59,1.15.65,1.26.97.08.24-.18,1-.45.99-.37-.02-1.18-.32-1.76-.83l-73.1-64.06-49.2,47.01Z"/><path d="M284.18,165.75l-26.14,18.6c-2.42,1.72-4.78,3.28-7.88,4.52,8.38-18.24,16.97-35.59,26.85-54.41l7.17,31.29Z"/><polygon points="160.23 159.61 127.25 183.25 153.28 128.49 160.23 159.61"/></svg>';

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
    document.querySelectorAll(".footer-logo, [data-store='footer-logo']").forEach(function (el) {
      if (el.querySelector(".ridge-logo") || el.querySelector("img")) return;
      el.innerHTML = LOGO_SVG;
    });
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
      if (qty > 0) {
        item.classList.add("ridge-in-cart");
        if (!badge) {
          badge = document.createElement("span");
          badge.className = "ridge-badge";
          var img = item.querySelector(".product-item-image-container");
          if (img) img.appendChild(badge);
        }
        badge.textContent = qty + " en carrito";
        if (!step && submit) {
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

      // Toda la card lleva al producto (salvo el botón / el −/+).
      if (!item.classList.contains("ridge-clickable")) {
        item.classList.add("ridge-clickable");
        item.addEventListener("click", function (e) {
          if (e.target.closest("form, button, input, .ridge-item-cart, a")) return;
          var a = item.querySelector("a[href*='/productos/']");
          if (a) window.location.href = a.href;
        });
      }

      // Sin precio cargado = todavía no se vende.
      item.classList.toggle("ridge-noprice", !item.querySelector(".js-price-display"));
      var priceBox = item.querySelector(".product-item-price-container");
      if (!item.querySelector(".js-price-display") && !item.querySelector(".ridge-soon")) {
        var soon = document.createElement("span");
        soon.className = "ridge-soon";
        soon.textContent = "Próximamente";
        (priceBox || item.querySelector(".product-item-link") || item).appendChild(soon);
      }

      // "Ver producto" (mobile) — la card entera ya linkea, pero se explicita.
      if (!item.querySelector(".ridge-view")) {
        var link = item.querySelector("a.product-item-link, a[href*='/productos/']");
        var info = item.querySelector(".product-item-information");
        if (link && info) {
          var view = document.createElement("a");
          view.className = "ridge-view";
          view.href = link.href;
          view.textContent = "Ver producto →";
          info.appendChild(view);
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

    // "Stock disponible · Despacho en 24/48 h" (variante F), solo si se puede comprar.
    var actions = form.querySelector(".product-actions");
    if (actions && submit && !submit.disabled && !form.querySelector(".ridge-stockline")) {
      var stockLine = document.createElement("p");
      stockLine.className = "ridge-stockline";
      stockLine.textContent = "Stock disponible · Despacho en 24/48 h";
      actions.parentNode.insertBefore(stockLine, actions);
    }

    var justAdded = false;
    form.addEventListener("submit", function () {
      justAdded = true;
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

    // Rótulo de categoría arriba del nombre (la miga "Inicio > X > Producto" se oculta).
    var crumbs = info.querySelectorAll(".breadcrumbs .crumb");
    var h1 = info.querySelector(".js-product-name");
    if (h1 && crumbs.length > 2) {
      var kicker = document.createElement("span");
      kicker.className = "ridge-kicker ridge-kicker-cat";
      kicker.textContent = crumbs[1].textContent.trim();
      h1.parentNode.insertBefore(kicker, h1);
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

  // ------------------------------------------------------------ hero
  function hero() {
    var card = document.querySelector(".ridge-feat");
    if (!card) return;
    var id = card.getAttribute("data-product-id");
    var item = document.querySelector('.js-item-product[data-product-id="' + id + '"]');
    if (!item) return;
    var link = item.querySelector("a[href*='/productos/']");
    var img = item.querySelector("img.product-item-image, img");
    var name = item.querySelector(".js-item-name");
    var price = item.querySelector(".js-price-display");
    var compare = item.querySelector(".js-compare-price-display");
    card.querySelectorAll("a").forEach(function (a) {
      if (link) a.href = link.href;
    });
    var cardImg = card.querySelector("img");
    if (img) cardImg.src = imageUrl(img);
    if (name) card.querySelector(".ridge-feat__name").textContent = name.textContent.trim();
    if (price) card.querySelector(".ridge-feat__price strong").textContent = price.textContent.trim();
    var cmp = card.querySelector(".ridge-feat__price s");
    if (compare && compare.textContent.trim() && getComputedStyle(compare).display !== "none") cmp.textContent = compare.textContent.trim();
    else cmp.remove();
    card.hidden = false;

    var btn = card.querySelector(".ridge-feat__btn");
    var waiting = false;
    function sync() {
      var qty = cartQty(id);
      btn.textContent = qty > 0 ? "✓ " + qty + " · Ver" : "Agregar";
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
      btn.textContent = "Agregando…";
      add.click();
    });
    onCartChange(sync);
    sync();
  }

  // ------------------------------------------------------------ precios
  // Tiendanube muestra "$34.990,00"; en Ridge va "$ 34.990" (sin centavos en cero).
  var PRICE_SELECTORS =
    ".js-price-display, .js-compare-price-display, .product-item-price, .js-ajax-cart-total, .js-cart-subtotal, .js-cart-item-subtotal, .ridge-feat__price strong, .ridge-feat__price s, .js-payment-discount-price-product, .js-installment-price";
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
    if (document.body.classList.contains("template-category")) {
      var h1 = document.querySelector(".section-page-header h1");
      if (h1 && !document.querySelector(".ridge-subtitle")) {
        h1.textContent = "Todos los productos";
        var p = document.createElement("p");
        p.className = "ridge-subtitle";
        p.textContent = "Accesorios de calidad, pensados para mejorar tu experiencia 4x4.";
        h1.parentNode.insertBefore(p, h1.nextSibling);
      }
    }
    var title = document.querySelector("#modal-cart .modal-title");
    if (title) title.textContent = "Tu carrito";
  }

  // La banda de "Envíos a todo el país…" se esconde apenas se scrollea.
  function scrollBand() {
    var root = document.documentElement;
    var update = function () {
      root.classList.toggle("ridge-scrolled", window.scrollY > 10);
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  function init() {
    document.documentElement.classList.add("ridge");
    paintLogo();
    flatMenu();
    copy();
    scrollBand();
    productPage();
    productDetail();
    hero();
    onCartChange(decorateItems);
    onCartChange(formatPrices);
    decorateItems();
    formatPrices();
    // Listados con scroll infinito agregan tarjetas después.
    var grid = document.querySelector(".js-product-table, .js-infinite-grid, [data-store='category-grid']");
    if (grid && "MutationObserver" in window) {
      new MutationObserver(function () {
        decorateItems();
      }).observe(grid, { childList: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
