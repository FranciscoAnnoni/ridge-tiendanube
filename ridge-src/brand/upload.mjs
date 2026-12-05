// Sube favicon.png y share.jpg al CDN de Tiendanube como imágenes del producto
// oculto "[Sistema] Imágenes del sitio — NO BORRAR" (mismo truco que la foto
// del hero) y guarda las URLs en urls.json, que lee build.mjs.
// Si una imagen con ese nombre ya está subida, la reemplaza.
//
// Uso:  node ridge-src/brand/upload.mjs

import fs from "node:fs";
import path from "node:path";

const here = import.meta.dirname;
const root = path.resolve(here, "../..");
const cfg = JSON.parse(Buffer.from(fs.readFileSync(path.join(root, ".nuvem"), "utf8"), "base64").toString())["theme-api"];
const API = `https://api.tiendanube.com/2025-03/${cfg.storeId}`;
const headers = { Authentication: `bearer ${cfg.publicApiToken}`, "User-Agent": "ridge-cli", "Content-Type": "application/json" };
const SYSTEM_PRODUCT = 369264381;

async function api(method, url, body) {
  const res = await fetch(API + url, { method, headers, body: body && JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${url} → ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

// Uso:  node ridge-src/brand/upload.mjs [favicon] [share] [heroMobile] [garantia]
//       node ridge-src/build.mjs && tiendanube theme push
//       node ridge-src/brand/upload.mjs --prune   (borra las versiones viejas)
// (sin argumentos sube todo; cada subida cambia la URL, y WhatsApp/Google
// tardan en refrescar la imagen para compartir, así que conviene subir solo lo
// que cambió).
const FILES = { favicon: "ridge-favicon.png", share: "ridge-share.jpg", heroMobile: "ridge-hero-mobile.webp", logoMail: "ridge-logo-mail.png", garantia: "ridge-garantia-30-dias.webp" };
const local = { favicon: "favicon.png", share: "share.jpg", heroMobile: "hero-mobile.webp", logoMail: "logo-blanco.png", garantia: "garantia-30-dias.webp" };
// Fotos de clientes (miniaturas de brand/clientes/, para reviews.json).
// "node ridge-src/brand/upload.mjs clientes" sube todas.
for (const f of fs.readdirSync(path.join(here, "clientes")).filter((f) => /.(jpe?g|png|webp)$/i.test(f))) {
  FILES["clientes/" + f] = "ridge-cliente-" + f;
  local["clientes/" + f] = "clientes/" + f;
}
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const only = args.flatMap((a) => (a === "clientes" ? Object.keys(FILES).filter((k) => k.startsWith("clientes/")) : [a]));
const existing = await api("GET", `/products/${SYSTEM_PRODUCT}/images`);
const urlsFile = path.join(here, "urls.json");
const urls = fs.existsSync(urlsFile) ? JSON.parse(fs.readFileSync(urlsFile, "utf8")) : {};
for (const [key, filename] of Object.entries(FILES)) {
  if (only.length && !only.includes(key)) continue;
  const stem = filename.replace(/\.\w+$/, "");
  // Las versiones anteriores no se borran solas: el tema publicado las sigue
  // usando hasta el próximo push. Con --prune (después del push) se borran las
  // que ya no están en urls.json.
  if (process.argv.includes("--prune")) {
    const keep = new Set(Object.values(urls).map((u) => u.split("/").pop().replace(/\.\w+$/, "")));
    for (const img of existing.filter((i) => i.src.split("/").pop().startsWith(stem + "-"))) {
      if (!keep.has(img.src.split("/").pop().replace(/-1024-1024\.\w+$/, ""))) {
        await api("DELETE", `/products/${SYSTEM_PRODUCT}/images/${img.id}`);
        console.log("borrada", img.src.split("/").pop());
      }
    }
    continue;
  }
  const attachment = fs.readFileSync(path.join(here, local[key])).toString("base64");
  let img = await api("POST", `/products/${SYSTEM_PRODUCT}/images`, { filename, attachment, position: 99 });
  // A veces vuelve una URL provisoria (/tmp/…) mientras se procesa: esperar la final.
  for (let i = 0; img.src.includes("/tmp/") && i < 30; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    img = await api("GET", `/products/${SYSTEM_PRODUCT}/images/${img.id}`);
  }
  if (img.src.includes("/tmp/")) throw new Error(`${key}: la imagen sigue procesándose (${img.src})`);
  // img.src es la copia achicada a 1024 (…-1024-1024.ext); sin el sufijo, el CDN
  // sirve el original (1200×630 / 192×192).
  urls[key] = img.src.replace(/-1024-1024(\.\w+)$/, "$1");
  console.log(key, img.src);
}
fs.writeFileSync(urlsFile, JSON.stringify(urls, null, 2) + "\n");
