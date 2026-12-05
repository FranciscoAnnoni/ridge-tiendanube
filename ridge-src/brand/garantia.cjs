// Prepara el sello "Garantía de 30 días": saca el fondo negro de afuera del
// sello (y las líneas sueltas de la captura) y lo deja en 360×360 webp.
// Usa sharp del proyecto Next (../ridge).
// Uso:  node ridge-src/brand/garantia.cjs ../ridge/node_modules/sharp ridge-src/brand/garantia-30-dias-src.png ridge-src/brand/garantia-30-dias.webp

const sharp = require(process.argv[2]);
const [, , , src, out] = process.argv;
(async () => {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const dark = (i) => { const mx = Math.max(data[i], data[i + 1], data[i + 2]), mn = Math.min(data[i], data[i + 1], data[i + 2]); return mx < 60 || mx - mn < 18; };
  const seen = new Uint8Array(W * H);
  const stack = [];
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
  while (stack.length) {
    const p = stack.pop();
    if (seen[p]) continue;
    const i = p * 4;
    if (!dark(i)) continue;
    seen[p] = 1;
    // Borde suave: más oscuro = más transparente.
    const m = Math.max(data[i], data[i + 1], data[i + 2]);
    data[i + 3] = m < 25 || m >= 60 ? 0 : Math.round(((m - 25) / 35) * 255);
    const x = p % W, y = (p / W) | 0;
    if (x > 0) stack.push(p - 1);
    if (x < W - 1) stack.push(p + 1);
    if (y > 0) stack.push(p - W);
    if (y < H - 1) stack.push(p + W);
  }
  // Línea gris de la captura original, arriba a la derecha (fuera del sello).
  for (let y = 0; y < 16; y++) for (let x = Math.floor(W * 0.62); x < W; x++) data[(y * W + x) * 4 + 3] = 0;
  // Bordes de la captura (líneas sueltas): fuera del sello, transparentes.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < 6 || x >= W - 14 || y < 4 || y >= H - 6) data[(y * W + x) * 4 + 3] = 0;
  await sharp(data, { raw: { width: W, height: H, channels: 4 } })
    .trim({ threshold: 1 })
    .resize(360, 360, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 88, alphaQuality: 90 })
    .toFile(out);
  console.log(await sharp(out).metadata().then((m) => `${m.width}x${m.height} ${m.format} alpha=${m.hasAlpha}`));
})();
