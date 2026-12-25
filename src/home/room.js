// La habitación (128×90) y todo lo que se le puede poner. Para agregar un objeto: una línea en DECOR y su dibujo aquí.
(() => {
  const { Grid, INK } = Art;
  const LINE = '#4b3038';
  const BRASS = ['#ffe3a3', '#d9a94e', '#96682a'];
  const WOOD = ['#b8794e', '#8a5234', '#5a3222'];
  const DARKWOOD = ['#7d4b38', '#573026', '#381d19'];

  const WALLS = {
    'pared-lisa'(R) {
      R(0, 0, 128, 60, '#b9cfc6'); for (let i = 0; i < 40; i++) R((i * 37) % 128, (i * 53) % 38, 2, 1, '#c3d7cf');
      R(0, 39, 128, 1, '#e6f0e6'); R(0, 40, 128, 17, '#8fb0a8'); R(0, 40, 128, 1, '#79998f');
      for (let x = 3; x < 128; x += 18) { R(x, 43, 14, 11, '#7f9f97'); R(x + 1, 44, 13, 10, '#9dbbb2'); R(x + 1, 44, 12, 9, '#8fb0a8'); }
    },
    'pared-rayas'(R) {
      R(0, 0, 128, 60, '#f3d2ae'); for (let x = 0; x < 128; x += 16) { R(x, 0, 8, 60, '#e9b48a'); R(x, 0, 1, 60, '#fbe6cb'); R(x + 7, 0, 1, 60, '#fbe6cb'); R(x + 11, 0, 1, 60, '#ecc49c'); }
      R(0, 40, 128, 17, '#fff3df'); R(0, 40, 128, 1, '#d9b48c'); for (let x = 6; x < 128; x += 8) R(x, 42, 1, 14, '#e8d2b4');
    },
    'pared-lunares'(R) {
      R(0, 0, 128, 60, '#7fc4b8'); for (let y = 4; y < 60; y += 10) for (let x = y % 20 === 4 ? 4 : 12; x < 128; x += 16) { R(x + 1, y, 3, 5, '#d8f3ec'); R(x, y + 1, 5, 3, '#d8f3ec'); R(x + 1, y + 1, 2, 1, '#ffffff'); }
    },
    'pared-noche'(R, frame) {
      for (let i = 0; i < 6; i++) R(0, i * 10, 128, 10, ['#191d48', '#1f2454', '#262c61', '#2d346d', '#363d79', '#404886'][i]);
      for (let i = 0; i < 46; i++) R((i * 47) % 128, (i * 23) % 50, 1, 1, (i + frame) % 7 ? '#8f98d4' : '#ffffff');
      for (const [x, y] of [[12, 12], [96, 9], [115, 26]]) { R(x, y - 1, 1, 3, '#fff3b8'); R(x - 1, y, 3, 1, '#fff3b8'); }
      for (let x = 0; x < 128; x++) R(x, 56 - Math.round(5 + Math.sin(x / 9) * 3 + Math.sin(x / 4) * 1.5), 1, 12, '#151a3f');
    },
    'pared-palacio'(R) {
      R(0, 0, 128, 60, '#7d2f43'); for (let y = 0; y < 40; y += 12) for (let x = y % 24 ? 0 : 8; x < 128; x += 16) { R(x + 3, y + 1, 2, 9, '#97455a'); R(x + 1, y + 3, 6, 2, '#97455a'); R(x, y + 6, 8, 1, '#97455a'); R(x + 3, y + 4, 2, 2, '#d9a94e'); }
      R(0, 39, 128, 1, BRASS[0]); R(0, 40, 128, 17, '#4d1c30'); R(0, 40, 128, 1, BRASS[2]); for (let x = 3; x < 128; x += 18) { R(x, 43, 14, 11, BRASS[2]); R(x + 1, 44, 12, 9, '#5c2439'); }
    },
    'pared-ladrillo'(R) {
      R(0, 0, 128, 60, '#7c4038'); for (let y = 0; y < 10; y++) for (let x = -1; x < 10; x++) { const px = x * 14 + (y % 2) * 7; const k = (x * 5 + y * 3 + 9) % 4; R(px, y * 6, 13, 5, ['#b9685a', '#a95a4e', '#c27465', '#b06052'][k]); R(px, y * 6, 13, 1, ['#d08775', '#c27465', '#d99583', '#c97f6e'][k]); }
    },
  };

  const FLOORS = {
    'piso-madera'(R) {
      const planks = [['#a9704a', '#b9805a'], ['#a06843', '#b07852'], ['#b27a53', '#c28a63'], ['#99613e', '#a9714c']];
      for (let y = 0; y < 5; y++) { for (let x = (y % 2) * 16 - 22, i = y; x < 128; x += 32, i += 3) { const [c, hi] = planks[i % 4]; R(x, 60 + y * 6, 32, 6, c); R(x, 61 + y * 6, 32, 1, hi); R(x + 7, 63 + y * 6, 9, 1, 'rgba(80,40,24,.25)'); R(x + 19, 64 + y * 6, 6, 1, 'rgba(80,40,24,.18)'); R(x, 60 + y * 6, 1, 6, '#7d4c31'); } R(0, 60 + y * 6, 128, 1, '#875436'); }
    },
    'piso-damero'(R) { for (let y = 0; y < 5; y++) for (let x = 0; x < 16; x++) { const on = (x + y) % 2; R(x * 8, 60 + y * 6, 8, 6, on ? '#f3ecdf' : '#39425f'); R(x * 8, 60 + y * 6, 8, 1, on ? '#ffffff' : '#4d5879'); } },
    'piso-cesped'(R) { R(0, 60, 128, 30, '#6fb05a'); for (let y = 0; y < 5; y++) R(0, 60 + y * 6, 128, 3, '#78ba61'); for (let i = 0; i < 90; i++) { const [x, y] = [(i * 37) % 128, 61 + ((i * 17) % 27)]; R(x, y, 1, 3, '#4f9147'); R(x + 1, y + 1, 1, 2, '#93d077'); if (i % 11 === 0) { R(x - 1, y, 3, 1, '#ffffff'); R(x, y - 1, 1, 3, '#ffffff'); R(x, y, 1, 1, '#ffd04a'); } } },
    'piso-marmol'(R) { for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) { const px = x * 24 - (y % 2) * 12; R(px, 60 + y * 10, 24, 10, '#e4e6ee'); R(px, 60 + y * 10, 24, 1, '#ffffff'); R(px, 60 + y * 10, 1, 10, '#b7bccd'); for (let i = 0; i < 12; i++) R(px + 4 + i, 62 + y * 10 + ((i * 7 + x) % 4) + i / 3, 1, 1, '#c3c8d8'); R(px - 1, 59 + y * 10, 3, 3, '#d9a94e'); } },
  };

  function rug(bands, extra) {
    const g = new Grid(128, 90);
    g.ellipse(64, 79.5, bands[0][1], bands[0][2], 'rgba(40,20,30,.35)');
    for (const [c, rx, ry] of bands) g.ellipse(63.5, 78, rx, ry, c);
    extra?.(g);
    return g;
  }
  const RUGS = {
    'alfombra-redonda': () => rug([['#8f2344', 35, 10], ['#c8324f', 33.5, 9], ['#fff0d6', 29, 7.4], ['#c8324f', 27.5, 6.8], ['#e2566f', 25, 6]], (g) => { for (let i = 0; i < 16; i++) { const q = (i / 16) * Math.PI * 2; g.rect(63 + Math.cos(q) * 20, 78 + Math.sin(q) * 4.6, 2, 1, '#ffd0a0'); } g.ellipse(63.5, 78, 8, 2, '#fff0d6'); g.ellipse(63.5, 78, 5, 1.2, '#c8324f'); }),
    'alfombra-arcoiris': () => rug([['#b8323a', 37, 10.8], ['#e0433f', 36, 10], ['#f0903a', 31, 8.5], ['#ffd04a', 26, 7], ['#63b04a', 21, 5.5], ['#3f7fd9', 16, 4], ['#8a62c9', 11, 2.5]]),
    'alfombra-persa'() {
      const g = new Grid(128, 90);
      for (let y = 0; y < 18; y++) { const o = Math.round(y * 0.6); g.rect(34 - o, 69 + y, 60 + o * 2, 1, '#1f3a5c'); if (y > 1 && y < 16) g.rect(37 - o, 69 + y, 54 + o * 2, 1, BRASS[1]); if (y > 2 && y < 15) g.rect(38 - o, 69 + y, 52 + o * 2, 1, '#8f2344'); if (y % 2 === 0) { g.rect(31 - o, 69 + y, 3, 1, '#fff0d6'); g.rect(94 + o, 69 + y, 3, 1, '#fff0d6'); } }
      g.ellipse(63.5, 78, 13, 4.5, BRASS[1]); g.ellipse(63.5, 78, 11, 3.6, '#1f3a5c'); g.ellipse(63.5, 78, 5, 1.6, '#fff0d6');
      for (const x of [40, 86]) { g.ellipse(x + 0.5, 78, 4, 2, BRASS[1]); g.ellipse(x + 0.5, 78, 2, 1, '#fff0d6'); }
      return g;
    },
  };

  const frameBox = (R, x, y, w, h) => { R(x + 1, y + 1, w, h + 1, 'rgba(20,16,50,.22)'); R(x, y, w, h, BRASS[1]); R(x, y, w, 1, BRASS[0]); R(x, y, 1, h, BRASS[0]); R(x + 1, y + 1, w - 2, h - 2, BRASS[2]); };
  const PICTURES = {
    'cuadro-montana'(R) {
      frameBox(R, 80, 9, 22, 18); R(82, 11, 18, 14, '#f9b98b'); R(82, 11, 18, 4, '#ffd9a0'); R(94, 13, 3, 3, '#fff3c9');
      for (let i = 0; i < 9; i++) { R(88 - i, 15 + i, i * 2 + 1, 1, i < 3 ? '#ffffff' : '#5c7ea8'); R(88, 15 + i, i + 1, 1, i < 3 ? '#d3def0' : '#46648c'); } for (let i = 0; i < 5; i++) R(96 - i, 19 + i, Math.min(i * 2 + 1, 4 + i), 1, '#7d9cc0'); R(82, 23, 18, 2, '#3c7d54');
    },
    'cuadro-marciano'(R, frame) {
      frameBox(R, 81, 9, 20, 20); R(83, 11, 16, 16, '#141a3a'); for (const [x, y] of [[85, 13], [96, 14], [84, 23], [97, 22]]) R(x, y, 1, 1, '#fff');
      const g = new Grid(11, 8); g.rows(0, 0, ['..g.....g..', '...g...g...', '..ggggggg..', '.gg.ggg.gg.', 'ggggggggggg', 'g.ggggggg.g', 'g.g.....g.g', '...gg.gg...'], { g: '#7ef05a' }); g.blit(R.ctx, 86, 15 + (frame % 4 < 2 ? 0 : 1));
    },
    'cuadro-corazon'(R, frame) {
      const on = frame % 9 !== 0; const g = new Grid(17, 15);
      if (on) for (let i = 4; i > 0; i--) R(82 - i * 2, 11 - i, 17 + i * 4, 14 + i * 2, 'rgba(255,92,147,.07)');
      g.rows(1, 1, ['..ccc...ccc..', '.c...c.c...c.', 'c.....c.....c', 'c...........c', 'c...........c', '.c.........c.', '..c.......c..', '...c.....c...', '....c...c....', '.....c.c.....', '......c......'], { c: on ? '#ffc2d8' : '#8a3557' }); g.outline(on ? '#ff5c93' : '#6b2a45'); g.blit(R.ctx, 82, 11);
    },
    'cuadro-oceano'(R, frame) {
      frameBox(R, 80, 9, 22, 18); R(82, 11, 18, 6, '#ffcf9a'); R(90, 13, 5, 4, '#ff8a5c'); R(82, 17, 18, 8, '#2f7f9f'); for (let i = 0; i < 6; i++) R(82 + ((i * 7 + Math.floor(frame / 3)) % 16), 18 + i, 3, 1, '#9be0e6');
      R(85, 17, 7, 2, '#7a3b2a'); R(88, 11, 1, 6, '#5a2a20'); R(89, 12, 3, 4, '#fff6e4'); R(86, 13, 2, 3, '#f0e0c4');
    },
  };

  const once = {};
  const still = (id, w, h, paint) => (ctx, x, y) => { if (!once[id]) { const g = new Grid(w, h); paint(g); g.outline(LINE); once[id] = g.canvas(); } ctx.drawImage(once[id], x, y); };
  const glow = (R, x, y, r, rgb, o = 0.07) => { for (let i = 5; i > 0; i--) { const d = Math.round((r * i) / 5); for (let k = -d; k < d; k++) { const w = Math.round(Math.sqrt(d * d - (k + 0.5) ** 2)); R(x - w, y + k, w * 2, 1, `rgba(${rgb},${o})`); } } };

  const plant = still('planta', 34, 48, (g) => {
    const leaf = (x, y, dx, dy, c) => { for (let i = 0; i <= 14; i++) { const t = i / 14; const w = Math.sin(t * Math.PI) * 3.4; g.ellipse(x + dx * t, y + dy * t - Math.sin(t * Math.PI) * 4, Math.max(0.6, w), Math.max(0.6, w * 0.7), c); } g.line(x, y, x + dx * 0.9, y + dy * 0.9 - 2, '#2d6549'); };
    leaf(17, 32, -13, -8, '#4f9a62'); leaf(17, 32, 13, -8, '#3f8260'); leaf(17, 32, -10, -20, '#6fbb85'); leaf(17, 32, 10, -21, '#4f9a62'); leaf(17, 32, 1, -28, '#8ed29b');
    g.box(8, 31, 18, 4, ['#fff6e4', '#e8dcc4', '#c4b290']); for (let i = 0; i < 10; i++) g.rect(9 + i * 0.25, 35 + i, 16 - i * 0.5, 1, '#d9cbb0'); for (let i = 0; i < 9; i++) g.rect(21 - i * 0.2, 35 + i, 3, 1, '#b7a588'); g.rect(10, 38, 12, 1, BRASS[1]);
  });
  const LEFT = {
    'izq-planta'(R) { plant(R.ctx, 2, 28); },
    'izq-lampara'(R) {
      glow(R, 20, 36, 26, '255,226,150');
      still('lampara', 28, 54, (g) => { for (let i = 0; i < 13; i++) { const w = 9 + i * 0.95; g.rect(14 - w / 2, 2 + i, w, 1, i < 1 || i > 11 ? BRASS[1] : i % 3 ? '#ffe3a3' : '#ffd98a'); g.rect(14 + w / 4, 2 + i, w / 5, 1, i > 11 ? BRASS[2] : '#f5c06a'); } g.rect(13, 15, 2, 31, BRASS[1]); g.rect(14, 15, 1, 31, BRASS[2]); g.ellipse(13.5, 24, 2, 2, BRASS); g.box(7, 46, 14, 3, BRASS); g.line(18, 15, 18, 20, BRASS[0]); })(R.ctx, 6, 23);
    },
    'izq-libros'(R) {
      still('libros', 34, 54, (g) => {
        g.box(1, 1, 31, 50, WOOD); g.rect(1, 1, 2, 50, WOOD[0]); g.rect(30, 1, 2, 50, WOOD[2]); const cols = [['#e8677c', '#b3334d'], ['#6f9ff0', '#3a62b8'], ['#ffd884', '#d9a03e'], ['#6fd0b8', '#2f8f7c'], ['#c9a6ff', '#7a4fd0'], ['#fff0d6', '#d6bf98']];
        for (let r = 0; r < 4; r++) { const y = 4 + r * 12; g.rect(4, y, 25, 10, '#35201a'); g.rect(4, y + 10, 25, 1, WOOD[0]); for (let i = 0; i < 8; i++) { if ((i + r * 3) % 9 > 6) continue; const h = 6 + ((i * 5 + r) % 4); const [hi, c] = cols[(i * 2 + r * 3) % 6]; g.rect(4 + i * 3, y + 10 - h, 3, h, c); g.rect(4 + i * 3, y + 10 - h, 1, h, hi); g.rect(4 + i * 3, y + 12 - h, 3, 1, BRASS[0]); } }
        g.ellipse(26, 11, 2, 2, ['#bfeaff', '#4a9ccc', '#22527e']); g.rect(23, 45, 5, 4, '#e8dcc4'); g.ellipse(25, 43, 2.4, 2, '#6fbb85');
      })(R.ctx, 2, 20);
    },
    'izq-gato'(R, frame) { // torre para gatos con inquilino
      still('gato', 34, 52, (g) => {
        g.box(2, 44, 28, 5, ['#e8c9a0', '#c9a274', '#9a7750']); g.rect(14, 12, 5, 33, '#d8b98a'); for (let y = 13; y < 44; y += 2) g.rect(14, y, 5, 1, '#b08d5e'); g.box(1, 28, 16, 3, ['#ff9db4', '#d9607d', '#9c3a55']); g.box(8, 10, 22, 4, ['#ff9db4', '#d9607d', '#9c3a55']); g.line(4, 31, 4, 36, '#fff0d6'); g.ellipse(4.5, 38, 2, 2, BRASS);
        g.ellipse(20, 6, 7, 4, ['#6a7299', '#474e74', '#2c3150']); g.tri(12, 4, 13, 0, 16, 3, '#474e74'); g.tri(17, 3, 20, 0, 20, 4, '#474e74'); g.rect(14, 5, 1, 1, '#ffe14d'); g.rect(17, 5, 1, 1, '#ffe14d');
      })(R.ctx, 2, 22);
      const sway = Math.round(Math.sin(frame / 3) * 2); R(29, 31, 2, 5, '#474e74'); R(29 + sway, 36, 2, 4, '#474e74');
    },
  };
  const RIGHT = {
    'der-compu'(R, frame) {
      glow(R, 109, 42, 17, '108,240,138', 0.05);
      still('compu', 34, 44, (g) => { g.box(1, 27, 31, 3, WOOD); for (const x of [3, 27]) g.box(x, 30, 3, 11, WOOD); g.box(14, 30, 12, 7, WOOD); g.rect(19, 33, 3, 1, BRASS[1]); g.box(5, 2, 21, 18, ['#fffaf0', '#e4dac2', '#b8a98a']); g.rect(7, 4, 17, 13, '#0c2a20'); g.box(3, 20, 25, 6, ['#fffaf0', '#d6cbb0', '#a89878']); g.rect(5, 22, 8, 1, '#a89878'); g.rect(17, 22, 8, 2, '#39425f'); g.rect(23, 18, 2, 1, '#ff5a6e'); g.ellipse(29, 24, 2, 2, '#ff9db4'); })(R.ctx, 93, 30);
      for (let i = 0; i < 5; i++) R(102, 36 + i * 2, 3 + ((i * 5 + Math.floor(frame / 3)) % 10), 1, '#6cf08a'); R(100, 34, 17, 1, 'rgba(255,255,255,.18)');
    },
    'der-pecera'(R, frame) {
      still('pecera', 35, 46, (g) => { g.box(2, 27, 30, 16, WOOD); for (const x of [4, 18]) { g.rect(x, 30, 12, 10, WOOD[2]); g.rect(x + 1, 31, 10, 8, '#9a5f3e'); } g.rect(14, 34, 1, 2, BRASS[0]); g.rect(19, 34, 1, 2, BRASS[0]); g.rect(1, 3, 32, 24, '#d8f3fd'); g.rect(2, 6, 30, 20, '#4fb7d8'); g.rect(2, 6, 30, 5, '#7fd0ee'); g.box(1, 2, 32, 3, ['#5d6985', '#39425f', '#1f2740']); g.rect(2, 23, 30, 3, '#f0cf8a'); for (let i = 0; i < 9; i++) g.rect(3 + i * 3, 23 + (i % 2), 2, 1, '#d9b06a'); g.box(20, 17, 9, 7, ['#e8dcc4', '#b7a588', '#8a7a60']); g.rect(23, 20, 3, 4, '#2a4a5c'); g.tri(20, 17, 24, 13, 28, 17, '#d9607d'); })(R.ctx, 92, 28);
      for (let i = 0; i < 6; i++) { R(97 + Math.round(Math.sin(frame / 4 + i) * 1), 41 + i * 2, 2, 2, i % 2 ? '#2d8a5a' : '#5fc47c'); }
      const fish = (c, hi, y, sp, off) => { const t = (Math.floor(frame / sp) + off) % 40; const right = t < 20; const x = 97 + (right ? t : 40 - t); R(x, y, 5, 3, c); R(x + 1, y - 1, 3, 1, hi); R(x + 1, y + 3, 3, 1, c); R(right ? x - 2 : x + 5, y - 1, 2, 2, c); R(right ? x - 2 : x + 5, y + 2, 2, 2, c); R(right ? x + 4 : x, y + 1, 1, 1, INK); };
      fish('#ff7a3d', '#ffc08a', 40, 2, 0); fish('#ffd04a', '#fff0b0', 46, 3, 21); for (let i = 0; i < 3; i++) R(115 + (i % 2), 50 - ((frame + i * 5) % 15), 1, 1, '#ffffff');
    },
    'der-arcade'(R, frame) {
      glow(R, 109, 38, 20, '110,130,255', 0.06);
      still('arcade', 32, 58, (g) => { for (let y = 1; y < 55; y++) { const x = y < 12 ? 3 : y < 28 ? 5 : y < 34 ? 1 : 4; g.rect(x, y, 29 - x, 1, '#3a2a86'); g.rect(x, y, 2, 1, '#8a78ea'); g.rect(27, y, 2, 1, '#241858'); } g.rect(5, 12, 22, 17, '#120c30'); g.rect(6, 13, 20, 15, '#0b1030'); g.rect(1, 29, 27, 5, '#d9607d'); g.rect(1, 29, 27, 1, '#ff9db4'); g.rect(6, 26, 1, 4, '#dfe5f5'); g.ellipse(6.5, 25, 1.6, 1.6, '#ff4d63'); for (const [x, c] of [[15, '#63f0c8'], [19, '#ffd04a'], [23, '#6db8ff']]) g.rect(x, 30, 2, 2, c); g.rect(9, 38, 14, 12, '#241858'); g.rect(14, 41, 4, 5, BRASS[1]); g.rect(15, 42, 2, 1, INK); g.rect(4, 52, 25, 3, '#241858'); })(R.ctx, 94, 17);
      R(98, 20, 23, 7, frame % 6 < 3 ? '#ffd04a' : '#fff0b0'); R(100, 22, 3, 3, '#d9607d'); R(105, 22, 8, 1, '#d9607d'); R(105, 24, 11, 1, '#d9607d');
      for (let i = 0; i < 4; i++) R(102 + i * 4 + (frame % 8 < 4 ? 0 : 1), 32 + (i % 2) * 3, 2, 2, ['#ff8a5c', '#7ef05a'][i % 2]); R(103 + (frame % 12), 42, 4, 1, '#63f0c8'); R(105 + (frame % 12), 41 - (frame % 6), 1, 2, '#ffffff');
    },
    'der-chimenea'(R, frame) {
      glow(R, 109, 60, 26, '255,140,60', 0.06);
      still('chimenea', 35, 56, (g) => { const S = ['#e8dfcf', '#cdbfa8', '#9f8f78']; g.box(5, 1, 24, 14, S); for (let y = 4; y < 14; y += 4) { g.rect(5, y, 24, 1, S[2]); g.rect(11 + (y % 8), y, 1, 4, S[2]); g.rect(21 - (y % 8), y, 1, 4, S[2]); } g.box(1, 14, 32, 4, WOOD); g.box(3, 18, 28, 35, S); g.rect(7, 25, 20, 28, '#24130f'); g.ellipse(16.5, 26, 9.6, 6, '#24130f'); g.rect(9, 48, 16, 3, WOOD[1]); g.rect(11, 46, 12, 2, WOOD[0]); g.box(1, 52, 32, 2, S); g.rect(5, 10, 3, 4, '#fff6e4'); g.rect(6, 8, 1, 2, '#ffb52e'); g.ellipse(26, 11, 2.4, 2.6, ['#9be0e6', '#3f8fa0', '#255a63']); })(R.ctx, 92, 18);
      for (let i = 0; i < 7; i++) { const h = 7 + ((i * 5 + Math.floor(frame / 1)) % 6); R(102 + i * 2, 65 - h, 2, h, '#ff6a1f'); R(102 + i * 2, 66 - Math.round(h * 0.65), 2, Math.round(h * 0.6), '#ffb52e'); if (i > 1 && i < 5) R(102 + i * 2, 66 - Math.round(h * 0.35), 2, Math.round(h * 0.3), '#fff3b8'); }
    },
  };

  function drawWindow(R, now, dark) {
      const { ctx } = R;
    // Ventana con la hora real
    const h = new Date(now).getHours() + new Date(now).getMinutes() / 60;
    const sky = h < 6 || h >= 20.5 ? '#1c2550' : h < 8 ? '#f7b58c' : h < 18 ? '#8fd3f5' : '#f08a5d';
  const arch = (x, y, w, h, c) => { R(x + 5, y, w - 10, 1, c); R(x + 3, y + 1, w - 6, 1, c); R(x + 2, y + 2, w - 4, 1, c); R(x + 1, y + 3, w - 2, 2, c); R(x, y + 5, w, h - 5, c); };
  arch(41, 6, 30, 30, dark ? '#7d84b8' : '#c9b894'); arch(41, 6, 29, 29, '#fffaf0'); arch(43, 8, 25, 26, sky);
  if (sky === '#1c2550') {
      R(58, 13, 5, 5, '#fdf3c8'); R(57, 13, 3, 3, sky);
      for (const [x, y] of [[47, 14], [52, 20], [63, 25], [48, 28]]) R(x, y, 1, 1, '#fff');
  } else {
      R(47, 13, 5, 5, '#ffe9a0'); R(48, 12, 3, 7, '#ffe9a0'); R(46, 14, 7, 3, '#ffe9a0');
      const cx = 44 + Math.floor(now / 4000) % 17;
      R(cx, 23, 6, 2, '#fff'); R(cx + 1, 22, 3, 1, '#fff');
      R(43, 30, 25, 4, 'rgba(40,90,110,.35)'); R(47, 28, 9, 2, 'rgba(40,90,110,.35)'); R(60, 29, 6, 1, 'rgba(40,90,110,.35)');
  }
  R(55, 8, 1, 26, '#fffaf0'); R(43, 20, 25, 1, '#fffaf0');
  R(38, 35, 35, 2, '#fffaf0'); R(38, 37, 35, 1, '#c9b894');
  R(33, 4, 45, 1, '#ffe3a3'); R(33, 5, 45, 1, '#96682a'); R(32, 3, 2, 4, '#d9a94e'); R(77, 3, 2, 4, '#d9a94e');
  for (const [x, d] of [[34, 1], [69, -1]]) { // cortinas recogidas
      for (let y = 6; y < 44; y++) {
        const w = y < 24 ? 8 - Math.floor((y - 6) / 5) : y < 27 ? 4 : 4 + Math.min(3, Math.floor((y - 26) / 4));
        const left = d > 0 ? x : x + 8 - w;
        R(left, y, w, 1, '#a8324c'); R(d > 0 ? left : left + w - 1, y, 1, 1, '#7a1f38'); R(d > 0 ? left + 2 : left + w - 3, y, 1, 1, '#cf5a70');
      }
      R(d > 0 ? x : x + 4, 24, 4, 2, '#d9a94e');
  }
  if (h >= 8 && h < 18) { // el sol entra y cae en el piso
      for (let i = 0; i < 20; i++) R(48 + i, 61 + i, 24, 1, 'rgba(255,240,190,.2)');
  }
  }

  Art.drawRoom = function drawRoom(ctx, room, now, frame, bare = false) { // bare: sin ventana, para las muestras
    const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    R.ctx = ctx;
    ctx.imageSmoothingEnabled = false;
    const dark = room.pared === 'pared-noche';
    (WALLS[room.pared] || WALLS['pared-lisa'])(R, frame);
    for (let y = 0; y < 5; y++) R(0, y, 128, 1, `rgba(20,16,50,${0.2 - y * 0.04})`);
    R(0, 56, 128, 4, dark ? '#565fa0' : '#f4f1e6');
    R(0, 59, 128, 1, dark ? '#2c325c' : '#c9c3b1');
    (FLOORS[room.piso] || FLOORS['piso-madera'])(R);
    R(0, 60, 128, 1, 'rgba(30,16,30,.3)'); R(0, 61, 128, 1, 'rgba(30,16,30,.15)');

    if (!bare) drawWindow(R, now, dark);
    if (room.izquierda) R(6, 72, 26, 2, 'rgba(31,16,30,.28)');
    if (room.derecha) R(94, 71, 31, 2, 'rgba(31,16,30,.28)');
    PICTURES[room.cuadro]?.(R, frame);
    if (RUGS[room.alfombra]) ctx.drawImage((once[room.alfombra] ||= RUGS[room.alfombra]().canvas()), 0, 0);
    LEFT[room.izquierda]?.(R, frame);
    RIGHT[room.derecha]?.(R, frame);
  };
})();
