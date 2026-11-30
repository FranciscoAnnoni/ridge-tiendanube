// Conecta la app de Tiendanube "Ridge Recupero" con la tienda (una sola vez).
//
// 1. En recupero/.env poné TN_CLIENT_ID y TN_CLIENT_SECRET (del portal de Partners).
// 2. node recupero/conectar.mjs            → te da el link para instalar la app
// 3. Aceptás los permisos; el navegador vuelve a ridge.com.ar/?code=...
// 4. node recupero/conectar.mjs "<URL completa a la que volviste>"
//    (antes de 5 minutos: el código vence) → guarda TN_TOKEN y TN_STORE_ID en .env
//    y prueba que lea los carritos abandonados.

import fs from "node:fs";
import path from "node:path";

const ENV = path.join(import.meta.dirname, ".env");
const env = Object.fromEntries(
  (fs.existsSync(ENV) ? fs.readFileSync(ENV, "utf8") : "")
    .split(/\r?\n/)
    .map((l) => l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2].replace(/^["']|["']$/g, "")]),
);
const { TN_CLIENT_ID: id, TN_CLIENT_SECRET: secret } = env;
if (!id || !secret) {
  console.error(`Falta TN_CLIENT_ID y/o TN_CLIENT_SECRET en ${ENV}`);
  process.exit(1);
}

const arg = process.argv[2];
if (!arg) {
  console.log(`Abrí este link logueado en tu tienda y aceptá los permisos:\n\n  https://www.tiendanube.com/apps/${id}/authorize\n`);
  console.log(`Después corré:  node recupero/conectar.mjs "<URL a la que volviste>"   (tenés 5 minutos)`);
  process.exit(0);
}

const code = arg.includes("code=") ? new URL(arg).searchParams.get("code") : arg;
const res = await fetch("https://www.tiendanube.com/apps/authorize/token", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ client_id: id, client_secret: secret, grant_type: "authorization_code", code }),
});
const data = await res.json().catch(() => ({}));
if (!res.ok || !data.access_token) {
  console.error("No se pudo obtener el token:", res.status, JSON.stringify(data));
  console.error("Si dice que el código venció, volvé a abrir el link de instalación y repetí rápido.");
  process.exit(1);
}
const store = String(data.user_id || data.store_id);
let txt = fs.readFileSync(ENV, "utf8").replace(/^TN_(TOKEN|STORE_ID)=.*\r?\n?/gm, "");
if (!txt.endsWith("\n")) txt += "\n";
fs.writeFileSync(ENV, txt + `TN_STORE_ID=${store}\nTN_TOKEN=${data.access_token}\n`);
console.log(`Conectado. Tienda ${store}, permisos: ${data.scope}`);

const h = { Authentication: `bearer ${data.access_token}`, "User-Agent": "ridge-recupero" };
const r = await fetch(`https://api.tiendanube.com/2025-03/${store}/checkouts?per_page=200`, { headers: h });
const rows = await r.json();
console.log(r.ok ? `Prueba OK: hay ${rows.length} carritos abandonados (últimos 30 días).` : `La prueba falló: ${r.status} ${JSON.stringify(rows).slice(0, 200)}`);
