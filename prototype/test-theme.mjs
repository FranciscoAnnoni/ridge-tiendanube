// PROTOTIPO — arma site-tema/: la copia de la web real (site/, de mirror.mjs)
// con el tema nuevo metido (templates/*.json, después de build.mjs), para
// navegarla entera antes de publicar. serve.mjs sirve site-tema/ si existe.
//
// Uso:  node ridge-src/build.mjs && node prototype/test-theme.mjs
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const j = (f) => JSON.parse(fs.readFileSync(path.join(root, f), "utf8"));
const code = (t, s) => t.sections[s].blocks.code.settings.code;
const footerJs = code(j("templates/layout/footer.json"), "ridge_js");
const headerBlock = code(j("templates/layout/header.json"), "ridge_header");
const prodCss = code(j("templates/pages/product.json"), "ridge_product_css");
const homeBlock = code(j("templates/pages/home.json"), "resenas");
const heroBlock = code(j("templates/pages/home.json"), "ridge_hero");
const catBlock = code(j("templates/pages/category.json"), "resenas");
const settingsData = j("config/settings_data.json").settings;
const globalCss = settingsData.css_code.slice(settingsData.css_code.lastIndexOf("<style>") + 7);

const site = path.join(import.meta.dirname, "site");
const out = path.join(import.meta.dirname, "site-tema");
fs.rmSync(out, { recursive: true, force: true });

// Reemplaza el contenido del bloque de código de una sección (ridge_js / ridge_header).
function swapBlock(html, sectionId, newCode) {
  const s = html.indexOf(`id="ns-section-${sectionId}"`);
  if (s < 0) return html;
  const a = html.indexOf('data-store="code-block-code">', s) + 'data-store="code-block-code">'.length;
  const b = html.indexOf("\n\t</div>", a);
  return html.slice(0, a) + "\n\t\t" + newCode + html.slice(b);
}

const pages = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith("_")) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === "index.html") pages.push(p);
  }
})(site);

for (const file of pages) {
  const rel = path.relative(site, file);
  let h = fs.readFileSync(file, "utf8")
    .replace('<script src="/prototype.js" defer></script>', "")
    .replace('<link rel="stylesheet" href="/prototype.css">', "");
  // CSS global (settings.css_code) y colores de botones de la config: se agregan
  // al final del <head> para pisar los que trae la copia de la web publicada.
  h = h.replace("</head>", `<style>:root{--button-primary-background-color:${settingsData.button_primary_background_color};--button-primary-background:${settingsData.button_primary_background_color};--button-primary-color:${settingsData.button_primary_foreground_color};--button-primary-foreground-color:${settingsData.button_primary_foreground_color};--accent-color:${settingsData.accent_color};--label-primary-background:${settingsData.label_background_color}}${globalCss}</style></head>`);
  h = swapBlock(h, "ridge_js", footerJs);
  h = swapBlock(h, "ridge_header", headerBlock);
  if (rel.startsWith("productos" + path.sep) && rel !== path.join("productos", "index.html")) {
    h = swapBlock(h, "ridge_product_css", prodCss);
  }
  if (rel === "index.html") {
    h = swapBlock(h, "ridge_hero", heroBlock);
    h = h.replace('<section id="ns-section-nosotros"', '<section style="display:none" id="ns-section-nosotros"');
    // Reseñas justo debajo del hero (antes de "Comprá rápido", que queda oculto).
    const q = h.indexOf('<section id="ns-section-quick_buy"');
    h = h.slice(0, q) + homeBlock + h.slice(q);
  }
  if (h.includes('id="ns-section-product_list"') && !rel.startsWith("productos" + path.sep + "")) {
    const f = h.indexOf('data-store="footer"', h.indexOf('id="ns-section-product_list"'));
    const s = h.lastIndexOf("<", f);
    h = h.slice(0, s) + catBlock + h.slice(s);
  }
  if (rel === path.join("productos", "index.html")) {
    const f = h.indexOf('data-store="footer"', h.indexOf('id="ns-section-product_list"'));
    const s = h.lastIndexOf("<", f);
    h = h.slice(0, s) + catBlock + h.slice(s);
  }
  // Navidad: simula el 5% (navidad-precio.mjs) en la copia, sin tocar la tienda.
  if (headerBlock.includes("x-promo")) {
    // PROTOTIPO: las 4 alternativas (prototype/navidad-variantes.*).
    h = h.replace("</head>", '<link rel="stylesheet" href="/navidad-variantes.css"></head>').replace("</body>", '<script src="/navidad-variantes.js"></script></body>');
    h = h.replaceAll("80.999", "76.949").replaceAll("89.999", "85.499").replaceAll("89999", "85499").replaceAll("8999900", "8549900");
  }
  fs.mkdirSync(path.dirname(path.join(out, rel)), { recursive: true });
  fs.writeFileSync(path.join(out, rel), h);
}

// Vista de celular para la compu: la web adentro de un marco de 390×844.
fs.writeFileSync(
  path.join(out, "celular.html"),
  `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ridge en el celular</title>
<style>body{margin:0;min-height:100vh;display:flex;gap:40px;align-items:center;justify-content:center;flex-wrap:wrap;background:#1a1f26;font:14px system-ui;color:#cbd5e1;padding:24px;box-sizing:border-box}
.phone{width:390px;height:844px;border:12px solid #000;border-radius:48px;overflow:hidden;box-shadow:0 20px 60px #0008;background:#080c11}
iframe{width:100%;height:100%;border:0}.col{display:flex;flex-direction:column;align-items:center;gap:12px}a{color:#4d84a8}</style>
<div class="col"><div class="phone"><iframe src="/"></iframe></div><span>Home · <a href="/" target="_blank">abrir en la compu</a></span></div>
<div class="col"><div class="phone"><iframe src="/productos/red-para-caja/"></iframe></div><span>Red para caja · <a href="/productos/red-para-caja/" target="_blank">abrir en la compu</a></span></div>
</html>`,
);
console.log(`listo: ${pages.length} páginas en prototype/site-tema (vista celular: /celular.html)`);
