// Convierte cualquier imagen en una mascota: quita el fondo, la recorta y la lleva a su tamaño real de pixel art.
(() => {
  const MAX_SIDE = 64;
  const PROMPT = 'Dibuja una mascota en pixel art de 32×32 píxeles, de cuerpo entero y vista de frente. '
    + 'Un solo personaje centrado, con pies visibles, ojos de un color liso, contorno oscuro y como máximo 12 colores. '
    + 'Sin sombra en el suelo, sin texto y con fondo transparente (o blanco liso). Entrégala como PNG. El personaje es: ';

  const far = (d, a, b) => Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]) + Math.abs(d[a + 3] - d[b + 3]);

  function hasBackground({ data }) {
    let clear = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] < 40) clear++;
    return clear < data.length / 4 * 0.02;
  }

  // Borra desde los bordes hacia dentro, así no toca los blancos interiores (ojos, dientes).
  function clearBackground({ data, width: w, height: h }) {
    const seen = new Uint8Array(w * h);
    const stack = [];
    const seeds = [0, w - 1, (h - 1) * w, h * w - 1];
    const like = (p) => data[p * 4 + 3] < 40 || seeds.some((s) => far(ref, p * 4, s * 4) < 30);
    const ref = new Uint8ClampedArray(data);
    const push = (p) => { if (!seen[p] && like(p)) { seen[p] = 1; stack.push(p); } };
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (stack.length) {
      const p = stack.pop();
      data[p * 4 + 3] = 0;
      const x = p % w;
      if (x > 0) push(p - 1);
      if (x < w - 1) push(p + 1);
      if (p >= w) push(p - w);
      if (p < (h - 1) * w) push(p + w);
    }
  }

  // Si el dibujo está ampliado (cada píxel es un bloque de 10×10), encuentra ese 10.
  function blockSize({ data, width: w, height: h }) {
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    const edges = (len, other, index) => {
      const out = [];
      for (let i = 1; i < len; i++) {
        for (let j = 0; j < other; j++) if (far(data, index(i, j) * 4, index(i - 1, j) * 4) > 60) { out.push(i); break; }
      }
      return out;
    };
    const xs = edges(w, h, (x, y) => y * w + x);
    const ys = edges(h, w, (y, x) => y * w + x);
    let g = 0;
    for (const list of [xs, ys]) for (let i = 1; i < list.length; i++) g = gcd(list[i] - list[i - 1], g);
    return { size: g || 1, x: (xs[0] || 0) % (g || 1), y: (ys[0] || 0) % (g || 1) };
  }

  function bounds({ data, width: w, height: h }) {
    let [x0, y0, x1, y1] = [w, h, -1, -1];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] < 40) continue;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  // Cada píxel final es el promedio de los opacos de su celda.
  function shrink(img, b, w, h) {
    const out = new ImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const [sx0, sx1] = [b.x + Math.floor((x * b.w) / w), b.x + Math.max(Math.floor(((x + 1) * b.w) / w), Math.floor((x * b.w) / w) + 1)];
        const [sy0, sy1] = [b.y + Math.floor((y * b.h) / h), b.y + Math.max(Math.floor(((y + 1) * b.h) / h), Math.floor((y * b.h) / h) + 1)];
        let r = 0, g = 0, bl = 0, n = 0;
        for (let j = sy0; j < sy1; j++) {
          for (let i = sx0; i < sx1; i++) {
            const p = (j * img.width + i) * 4;
            if (img.data[p + 3] < 128) continue;
            r += img.data[p]; g += img.data[p + 1]; bl += img.data[p + 2]; n++;
          }
        }
        if (n * 2 < (sx1 - sx0) * (sy1 - sy0)) continue;
        out.data.set([r / n, g / n, bl / n, 255], (y * w + x) * 4);
      }
    }
    return out;
  }

  function process(source, { detail = 0, cut = hasBackground(source), flip = false } = {}) {
    let img = new ImageData(new Uint8ClampedArray(source.data), source.width, source.height);
    const block = blockSize(img);
    if (cut) clearBackground(img);
    if (block.size > 1) {
      const w = Math.floor((img.width - block.x) / block.size) + (block.x ? 1 : 0);
      const h = Math.floor((img.height - block.y) / block.size) + (block.y ? 1 : 0);
      const small = new ImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const at = (i, off, max) => Math.min(max - 1, Math.max(0, Math.floor((off ? off - block.size : 0) + (i + 0.5) * block.size)));
          const p = (at(y, block.y, img.height) * img.width + at(x, block.x, img.width)) * 4;
          small.data.set(img.data.subarray(p, p + 4), (y * w + x) * 4);
        }
      }
      img = small;
    }
    const b = bounds(img);
    if (!b) return null;
    const side = Math.max(b.w, b.h);
    const target = detail || (side <= MAX_SIDE ? side : 48);
    const k = Math.min(1, target / side);
    const w = Math.max(1, Math.round(b.w * k));
    const h = Math.max(1, Math.round(b.h * k));
    const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const ctx = cv.getContext('2d');
    ctx.putImageData(shrink(img, b, w, h), 0, 0);
    if (flip) {
      const copy = Object.assign(document.createElement('canvas'), { width: w, height: h });
      copy.getContext('2d').drawImage(cv, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.setTransform(-1, 0, 0, 1, w, 0);
      ctx.drawImage(copy, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    return cv;
  }

  // Zona del mismo color alrededor de un clic. Devuelve [x, y, ancho, alto] o null si es muy grande.
  function eyeAt(cv, x, y) {
    const { width: w, height: h } = cv;
    const d = cv.getContext('2d').getImageData(0, 0, w, h).data;
    const start = y * w + x;
    if (!d[start * 4 + 3]) return null;
    const seen = new Set([start]);
    const stack = [start];
    let [x0, y0, x1, y1] = [x, y, x, y];
    while (stack.length) {
      const p = stack.pop();
      const px = p % w;
      const py = (p - px) / w;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      if (x1 - x0 + 1 > w * 0.35 || y1 - y0 + 1 > h * 0.35) return null;
      for (const [nx, ny] of [[px - 1, py], [px + 1, py], [px, py - 1], [px, py + 1]]) {
        const n = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen.has(n) || far(d, n * 4, start * 4) > 60) continue;
        seen.add(n);
        stack.push(n);
      }
    }
    return [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  }

  async function read(file) {
    if (!file.type.startsWith('image/')) throw new Error('Ese archivo no es una imagen.');
    if (file.size > 20e6) throw new Error('La imagen pesa más de 20 MB.');
    const bmp = await createImageBitmap(file).catch(() => { throw new Error('No se pudo abrir esa imagen.'); });
    const k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
    const cv = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(bmp.width * k)), height: Math.max(1, Math.round(bmp.height * k)) });
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
    return ctx.getImageData(0, 0, cv.width, cv.height);
  }

  function open(source, fileName, save) {
    const dialog = document.getElementById('importer');
    const q = (id) => document.getElementById(id);
    let result;
    let eyes = [];
    let previews;

    const big = q('imp-big');
    const redraw = () => {
      const s = Skins.sprite(result, eyes);
      previews = s;
      const k = Math.max(1, Math.floor(220 / Math.max(result.width, result.height)));
      big.width = result.width * k;
      big.height = result.height * k;
      const ctx = big.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(result, 0, 0, big.width, big.height);
      ctx.strokeStyle = '#ff2e63';
      ctx.lineWidth = 3;
      for (const [x, y, w, h] of eyes) ctx.strokeRect(x * k, y * k, w * k, h * k);
      q('imp-info').textContent = `${result.width}×${result.height} píxeles${eyes.length ? `, ${eyes.length} ${eyes.length === 1 ? 'ojo marcado' : 'ojos marcados'}` : ''}`;
    };
    const rebuild = () => {
      const next = process(source, { detail: Number(q('imp-detail').value), cut: q('imp-cut').checked, flip: q('imp-flip').checked });
      q('imp-error').textContent = next ? '' : 'Al quitar el fondo no quedó nada. Desmarca "Quitar el fondo".';
      q('imp-save').disabled = !next;
      if (!next) return;
      result = next;
      eyes = [];
      redraw();
    };

    q('imp-name').value = fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 16);
    q('imp-cut').checked = hasBackground(source);
    q('imp-flip').checked = false;
    q('imp-detail').value = '0';
    for (const id of ['imp-cut', 'imp-flip', 'imp-detail']) q(id).onchange = rebuild;
    big.onclick = (e) => {
      const r = big.getBoundingClientRect();
      const x = Math.floor(((e.clientX - r.left) / r.width) * result.width);
      const y = Math.floor(((e.clientY - r.top) / r.height) * result.height);
      const hit = eyes.findIndex(([ex, ey, w, h]) => x >= ex && x < ex + w && y >= ey && y < ey + h);
      if (hit >= 0) eyes.splice(hit, 1);
      else {
        const eye = eyeAt(result, x, y);
        q('imp-error').textContent = eye ? '' : 'Eso es muy grande para ser un ojo. Prueba justo en el centro.';
        if (!eye) return;
        eyes = [...eyes, eye].slice(-4);
      }
      redraw();
    };

    const timer = setInterval(() => {
      if (!previews) return;
      const now = Date.now();
      for (const cv of dialog.querySelectorAll('[data-pose]')) {
        const pose = cv.dataset.pose;
        const ctx = cv.getContext('2d');
        ctx.setTransform(4, 0, 0, 4, 0, 0);
        ctx.clearRect(0, 0, 32, 36);
        Art.drawPet(ctx, 0, 4 - (pose === 'happy' ? Math.abs(Math.sin(now / 160)) * 3 : 0), {
          form: 'cursor', skin: previews, dir: 1, walking: pose === 'walk', mood: pose === 'walk' ? 'calm' : pose,
          frame: Math.floor(now / (pose === 'walk' ? 170 : pose === 'sleep' ? 1100 : 550)), blink: now % 2600 < 160,
        });
      }
    }, 66);
    dialog.onclose = () => clearInterval(timer);
    q('imp-cancel').onclick = () => dialog.close();
    dialog.querySelector('form').onsubmit = async (e) => {
      e.preventDefault();
      const error = await save({ name: q('imp-name').value, png: result.toDataURL('image/png'), eyes });
      if (error) q('imp-error').textContent = error;
      else dialog.close();
    };
    previews = null;
    dialog.showModal();
    rebuild();
  }

  globalThis.Importer = { read, open, process, eyeAt, PROMPT };
})();
