// Título y descripción para buscadores de productos y categorías (lo que Google
// muestra en el resultado). Se cargan por API; el título del home no tiene API
// y se carga a mano en el admin (ver docs del repo / mensaje del commit).
//
// Reglas: título ≤ 60 caracteres con "| Ridge" al final (Tiendanube lo usa tal
// cual, no le agrega el nombre de la tienda); descripción ≤ 155.
//
// Uso:  node ridge-src/seo.mjs

import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const cfg = JSON.parse(Buffer.from(fs.readFileSync(path.join(root, ".nuvem"), "utf8"), "base64").toString())["theme-api"];
const API = `https://api.tiendanube.com/2025-03/${cfg.storeId}`;
const headers = { Authentication: `bearer ${cfg.publicApiToken}`, "User-Agent": "ridge-cli", "Content-Type": "application/json" };

const PRODUCTS = {
  369263124: {
    title: "Red elástica para caja de pickup 4x4 | Ridge",
    description: "Red de carga elástica con 12 mosquetones de acero para caja de camioneta, baca o trailer. Resiste sol y humedad, y se coloca en segundos.",
  },
  369263110: {
    title: "Desinfladores de neumáticos para 4x4 | Ridge",
    description: "Desinflá tus neumáticos de forma rápida y precisa para ganar tracción y control en arena, barro y ripio. Accesorio off-road de RIDGE.",
  },
  369263135: {
    title: "Linga de fuerza para remolque y rescate 4x4 | Ridge",
    description: "Linga de fuerza para remolcar y rescatar tu vehículo en barro, arena o nieve. Un básico de seguridad para cada salida 4x4.",
  },
};
// Ojo: el PUT de categorías borra el nombre si no se manda, por eso va `name`.
const CATEGORIES = {
  41145948: {
    name: "Accesorios 4x4",
    title: "Accesorios 4x4 para pickup y camioneta | Ridge",
    description: "Accesorios 4x4 resistentes para tu pickup: redes de carga, lingas de rescate, desinfladores y más. Comprá online con envío a todo el país.",
  },
};

async function api(method, url, body) {
  const res = await fetch(API + url, { method, headers, body: body && JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${url} → ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

for (const [kind, map] of [["products", PRODUCTS], ["categories", CATEGORIES]]) {
  for (const [id, { name, title, description }] of Object.entries(map)) {
    if (title.length > 60) throw new Error(`${kind}/${id}: título de ${title.length} caracteres`);
    if (description.length > 155) throw new Error(`${kind}/${id}: descripción de ${description.length} caracteres`);
    const body = { seo_title: { es: title }, seo_description: { es: description } };
    if (name) body.name = { es: name };
    const saved = await api("PUT", `/${kind}/${id}`, body);
    console.log(kind, id, saved.name.es, "→", saved.seo_title.es);
  }
}
