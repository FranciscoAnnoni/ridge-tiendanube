# Ridge — tema de Tiendanube

Este repo es el código de la tienda **en vivo** de Ridge: <https://www.ridge.com.ar>
(también `ridge4.mitiendanube.com`). La tienda está hosteada en **Tiendanube**: no hay servidor
propio ni Vercel. Lo que se edita acá es el tema **"Ridge F"**, y se sube con la CLI de Tiendanube.

| Dato | Valor |
| --- | --- |
| Tienda (store id) | 8278783 |
| Tema publicado | "Ridge F" — theme id **14488681** |
| Tema base | Ipanema (sectionable), **sin fork** |
| Rama principal | `master` |

> ⚠️ "Ridge F" es el tema **publicado**: cada `push` cambia la tienda real al instante, la ven
> los clientes. No hay borradores (el plan permite 3 temas y están todos usados). Por eso:
> probar en local primero y **siempre** correr `theme diff` antes de `theme push`.

---

## 1. Preparar la compu (una sola vez)

Necesitás:

- **Git** y **Node.js 20.11 o más nuevo** (`node --version`).
- **Un usuario en el admin de Tiendanube de Ridge** con permiso para editar el diseño. Te lo
  da el dueño desde el admin: *Configuración → Usuarios y permisos*.
- **Permiso de escritura en el repo de GitHub** (el dueño te agrega como colaborador en
  *Settings → Collaborators*). Sin eso podés clonar pero no subir cambios a GitHub.

Pasos:

```sh
# 1. Clonar el repo
git clone https://github.com/FranciscoAnnoni/ridge-tiendanube.git
cd ridge-tiendanube

# 2. Instalar la CLI de Tiendanube (deja disponible el comando `tiendanube`)
npm install -g @tiendanube/cli

# 3. Conectarla con la tienda: abre el navegador, entrás con tu usuario de Tiendanube,
#    elegís la tienda Ridge y autorizás. Guarda el acceso en el archivo .nuvem.
tiendanube theme authorize

# 4. Verificar que conecta y que ve el tema "Ridge F" (id 14488681)
tiendanube theme list
```

`.nuvem` tiene las credenciales de la tienda: está en `.gitignore`, **nunca se commitea ni se
comparte**. Cada persona genera el suyo con `theme authorize`. Los scripts de `ridge-src/`
también leen el acceso de ahí.

No hace falta `npm install`: los scripts usan solo Node, sin dependencias.

---

## 2. Cómo está armado (leer antes de editar)

Como el tema no está forkeado, Tiendanube **no deja subir `.tpl`, `.css` ni `.js`**: la CLI solo
sube la configuración del tema y el JSON de cada página. Por eso **todo lo propio de Ridge vive
en `ridge-src/`**, y el script `ridge-src/build.mjs` lo mete dentro de esos JSON:

```
ridge-src/*.css, *.js, *.html, reviews.json
        │
        │  node ridge-src/build.mjs
        ▼
config/settings_data.json  +  templates/**/*.json      ← lo que sube la CLI
        │
        │  tiendanube theme push
        ▼
tienda en vivo (www.ridge.com.ar)
```

Reglas:

- **Editá solo en `ridge-src/`.** `config/` y `templates/` los regenera `build.mjs`: si los
  tocás a mano, el próximo build te pisa los cambios.
- Los `.tpl` de `blocks/`, `sections/`, `layouts/`, `snippets/` son los originales de Ipanema.
  Sirven para ver qué clases/HTML genera el tema, pero **editarlos no cambia nada** en la tienda.
- Límites de Tiendanube: el CSS global (`ridge.css` + `head.html`, minificado) no puede pasar
  de **15.000 caracteres**, y cada bloque de código de **50.000**. Si te pasás, `build.mjs`
  corta con un error que dice cuánto mide.

---

## 3. Qué archivo editar para cada cosa

| Quiero cambiar… | Archivo |
| --- | --- |
| Colores, fuentes, botones, productos por fila, carrito | `ridge-src/build.mjs` (objeto `C` y bloque `settings`) |
| Estilos generales de todo el sitio | `ridge-src/ridge.css` |
| Header (logo, menú) | `ridge-src/header.html` + `ridge-src/header.css` |
| Hero del home (foto, título, tarjeta de oferta) | `ridge-src/hero.html` + `ridge-src/hero.css` |
| Página de producto | `ridge-src/product.css` (+ textos de envío/devoluciones en `build.mjs`, sección `product`) |
| Comportamiento (pop-up de oferta, barra de envío gratis, etc.) | `ridge-src/ridge.js` |
| Reseñas de clientes | `ridge-src/reviews.json` (instrucciones en su campo `_ayuda`), estilo en `reviews.css` |
| Favicon, metas, fuente, imagen para compartir | `ridge-src/head.html` |
| Monto de envío gratis | `FREE_SHIPPING_FROM` en `build.mjs` — **tiene que coincidir** con la promoción del admin (*Marketing → Promociones*): la barra solo informa, el que cobra es Tiendanube |
| Producto destacado / categoría del home | `FEATURED_PRODUCT_ID` y `CATEGORY_ID` en `build.mjs` |
| Orden de las secciones de cada página | `home.order`, `category.order`, `product.order` en `build.mjs` |
| Textos del footer y de la barra de arriba | `build.mjs`, secciones `header` y `footer` |
| Páginas "Nosotros" y "Preguntas frecuentes" | `ridge-src/pages/*.html` → se suben con `node ridge-src/pages.mjs` (ver punto 6) |
| Título/descripción de productos para Google | `ridge-src/seo.mjs` → `node ridge-src/seo.mjs` |
| Imágenes (favicon, compartir, fotos de clientes) | `ridge-src/brand/` → `node ridge-src/brand/upload.mjs` |

Para **agregar una sección nueva** a una página: copiá el patrón de `resenas` en `build.mjs`
(una sección `type: "custom"` con un bloque `type: "code"` que lleva `<style>` + HTML), y sumá su
nombre al `.order` de esa página. Si es mucho CSS, ponelo en un `.css` nuevo dentro de
`ridge-src/` y leelo con `src("archivo.css")`, igual que `reviews.css`.

**No están en este repo** (se cambian a mano en el admin de Tiendanube): productos, precios y
stock; promociones y cupones; medios de pago y envío; título del home para buscadores. El CSS del
checkout no se puede tocar en este plan.

---

## 4. Probar en tu compu antes de subir

Esto arma una copia del sitio real con tus cambios, sin tocar la tienda:

```sh
node prototype/mirror.mjs                                  # baja una copia del sitio real (la primera vez, o para actualizarla)
node ridge-src/build.mjs && node prototype/test-theme.mjs  # aplica tus cambios a esa copia
node prototype/serve.mjs                                   # abrir http://localhost:4000  (versión celular: /celular.html)
```

Cada vez que cambiás algo en `ridge-src/`, repetí la segunda línea y recargá el navegador.

---

## 5. Subir a la tienda (deploy) — paso a paso

```sh
# 0. Traer lo último de GitHub (por si alguien más cambió algo)
git pull

# 1. Armar el tema con tus cambios
node ridge-src/build.mjs

# 2. Ver qué va a cambiar en la tienda real. Leelo: tiene que aparecer SOLO lo que tocaste.
tiendanube theme diff --theme-id 14488681
#    (con --detailed muestra el cambio línea por línea)

# 3. Subir. Impacta en la tienda en vivo apenas termina.
tiendanube theme push --theme-id 14488681 --yes

# 4. Abrir https://www.ridge.com.ar (en compu y en celu) y revisar que se vea bien.

# 5. Guardar el cambio en GitHub, así el repo siempre es igual a lo que está en vivo
git add -A
git commit -m "Qué cambiaste, en una línea"
git push
```

Si en el paso 2 aparecen cambios que **vos no hiciste**, alguien editó el tema desde el panel de
Tiendanube (o subió sin commitear). No subas encima: avisá, o traé lo que está en vivo con
`tiendanube theme pull --theme-id 14488681`, volvé a correr `build.mjs`, y recién ahí mirá el
diff de nuevo.

**Volver atrás** si algo salió mal: `git revert <commit>` (o `git checkout <commit-anterior> -- .`),
`node ridge-src/build.mjs` y `tiendanube theme push --theme-id 14488681 --yes` otra vez.

---

## 6. Cosas que no se suben con `theme push`

Estos scripts hablan directo con la API de Tiendanube y aplican el cambio en el momento (usan el
acceso de `.nuvem`):

- `node ridge-src/pages.mjs` — crea/actualiza las páginas Nosotros y Preguntas frecuentes desde
  `ridge-src/pages/*.html`.
- `node ridge-src/seo.mjs` — título y descripción de productos/categorías para Google
  (título ≤ 60 caracteres terminado en `| Ridge`, descripción ≤ 155).
- `node ridge-src/brand/upload.mjs` — sube favicon e imagen para compartir al CDN y guarda las
  URLs en `brand/urls.json`; `node ridge-src/brand/upload.mjs clientes` sube las fotos de
  `brand/clientes/` (reseñas). Después hay que correr `build.mjs` + `theme push`.

Las imágenes viven como fotos del producto oculto **"[Sistema] Imágenes del sitio — NO BORRAR"**
(id 369264381). No borrarlo ni publicarlo.

---

## 7. Google Analytics 4

Está integrado de forma nativa desde el panel de Tiendanube (*Configuración → Códigos externos →
Google Analytics 4*):

- **Cuenta de Google:** `ridgeargentina4x4@gmail.com`
- **ID de medición:** `G-NFE4HFV7XN`

Tiendanube inyecta `gtag.js` (`LS.store.ga4_measurement_id`) y mide todo el embudo e-commerce
incluido el checkout (`view_item`, `add_to_cart`, `begin_checkout`, `purchase`). **No agregar
`gtag.js` a mano en `ridge-src/head.html`** porque duplicaría los eventos.

---

## Otras carpetas

- `prototype/` — herramientas para la copia local del sitio (punto 4). `prototype/site*` se
  regenera y está en `.gitignore`.
- `recupero/` — borrador de los mails de carrito abandonado. Lo que corre en producción es el
  repo aparte `ridge-recupero` (GitHub Actions + Brevo), no esto.
