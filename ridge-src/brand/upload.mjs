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

const FILES = { favicon: "ridge-favicon.png", share: "ridge-share.jpg" };
const local = { favicon: "favicon.png", share: "share.jpg" };
const existing = await api("GET", `/products/${SYSTEM_PRODUCT}/images`);
const urls = {};
for (const [key, filename] of Object.entries(FILES)) {
  const stem = filename.replace(/\.\w+$/, "");
  for (const img of existing.filter((i) => i.src.split("/").pop().startsWith(stem + "-"))) {
    await api("DELETE", `/products/${SYSTEM_PRODUCT}/images/${img.id}`);
  }
  const attachment = fs.readFileSync(path.join(here, local[key])).toString("base64");
  const img = await api("POST", `/products/${SYSTEM_PRODUCT}/images`, { filename, attachment, position: 99 });
  // img.src es la copia achicada a 1024 (…-1024-1024.ext); sin el sufijo, el CDN
  // sirve el original (1200×630 / 192×192).
  urls[key] = img.src.replace(/-1024-1024(\.\w+)$/, "$1");
  console.log(key, img.src);
}
fs.writeFileSync(path.join(here, "urls.json"), JSON.stringify(urls, null, 2) + "\n");
