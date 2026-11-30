// Plantillas de los mails de recupero. Colores y tono de la web (fondo oscuro,
// acento naranja). HTML con tablas e estilos en línea: es lo que respetan
// Gmail/Outlook.

const C = { bg: "#080C11", surface: "#0F1722", line: "#1C2A39", ink: "#FFFFFF", ink2: "#CBD5E1", muted: "#7E8E9F", accent: "#F5A623", primary: "#365F77" };
const LOGO = "https://dcdn-us.mitiendanube.com/stores/008/278/783/products/ridge-share-7e480f494bf9e7e5d417948466168598-1024-1024.jpg";
const IG = "https://instagram.com/ridge.arg";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pesos = (n) => "$" + Math.round(Number(n) || 0).toLocaleString("es-AR");

function productos(lista) {
  return lista
    .map(
      (p) => `<tr>
  <td width="72" style="padding:8px 0">${p.imagen ? `<img src="${esc(p.imagen)}" width="64" height="64" style="border-radius:10px;background:#fff;display:block;object-fit:cover" alt="">` : ""}</td>
  <td style="padding:8px 12px;font:600 15px Arial,sans-serif;color:${C.ink}">${esc(p.nombre)}<br><span style="font-weight:400;font-size:13px;color:${C.muted}">Cantidad: ${esc(p.cantidad)}</span></td>
  <td align="right" style="padding:8px 0;font:700 15px Arial,sans-serif;color:${C.ink}">${pesos(p.precio * p.cantidad)}</td>
</tr>`,
    )
    .join("");
}

function layout({ preheader, titulo, cuerpo, boton, link, extra = "", bajaEmail }) {
  return `<!doctype html><html lang="es"><body style="margin:0;background:${C.bg}">
<span style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</span>
<table width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg}"><tr><td align="center" style="padding:24px 12px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%">
  <tr><td style="padding:8px 0 24px;font:800 22px Arial,sans-serif;letter-spacing:.04em;color:${C.ink}">RIDGE</td></tr>
  <tr><td style="background:${C.surface};border:1px solid ${C.line};border-radius:20px;padding:28px">
    <h1 style="margin:0 0 12px;font:800 24px/1.2 Arial,sans-serif;text-transform:uppercase;color:${C.ink}">${titulo}</h1>
    <div style="font:15px/1.5 Arial,sans-serif;color:${C.ink2}">${cuerpo}</div>
    ${extra}
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border-top:1px solid ${C.line};border-bottom:1px solid ${C.line}">${boton.productos}</table>
    <a href="${esc(link)}" style="display:block;text-align:center;background:${C.primary};color:${C.ink};font:700 15px Arial,sans-serif;text-transform:uppercase;text-decoration:none;padding:16px;border-radius:12px">${boton.texto} →</a>
    <p style="margin:16px 0 0;font:13px/1.5 Arial,sans-serif;color:${C.muted};text-align:center">Envíos a todo el país · Compra protegida · Devoluciones sin costo</p>
  </td></tr>
  <tr><td style="padding:20px 8px;font:12px/1.6 Arial,sans-serif;color:${C.muted};text-align:center">
    ¿Dudas con la medida o el envío? Respondé este mail y te contestamos nosotros, no un robot.<br>
    <a href="${IG}" style="color:${C.ink2}">Instagram @ridge.arg</a><br><br>
    Te escribimos porque dejaste productos en el carrito de ridge.com.ar.
    ${bajaEmail ? `Si no querés recibir más estos mails, respondé con la palabra <b>BAJA</b>.` : ""}
  </td></tr>
</table></td></tr></table></body></html>`;
}

/** Mail 1 (5 h): recordatorio, sin descuento. */
export function mailRecordatorio(d) {
  const hola = d.nombre ? `${esc(d.nombre)}, ` : "";
  return {
    asunto: `${d.nombre ? d.nombre + ", t" : "T"}e quedó algo en el carrito`,
    html: layout({
      preheader: "Lo guardamos para que lo termines cuando quieras.",
      titulo: "Te quedó algo en el carrito",
      cuerpo: `<p style="margin:0">${hola}guardamos tu carrito tal como lo dejaste. Cuando quieras, lo terminás en un minuto.</p>`,
      boton: { texto: "Terminar mi compra", productos: productos(d.productos) },
      link: d.link,
      bajaEmail: d.bajaEmail,
    }),
    texto: `${hola}te quedó algo en el carrito de Ridge. Terminá tu compra acá: ${d.link}`,
  };
}

/** Mail 2 en adelante (29 h, 53 h, ...): 10% OFF con cupón único, ya aplicado. */
export function mailDescuento(d) {
  const hola = d.nombre ? `${esc(d.nombre)}, ` : "";
  const cupon = `<table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0"><tr><td align="center" style="border:2px dashed ${C.accent};border-radius:14px;padding:16px">
    <div style="font:700 12px Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:${C.accent}">${d.descuento}% OFF solo para vos</div>
    <div style="margin-top:6px;font:800 26px 'Courier New',monospace;letter-spacing:.08em;color:${C.ink}">${esc(d.cupon)}</div>
    <div style="margin-top:6px;font:12px Arial,sans-serif;color:${C.muted}">${d.nota ?? "Ya está aplicado si entrás desde el botón. Un solo uso."}</div>
  </td></tr></table>`;
  return {
    asunto: `${d.descuento}% OFF en tu carrito${d.nombre ? ", " + d.nombre : ""}`,
    html: layout({
      preheader: d.preheader ?? `Tu código ${d.cupon} ya está aplicado en el carrito.`,
      titulo: `${d.descuento}% OFF en tu carrito`,
      cuerpo: `<p style="margin:0">${hola}tu carrito sigue esperándote. Para que te lo lleves, te dejamos un ${d.descuento}% de descuento.</p>`,
      extra: cupon,
      boton: { texto: `Comprar con ${d.descuento}% OFF`, productos: productos(d.productos) },
      link: d.link,
      bajaEmail: d.bajaEmail,
    }),
    texto: `${hola}tu carrito de Ridge sigue esperándote. Usá el código ${d.cupon} (${d.descuento}% OFF, un solo uso): ${d.link}`,
  };
}
