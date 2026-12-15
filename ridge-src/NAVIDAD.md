# Navidad 2026

Publicado el 15/12/2026 desde la rama `navidad`.

- `master` (y el tag `original-pre-navidad`) = la tienda tal como estaba antes, precio $89.999.
- `navidad` = adornos navideños + 5% extra ($85.499). Los adornos se apagan solos después del 25/12 (`NAVIDAD_HASTA` en `build.mjs`), pero el precio NO vuelve solo.
- `navidad-precios.json` guarda los precios originales que pisó el 5%.

## Volver a la tienda original

```sh
git checkout navidad
node ridge-src/navidad-precio.mjs volver      # restaura $89.999 (lee navidad-precios.json)
git checkout master
node ridge-src/build.mjs
tiendanube theme diff --theme-id 14488681      # debería mostrar header.json y footer.json
tiendanube theme push --theme-id 14488681 --yes
```

## Volver a poner Navidad

```sh
git checkout navidad
node ridge-src/build.mjs
tiendanube theme push --theme-id 14488681 --yes
node ridge-src/navidad-precio.mjs aplicar
```
