// Todo el arte del juego, dibujado píxel a píxel por código. No hay archivos de imagen.
(() => {
  const INK = '#1f2433';
  const SIZE = 32;

  class Grid {
    constructor(w = SIZE, h = SIZE) {
      this.w = w;
      this.h = h;
      this.px = new Array(w * h).fill(null);
    }
    get(x, y) {
      return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.px[y * this.w + x];
    }
    set(x, y, c) {
      x = Math.round(x);
      y = Math.round(y);
      if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c;
    }
    rect(x, y, w, h, c) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
    }
    // c puede ser un color o [claro, base, oscuro] para dar volumen.
    ellipse(cx, cy, rx, ry, c) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
        for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
          const dx = (x - cx) / rx;
          const dy = (y - cy) / ry;
          if (dx * dx + dy * dy > 1) continue;
          const lit = dx * 0.5 + dy;
          this.set(x, y, Array.isArray(c) ? (lit < -0.62 ? c[0] : lit > 0.6 ? c[2] : c[1]) : c);
        }
      }
    }
    rows(x, y, rows, map) {
      rows.forEach((row, j) => [...row].forEach((ch, i) => { if (map[ch]) this.set(x + i, y + j, map[ch]); }));
    }
    // Triángulo relleno.
    tri(ax, ay, bx, by, cx, cy, c) {
      const side = (px, py, qx, qy, x, y) => (x - qx) * (py - qy) - (px - qx) * (y - qy);
      for (let y = Math.floor(Math.min(ay, by, cy)); y <= Math.max(ay, by, cy); y++) {
        for (let x = Math.floor(Math.min(ax, bx, cx)); x <= Math.max(ax, bx, cx); x++) {
          const s = [side(ax, ay, bx, by, x, y), side(bx, by, cx, cy, x, y), side(cx, cy, ax, ay, x, y)];
          if (!(s.some((v) => v < 0) && s.some((v) => v > 0))) this.set(x, y, c);
        }
      }
    }
    // Caja con luz arriba y sombra abajo: c es [claro, base, oscuro].
    box(x, y, w, h, c) {
      this.rect(x, y, w, h, c[1]);
      this.rect(x, y, w, 1, c[0]);
      this.rect(x, y + h - 1, w, 1, c[2]);
    }
    line(x1, y1, x2, y2, c, size = 1) {
      const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
      for (let i = 0; i <= n; i++) this.rect(Math.round(x1 + ((x2 - x1) * i) / n), Math.round(y1 + ((y2 - y1) * i) / n), size, size, c);
    }
    canvas() {
      const cv = Object.assign(document.createElement('canvas'), { width: this.w, height: this.h });
      this.blit(cv.getContext('2d', { willReadFrequently: true }), 0, 0);
      return cv;
    }
    outline(c) {
      const src = this.px.slice();
      const at = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && src[y * this.w + x];
      for (let y = 0; y < this.h; y++) {
        for (let x = 0; x < this.w; x++) {
          if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) this.set(x, y, c);
        }
      }
    }
    blit(ctx, ox, oy, flip = false) {
      for (let y = 0; y < this.h; y++) {
        for (let x = 0; x < this.w; x++) {
          const c = this.px[y * this.w + x];
          if (!c) continue;
          ctx.fillStyle = c;
          ctx.fillRect(ox + (flip ? this.w - 1 - x : x), oy + y, 1, 1);
        }
      }
    }
  }

  // ---------- Mascota ----------
  function hat(g, id, top, rx) {
    if (id === 'gorro-mono') {
      g.rows(18, top - 2, ['rr...rr', 'rrrwrrr', 'rrrwrrr', 'rr...rr'], { r: '#e23d5b', w: '#ffb3c0' });
    } else if (id === 'gorro-gorra') {
      g.rows(9, top - 3, ['....bbbbbb.....', '..bbbbbbbbbb...', '.bbbbwwbbbbbb..', '.bbbbwwbbbbbb..', '.bbbbbbbbbbbbbb', '.......ddddddddd'], { b: '#d9482b', d: '#a33019', w: '#fff3dc' });
    } else if (id === 'gorro-auriculares') {
      const l = Math.round(16 - rx) - 1;
      const r = Math.round(16 + rx) - 1;
      for (let x = l + 1; x <= r; x++) {
        const k = (x - 16) / rx;
        g.rect(x, top + 6 - Math.round(Math.sqrt(Math.max(0, 1 - k * k)) * 8), 1, 2, '#3b4152');
      }
      g.rect(l, top + 6, 3, 6, '#e8534a');
      g.rect(r, top + 6, 3, 6, '#e8534a');
    } else if (id === 'gorro-corona') {
      g.rows(11, top - 5, ['y....y....y', 'yy..yyy..yy', 'yyyyyyyyyyy', 'yyryybyyryy', 'ooooooooooo'], { y: '#ffd447', o: '#dd9f1f', r: '#e23d5b', b: '#3d8fe2' });
    }
  }

  function face(g, sh, s, o) {
    const cx = 16;
    const y = sh.face + s;
    const lx = cx - sh.eye - 1 + (o.look?.x || 0);
    const rx = cx + sh.eye - 1 + (o.look?.x || 0);
    const ey = y - 2 + (o.look?.y || 0);
    if (o.mood === 'sleep' || o.blink) {
      g.rect(lx, y, 2, 1, INK);
      g.rect(rx, y, 2, 1, INK);
    } else if (o.mood === 'happy') {
      g.rows(lx - 1, y - 1, ['.kk.', 'k..k'], { k: INK });
      g.rows(rx - 1, y - 1, ['.kk.', 'k..k'], { k: INK });
    } else {
      for (const x of [lx, rx]) {
        g.rect(x, ey, 2, 3, o.eyeColor || INK);
        g.set(x, ey, '#ffffff');
      }
      if (o.mood === 'sad') {
        g.set(lx - 1, ey - 1, INK); g.set(lx, ey - 2, INK);
        g.set(rx + 2, ey - 1, INK); g.set(rx + 1, ey - 2, INK);
      }
    }
    g.rect(cx - sh.eye - 3, y + 2, 2, 1, '#f2788d');
    g.rect(cx + sh.eye + 1, y + 2, 2, 1, '#f2788d');
    const my = y + 2;
    if (o.beak) {
      g.rect(cx - 2, my - 1, 4, o.eating && o.frame % 2 ? 1 : 2, o.beak);
      g.rect(cx - 1, my + 1, 2, 1, '#c9702a');
    } else if (o.eating) {
      g.rect(cx - 1, my, 2, o.frame % 2 ? 1 : 3, '#8c2438');
    } else if (o.mood === 'happy') {
      g.rect(cx - 2, my, 4, 1, INK);
      g.rect(cx - 1, my + 1, 2, 1, '#e2566f');
    } else if (o.mood === 'sad') {
      g.rows(cx - 2, my + 1, ['.kk.', 'k..k'], { k: INK });
    } else if (o.mood !== 'sleep') {
      g.rows(cx - 2, my, ['k..k', '.kk.'], { k: INK });
    } else {
      g.rect(cx - 1, my + 1, 2, 1, INK);
    }
  }

  function egg(o) {
    const g = new Grid();
    g.ellipse(15.5, 19, 8, 10, ['#fffaf0', '#f3e6cf', '#d6c1a2']);
    for (const [x, y, w] of [[11, 14, 3], [18, 18, 4], [12, 22, 3], [17, 11, 2], [17, 25, 2]]) g.rect(x, y, w, 2, '#d77757');
    const cracks = [[15, 17], [16, 16], [14, 18], [13, 17], [17, 17], [18, 16], [12, 18], [19, 17]];
    for (const [x, y] of cracks.slice(0, (o.crack || 0) * 2)) g.set(x, y, INK);
    g.outline(INK);
    return g;
  }

  function drawHat(ctx, id, rx) {
    const g = new Grid();
    hat(g, id, 10, rx);
    g.outline(INK);
    g.blit(ctx, -16, -10);
  }

  // Ajusta una escala para que cada píxel dibujado ocupe píxeles enteros del lienzo.
  function whole(ctx, scale) {
    const k = ctx.getTransform().a;
    return Math.max(1, Math.round(scale * k)) / k;
  }

  // o: { form, skin, frame, mood, blink, look, walking, eating, held, hat, wear, dir, crack }
  function drawPet(ctx, x, y, o) {
    if (o.form === 'egg') return egg(o).blit(ctx, Math.round(x), Math.round(y));
    if (o.skin === null) return; // la imagen todavía se está abriendo
    if (o.wear && globalThis.Wardrobe && Object.values(o.wear).length) return Wardrobe.draw(ctx, x, y, o); // la vuelve a pedir sin ropa y la viste
    if (typeof o.skin === 'object') return Skins.drawSprite(ctx, x, y, o, o.skin, drawHat);
    if (Catalog.SPECIES[o.skin].draw) return Catalog.SPECIES[o.skin].draw(ctx, x, y, o, drawHat); // especie con dibujo propio
    const small = Catalog.FORMS[o.form].stage === 1 ? whole(ctx, 0.75) : 1;
    const grid = Creatures.draw(Grid, Catalog.SPECIES[o.skin].look, o, { hat, face, INK });
    ctx.save();
    ctx.translate(Math.round(x) + 16 * (1 - small), Math.round(y) + 30 * (1 - small));
    ctx.scale(small, small);
    grid.blit(ctx, 0, 0, o.dir < 0);
    ctx.restore();
  }

  // ---------- Iconos de 10×10 ----------
  const PAL = {
    k: INK, w: '#ffffff', r: '#e0433f', g: '#63b04a', G: '#3c7d34', b: '#3f7fd9', y: '#ffd04a', o: '#f0903a',
    n: '#a2683a', N: '#6e4326', p: '#f58aa2', s: '#c3cad6', d: '#7a8496', D: '#4a5264', l: '#a5dcf5', c: '#f7e3b8',
    v: '#8a62c9', t: '#3fb8a8',
  };
  const ICONS = {
    brillo: ['....y.....', '....y.....', '...yyy....', '.yyywyyy..', '...yyy....', '....y.....', '....y.....', '..........', '..........', '..........'],
    burbuja: ['..........', '...lll....', '..lw..l...', '..l...l...', '..l...l...', '...lll....', '..........', '..........', '..........', '..........'],
    zeta: ['..........', '..wwwww...', '.....w....', '....w.....', '...w......', '..wwwww...', '..........', '..........', '..........', '..........'],
  };

  function drawIcon(ctx, id, x, y, scale = 1) {
    if (globalThis.Things?.has(id)) { // comidas y tesoros: 20×20, al mismo tamaño que los de 10×10
      const smooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(Things.get(id), Math.round(x), Math.round(y), 10 * scale, 10 * scale);
      ctx.imageSmoothingEnabled = smooth;
      return;
    }
    const rows = ICONS[id];
    if (!rows) return;
    rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (!PAL[ch]) return;
      ctx.fillStyle = PAL[ch];
      ctx.fillRect(Math.round(x) + i * scale, Math.round(y) + j * scale, scale, scale);
    }));
  }

  globalThis.Art = { Grid, whole, drawPet, drawIcon, SIZE, INK };
})();
