// Descuento de Navidad: 5% sobre el precio que se cobra hoy, en cada variante
// publicada con precio. Lo cobra Tiendanube (precio promocional del producto),
// así que vale en el carrito y en el checkout, y la landing lo toma sola.
// Cambia la tienda AL INSTANTE: correrlo recién al publicar la Navidad.
//
// Uso:  node ridge-src/navidad-precio.mjs ver        muestra cómo quedaría, no cambia nada
//       node ridge-src/navidad-precio.mjs aplicar    baja 5% (guarda los precios de antes)
//       node ridge-src/navidad-precio.mjs volver     deja los precios como estaban
import fs from "node:fs";
import path from "node:path";

const DESCUENTO = 0.05;
const here = import.meta.dirname;
const root = path.resolve(here, "..");
const guardado = path.join(here, "navidad-precios.json");
const cfg = JSON.parse(Buffer.from(fs.readFileSync(path.join(root, ".nuvem"), "utf8"), "base64").toString())["theme-api"];
const API = `https://api.tiendanube.com/2025-03/${cfg.storeId}`;
const headers = { Authentication: `bearer ${cfg.publicApiToken}`, "User-Agent": "ridge-cli", "Content-Type": "application/json" };

async function api(method, url, body) {
  const res = await fetch(API + url, { method, headers, body: body && JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${url} → ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

const cmd = process.argv[2];
const products = await api("GET", "/products?per_page=200&fields=id,handle,published,variants");

if (cmd === "ver" || cmd === "aplicar") {
  if (cmd === "aplicar" && fs.existsSync(guardado)) throw new Error("Ya está aplicado (existe navidad-precios.json). Primero: volver.");
  const antes = [];
  for (const p of products.filter((p) => p.published)) {
    for (const v of p.variants) {
      const cobra = Number(v.promotional_price || v.price);
      if (!cobra) continue;
      const nuevo = Math.round(cobra * (1 - DESCUENTO));
      console.log(`${p.handle.es}: $${cobra} → $${nuevo}`);
      antes.push({ product: p.id, variant: v.id, promotional_price: v.promotional_price });
      if (cmd === "aplicar") {
        await api("PUT", `/products/${p.id}/variants/${v.id}`, { promotional_price: String(nuevo) });
        fs.writeFileSync(guardado, JSON.stringify(antes, null, 2) + "\n");
      }
    }
  }
  console.log(cmd === "aplicar" ? "Aplicado. Para deshacer: node ridge-src/navidad-precio.mjs volver" : "(solo vista previa)");
} else if (cmd === "volver") {
  const antes = JSON.parse(fs.readFileSync(guardado, "utf8"));
  for (const a of antes) {
    await api("PUT", `/products/${a.product}/variants/${a.variant}`, { promotional_price: a.promotional_price });
    console.log(`variante ${a.variant}: promocional → ${a.promotional_price ?? "sin promo"}`);
  }
  fs.rmSync(guardado);
  console.log("Precios como antes de Navidad.");
} else {
  console.log("Uso: node ridge-src/navidad-precio.mjs ver | aplicar | volver");
}
