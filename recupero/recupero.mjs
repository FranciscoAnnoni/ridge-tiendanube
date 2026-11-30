// Recupero de carritos abandonados de Ridge (Tiendanube).
//
// Tiendanube no avisa cuando un carrito se abandona (no hay webhook), así que
// esto se corre cada hora (cron / tarea programada) y decide a quién escribirle:
//
//   +5 h  sin comprar  → mail 1: recordatorio, sin descuento
//   +29 h              → mail 2: 10% OFF (cupón único, ya aplicado al carrito)
//   +53 h, +77 h, ...  → el mismo mail con el mismo 10% cada 24 h
//   hasta MAX_DIAS después de abandonar (por defecto 7) o hasta que compre.
//
// "Abandonado" para Tiendanube = llegó al 2.º paso del checkout (dejó el email)
// y no pagó. Si solo agregó al carrito y se fue, no hay a quién escribirle.
//
// Uso:
//   node recupero/recupero.mjs              → simula: muestra qué mandaría, no manda nada
//   node recupero/recupero.mjs --enviar     → manda de verdad y guarda el estado
//   node recupero/recupero.mjs --contactos  → lista carritos con teléfono (para WhatsApp)
//
// Variables (archivo recupero/.env, no se commitea):
//   TN_STORE_ID, TN_TOKEN        app de Tiendanube con read_orders, write_orders, write_coupons
//   RESEND_API_KEY, MAIL_FROM    envío de mails (Resend), ej. "Ridge <hola@ridge.com.ar>"
//   MAIL_REPLY_TO                opcional, a dónde llegan las respuestas
//   MAX_DIAS                     opcional, default 7
//   DESDE                        opcional, ISO: ignora carritos abandonados antes de esta fecha

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { mailRecordatorio, mailDescuento } from "./mails.mjs";

const here = import.meta.dirname;
loadEnv(path.join(here, ".env"));
const ENVIAR = process.argv.includes("--enviar");
const CONTACTOS = process.argv.includes("--contactos");

const STORE = need("TN_STORE_ID");
const TOKEN = need("TN_TOKEN");
const API = `https://api.tiendanube.com/2025-03/${STORE}`;
const H = { Authentication: `bearer ${TOKEN}`, "User-Agent": "ridge-recupero", "Content-Type": "application/json" };

const HORA = 3600e3;
const PRIMERO = 5 * HORA;
const CADA = 24 * HORA;
const MAX_DIAS = Number(process.env.MAX_DIAS || 7);
const DESCUENTO = 10;
const DESDE = process.env.DESDE ? Date.parse(process.env.DESDE) : 0;

const STATE_FILE = path.join(here, "estado.json");
const state = fs.existsSync(STATE_FILE) ? JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) : { carritos: {}, bajas: [] };

// ------------------------------------------------------------------ API
async function api(method, url, body) {
  for (let intento = 0; ; intento++) {
    const res = await fetch(API + url, { method, headers: H, body: body && JSON.stringify(body) });
    if (res.status === 429 && intento < 5) { await new Promise((r) => setTimeout(r, 2000 * (intento + 1))); continue; }
    const text = await res.text();
    if (res.status === 404 && method === "GET") return [];
    if (!res.ok) throw Object.assign(new Error(`${method} ${url} → ${res.status}: ${text.slice(0, 300)}`), { status: res.status });
    return text ? JSON.parse(text) : null;
  }
}
async function all(url) {
  const out = [];
  for (let page = 1; ; page++) {
    const sep = url.includes("?") ? "&" : "?";
    const rows = await api("GET", `${url}${sep}per_page=200&page=${page}`);
    out.push(...rows);
    if (rows.length < 200) return out;
  }
}

// ------------------------------------------------------------------ datos
const ahora = Date.now();
const checkouts = await all("/checkouts");
// Quien compró después de abandonar (con otro checkout) no recibe más mails.
const desde30 = new Date(ahora - 30 * 24 * HORA).toISOString();
const ordenes = await all(`/orders?created_at_min=${encodeURIComponent(desde30)}&fields=id,contact_email,created_at`);
const compras = new Map();
for (const o of ordenes) {
  const email = (o.contact_email || "").toLowerCase();
  const t = Date.parse(o.created_at);
  if (email && t > (compras.get(email) || 0)) compras.set(email, t);
}

if (CONTACTOS) {
  const filas = checkouts
    .filter((c) => !c.completed_at && (c.contact_phone || c.contact_email))
    .map((c) => ({
      fecha: (c.updated_at || c.created_at).slice(0, 16).replace("T", " "),
      nombre: c.contact_name || "",
      email: c.contact_email || "",
      telefono: c.contact_phone || "",
      total: c.total,
      productos: (c.products || []).map((p) => `${p.quantity}× ${nombre(p)}`).join(" + "),
      compro_despues: compras.has((c.contact_email || "").toLowerCase()) ? "sí" : "",
      link: c.abandoned_checkout_url,
    }));
  console.table(filas.map(({ link, ...f }) => f));
  const csv = [Object.keys(filas[0] || { vacio: "" }).join(","), ...filas.map((f) => Object.values(f).map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))].join("\n");
  fs.writeFileSync(path.join(here, "contactos.csv"), "﻿" + csv);
  console.log(`\n${filas.length} carritos → recupero/contactos.csv (abrilo con Excel)`);
  process.exit(0);
}

// ------------------------------------------------------------------ decidir
const plan = [];
for (const c of checkouts) {
  const email = (c.contact_email || "").toLowerCase();
  if (!email || c.completed_at) continue;
  if (state.bajas.includes(email)) continue;
  const abandono = Date.parse(c.updated_at || c.created_at);
  if (abandono < DESDE) continue;
  const comproDespues = (compras.get(email) || 0) > abandono;
  if (comproDespues) continue;
  const edad = ahora - abandono;
  if (edad < PRIMERO || edad > MAX_DIAS * 24 * HORA + HORA) continue;

  // Etapa que le corresponde hoy: 1 a las 5 h, 2 a las 29 h, 3 a las 53 h...
  const etapa = 1 + Math.floor((edad - PRIMERO) / CADA);
  const st = state.carritos[c.id] || { enviados: 0 };
  // Si el carrito cambió (agregó/quitó cosas) se reinicia el contador.
  if (st.abandono && st.abandono !== c.updated_at) Object.assign(st, { enviados: 0 });
  if (st.enviados >= etapa) continue;
  plan.push({ c, email, etapa, st });
}

console.log(`${checkouts.length} carritos abandonados en Tiendanube · ${plan.length} mails para mandar ahora` + (ENVIAR ? "" : "  (SIMULACIÓN: no se manda nada, usá --enviar)"));

// ------------------------------------------------------------------ enviar
for (const { c, email, etapa, st } of plan) {
  const datos = {
    nombre: (c.contact_name || "").split(" ")[0],
    productos: (c.products || []).map((p) => ({ nombre: nombre(p), cantidad: p.quantity, precio: p.price, imagen: p.image?.src })),
    total: c.total,
    link: c.abandoned_checkout_url,
    bajaEmail: process.env.MAIL_REPLY_TO || "",
  };
  let mail;
  if (etapa === 1) {
    mail = mailRecordatorio(datos);
  } else {
    if (ENVIAR && !st.cupon) st.cupon = await crearCupon(c);
    mail = mailDescuento({ ...datos, cupon: st.cupon?.code || "RIDGE10-XXXXXX", descuento: DESCUENTO });
  }
  console.log(`  ${ENVIAR ? "→" : "·"} ${email}  etapa ${etapa}  "${mail.asunto}"  (${c.products?.length || 0} productos, $${c.total})`);
  if (!ENVIAR) continue;
  await enviarMail(email, mail);
  Object.assign(st, { enviados: etapa, abandono: c.updated_at, ultimo: new Date().toISOString(), email });
  state.carritos[c.id] = st;
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

// ------------------------------------------------------------------ helpers
async function crearCupon(c) {
  const code = "RIDGE10" + crypto.randomBytes(3).toString("hex").toUpperCase();
  const cupon = await api("POST", "/coupons", {
    code,
    type: "percentage",
    value: String(DESCUENTO),
    valid: true,
    max_uses: 1,
    combines_with_other_discounts: false,
    end_date: new Date(ahora + (MAX_DIAS + 3) * 24 * HORA).toISOString().slice(0, 10),
  });
  // Se aplica directo al carrito: el link del mail ya abre con el 10% puesto.
  try {
    await api("POST", `/checkouts/${c.id}/coupon`, { coupon_id: cupon.id });
  } catch (e) {
    console.warn(`    (no se pudo pegar el cupón al carrito ${c.id}: ${e.message.slice(0, 120)}; igual va el código en el mail)`);
  }
  return { id: cupon.id, code };
}

async function enviarMail(to, { asunto, html, texto }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${need("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: need("MAIL_FROM"),
      to: [to],
      reply_to: process.env.MAIL_REPLY_TO || undefined,
      subject: asunto,
      html,
      text: texto,
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

function nombre(p) {
  return typeof p.name === "string" ? p.name : p.name?.es || Object.values(p.name || {})[0] || "Producto";
}
function need(k) {
  if (!process.env[k]) { console.error(`Falta ${k} en recupero/.env`); process.exit(1); }
  return process.env[k];
}
function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
