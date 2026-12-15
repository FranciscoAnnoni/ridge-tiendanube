// Arma el tema "Ridge F" sobre Ipanema sin fork: la CLI solo sube config y
// JSON de páginas (no .tpl/.css/.js), así que todo lo propio de Ridge entra por
// ahí — CSS global en `settings.css_code`, JS global en un bloque de código del
// footer y el hero como bloque de código del home.
//
// Uso:  node ridge-src/build.mjs   (después: tiendanube theme push)

import fs from "node:fs";
import path from "node:path";
import * as reviews from "./reviews.mjs";

const root = path.resolve(import.meta.dirname, "..");
const src = (f) => fs.readFileSync(path.join(root, "ridge-src", f), "utf8");
// Tiendanube limita css_code a 15.000 caracteres y cada bloque de código a
// 50.000, así que el CSS se sube minificado.
// Los textos entre comillas (content: "...") se apartan antes de minificar
// para no comerles los espacios.
const minCss = (css) => {
  const strings = [];
  const out = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/"[^"]*"|'[^']*'/g, (s) => `\u0000${strings.push(s) - 1}\u0000`)
    .replace(/\s+/g, " ")
    .replace(/\s*([{};:,>])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim();
  return out.replace(/\u0000(\d+)\u0000/g, (_, i) => strings[Number(i)]);
};
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(root, f), "utf8"));
const writeJson = (f, o) => fs.writeFileSync(path.join(root, f), JSON.stringify(o, null, 2) + "\n");

export const CATEGORY_ID = 41145948; // "Accesorios 4x4"
export const FEATURED_PRODUCT_ID = 369263124; // Red para caja
// Barra "te faltan $X para el envío gratis" del carrito (todo el país). Tiene que
// coincidir con la promoción de envío gratis del panel de Tiendanube
// (Marketing → Promociones): la barra solo informa, quien cobra es Tiendanube.
export const FREE_SHIPPING_FROM = 130000;
// Navidad: luces en el menú, bordes en las fotos, botón de compra rojo y la
// franja del 5% (navidad.css + navidad.html). Se apaga solo pasada esta fecha;
// null = sin Navidad. El descuento en sí lo cobra Tiendanube: ridge-src/navidad-precio.mjs.
export const NAVIDAD_HASTA = "2026-12-25";
export const FREE_SHIPPING_ZONE = ""; // vacío = todo el país; si no, " en <zona>"
// Favicon e imagen para compartir, subidos con ridge-src/brand/upload.mjs.
const BRAND = readJson("ridge-src/brand/urls.json");
// Foto del hero en escritorio: vive en el CDN como imagen del producto oculto
// "[Sistema] Imágenes del sitio — NO BORRAR" (id 369264381).
const HERO_LG = "https://dcdn-us.mitiendanube.com/stores/008/278/783/products/hero-home-e3da11b1e2a36da1e417901699029611.webp";
const LOGO = fs.readFileSync(path.join(root, "ridge-src", "logo.svg"), "utf8").trim();

const C = {
  bg: "#080C11",
  surface: "#0F1722",
  line: "#1C2A39",
  primary: "#365F77",
  primaryLight: "#4D84A8",
  ink: "#FFFFFF",
  inkMuted: "#7E8E9F",
  accent: "#E9A23B", // naranja = color principal (botones de compra)
};

// ---------------------------------------------------------------- settings
const settings = readJson("config/settings_data.json");
Object.assign(settings.settings, {
  background_color: C.bg,
  text_color: C.ink,
  accent_color: C.accent,
  label_background_color: C.accent,
  label_foreground_color: C.bg,
  label_shipping_background_color: C.line,
  label_shipping_foreground_color: C.ink,
  header_background_color: C.bg,
  header_foreground_color: C.ink,
  featured_link_color: C.accent,
  footer_background_color: C.bg,
  footer_foreground_color: C.inkMuted,
  stock_foreground_color: C.accent,
  button_primary_background_color: C.accent,
  button_primary_foreground_color: C.bg,
  button_primary_style: "filled",
  button_primary_border_radius: 12,
  button_secondary_background_color: C.primaryLight,
  button_secondary_foreground_color: C.ink,
  button_secondary_style: "outline",
  button_secondary_border_radius: 12,
  button_tertiary_foreground_color: C.primaryLight,
  font_headings: '"Inter", sans-serif',
  font_rest: '"Inter", sans-serif',
  headings_bold: true,
  headings_size: 40,
  card_shadow: false,
  product_stock: true,
  product_installments: true,
  product_detail_installments: true,
  quick_shop: true,
  product_hover: false,
  product_item_slider: false,
  products_per_row_mobile: "1",
  products_per_row_desktop: "3",
  // Al agregar se abre el carrito lateral (en celu y desktop). Sin
  // recomendaciones: si no, el tema muestra ese modal en lugar del carrito.
  cart_open_type: "show_cart",
  add_to_cart_recommendations: false,
  shipping_calculator_product_page: true,
  shipping_calculator_cart_page: true,
  page_width: 1152,
  // head.html va primero: cierra el <style>, agrega metas y la fuente, y lo reabre.
  css_code:
    src("head.html").replace(/<!--[\s\S]*?-->\s*/, "").replace(/\s*\n\s*/g, "")
      .replaceAll("{{FAVICON}}", BRAND.favicon).replace("{{SHARE}}", BRAND.share) +
    minCss(src("ridge.css").replace("{{MARK_URI}}", src("mark.datauri.txt").trim())),
});
if (settings.settings.css_code.length > 15000) throw new Error(`css_code: ${settings.settings.css_code.length} > 15000`);
writeJson("config/settings_data.json", settings);

// ---------------------------------------------------------------- header
const header = readJson("templates/layout/header.json");
const nav = header.sections.navigation_bar;
nav.settings.background_color = C.surface;
nav.blocks.nav_icon_text.blocks.item_1.settings.description = "Envíos a todo el país";
nav.blocks.nav_icon_text.blocks.item_2.settings.description = "Pagá con tarjeta, transferencia o efectivo";
const hdr = header.sections.header;
Object.assign(hdr.settings, {
  logo_position_desktop: "left",
  section_width: "page",
  background_color: C.bg,
  text_color: C.ink,
  vertical_padding: 14,
  horizontal_padding: 0,
  vertical_padding_mobile: 12,
  horizontal_padding_mobile: 20,
});
hdr.blocks.navigation.settings.nav_uppercase = false;
hdr.blocks.navigation.settings.nav_alignment_desktop = "left";
hdr.blocks.utilities.settings.cart_icon = "cart";
hdr.blocks.utilities.settings.icon_size = 22;
function headerCode() {
  let html = src("header.html").replace("{{LOGO}}", LOGO).replace("{{MARK}}", src("mark.svg").trim());
  let css = src("header.css");
  if (NAVIDAD_HASTA) {
    css += src("navidad.css");
    html = html.replace("</header>", "</header>" + src("navidad.html").replace(/<!--[\s\S]*?-->\s*/, "").replaceAll("{{HASTA}}", NAVIDAD_HASTA).trim());
  }
  return `<style>${minCss(css)}</style>` + html;
}
// Header propio (copia del prototipo): primero en el grupo del header.
header.sections.ridge_header = {
  type: "custom",
  settings: { direction: "column", section_width: "full", vertical_padding: 0, horizontal_padding: 0 },
  blocks: {
    code: {
      type: "code",
      settings: { code: headerCode(), width: "fill" },
    },
  },
  block_order: ["code"],
};
header.order = ["ridge_header", ...header.order.filter((s) => s !== "ridge_header")];
writeJson("templates/layout/header.json", header);

// ---------------------------------------------------------------- footer
const footer = readJson("templates/layout/footer.json");
const ft = footer.sections.footer;
Object.assign(ft.settings, { background_color: C.bg, text_color: C.inkMuted, vertical_padding: 48 });
ft.blocks.institutional.settings.description =
  "Accesorios resistentes y funcionales para tu pickup. Equipá tu 4x4 y llevá tus aventuras más lejos.";
ft.blocks.menu_1.settings.title = "Navegación";
delete ft.blocks.menu_2;
delete ft.blocks.menu_3;
ft.block_order = ["institutional", "menu_1"];
footer.sections.ridge_js = {
  type: "custom",
  settings: { direction: "column", section_width: "full", vertical_padding: 0, horizontal_padding: 0 },
  blocks: {
    code: {
      type: "code",
      settings: {
        code: `<script>window.RIDGE=${JSON.stringify({ featuredProductId: FEATURED_PRODUCT_ID, freeShippingFrom: FREE_SHIPPING_FROM, freeShippingZone: FREE_SHIPPING_ZONE, reviewProductIds: [FEATURED_PRODUCT_ID], bullets: reviews.bullets, guaranteeImg: BRAND.garantia || "/brand/garantia-30-dias.webp" })};\n${src("ridge.js").replace("{{LOGO}}", LOGO).replace("{{MARK}}", src("mark.svg").trim().replace("rl__mark", ""))}</script>`,
        width: "fill",
      },
    },
  },
  block_order: ["code"],
};
footer.order = ["footer", "ridge_js"];
writeJson("templates/layout/footer.json", footer);

// ---------------------------------------------------------------- home
// La foto vive en el CDN de Tiendanube como imagen del producto oculto
// "[Sistema] Imágenes del sitio — NO BORRAR" (id 369264381): el bloque de
// código tiene un límite de 50.000 caracteres y no entra en base64.
const HERO_BASE = "https://dcdn-us.mitiendanube.com/stores/008/278/783/products/hero-home-e3da11b1e2a36da1e417901699029611";
const home = readJson("templates/pages/home.json");
const productsSource = { kind: "category", id: CATEGORY_ID };
home.sections = {
  ridge_hero: {
    type: "custom",
    settings: { direction: "column", section_width: "full", vertical_padding: 0, horizontal_padding: 0 },
    blocks: {
      code: {
        type: "code",
        settings: {
          code: `<style>${minCss(src("hero.css"))}</style>` + src("hero.html")
            // Celular: recorte vertical propio (brand/make.mjs), no la horizontal achicada.
            .replaceAll("{{HERO_IMAGE_SM}}", BRAND.heroMobile)
            // Debajo, la miniatura embebida: se ve al instante mientras baja la buena.
            .replace("{{HERO_IMAGE_SM_LQIP}}", src("brand/hero-mobile-lqip.txt").trim())
            .replaceAll("{{HERO_IMAGE_LG}}", HERO_LG)
            .replaceAll("{{FEATURED_ID}}", String(FEATURED_PRODUCT_ID))
            .replace("{{RATING}}", reviews.heroRating()),
          width: "fill",
        },
      },
    },
    block_order: ["code"],
  },
  quick_buy: {
    type: "product-list",
    settings: { alignment: "start", section_width: "page", gap: 20, vertical_padding: 40 },
    blocks: {
      header_group: {
        type: "group",
        settings: { direction: "row", alignment: "start", alignment_vertical: "center" },
        blocks: {
          heading: { type: "heading", settings: { title: "Comprá rápido", size: "h5" } },
        },
        block_order: ["heading"],
      },
      products: {
        type: "products",
        settings: { products_source: productsSource, max_products: 12, format: "grid", columns: "3", columns_mobile: "1" },
      },
    },
    block_order: ["header_group", "products"],
  },
};
// Home: hero, productos y el muro de clientes (reviews.json). La historia
// completa vive en la página /nosotros/ (pages.mjs); acá queda una línea.
home.sections.resenas = {
  type: "custom",
  settings: { direction: "column", section_width: "full", vertical_padding: 0, horizontal_padding: 0 },
  blocks: {
    code: {
      type: "code",
      settings: { code: `<style>${minCss(src("reviews.css"))}</style>` + reviews.homeHtml(), width: "fill" },
    },
  },
  block_order: ["code"],
};
// "Comprá rápido" queda oculto (header.css): de ahí sale la tarjeta del hero.
home.order = ["ridge_hero", "resenas", "quick_buy"];
writeJson("templates/pages/home.json", home);

// ---------------------------------------------------------------- category
const category = readJson("templates/pages/category.json");
// La grilla solo acepta 4/5/6 columnas: las 3 de desktop las fuerza el CSS.
Object.assign(category.sections.product_list.settings, { columns: "4", columns_mobile: "1", pagination: "classic" });
// Reseñas de clientes debajo de la grilla de productos.
category.sections.resenas = {
  type: "custom",
  settings: { direction: "column", section_width: "full", vertical_padding: 0, horizontal_padding: 0 },
  blocks: { code: { type: "code", settings: { code: `<style>${minCss(src("reviews.css"))}</style>` + reviews.categoryHtml(), width: "fill" } } },
  block_order: ["code"],
};
category.order = [...category.order.filter((s) => s !== "resenas"), "resenas"];
writeJson("templates/pages/category.json", category);

// ---------------------------------------------------------------- product
const product = readJson("templates/pages/product.json");
const info = product.sections.main_product.blocks.product_info;
info.settings.gap = 16;
info.blocks.purchase_info.blocks = {
  icon_shipping: { type: "icon-text-item", settings: { icon: "shipping", title: "Envíos a todo el país", description: "Calculá el costo con tu código postal." } },
  icon_security: { type: "icon-text-item", settings: { icon: "security", title: "Compra protegida", description: "Pagás de forma segura con Tiendanube." } },
  icon_returns: { type: "icon-text-item", settings: { icon: "returns", title: "Devoluciones sin costo", description: "Si no es lo que esperabas, lo resolvemos." } },
};
info.blocks.purchase_info.block_order = ["icon_shipping", "icon_security", "icon_returns"];
// CSS propio del detalle, primero en la página para que no parpadee.
product.sections.ridge_product_css = {
  type: "custom",
  settings: { direction: "column", section_width: "full", vertical_padding: 0, horizontal_padding: 0 },
  blocks: { code: { type: "code", settings: { code: `<style>${minCss(src("product.css") + src("reviews.css"))}</style>` +
    // HTML de las reseñas: no entra en el bloque de JS del footer (límite 50.000).
    `<template id="rv-product">${reviews.productData().rating}${reviews.productData().wall}</template>`, width: "fill" } } },
  block_order: ["code"],
};
// El detalle de la variante F no tiene relacionados: solo el producto.
product.order = ["ridge_product_css", "main_product"];
writeJson("templates/pages/product.json", product);

console.log("Tema Ridge armado. Siguiente: tiendanube theme push");
