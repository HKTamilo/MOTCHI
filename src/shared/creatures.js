// Dibuja cualquier especie a partir de su ficha (Catalog.SPECIES[id].look), píxel a píxel.
(() => {
  const mix = (hex, to, k) => {
    const [a, b] = [hex, to].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
    return `#${a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
  };
  const shades = (c) => [mix(c, '#ffffff', 0.38), c, mix(c, '#2a1540', 0.26)];

  const SHAPES = {
    round: { cy: 20.5, rx: 9.5, ry: 8.5, eye: 4, face: 20 },
    wide: { cy: 20.5, rx: 11.5, ry: 8.5, eye: 5, face: 20 },
    tall: { cy: 19, rx: 8, ry: 10, eye: 3, face: 17 },
    blob: { cy: 22, rx: 10.5, ry: 7.5, eye: 4, face: 21 },
    ghost: { cy: 17, rx: 9, ry: 9.5, eye: 3, face: 16 },
    box: { cy: 19.5, rx: 9.5, ry: 8, eye: 4, face: 18 },
    mush: { cy: 23, rx: 7, ry: 6, eye: 3, face: 23 },
    octo: { cy: 17.5, rx: 9.5, ry: 8.5, eye: 4, face: 18 },
  };

  const EARS = {
    cat(g, t, c, i) {
      for (let k = 0; k < 6; k++) { g.rect(7, t - 3 + k, k + 1, 1, c); g.rect(24 - k, t - 3 + k, k + 1, 1, c); }
      g.rect(8, t, 2, 2, i); g.rect(22, t, 2, 2, i);
    },
    fox(g, t, c, i) {
      for (let k = 0; k < 8; k++) { g.rect(6, t - 5 + k, Math.min(6, k + 1), 1, c); g.rect(26 - Math.min(6, k + 1), t - 5 + k, Math.min(6, k + 1), 1, c); }
      g.rect(6, t - 5, 1, 2, i); g.rect(25, t - 5, 1, 2, i); g.rect(7, t - 1, 2, 3, i); g.rect(23, t - 1, 2, 3, i);
    },
    bear(g, t, c, i) {
      for (const x of [8.5, 22.5]) { g.ellipse(x, t + 1.5, 3.5, 3.5, c); g.ellipse(x, t + 1.5, 1.6, 1.6, i); }
    },
    bunny(g, t, c, i) {
      for (const x of [10, 18]) { g.rect(x + 1, t - 9, 2, 1, c); g.rect(x, t - 8, 4, 11, c); g.rect(x + 1, t - 6, 2, 7, i); }
    },
    frog(g, t, c) {
      for (const x of [10.5, 20.5]) g.ellipse(x, t + 1, 3, 3, c);
    },
    horns(g, t, c, i) {
      g.rows(7, t - 4, ['i....', 'ii...', '.ii..', '.iii.', '..iii', '..iii'], { i });
      g.rows(20, t - 4, ['....i', '...ii', '..ii.', '.iii.', 'iii..', 'iii..'], { i });
    },
    gills(g, t, c, i) {
      for (const [y, l] of [[0, 4], [5, 5], [10, 4]]) {
        g.rect(7 - l, t + 3 + y, l + 2, 2, i); g.rect(23, t + 3 + y, l + 2, 2, i);
        g.rect(6 - l, t + 1 + y, 2, 3, i); g.rect(24 + l, t + 1 + y, 2, 3, i);
      }
    },
    antenna(g, t, c, i) { g.rect(15, t - 4, 2, 5, '#8b95a9'); g.rect(14, t - 7, 4, 4, i); },
    crest(g, t, c, i) { g.rows(12, t - 5, ['...ii...', '.i.ii.i.', '.iiiiii.', '..iiii..', '..iiii..', '...ii...'], { i }); },
    unicorn(g, t, c, i, frame) {
      EARS.cat(g, t, c, i);
      g.rows(14, t - 7, ['.y..', '.y..', '.yo.', '.yy.', 'oyy.', 'yyo.', 'yyyy', 'yyyy'], { y: '#ffe07a', o: '#e9b13c' });
      ['#ff6b8a', '#ffb347', '#ffe66b', '#74dba0', '#6bb8ff', '#b48cff'].forEach((m, k) => g.rect(4 + (k > 3 ? 0 : 1), t + 2 + k * 2, 4, 2, m));
    },
    none() {},
  };

  const TAILS = {
    cat(g, b, c, i, f) { g.rows(24, 16 + b, f % 2 ? ['...cc', '..cc.', '..cc.', '.cc..', 'cc...', 'c....'] : ['..cc.', '..cc.', '...cc', '..cc.', 'ccc..', 'c....'], { c }); },
    fox(g, b, c, i, f) { const y = f % 2; g.ellipse(26, 21 + y, 3.6, 5, c); g.ellipse(26.5, 17.5 + y, 2.4, 2.6, i); },
    twin(g, b, c, i, f) { TAILS.fox(g, b, c, i, f); g.ellipse(5, 21 + (f % 2), 3.6, 5, c); g.ellipse(4.5, 17.5 + (f % 2), 2.4, 2.6, i); },
    puff(g, b, c, i) { g.ellipse(25.5, 24 + b, 2.4, 2.4, i); },
    dragon(g, b, c, i, f) { g.rows(23, 19 + (f % 2), ['....ii', '...iii', '...cii', '..ccc.', 'cccc..', 'ccc...'], { c, i }); },
    none() {},
  };

  function recolor(g, colors, fn) {
    for (let y = 0; y < g.h; y++) {
      for (let x = 0; x < g.w; x++) {
        const c = g.get(x, y);
        if (!colors.includes(c)) continue;
        const next = fn(x, y);
        if (next) g.set(x, y, next);
      }
    }
  }

  const MARKS = {
    stripes: (x, y, s) => (y < s.cy - 1 && (x === 15 || x === 16 || x === 12 || x === 19) && y < s.cy - (x === 12 || x === 19 ? 6 : 4)) || ((x < 9 || x > 22) && (y % 3 === 0)),
    spots: (x, y) => [[10, 15], [20, 14], [22, 22], [9, 23], [15, 26]].some(([a, b]) => Math.hypot(x - a, y - b) < 1.8),
    patches: (x, y, s) => Math.hypot(x - (15.5 - s.eye), y - s.face) < 3.2 || Math.hypot(x - (16 + s.eye), y - s.face) < 3.2,
    muzzle: (x, y, s) => y > s.face + 0.5 && Math.abs(x - 15.5) < 8.5 - Math.abs(x - 15.5) * 0.1,
    stars: (x, y) => (x * 7 + y * 13) % 23 === 0,
    ribs: (x) => x % 4 === 1,
    panel: (x, y, s) => x > 8 && x < 23 && y > s.cy - 6 && y < s.cy + 4,
  };

  function draw(Grid, look, o, { hat, face, INK }) {
    const g = new Grid();
    const sh = SHAPES[look.shape || 'round'];
    const beat = o.frame % 2;
    const s = o.held ? 0 : beat;
    const top = Math.round(sh.cy - sh.ry) + s;
    let color = look.c;
    if (look.glitch) color = ['#ff3d81', '#2de2e6', '#f6f740', '#7a5cff'][o.frame % 4];
    const skin = shades(color);
    const inner = look.inner || skin[0];
    const limb = look.limb || skin[2];

    if (look.wings) {
      const up = o.held || beat ? 0 : 2;
      const w = { w: look.wings };
      g.rows(0, 11 + up, ['ww......', 'wwww....', '.wwwww..', '.wwwwwww', '..wwwwww', '..ww.www', '......ww'], w);
      g.rows(24, 11 + up, ['......ww', '....wwww', '..wwwww.', 'wwwwwww.', 'wwwwww..', 'www.ww..', 'ww......'], w);
    }
    TAILS[look.tail || 'none'](g, s, skin[1], inner, o.frame);

    if (look.shape === 'ghost') {
      const f = beat;
      for (let x = 7; x <= 24; x++) g.rect(x, 17 + s, 1, 9 + ((x + f * 2) % 6 < 3 ? 2 : 0), skin[1]);
    } else if (look.shape === 'octo') {
      for (let i = 0; i < 5; i++) g.rect(7 + i * 4, 23, 3, 5 + ((i + beat) % 2), i % 2 ? skin[2] : skin[1]);
    } else if (look.shape !== 'blob') {
      const step = o.walking ? beat : 0;
      const y = o.held ? 29 : 28;
      g.rect(11, y - (step ? 1 : 0), 4, 2, limb);
      g.rect(18, y - (o.walking && !step ? 1 : 0), 4, 2, limb);
    }

    EARS[look.ears || 'none'](g, top, look.earC || skin[1], inner, o.frame);
    if (look.shape === 'box') {
      g.rect(6, top + 1, 20, 15 - s, skin[1]);
      g.rect(7, top, 18, 17 - s, skin[1]);
      g.rect(7, top, 18, 2, skin[0]);
      g.rect(7, top + 15 - s, 18, 2, skin[2]);
      g.rect(4, 19 + s, 2, 5, inner); g.rect(26, 19 + s, 2, 5, inner);
    } else {
      g.ellipse(15.5, sh.cy + s / 2, sh.rx, sh.ry - s / 2, skin);
    }
    if (look.mark) recolor(g, skin, (x, y) => MARKS[look.mark[0]](x, y - s, sh) && look.mark[1]);
    if (look.belly) g.ellipse(15.5, sh.cy + sh.ry * 0.62 + s / 2, sh.rx * 0.58, sh.ry * 0.36, look.belly);
    if (look.shape === 'mush') { // sombrero de hongo
      g.ellipse(15.5, 15 + s, 11.5, 7, shades(look.cap));
      for (let x = 0; x < 32; x++) for (let y = 18 + s; y < 23 + s; y++) if (g.get(x, y) && Math.hypot((x - 15.5) / 7, (y - 23) / 6) > 1) g.set(x, y, null);
      for (const [x, y] of [[10, 13], [17, 10], [21, 15]]) g.ellipse(x, y + s, 1.8, 1.6, '#fff4e0');
    }
    if (look.flower) { g.rows(12, top - 3, ['.p.p.', 'ppypp', '.ppp.'], { p: look.flower, y: '#ffe07a' }); }
    if (look.aura) { // chispas alrededor
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.28 + (o.frame % 8) * 0.4;
        g.set(15.5 + Math.cos(a) * 14, 18 + Math.sin(a) * 11, look.aura);
      }
    }
    if (o.held && look.shape !== 'ghost') { g.rect(Math.round(15 - sh.rx), 17, 2, 3, skin[1]); g.rect(Math.round(15 + sh.rx), 17, 2, 3, skin[1]); }
    if (o.hat) hat(g, o.hat, top, sh.rx);
    g.outline(INK);
    face(g, sh, s, { ...o, beak: look.beak, eyeColor: look.eyes });
    if (look.glitch && beat) for (let y = top + 3; y < 28; y += 5) for (let x = 0; x < 29; x++) g.set(x, y, g.get(x + 3, y));
    return g;
  }

  globalThis.Creatures = { draw };
})();
