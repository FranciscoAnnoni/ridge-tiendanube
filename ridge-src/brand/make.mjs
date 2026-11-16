// Genera las imágenes de marca que no se pueden subir con el tema:
//   - favicon.png  (192×192)  ícono de la pestaña, de Google y de "agregar a inicio"
//   - share.jpg    (1200×630) imagen que aparece al compartir el link del home
// Usa sharp y Playwright del proyecto Next (../ridge). Después se suben con
// `node ridge-src/brand/upload.mjs`.
//
// Uso:  node ridge-src/brand/make.mjs

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const here = import.meta.dirname;
const src = path.resolve(here, "..");
const next = path.resolve(here, "../../../ridge");
const require = createRequire(path.join(next, "package.json"));
const sharp = require("sharp");
const { chromium } = require("playwright");

const BG = "#080C11";
const mark = fs.readFileSync(path.join(src, "mark.svg"), "utf8").trim();
const logo = fs.readFileSync(path.join(src, "logo.svg"), "utf8").trim();

// ---------------------------------------------------------------- favicon
// Montaña blanca sobre el fondo del sitio, a sangre (iOS y Google le redondean
// las esquinas solos). La montaña es ancha (728×377): ocupa el 74% del ancho.
{
  const S = 192, w = Math.round(S * 0.74), h = Math.round((w * 376.75) / 728.26);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
    <rect width="${S}" height="${S}" fill="${BG}"/>
    <g transform="translate(${(S - w) / 2} ${(S - h) / 2 - 4})" color="#fff">
      ${mark.replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `)}
    </g></svg>`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(path.join(here, "favicon.png"));
}

// ---------------------------------------------------------------- hero mobile
// En el celular el hero es vertical (pantalla completa) y con la foto
// horizontal de 1024×572 solo se veía una franja de ~264 px estirada ×4. Este
// recorte vertical sale del original (2752×1536) a resolución completa, con el
// mismo encuadre centrado de antes. Si hay una foto vertical propia, va en
// brand/hero-mobile-src.jpg y se usa esa.
//
// Foto vertical actual: generada con Gemini (1342×2000). La camioneta está
// corrida a la derecha (x 275–1310): se recortan 200 px a la izquierda para que
// en un celular (hero ~0,55 de proporción) entre entera. Se sirve a 828 px de
// ancho (~50 KB, nítida en pantallas ×2 y aceptable en ×3) para que cargue
// rápido en 3G, y además sale una miniatura de 24 px que va embebida en el
// HTML como vista previa borrosa mientras llega la buena (hero-mobile-lqip.txt).
const hero = fs.readFileSync(path.join(next, "public/images/hero-home.jpg"));
{
  const custom = path.join(here, "hero-mobile-src.jpg");
  let base;
  if (fs.existsSync(custom)) {
    const { width, height } = await sharp(custom).metadata();
    const cut = width === 1342 ? 200 : 0; // recorte propio de la foto de Gemini
    base = await sharp(custom).extract({ left: cut, top: 0, width: width - cut, height }).toBuffer();
  } else {
    base = await sharp(hero).extract({ left: Math.round((2752 - 1000) / 2), top: 0, width: 1000, height: 1536 }).toBuffer();
  }
  await sharp(base).resize({ width: 828, withoutEnlargement: true }).webp({ quality: 68, effort: 6 })
    .toFile(path.join(here, "hero-mobile.webp"));
  const lqip = await sharp(base).resize({ width: 24 }).webp({ quality: 40 }).toBuffer();
  fs.writeFileSync(path.join(here, "hero-mobile-lqip.txt"), "data:image/webp;base64," + lqip.toString("base64") + "\n");
}

// ---------------------------------------------------------------- share
const heroSmall = await sharp(hero).resize(1600).jpeg({ quality: 80 }).toBuffer();
const html = `<!doctype html><html><head>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;700;800&display=block">
<style>
  html, body { margin: 0; width: 1200px; height: 630px; background: ${BG}; overflow: hidden; }
  body { position: relative; font-family: Geist, sans-serif; color: #fff; }
  .bg { position: absolute; inset: 0; background: url(data:image/jpeg;base64,${heroSmall.toString("base64")}) center 60% / cover; }
  .shade { position: absolute; inset: 0; background:
    linear-gradient(to right, rgba(8,12,17,.92) 0%, rgba(8,12,17,.7) 45%, rgba(8,12,17,.1) 100%),
    linear-gradient(to top, rgba(8,12,17,.6), rgba(8,12,17,0) 40%); }
  .in { position: absolute; inset: 0; padding: 64px 72px; display: flex; flex-direction: column; justify-content: space-between; }
  .logo svg { height: 40px; width: auto; display: block; }
  .kicker { font-size: 18px; font-weight: 700; letter-spacing: .24em; text-transform: uppercase; color: #F5A623; margin-bottom: 18px; }
  h1 { margin: 0; max-width: 680px; font-size: 62px; font-weight: 800; line-height: 1.05; text-transform: uppercase; }
  p { margin: 20px 0 0; max-width: 560px; font-size: 24px; line-height: 1.35; color: #C9D3DD; }
</style></head><body>
<div class="bg"></div><div class="shade"></div>
<div class="in">
  <div class="logo">${logo}</div>
  <div>
    <div class="kicker">Accesorios 4x4</div>
    <h1>Equipá tu pickup, llevá tu aventura más lejos.</h1>
    <p>Accesorios resistentes y funcionales para quienes no se conforman.</p>
  </div>
</div></body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
const png = await page.screenshot({ type: "png" });
await browser.close();
await sharp(png).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(here, "share.jpg"));

for (const f of ["favicon.png", "share.jpg", "hero-mobile.webp"]) {
  console.log(f, Math.round(fs.statSync(path.join(here, f)).size / 1024) + " KB");
}
