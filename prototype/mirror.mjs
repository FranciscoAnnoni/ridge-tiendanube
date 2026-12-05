// PROTOTIPO — descartable. Baja la tienda publicada (www.ridge.com.ar) tal cual
// está hoy, con imágenes, CSS y JS locales, para simular cambios encima sin
// tocar Tiendanube. Cada página queda en site/<ruta>/index.html y se le inyecta
// prototype.css + prototype.js (las variantes).
//
// Uso:  node prototype/mirror.mjs   y después   node prototype/serve.mjs

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ORIGIN = "https://www.ridge.com.ar";
const OUT = path.join(import.meta.dirname, "site");
const UA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36" };
const PAGES = [
  "/",
  "/productos/",
  "/accesorios-4x4/",
  "/productos/red-para-caja/",
  "/productos/desinfladores-de-neumaticos/",
  "/productos/linga-de-fuerza/",
  "/nosotros/",
  "/preguntas-frecuentes/",
];
const ASSET_HOSTS = /^(dcdn-us\.mitiendanube\.com|acdn-us\.mitiendanube\.com|d26lpennugtm8s\.cloudfront\.net|ftp-cdn\.mitiendanube\.com|fonts\.gstatic\.com|fonts\.googleapis\.com)$/;

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "_assets"), { recursive: true });

const done = new Map();
async function asset(url) {
  if (url.startsWith("//")) url = "https:" + url;
  if (done.has(url)) return done.get(url);
  const u = new URL(url);
  // Google Fonts (css2?family=…) no tiene extensión: sin ".css" el navegador
  // no la acepta como hoja de estilos y la vista local sale con otra letra.
  const ext = u.host === "fonts.googleapis.com" ? ".css" : (path.extname(u.pathname) || ".bin").slice(0, 8);
  const name = crypto.createHash("md5").update(url).digest("hex").slice(0, 12) + ext;
  const local = "/_assets/" + name;
  done.set(url, local);
  try {
    const res = await fetch(url, { headers: UA });
    if (!res.ok) throw new Error(res.status);
    let buf = Buffer.from(await res.arrayBuffer());
    const type = res.headers.get("content-type") || "";
    if (type.includes("css") || ext === ".css") {
      buf = Buffer.from(await rewriteCss(buf.toString("utf8"), url));
    }
    fs.writeFileSync(path.join(OUT, "_assets", name), buf);
  } catch (e) {
    console.warn("  ! no bajó", url, e.message);
    done.set(url, url);
  }
  return done.get(url);
}

async function rewriteCss(css, base) {
  const urls = [...css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map((m) => m[1]);
  for (const raw of new Set(urls)) {
    if (raw.startsWith("data:")) continue;
    const abs = new URL(raw, base).href;
    if (!ASSET_HOSTS.test(new URL(abs).host)) continue;
    css = css.split(raw).join(await asset(abs));
  }
  return css;
}

const ASSET_RE = /(https?:)?\/\/(dcdn-us\.mitiendanube\.com|acdn-us\.mitiendanube\.com|d26lpennugtm8s\.cloudfront\.net|ftp-cdn\.mitiendanube\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)[^"'\s,)\\]*/g;

for (const page of PAGES) {
  console.log("página", page);
  let html = await (await fetch(ORIGIN + page, { headers: UA })).text();
  // Las más largas primero y nunca el dominio solo: si no, reemplazar
  // "https://dcdn-us..." rompe todas las URLs que empiezan igual.
  const found = [...new Set(html.match(ASSET_RE) || [])].filter((u) => /\/\/[^/]+\/./.test(u)).sort((a, b) => b.length - a.length);
  for (const url of found) {
    html = html.split(url).join(await asset(url));
  }
  // Links internos a la copia local.
  html = html.replace(/https?:\/\/(www\.)?ridge\.com\.ar(?=[\/"'])/g, "");
  html = html.replace(
    "</head>",
    '<link rel="stylesheet" href="/prototype.css">\n</head>',
  );
  html = html.replace("</body>", '<script src="/prototype.js" defer></script>\n</body>');
  const dir = path.join(OUT, page);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
}
console.log(`listo: ${PAGES.length} páginas, ${done.size} archivos`);
