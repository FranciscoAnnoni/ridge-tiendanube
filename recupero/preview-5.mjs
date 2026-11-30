// Mail único "5% OFF en la red" para la primera tanda (cupón general cargado a mano en Tiendanube).
import fs from "node:fs";
import path from "node:path";
import { mailDescuento } from "./mails.mjs";
const m = mailDescuento({
  nombre: "Martín",
  descuento: 5,
  cupon: "RED5",
  nota: "Ingresalo en el carrito, en “Cupón de descuento”. Válido por 72 h.",
  preheader: "Tu Red para caja te espera con 5% OFF. Código RED5.",
  productos: [{ nombre: "Red para caja", cantidad: 1, precio: 89999, imagen: "https://dcdn-us.mitiendanube.com/stores/008/278/783/products/designer-8-7ffbbaee7fe9b94c5317903752892685-1024-1024.png" }],
  link: "https://www.ridge.com.ar/productos/red-para-caja/",
  bajaEmail: "si",
});
fs.mkdirSync(path.join(import.meta.dirname, "preview"), { recursive: true });
fs.writeFileSync(path.join(import.meta.dirname, "preview", "red-5.html"), m.html);
console.log(m.asunto);
