// Crea o actualiza las páginas de contenido (Nosotros, Preguntas frecuentes)
// con la API 2025-03 de Tiendanube. El HTML sale de ridge-src/pages/*.html;
// el estilo lo pone el CSS del header (clases .rp-*).
//
// Uso:  node ridge-src/pages.mjs

import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const cfg = JSON.parse(Buffer.from(fs.readFileSync(path.join(root, ".nuvem"), "utf8"), "base64").toString());
const API = `https://api.tiendanube.com/2025-03/${cfg["theme-api"].storeId}`;
const headers = {
  Authentication: `bearer ${cfg["theme-api"].publicApiToken}`,
  "User-Agent": "ridge-cli (franciscoannoni@gmail.com)",
  "Content-Type": "application/json",
};

const PAGES = [
  { handle: "nosotros", title: "Nosotros", seo: "Quiénes somos, qué nos mueve y hacia dónde va RIDGE." },
  { handle: "preguntas-frecuentes", title: "Preguntas frecuentes", seo: "Respuestas rápidas sobre compatibilidad, envíos, garantía y devoluciones." },
];

async function api(method, url, body) {
  const res = await fetch(API + url, { method, headers, body: body && JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${url} → ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

const existing = (await api("GET", "/pages")).pages.results;
for (const p of PAGES) {
  const content = fs.readFileSync(path.join(root, "ridge-src", "pages", `${p.handle}.html`), "utf8");
  const body = {
    page: {
      publish: true,
      i18n: { es_AR: { title: p.title, content, seo_handle: p.handle, seo_title: `${p.title} — Ridge`, seo_description: p.seo } },
    },
  };
  const found = existing.find((e) => Object.values(e.handle || {}).includes(p.handle));
  const saved = found ? await api("PUT", `/pages/${found.id}`, body) : await api("POST", "/pages", body);
  console.log(found ? "actualizada" : "creada", p.handle, JSON.stringify(saved).slice(0, 160));
}
