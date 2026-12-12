// Descripciones de productos (HTML) <-> Tiendanube.
// Algunas descripciones tienen landings enteras pegadas (HTML + <script>), por
// ejemplo "Red para caja". Esto no está en el tema: vive en el producto.
//
// Uso:  node ridge-src/productos/sync.mjs pull            baja todas a ridge-src/productos/<handle>.html
//       node ridge-src/productos/sync.mjs diff            muestra cuáles difieren de lo publicado
//       node ridge-src/productos/sync.mjs push <handle>   sube esa descripción (cambia la tienda al instante)

import fs from "node:fs";
import path from "node:path";

const here = import.meta.dirname;
const root = path.resolve(here, "../..");
const cfg = JSON.parse(Buffer.from(fs.readFileSync(path.join(root, ".nuvem"), "utf8"), "base64").toString())["theme-api"];
const API = `https://api.tiendanube.com/2025-03/${cfg.storeId}`;
const headers = { Authentication: `bearer ${cfg.publicApiToken}`, "User-Agent": "ridge-cli", "Content-Type": "application/json" };

async function api(method, url, body) {
  const res = await fetch(API + url, { method, headers, body: body && JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${url} → ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

const pick = (o) => (o && (o.es || Object.values(o)[0])) || "";

async function allProducts() {
  const out = [];
  for (let page = 1; ; page++) {
    const batch = await api("GET", `/products?per_page=200&page=${page}&fields=id,handle,name,description`);
    out.push(...batch);
    if (batch.length < 200) return out;
  }
}

const [cmd, handle] = process.argv.slice(2);
const products = await allProducts();
const file = (h) => path.join(here, h + ".html");

if (cmd === "pull") {
  const index = {};
  for (const p of products) {
    const h = pick(p.handle);
    fs.writeFileSync(file(h), pick(p.description));
    index[h] = { id: p.id, nombre: pick(p.name) };
    console.log(`${h}.html  (${pick(p.description).length} caracteres)`);
  }
  fs.writeFileSync(path.join(here, "productos.json"), JSON.stringify(index, null, 2) + "\n");
} else if (cmd === "diff") {
  for (const p of products) {
    const h = pick(p.handle);
    const local = fs.existsSync(file(h)) ? fs.readFileSync(file(h), "utf8") : null;
    console.log(`${local === null ? "sin copia local" : local === pick(p.description) ? "igual" : "DISTINTO"}  ${h}`);
  }
} else if (cmd === "push" && handle) {
  const p = products.find((x) => pick(x.handle) === handle);
  if (!p) throw new Error(`No existe el producto ${handle}`);
  const lang = p.description && "es" in p.description ? "es" : Object.keys(p.description || { es: 1 })[0];
  await api("PUT", `/products/${p.id}`, { description: { ...p.description, [lang]: fs.readFileSync(file(handle), "utf8") } });
  console.log(`Subida la descripción de ${handle}`);
} else {
  console.log("Uso: node ridge-src/productos/sync.mjs pull | diff | push <handle>");
}
