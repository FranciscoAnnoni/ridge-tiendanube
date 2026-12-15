// PROTOTIPO — servidor estático de la copia local. http://localhost:4000
// prototype.css / prototype.js se leen de esta carpeta (se editan sin rebajar).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const here = import.meta.dirname;
const site = path.join(here, "site");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".woff2": "font/woff2", ".woff": "font/woff", ".json": "application/json" };

http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    let p = decodeURIComponent(url.pathname);
    // Primero site-tema/ (la web con el tema nuevo, de test-theme.mjs), si no site/.
    const resolve = (base) => {
      let f = path.join(base, p);
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
      return f;
    };
    let file =
      p === "/prototype.css" || p === "/prototype.js" || p.startsWith("/navidad-variantes.") || p === "/reviews.json" || p.startsWith("/clientes/")
        ? path.join(here, p)
        : [resolve(path.join(here, "site-tema")), resolve(site)].find((f) => fs.existsSync(f)) || resolve(site);
    // Imágenes nuevas que todavía no se subieron al CDN (build.mjs usa /brand/...).
    if (p.startsWith("/brand/")) file = path.join(here, "..", "ridge-src", p);
    if (!file.startsWith(here) && !file.startsWith(path.join(here, "..", "ridge-src", "brand"))) return res.writeHead(403).end();
    if (!fs.existsSync(file)) {
      // Lo que no está en la copia (carrito, APIs) va a la tienda real.
      res.writeHead(302, { Location: "https://www.ridge.com.ar" + req.url });
      return res.end();
    }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    fs.createReadStream(file).pipe(res);
  })
  .listen(4000, "0.0.0.0", () => console.log("http://localhost:4000"));
