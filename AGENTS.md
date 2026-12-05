# Ridge — tema de Tiendanube

Este repo es el código de la tienda **en vivo** de Ridge: <https://www.ridge.com.ar>
(también `ridge4.mitiendanube.com`). La tienda está hosteada en **Tiendanube**; no hay
servidor propio ni Vercel. Lo que se edita acá es el tema **"Ridge F"**.

| Dato | Valor |
| --- | --- |
| Tienda (store id) | 8278783 |
| Tema publicado | "Ridge F" — theme id **14488681** |
| Tema base | Ipanema (sectionable), **sin fork** |
| Rama principal | `master` |

## Cómo está armado

Como el tema no está forkeado, la CLI de Tiendanube **no sube `.tpl`, `.css` ni `.js`**: solo
sube la configuración (`config/settings_data.json`) y el JSON de las páginas/secciones. Por eso
todo lo propio de Ridge vive en `ridge-src/` y se "inyecta" en esos JSON:

- CSS global → `settings.css_code` (límite 15.000 caracteres, se minifica).
- JS global → un bloque de código del footer (límite 50.000 caracteres por bloque).
- Hero del home → bloque de código del home.

Los `.tpl` de `blocks/`, `sections/`, `layouts/`, etc. son los de Ipanema tal como vienen
(sirven de referencia; editarlos no cambia nada en la tienda).

Carpetas:

- `ridge-src/` — fuente de todo lo nuestro (`ridge.css`, `ridge.js`, `header.*`, `hero.*`,
  `reviews.json`, logos en `brand/`). `build.mjs` lo arma dentro de `config/` y las páginas.
- `ridge-src/pages.mjs`, `ridge-src/seo.mjs`, `ridge-src/brand/upload.mjs` — scripts que
  hablan directo con la API de Tiendanube (páginas Nosotros/FAQ, SEO de productos, imágenes al CDN).
- `prototype/` — copia local del sitio real para probar cambios antes de subirlos.
- `recupero/` — mails de carrito abandonado (lo que corre en producción está en el repo
  `ridge-recupero`).

## Cómo se sube a la tienda (deploy)

Se usa la CLI oficial de Tiendanube: `npm i -g @tiendanube/cli` (comando `tiendanube`).

1. **Autorizarse una vez** (abre el navegador y guarda el token en `.nuvem`):

   ```sh
   tiendanube theme authorize
   ```

   `.nuvem` tiene las credenciales de la tienda: está en `.gitignore` y **nunca** se commitea.
   Los scripts de `ridge-src/` también leen el token de ahí.

2. **Armar** el tema a partir de `ridge-src/`:

   ```sh
   node ridge-src/build.mjs
   ```

3. **Ver qué cambiaría** antes de tocar nada en vivo (siempre):

   ```sh
   tiendanube theme diff
   ```

4. **Subir.** "Ridge F" ya es el tema publicado, así que el push impacta directo en la tienda
   real, sin paso de "publicar":

   ```sh
   tiendanube theme push --yes
   ```

   Si la carpeta no quedó vinculada al tema, agregar `--theme-id 14488681` (ver con
   `tiendanube theme current`).

5. Commitear en `master` lo que se subió, para que el repo siempre coincida con la tienda
   (rebuild desde `master` + `theme diff` tiene que dar 0 diferencias).

Otros comandos útiles: `tiendanube theme pull` (bajar lo que está en vivo, por si alguien editó
desde el panel), `tiendanube theme preview` (URL de vista previa).

### Ojo

- El plan permite solo **3 temas y están todos usados**: no se pueden crear borradores/clones
  para probar. Por eso se prueba con el prototipo local (abajo) y se usa `theme diff` antes de
  cada push.
- Cosas que se cargan a mano en el admin de Tiendanube y no viven en este repo: título del home
  para buscadores, promociones (el envío gratis desde `FREE_SHIPPING_FROM` de `build.mjs` tiene
  que coincidir con la promoción del panel), medios de pago y envío.
- El CSS del checkout no se puede tocar en este plan.

## Probar cambios localmente (sin subir)

```sh
node prototype/mirror.mjs                                  # baja una copia del sitio real
node ridge-src/build.mjs && node prototype/test-theme.mjs  # aplica nuestros cambios a la copia
node prototype/serve.mjs                                   # http://localhost:4000 (+ /celular.html)
```

Siempre prototipar sobre esta copia del sitio real, no sobre el viejo prototipo en Next.js
(repo `Rich`), que es un diseño de septiembre y ya no se usa.
