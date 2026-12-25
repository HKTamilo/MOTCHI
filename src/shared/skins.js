// Las imágenes que carga cada persona como mascota.
// Una imagen fija se anima por partes: el cuerpo respira, los pies se alternan y los ojos parpadean.
(() => {
  const STAGE_SCALE = [1, 0.72, 0.86, 1];
  const cache = new Map();

  function closeEyes(src, eyes) {
    const cv = Object.assign(document.createElement('canvas'), { width: src.width, height: src.height });
    const ctx = cv.getContext('2d');
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, src.width, src.height);
    const at = (x, y) => (y * src.width + x) * 4;
    const out = new Uint8ClampedArray(img.data);
    for (const [x, y, w, h] of eyes) {
      const mid = at(x + (w >> 1), y + (h >> 1));
      // El párpado toma, en cada fila, el color que hay justo al lado del ojo.
      for (let j = 0; j < h; j++) {
        const side = [x - 1, x + w].filter((sx) => sx >= 0 && sx < src.width).map((sx) => at(sx, y + j)).find((p) => img.data[p + 3] > 0);
        for (let i = 0; i < w; i++) {
          const from = j === h - 1 ? mid : side ?? mid;
          for (let c = 0; c < 4; c++) out[at(x + i, y + j) + c] = img.data[from + c];
        }
      }
    }
    ctx.putImageData(new ImageData(out, src.width, src.height), 0, 0);
    return cv;
  }

  function sprite(canvas, eyes = []) {
    const { width: w, height: h } = canvas;
    const px = canvas.getContext('2d').getImageData(0, 0, w, h).data;
    let head = 0; // primera fila con dibujo en el tercio central: ahí se apoya el gorro
    scan: for (; head < h - 1; head++) {
      for (let x = Math.floor(w / 3); x < Math.ceil((w * 2) / 3); x++) if (px[(head * w + x) * 4 + 3]) break scan;
    }
    return { canvas, closed: eyes.length ? closeEyes(canvas, eyes) : null, w, h, head };
  }

  function load(custom) {
    const key = custom.id;
    if (!cache.has(key)) {
      cache.set(key, null);
      const img = new Image();
      img.onload = () => {
        const cv = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
        cv.getContext('2d').drawImage(img, 0, 0);
        cache.set(key, sprite(cv, custom.eyes));
      };
      img.src = custom.png;
    }
    return cache.get(key);
  }

  // Una especie del catálogo, un sprite listo, o null mientras la imagen se abre.
  function of(state, id = state.skin) {
    if (Catalog.SPECIES[id]) return id;
    const custom = state.customs.find((c) => c.id === id);
    return custom ? load(custom) : Catalog.START;
  }

  function drawSprite(ctx, x, y, o, s, drawHat) {
    const beat = o.frame % 2;
    const asleep = o.mood === 'sleep';
    const fit = (30 * STAGE_SCALE[Catalog.FORMS[o.form].stage]) / Math.max(s.w, s.h);
    const whole = Math.floor(fit * 4) / 4; // múltiplo exacto si no la achica demasiado
    const u = whole > fit * 0.85 ? whole : fit;
    const src = s.closed && (asleep || o.blink) ? s.closed : s.canvas;
    const feet = Math.max(1, Math.round(s.h * 0.18));
    const half = Math.ceil(s.w / 2);
    const bodyH = s.h - feet;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x + 16, y + 30);
    if (o.dir < 0) ctx.scale(-1, 1);
    if (o.held) ctx.rotate(beat ? 0.09 : -0.09);
    else if (o.walking) ctx.rotate(beat ? 0.045 : -0.03);
    if (asleep) ctx.scale(1.06, beat ? 0.8 : 0.84);
    else if (o.held) ctx.scale(0.95, 1.07);
    else if (o.mood === 'sad') ctx.scale(1.02, 0.94);
    ctx.scale(u, u);
    ctx.translate(-s.w / 2, -s.h);
    const liftL = o.walking && beat ? -1 : 0;
    const liftR = o.walking && !beat ? -1 : 0;
    ctx.drawImage(src, 0, bodyH, half, feet, 0, bodyH + liftL, half, feet);
    ctx.drawImage(src, half, bodyH, s.w - half, feet, half, bodyH + liftR, s.w - half, feet);
    const drop = o.eating || !o.walking ? beat : 0;
    ctx.drawImage(src, 0, 0, s.w, bodyH, 0, drop, s.w, bodyH);
    if (o.hat) {
      ctx.translate(s.w / 2, s.head + drop);
      ctx.scale(1 / u, 1 / u);
      drawHat(ctx, o.hat, Math.min(12, (s.w * u) / 2));
    }
    ctx.restore();
  }

  globalThis.Skins = { of, sprite, drawSprite };
})();
