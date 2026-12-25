// Dibujos de La Fábrica: objetos, cintas y máquinas. Todo hecho con código, a 24 píxeles por casilla.
(() => {
  const T = 24;
  const INK = '#1a1c2a';
  const { Grid } = Art;
  const STEEL = ['#eef2f6', '#b6c0ce', '#8592a6', '#566177'];
  const DARK = ['#6d7890', '#4b556b', '#353d52', '#252b3d'];
  const BRASS = ['#ffe9a8', '#e6b84e', '#b8812c', '#7a5220'];
  const TEAL = ['#a8f0e2', '#3fb8a8', '#258176', '#17544f'];
  const RED = ['#ffb0a0', '#e0533f', '#ab3428', '#6e1f1e'];
  const BLUE = ['#bfe0ff', '#4f8fe0', '#2f62ab', '#1d3f75'];
  const VIOLET = ['#e2ccff', '#9a6ae0', '#6a41ab', '#432873'];
  const STONE = ['#e3d9c8', '#b7a98f', '#8c7d68', '#5f5447'];

  // Bloque visto desde arriba, con su cara frontal: c = [luz, tapa, sombra, frente].
  function block(g, x, y, w, h, c, front = 5) {
    g.rect(x + 1, y, w - 2, h, c[1]);
    g.rect(x, y + 1, w, h - 2, c[1]);
    g.rect(x + 1, y, w - 2, 1, c[0]);
    g.rect(x, y + 1, 1, h - front - 1, c[0]);
    g.rect(x + w - 1, y + 1, 1, h - front - 1, c[2]);
    if (!front) { g.rect(x + 1, y + h - 1, w - 2, 1, c[2]); return; }
    g.rect(x, y + h - front, w, front - 1, c[3]);
    g.rect(x + 1, y + h - 1, w - 2, 1, c[3]);
    g.rect(x, y + h - front - 1, w, 1, c[2]);
  }
  const bolts = (g, x, y, w, h, c) => { for (const [i, j] of [[0, 0], [w, 0], [0, h], [w, h]]) g.rect(x + i, y + j, 2, 2, c); };
  function disc(g, cx, cy, r, c) { g.ellipse(cx, cy, r, r, c); }
  function gear(g, cx, cy, r, turn, c, hole = INK) {
    for (let y = -r - 2; y <= r + 2; y++) {
      for (let x = -r - 2; x <= r + 2; x++) {
        const d = Math.hypot(x, y);
        const a = ((Math.atan2(y, x) / (Math.PI * 2) + 1) * 8 + turn) % 1;
        if (d > r + (a < 0.5 ? 1.6 : -0.6)) continue;
        g.set(cx + x, cy + y, d < r * 0.32 ? hole : x + y < -r * 0.7 ? c[0] : x + y > r * 0.8 ? c[2] : c[1]);
      }
    }
  }

  // ---------- Objetos: 12×12 ----------
  const lump = (c) => (g) => { // mineral en trozos
    g.ellipse(4, 7, 3.4, 3, c); g.ellipse(8, 5, 2.8, 2.8, c); g.ellipse(8, 9, 2, 1.6, c);
    g.set(7, 4, c[0]); g.set(3, 6, c[0]); g.set(4, 5, c[0]);
  };
  const disk = (c) => (g) => { // disquete de datos
    g.rect(1, 1, 10, 10, c[1]); g.rect(1, 1, 10, 1, c[0]); g.rect(1, 10, 10, 1, c[2]); g.set(10, 1, null);
    g.rect(4, 1, 5, 3, '#d7deea'); g.rect(7, 1, 1, 2, c[3]); g.rect(3, 6, 6, 5, '#ffffff'); g.rect(4, 7, 4, 1, c[1]); g.rect(4, 9, 3, 1, c[1]);
  };
  const plate = (c) => (g) => { for (let i = 0; i < 6; i++) g.rect(3 - Math.floor(i / 2), 3 + i, 9, 1, i ? c[1] : c[0]); g.rect(1, 9, 9, 1, c[3]); g.line(5, 7, 8, 4, c[0]); };
  const ITEM = {
    silicio: lump(['#e4ecfa', '#93a7cc', '#5d7098']),
    cobre: lump(['#ffd2a6', '#e08148', '#a54f2a']),
    carbon: lump(['#7c8298', '#3a3e50', '#20222f']),
    cuarzo: (g) => { for (const [x, y, h] of [[2, 5, 5], [5, 1, 9], [8, 4, 6]]) { g.rect(x, y + 1, 3, h, '#c79bf2'); g.rect(x, y + 1, 1, h, '#f3e2ff'); g.rect(x + 2, y + 1, 1, h, '#8b5bc4'); g.set(x + 1, y, '#f3e2ff'); } },
    oblea: (g) => { disc(g, 5.5, 5.5, 5, ['#f4f8ff', '#b9c8e2', '#8397bd']); for (let i = 3; i < 9; i += 2) { g.rect(i, 3, 1, 6, '#8fa3c8'); g.rect(3, i, 6, 1, '#8fa3c8'); } g.line(3, 3, 5, 1, '#ffffff'); },
    lamina: plate(['#ffe0bd', '#ec9558', '#b85f33', '#7d3a20']),
    vidrio: (g) => { g.rect(2, 1, 8, 10, '#9fdcf2'); g.rect(3, 2, 6, 8, '#d8f5ff'); g.line(4, 7, 7, 3, '#ffffff'); g.rect(2, 10, 8, 1, '#5fa9c9'); },
    engranaje: (g) => gear(g, 5, 5, 4, 0.2, ['#f1f4f8', '#a5b0c2', '#69758c'], '#30374a'),
    cable: (g) => { for (let i = 0; i < 3; i++) { g.rect(1, 2 + i * 3, 10, 2, '#e98a4a'); g.rect(1, 2 + i * 3, 10, 1, '#ffc794'); } g.rect(3, 1, 1, 10, '#a34f27'); g.rect(8, 1, 1, 10, '#a34f27'); },
    chip: (g) => { g.rect(1, 2, 10, 8, '#3f9a58'); g.rect(1, 2, 10, 1, '#86d694'); g.rect(1, 9, 10, 1, '#256a3c'); g.rect(4, 4, 4, 4, '#20283a'); g.rect(2, 4, 1, 1, '#ffd84f'); g.rect(2, 6, 1, 1, '#ffd84f'); g.rect(9, 4, 1, 3, '#ffd84f'); },
    procesador: (g) => { for (let i = 2; i < 11; i += 2) { g.rect(i, 0, 1, 12, '#e6c25a'); g.rect(0, i, 12, 1, '#e6c25a'); } g.rect(1, 1, 10, 10, '#2f5fb8'); g.rect(1, 1, 10, 1, '#8fc0ff'); g.rect(3, 3, 6, 6, '#c7d3e6'); g.rect(3, 3, 6, 1, '#ffffff'); g.rect(5, 5, 2, 2, '#4f7fd0'); },
    fuselaje: (g) => { g.rect(1, 1, 10, 10, '#e9eef5'); g.rect(1, 8, 10, 3, '#a9b4c6'); g.rect(1, 5, 10, 2, '#e0533f'); for (const [x, y] of [[2, 2], [9, 2], [2, 9], [9, 9]]) g.set(x, y, '#5d6a80'); },
    bala: (g) => { for (let i = 0; i < 3; i++) { g.rect(1 + i * 4, 4, 3, 7, '#e2ac3e'); g.rect(1 + i * 4, 4, 1, 7, '#ffe08a'); g.rect(2 + i * 4, 1, 1, 1, '#d8dfea'); g.rect(1 + i * 4, 2, 3, 2, '#c5593a'); } },
    lingote: (g) => { for (let i = 0; i < 7; i++) { const k = Math.floor(i / 2); g.rect(3 - k, 3 + i, 6 + k * 2, 1, i < 2 ? '#fff2b0' : i < 5 ? '#f2bd3a' : '#b87a1c'); } g.rect(4, 5, 4, 1, '#fffbe0'); },
    oro: lump(['#fff0a0', '#e8b32e', '#9a6a14']),
    aleacion: (g) => { for (const [x, y] of [[1, 6], [3, 1]]) { g.rect(x, y, 8, 5, '#5f7fa8'); g.rect(x, y, 8, 1, '#c4dcf5'); g.rect(x, y + 4, 8, 1, '#354c70'); g.rect(x + 2, y + 2, 3, 1, '#9fbfe2'); } },
    nucleo: (g) => { disc(g, 5.5, 5.5, 5.4, ['#b8f7ff', '#2fb6d8', '#17678c']); disc(g, 5.5, 5.5, 3, '#1c1638'); disc(g, 5.5, 5.5, 2, ['#ffffff', '#ff8af0', '#c03fd0']); g.rect(0, 5, 12, 1, '#e6c25a'); g.rect(5, 0, 1, 12, '#e6c25a'); g.rect(5, 5, 2, 2, '#ffffff'); },
    morado: disk(VIOLET), rojo: disk(RED), verde: disk(['#c9f7b0', '#5cb84f', '#3a8536', '#235523']), azul: disk(BLUE),
  };

  // ---------- Máquinas ----------
  // Cada una dibuja en una caja de w×h píxeles; up = cuánto sobresale por arriba de su base.
  const DRAW = {
    repartidor: { draw(g) { block(g, 1, 1, 22, 22, BRASS, 4); g.rect(5, 4, 14, 12, INK); for (const [x, y, w, h] of [[11, 5, 2, 10], [6, 9, 12, 2]]) g.rect(x, y, w, h, '#ffe9a8'); g.rect(10, 8, 4, 4, '#fff7d8'); } },
    tunel: { draw(g) { block(g, 1, 1, 22, 22, STEEL, 3); g.rect(1, 5, 16, 13, '#15161f'); g.rect(1, 5, 7, 13, '#3b4152'); g.rect(8, 5, 4, 13, '#262a38'); for (let i = 0; i < 5; i++) g.rect(18, 3 + i * 4, 4, 2, i % 2 ? '#2b3040' : '#f2c14a'); } },
    cofre: { draw(g) { block(g, 2, 2, 20, 20, ['#f7cf95', '#c98a4b', '#9b6233', '#6d4122'], 9); g.rect(2, 11, 20, 2, '#e8c15a'); g.rect(10, 10, 4, 6, '#ffe9a8'); g.rect(11, 12, 2, 2, INK); g.rect(4, 4, 16, 1, '#e4ab6c'); g.rect(4, 7, 16, 1, '#a86d39'); } },
    muro: { draw(g) { block(g, 0, 0, 24, 24, ['#d9cff0', '#a99bcb', '#7d6fa3', '#5a4d7d'], 9); for (const [x, y, w] of [[0, 7, 24], [11, 1, 1], [5, 16, 1], [17, 16, 1], [0, 19, 24]]) g.rect(x, y, w, w > 1 ? 1 : 6, '#6b5d92'); } },
    poste: { up: 18, draw(g) { g.rect(10, 8, 4, 30, '#a56b3c'); g.rect(10, 8, 1, 30, '#d79a62'); g.rect(13, 8, 1, 30, '#6e4326'); g.rect(3, 10, 18, 3, '#8a5630'); g.rect(3, 10, 18, 1, '#c08a55'); for (const x of [4, 18]) { g.rect(x - 1, 6, 4, 4, '#7fd6e8'); g.rect(x - 1, 6, 4, 1, '#d8f8ff'); } g.rect(8, 36, 8, 3, '#59616f'); } },
    taladro: { frames: 4, draw(g, f) {
      block(g, 2, 2, 44, 44, BRASS, 7);
      g.rect(8, 7, 32, 28, INK);
      disc(g, 24, 21, 13, ['#5a6378', '#3a4155', '#252a3a']);
      for (let i = 0; i < 3; i++) { const a = (i / 3 + f / 12) * Math.PI * 2; g.line(24, 21, 24 + Math.cos(a) * 11, 21 + Math.sin(a) * 10, i ? '#b6c0ce' : '#eef2f6', 3); }
      disc(g, 24, 21, 4, ['#fff3c4', '#e6b84e', '#a3702a']);
      bolts(g, 4, 4, 38, 30, '#7a5220');
      for (let i = 0; i < 5; i++) g.rect(6 + i * 8, 41, 4, 3, '#2b2130');
    } },
    horno: { frames: 3, hot: true, draw(g, f, on) {
      block(g, 3, 2, 42, 44, STONE, 23);
      for (const [x, y, w] of [[3, 30, 42], [3, 38, 42], [10, 24, 1], [36, 24, 1], [6, 31, 1], [41, 31, 1]]) g.rect(x, y, w, w > 1 ? 1 : 6, '#473e35');
      g.rect(12, 6, 24, 11, '#5f5447'); g.rect(14, 8, 20, 7, on ? '#7a2a1c' : '#2a2630'); if (on) g.rect(17, 10, 14, 3, f % 2 ? '#ff9a3c' : '#ffc45a');
      g.rect(13, 27, 22, 17, '#2a2630'); g.rect(15, 25, 18, 3, '#2a2630'); g.rect(13, 24, 22, 1, '#e3d9c8');
      if (on) { for (let i = 0; i < 9; i++) { const h = 5 + ((i * 5 + f * 7) % 9); g.rect(14 + i * 2, 44 - h, 2, h, '#e0492c'); g.rect(14 + i * 2, 44 - h * 0.6, 2, h * 0.6, '#ff9a3c'); g.rect(14 + i * 2, 44 - h * 0.3, 2, h * 0.3, '#ffe08a'); } }
      for (let i = 0; i < 4; i++) g.rect(15 + i * 5, 34, 1, 10, '#171520');
    } },
    hornoelectrico: { frames: 3, hot: true, draw(g, f, on) {
      block(g, 3, 2, 42, 44, ['#e6eef8', '#9fb2cc', '#6f84a3', '#475a78'], 20);
      g.rect(9, 6, 30, 14, '#232c40'); for (let i = 0; i < 5; i++) g.rect(11 + i * 6, 8, 3, 10, on ? (i + f) % 3 ? '#ff7a3c' : '#ffd070' : '#4b556b');
      g.rect(12, 29, 24, 13, '#1a1f2e'); if (on) { g.rect(14, 31, 20, 9, '#c8452c'); g.rect(16, 33 + (f % 2), 16, 5, '#ffb04a'); g.rect(19, 35, 10, 2, '#fff0b0'); }
      g.rect(38, 30, 4, 4, on ? '#7dff9a' : '#354c70'); bolts(g, 5, 4, 36, 17, '#475a78');
    } },
    laser: { draw(g) { block(g, 4, 10, 40, 36, ['#e2ccff', '#6b5a94', '#4a3d6e', '#30274d'], 9); disc(g, 24, 24, 15, ['#a99bcb', '#6b5d92', '#443a66']); g.rect(8, 39, 32, 3, '#39e0f0'); bolts(g, 6, 12, 34, 22, '#c9b8f0'); } },
    generador: { frames: 4, hot: true, draw(g, f, on) {
      block(g, 2, 4, 44, 42, TEAL, 12);
      g.rect(6, 8, 21, 20, '#17544f'); disc(g, 16, 18, 9, ['#eef2f6', '#8592a6', '#566177']);
      for (let i = 0; i < 4; i++) { const a = (i / 4 + f / 16) * Math.PI * 2; g.line(16, 18, 16 + Math.cos(a) * 7, 18 + Math.sin(a) * 7, INK, 2); }
      disc(g, 16, 18, 2, '#ffe9a8');
      block(g, 31, 0, 11, 26, DARK, 4); g.rect(33, 2, 7, 5, '#12131c');
      g.rect(8, 36, 14, 7, on ? '#ff9a3c' : '#2a2630'); if (on) g.rect(10, 38, 10, 4, f % 2 ? '#ffe08a' : '#ffc45a'); g.rect(12, 36, 1, 7, '#17544f'); g.rect(17, 36, 1, 7, '#17544f');
      g.rows(32, 35, ['..yy', '.yy.', 'yyyy', '.yy.', 'yy..'], { y: on ? '#ffe95a' : '#0f3b38' });
    } },
    panel: { draw(g) { block(g, 1, 1, 46, 46, STEEL, 5); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { g.rect(4 + i * 14, 4 + j * 12, 12, 11, '#234a9e'); g.rect(4 + i * 14, 4 + j * 12, 12, 1, '#6aa2ff'); g.line(6 + i * 14, 12 + j * 12, 13 + i * 14, 6 + j * 12, '#3d6ed0'); } } },
    torreta: { draw(g) { block(g, 4, 10, 40, 36, DARK, 9); disc(g, 24, 24, 15, ['#8592a6', '#566177', '#3b4459']); g.rect(8, 39, 32, 3, '#e0533f'); bolts(g, 6, 12, 34, 22, '#8592a6'); } },
    ensambladora: { frames: 8, draw(g, f) {
      block(g, 2, 2, 68, 68, ['#cfe0ff', '#6f8fc9', '#4a669c', '#304672'], 11);
      g.rect(9, 8, 54, 45, '#1d2438'); g.rect(9, 8, 54, 1, '#0f1322');
      gear(g, 24, 24, 11, f / 8, STEEL); gear(g, 47, 37, 11, 0.5 - f / 8, BRASS);
      bolts(g, 4, 5, 62, 50, '#cfe0ff');
      for (let i = 0; i < 6; i++) g.rect(10 + i * 9, 62, 6, 4, i % 2 ? '#e6b84e' : '#1d2438');
    } },
    laboratorio: { frames: 4, hot: true, draw(g, f, on) {
      block(g, 3, 4, 66, 65, ['#ffffff', '#dfe4ee', '#a9b2c6', '#7b86a0'], 16);
      disc(g, 36, 28, 22, ['#3a2a66', '#2b2050', '#1d1638']);
      const c = on ? ['#f4d8ff', '#b57af0', '#7a45c4'] : ['#a9a4c4', '#7a7598', '#57526f'];
      disc(g, 36, 28, 17, c);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + (on ? f * 0.26 : 0); g.rect(36 + Math.cos(a) * 11, 28 + Math.sin(a) * 9, 3, 3, on ? '#ffffff' : '#c4c0d8'); }
      g.ellipse(29, 19, 5, 3, 'rgba(255,255,255,.75)');
      for (const [x, k] of [[9, '#e0533f'], [28, '#5cb84f'], [47, '#4f8fe0']]) { g.rect(x, 57, 16, 8, '#2b3146'); g.rect(x + 2, 59, on ? 8 + ((f * 3 + x) % 5) : 4, 2, k); g.rect(x + 2, 62, 6, 1, '#7b86a0'); }
    } },
    plataforma: { draw(g) {
      block(g, 2, 2, 116, 116, ['#e6eaf2', '#aab3c4', '#7f8aa0', '#535d73'], 10);
      for (let i = 0; i < 14; i++) for (const y of [5, 100]) g.rect(6 + i * 8, y, 5, 5, i % 2 ? '#f2c14a' : '#2b3040');
      disc(g, 60, 55, 40, ['#6d7890', '#4b556b', '#353d52']); disc(g, 60, 55, 33, '#2a3044');
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; g.rect(59 + Math.cos(a) * 36, 54 + Math.sin(a) * 36, 2, 2, '#f2c14a'); }
      for (const x of [10, 98]) block(g, x, 40, 12, 34, RED, 8);
    } },
  };

  const cache = new Map();
  const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
  // Sprite de una máquina, según cuadro y si está encendida.
  function machine(k, f = 0, on = false) {
    const d = DRAW[k];
    const frame = d.frames ? f % d.frames : 0;
    return once(`${k}${frame}${d.hot && on}`, () => {
      const s = Factory.BUILDS[k].size * T;
      const g = new Grid(s, s + (d.up || 0));
      d.draw(g, frame, on);
      if (k !== 'muro') g.outline(INK);
      return { img: g.canvas(), up: d.up || 0 };
    });
  }

  // Cohete de la plataforma: `full` de 0 a 1 según cuánto falta.
  const rocket = () => once('cohete', () => {
    const g = new Grid(40, 92);
    for (let y = 0; y < 66; y++) { const w = Math.min(13, Math.sqrt(y * 7) + 1); for (let x = -w; x < w; x++) g.set(20 + x, 4 + y, x < -w * 0.4 ? '#ffffff' : x > w * 0.5 ? '#aab6cc' : '#e3e9f3'); }
    for (let y = 0; y < 16; y++) { const w = Math.min(13, Math.sqrt(y * 7) + 1); g.rect(20 - w, 4 + y, w * 2, 1, y < 14 ? '#e0533f' : '#ab3428'); }
    disc(g, 19.5, 32, 7, '#566177'); disc(g, 19.5, 32, 5, ['#d8f5ff', '#7fcdf0', '#4a93bd']);
    g.rect(7, 52, 26, 3, '#e0533f');
    for (let i = 0; i < 18; i++) { g.rect(7 - i * 0.35, 56 + i, 3 + i * 0.3, 1, '#c4402f'); g.rect(30, 56 + i, 3 + i * 0.35, 1, '#8f2a22'); }
    g.rect(13, 70, 14, 5, '#566177'); g.rect(11, 75, 18, 4, '#3b4459');
    g.outline(INK);
    return g.canvas();
  });

  const gun = () => once('gun', () => { const g = new Grid(34, 16); block(g, 1, 2, 18, 12, STEEL, 3); g.rect(18, 4, 14, 3, '#8592a6'); g.rect(18, 8, 14, 3, '#8592a6'); g.rect(18, 4, 14, 1, '#eef2f6'); g.rect(18, 8, 14, 1, '#eef2f6'); g.rect(30, 3, 2, 9, '#3b4459'); g.rect(5, 5, 6, 4, '#e0533f'); g.outline(INK); return g.canvas(); });

  const beamGun = () => once('beam', () => { const g = new Grid(34, 16); block(g, 2, 2, 16, 12, ['#ffffff', '#c9b8f0', '#8d78c4', '#5f4d94'], 3); g.rect(17, 5, 13, 5, '#5f4d94'); g.rect(17, 5, 13, 1, '#c9b8f0'); g.rect(28, 3, 4, 9, '#39e0f0'); g.rect(28, 3, 4, 2, '#d5fbff'); g.rect(6, 5, 7, 4, '#39e0f0'); g.outline(INK); return g.canvas(); });
  const relic = (f) => once(`relic${f}`, () => { const g = new Grid(28, 28); block(g, 4, 8, 20, 17, ['#fff0b0', '#d9a03c', '#a06c22', '#6b4516'], 8); g.rect(4, 15, 20, 2, '#fff0b0'); g.rect(11, 13, 6, 6, '#7de8ff'); g.rect(12, 14, 2, 2, '#ffffff'); const s = [[2, 4], [23, 3], [14, 1]][f % 3]; g.rect(s[0], s[1], 1, 5, '#fff7c8'); g.rect(s[0] - 2, s[1] + 2, 5, 1, '#fff7c8'); g.outline(INK); return g.canvas(); });

  // Torreta con su cañón, para iconos y portada.
  const armed = (k = 'torreta') => once(`armed${k}`, () => { const cv = machine(k).img; const out = Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height }); const c = out.getContext('2d'); c.drawImage(cv, 0, 0); c.translate(22, 24); c.rotate(-0.5); c.drawImage(k === 'laser' ? beamGun() : gun(), -12, -8); return out; });

  // ---------- Cintas ----------
  // Recta hacia la derecha o curva; el resto se obtiene girando.
  const beltColor = (fast, d, phase) => {
    if (d < 2 || d > 21) return fast ? '#7a2f2a' : '#2c3142';
    if (d < 3 || d > 20) return fast ? '#ef7a55' : '#8b96aa';
    const chev = ((phase + Math.abs(d - 11.5) * 0.5) % 12 + 12) % 12;
    return chev < 3 ? (fast ? '#ffcf5c' : '#e0b34f') : chev < 4 ? '#3a3f50' : '#525a6e';
  };
  function belt(fast, shape, d, f) { // shape: 0 recta, 1 dobla a la derecha, -1 a la izquierda
    return once(`belt${fast}${shape}${d}${f}`, () => {
      const g = new Grid(T, T);
      for (let y = 0; y < T; y++) {
        for (let x = 0; x < T; x++) {
          if (!shape) { g.set(x, y, beltColor(fast, y, x - f)); continue; }
          // Entra por arriba (o abajo) y sale por la derecha: gira en torno a la esquina.
          const py = shape < 0 ? y : 23 - y;
          const [dx, dy] = [23.5 - x, py + 0.5];
          const r = Math.hypot(dx, dy);
          if (r > 24) continue;
          g.set(x, y, beltColor(fast, 24 - r, Math.atan2(dy, dx) * 15.3 - f));
        }
      }
      const cv = Object.assign(document.createElement('canvas'), { width: T, height: T });
      const c = cv.getContext('2d');
      c.translate(12, 12); c.rotate((d * Math.PI) / 2); c.translate(-12, -12);
      c.imageSmoothingEnabled = false;
      c.drawImage(g.canvas(), 0, 0);
      return cv;
    });
  }
  function turned(k, d) { // túnel girado
    return once(`${k}@${d}`, () => {
      const cv = Object.assign(document.createElement('canvas'), { width: T, height: T });
      const c = cv.getContext('2d');
      c.translate(12, 12); c.rotate((d * Math.PI) / 2); c.translate(-12, -12);
      c.drawImage(machine(k).img, 0, 0);
      return cv;
    });
  }

  // ---------- Iconos ----------
  const armIcon = (long) => (g) => { block(g, 5, 15, 14, 8, DARK, 3); g.line(12, 15, long ? 4 : 7, 8, '#e6b84e', 3); g.line(long ? 4 : 7, 8, long ? 15 : 14, long ? 1 : 3, long ? '#e0533f' : '#ffd879', 3); g.rect(long ? 15 : 14, long ? 1 : 3, 6, 2, '#b6c0ce'); g.rect(long ? 19 : 18, long ? 1 : 3, 2, 5, '#b6c0ce'); };
  // Lienzo cuadrado con cualquier objeto: 12×12 los materiales; las máquinas se achican a 24×24.
  function icon(id) {
    return once(`icon:${id}`, () => {
      if (ITEM[id]) { const g = new Grid(14, 14); const p = new Grid(12, 12); ITEM[id](p); p.px.forEach((c, i) => c && g.set((i % 12) + 1, Math.floor(i / 12) + 1, c)); g.outline(INK); return g.canvas(); }
      if (id.startsWith('brazo')) { const g = new Grid(T, T); armIcon(id === 'brazolargo')(g); g.outline(INK); return g.canvas(); }
      const cv = Object.assign(document.createElement('canvas'), { width: 28, height: 28 });
      const c = cv.getContext('2d');
      if (id.startsWith('cinta')) { c.drawImage(belt(id === 'cintarapida', 0, 0, 0), 2, 2); return cv; }
      const { img } = id === 'torreta' || id === 'laser' ? { img: armed(id) } : machine(id, 0, true);
      const k = Math.min(1, 28 / img.height);
      c.imageSmoothingQuality = 'high';
      c.drawImage(img, (28 - img.width * k) / 2, 28 - img.height * k, img.width * k, img.height * k);
      return cv;
    });
  }
  // Versión de cinta: 10 píxeles.
  const small = (id) => once(`small:${id}`, () => {
    const src = icon(id);
    if (src.width === 14) return src;
    const cv = Object.assign(document.createElement('canvas'), { width: 14, height: 14 });
    const c = cv.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(src, 0, 0, 14, 14);
    return cv;
  });

  // ---------- Terreno ----------
  const oreTile = (id, stage, v) => once(`ore${id}${stage}${v}`, () => {
    const g = new Grid(T, T);
    const [hi, mid, lo] = { silicio: ['#dfe9fb', '#8ea3ca', '#54668d'], cobre: ['#ffcfa0', '#dc7d44', '#94452a'], carbon: ['#7a8097', '#363a4b', '#1c1e2a'], cuarzo: ['#f6e8ff', '#bf90ee', '#7d4fb6'], oro: ['#fff3a8', '#e9b52f', '#8f6212'] }[id];
    const n = [2, 4, 7][stage];
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i * 37 + v * 13 + 5) % 97, (i * 59 + v * 29 + 11) % 89];
      const x = 3 + (a / 97) * 17;
      const y = 3 + (b / 89) * 16;
      const r = 1.8 + ((a + b) % 3) * 0.7;
      if (id === 'cuarzo') { const h = 4 + ((a * 3) % 4); g.rect(x - 1, y - h / 2, 3, h, mid); g.rect(x - 1, y - h / 2, 1, h, hi); g.rect(x + 1, y - h / 2, 1, h, lo); g.set(x, y - h / 2 - 1, hi); } else g.ellipse(x, y, r + 0.4, r, [hi, mid, lo]);
    }
    const shade = new Grid(T, T); // sombra corta debajo
    g.px.forEach((c, i) => { if (c && i + T < g.px.length && !g.px[i + T]) shade.px[i + T] = 'rgba(28,34,30,.35)'; });
    shade.px.forEach((c, i) => { if (c) g.px[i] = c; });
    return g.canvas();
  });

  const nest = (f) => once(`nest${f % 2}`, () => {
    const g = new Grid(76, 64);
    const c = ['#d05a86', '#8c2c5c', '#571a42'];
    g.ellipse(38, 46, 35, 15, ['#5d2348', '#431636', '#2e0f28']);
    for (const [x, y, r] of [[18, 38, 13], [57, 40, 14], [38, 28, 21]]) g.ellipse(x, y, r, r * 0.95 + (f % 2) * 0.6, c);
    for (const [x, y, r] of [[38, 26, 9], [18, 37, 6], [57, 39, 6]]) { g.ellipse(x, y, r, r * 0.8, '#1c0817'); g.ellipse(x, y, r * 0.6, r * 0.45, f % 2 ? '#ff5a4a' : '#ff8a4a'); g.ellipse(x, y, r * 0.25, r * 0.2, '#fff0b0'); }
    for (let i = 0; i < 7; i++) { const x = 6 + i * 10.5; g.line(x, 52, x + (i % 2 ? 4 : -4), 60, '#6d2148', 2); }
    g.outline(INK);
    return g.canvas();
  });

  globalThis.Sprites = { T, INK, machine, belt, turned, icon, small, oreTile, nest, rocket, gun, armed, beamGun, relic };
})();
