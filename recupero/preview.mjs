// Genera preview/recordatorio.html y preview/descuento.html con datos de ejemplo.
import fs from "node:fs";
import path from "node:path";
import { mailRecordatorio, mailDescuento } from "./mails.mjs";
const d = {
  nombre: "Martín",
  productos: [{ nombre: "Red para caja", cantidad: 1, precio: 89999, imagen: "https://dcdn-us.mitiendanube.com/stores/008/278/783/products/designer-8-7ffbbaee7fe9b94c5317903752892685-1024-1024.png" }],
  total: 89999, link: "https://www.ridge.com.ar/", bajaEmail: "hola@ridge.com.ar",
};
const out = path.join(import.meta.dirname, "preview");
fs.mkdirSync(out, { recursive: true });
for (const [n, m] of [["recordatorio", mailRecordatorio(d)], ["descuento", mailDescuento({ ...d, cupon: "RIDGE10A3F9C2", descuento: 10 })]]) {
  fs.writeFileSync(path.join(out, n + ".html"), m.html);
  console.log(n, "→", m.asunto);
}
