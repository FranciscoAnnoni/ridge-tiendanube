// Arma el HTML del muro de clientes a partir de reviews.json. Lo usa build.mjs
// para el bloque del home y para window.RIDGE (detalle de producto).

import fs from "node:fs";
import path from "node:path";

const data = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "reviews.json"), "utf8"));

// Fotos de clientes: miniaturas de brand/clientes/. Publicadas, la URL sale de
// brand/urls.json (upload.mjs clientes); si todavía no se subieron, ruta local
// (sirve para probar con el prototipo).
const urlsFile = path.join(import.meta.dirname, "brand", "urls.json");
const URLS = fs.existsSync(urlsFile) ? JSON.parse(fs.readFileSync(urlsFile, "utf8")) : {};
const photoUrl = (f) => (/^https?:/.test(f) ? f : URLS["clientes/" + f] || "/clientes/" + f);
const IG = { url: "https://instagram.com/ridge.arg", handle: data.instagram || "@ridge.arg" };
const TT = { url: "https://www.tiktok.com/@Ridge.arg" };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const reviews = data.resenas.map((r) => ({ ...r, foto: photoUrl(r.foto), estrellas: Number(r.estrellas) || 5 }));
export const avg = reviews.reduce((s, r) => s + r.estrellas, 0) / reviews.length;
export const count = reviews.length;
export const bullets = data.bullets || {};

const STAR = "M12 2.8l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.7l-5.8 3 1.1-6.5-4.7-4.6 6.5-.9L12 2.8z";
export function stars(n, size = 14) {
  let out = "";
  for (let i = 0; i < 5; i++) {
    const fill = Math.max(0, Math.min(1, n - i));
    const svg = (color, stroke) =>
      `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}" fill="${color}" stroke="${stroke}" stroke-width="1.2"/></svg>`;
    out +=
      `<span class="rv-star" style="width:${size}px;height:${size}px">${svg("none", "#7E8E9F")}` +
      (fill > 0 ? `<span class="rv-star__fill" style="width:${Math.round(fill * 100)}%">${svg("#F5A623", "#F5A623")}</span>` : "") +
      `</span>`;
  }
  const label = Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ",");
  return `<span class="rv-stars" role="img" aria-label="${label} de 5 estrellas">${out}</span>`;
}

const ICON_IG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none"/><circle cx="12" cy="12" r="4" fill="none"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>';
const ICON_TT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M16.6 3c.4 2.3 1.8 3.7 4 3.9v3.2c-1.5.1-2.9-.3-4-1.1v6.3c0 3.6-2.9 5.7-5.8 5.7A5.7 5.7 0 0 1 5 15.3c0-3.6 3.3-6.1 6.8-5.5v3.3c-1.6-.4-3.4.6-3.4 2.3 0 1.4 1.1 2.4 2.4 2.4 1.5 0 2.5-1 2.5-2.9V3h3.3z"/></svg>';

const summary = () =>
  `<div class="rv-summary"><span class="rv-summary__avg">${avg.toFixed(1).replace(".", ",")}</span><div>${stars(avg)}<span class="rv-summary__count">${count} reseñas de clientes</span></div></div>`;

// Foto chica al costado del texto. La foto es un fondo CSS (no <img>): no se
// puede arrastrar, ni "guardar imagen", ni abrir en grande; y solo existe la
// versión de 240x320.
const who = (r) => [r.nombre, r.ciudad, r.vehiculo].filter(Boolean).map(esc).join(" · ");
const wall = () =>
  `<div class="rv-list">` +
  reviews
    .map(
      (r) =>
        `<article class="rv-card"><div class="rv-card__photo" role="img" aria-label="Cliente con su ${esc(r.vehiculo)}" style="background-image:url('${esc(r.foto)}')"></div>` +
        `<div class="rv-card__text">${stars(r.estrellas, 13)}<strong class="rv-card__title">${esc(r.titulo)}</strong>` +
        `<p class="rv-card__body">“${esc(r.texto)}”</p><span class="rv-card__who">${who(r)}</span></div></article>`,
    )
    .join("") +
  `</div><div class="rv-dots" aria-hidden="true">${reviews.map((_, i) => `<span${i ? "" : ' class="is-on"'}></span>`).join("")}</div>` +
  `<div class="rv-ig"><span>¿Ya tenés la tuya? Subí tu foto y etiquetanos en <strong>${esc(IG.handle)}</strong></span><span class="rv-social">` +
  `<a href="${IG.url}" target="_blank" rel="noopener" aria-label="Instagram">${ICON_IG}</a><a href="${TT.url}" target="_blank" rel="noopener" aria-label="TikTok">${ICON_TT}</a></span></div>`;

const section = (kicker, title) =>
  `<section class="rv-section" id="resenas"><div class="rv-head"><div><span class="rp-kicker">${kicker}</span>` +
  `<h2 class="rv-h2">${title}</h2></div>${summary()}</div>${wall()}</section>`;

/** Bloque del home: muro + marca en una línea + redes. */
export function homeHtml() {
  return (
    section("En la ruta con Ridge", "Clientes que ya la usan") +
    `<section class="rv-section rv-brand"><p class="rv-brand__line">Somos un equipo argentino de off-road. Hacemos pocos accesorios, pero que aguanten el barro de verdad.</p>` +
    `<div class="rv-brand__row"><a class="rv-link" href="/nosotros/">Conocé nuestra historia →</a><div class="rv-social">` +
    `<a href="${IG.url}" target="_blank" rel="noopener" aria-label="Instagram">${ICON_IG}</a>` +
    `<a href="${TT.url}" target="_blank" rel="noopener" aria-label="TikTok">${ICON_TT}</a>` +
    `<span>Seguinos en ${esc(IG.handle)}</span></div></div></section>`
  );
}

/** Para el detalle (lo inserta ridge.js). */
export function productData() {
  return {
    rating: `<a class="rv-rating" href="#resenas">${stars(avg)}<span><strong>${avg.toFixed(1).replace(".", ",")}</strong> · ${count} reseñas</span></a>`,
    wall: section("Reseñas", "Lo que dicen los que ya la usan"),
  };
}

/** Listado de productos (/productos/): las reseñas debajo de la grilla. */
export function categoryHtml() {
  return section("En la ruta con Ridge", "Clientes que ya la usan");
}

/** Estrellas de la tarjeta "Oferta destacada" del hero: llevan a las reseñas. */
export function heroRating() {
  const n = avg.toFixed(1).replace(".", ",");
  return `<a class="ridge-feat__rating" href="#resenas">${stars(avg, 15)}<span><strong>${n}</strong> · ${count} reseñas · ver opiniones ↓</span></a>`;
}
