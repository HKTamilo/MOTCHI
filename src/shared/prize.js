// Premios en pantalla: medallas de logros, prendas encontradas y la vitrina. Lo usan Oleadas y La Fábrica.
(() => {
  const T = Trophies;
  const DARK = '#1c1a30';
  const num = (n) => (n < 10000 ? String(Math.floor(n)) : Math.floor(n).toLocaleString('es-CL'));
  const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
  const both = (fn) => { fn((d) => 11 - d); fn((d) => 12 + d); };

  // Dibujos del centro en 24×24. c: [claro, base, oscuro] del metal.
  const W = ['#ffffff', '#eef1fa', '#aeb8d4'];
  const R = ['#ff9a8a', '#e23b3f', '#94202f'];
  const G = ['#a4ee86', '#46b45c', '#1f7045'];
  const B = ['#a8d4ff', '#3f8fe8', '#274b8f'];
  const Y = ['#fff3a8', '#ffc93d', '#c07f1e'];
  const N = ['#c98d58', '#8f5a34', '#5a341f'];
  const S = ['#f3f7ff', '#aab6cf', '#64708f'];
  const star = (g, x, y, r, c) => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5; g.tri(x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a - 1.1) * r * 0.5, y + Math.sin(a - 1.1) * r * 0.5, x + Math.cos(a + 1.1) * r * 0.5, y + Math.sin(a + 1.1) * r * 0.5, c); } g.ellipse(x, y, r * 0.52, r * 0.52, c); };
  const ICONS = {
    espada(g) { for (let i = 0; i < 13; i++) { g.rect(20 - i, 2 + i, 3, 2, S[1]); g.set(20 - i, 2 + i, S[0]); } g.line(4, 12, 11, 19, Y[1], 2); g.line(6, 18, 3, 21, N[1], 2); g.rect(2, 21, 3, 2, Y[1]); },
    escudo(g) { for (let y = 0; y < 20; y++) { const w = y < 10 ? 9 : 9 * Math.sqrt(1 - ((y - 10) / 10) ** 2); g.rect(12 - w, 2 + y, w, 1, B[0]); g.rect(12, 2 + y, w, 1, B[1]); } g.line(7, 11, 11, 15, '#ffffff', 2); g.line(11, 15, 17, 7, '#ffffff', 2); },
    calavera(g) { g.ellipse(11.5, 10, 9, 8, W); g.rect(7, 15, 10, 6, W[1]); g.ellipse(8, 11, 2.4, 2.6, DARK); g.ellipse(15, 11, 2.4, 2.6, DARK); g.tri(11.5, 13, 10, 16, 13, 16, DARK); for (const x of [9, 12, 15]) g.rect(x, 18, 1, 3, DARK); },
    ola(g) { g.ellipse(13, 12, 9.5, 9.5, B); g.ellipse(16, 13, 6, 6, null); g.ellipse(17, 10, 2.6, 2.6, B[0]); g.rect(1, 17, 22, 5, B[1]); g.rect(1, 17, 22, 1, '#ffffff'); for (const [x, y] of [[5, 6], [8, 3], [13, 2], [18, 4]]) g.rect(x, y, 2, 2, '#ffffff'); },
    mundo(g) { g.ellipse(11.5, 11.5, 9.5, 9.5, B); g.ellipse(8, 9, 4, 3.4, G[1]); g.ellipse(15, 14, 3.6, 4, G[1]); g.ellipse(14, 5, 2.4, 1.6, G[0]); for (let i = 0; i < 34; i++) { const a = i / 5.4; g.set(11.5 + Math.cos(a) * 11.4, 13 + Math.sin(a) * 4, '#ffffff'); } },
    corona(g) { for (const [x, h] of [[4, 9], [11.5, 13], [19, 9]]) { g.tri(x, 19 - h, x - 4, 17, x + 4, 17, Y[1]); g.ellipse(x, 18 - h, 1.5, 1.5, R); } g.box(2, 15, 20, 6, Y); g.rect(6, 17, 2, 2, R[1]); g.rect(11, 17, 2, 2, B[1]); g.rect(16, 17, 2, 2, R[1]); },
    cuernos(g) { both((at) => { g.tri(at(3), 9, at(10), 0, at(8), 11, W[1]); }); g.ellipse(11.5, 14, 8, 8, ['#d8486a', '#8a1f3e', '#4a0d22']); both((at) => { g.ellipse(at(3.4), 13, 2, 1.8, Y[1]); g.set(at(3), 13, DARK); }); g.rect(8, 17, 8, 3, DARK); for (const x of [8, 11, 14]) g.rect(x, 17, 1, 2, '#fff'); },
    pluma(g) { for (let i = 0; i < 17; i++) { const w = 5.5 * Math.sin((i / 17) * Math.PI) + 1; g.line(19 - i * 0.8 - w, 3 + i - w * 0.3, 19 - i * 0.8 + w * 0.6, 3 + i + w * 0.5, i % 4 === 3 ? W[2] : W[0]); } g.line(20, 2, 3, 22, B[1]); },
    caballo(g) { g.tri(9, 2, 4, 19, 19, 19, W[1]); g.ellipse(12, 9, 6, 6, W); g.tri(9, 5, 1, 13, 9, 14, W[1]); g.tri(12, 0, 10, 6, 15, 5, W[0]); g.tri(16, 6, 20, 19, 13, 19, W[2]); g.rect(8, 8, 2, 2, DARK); g.box(3, 19, 18, 4, W); },
    puno(g) { g.box(5, 9, 14, 11, ['#ffe1bd', '#f7bf8a', '#c98a55']); for (const x of [5, 9, 12, 15]) g.box(x, 6, 3, 7, ['#ffe1bd', '#f7bf8a', '#c98a55']); g.box(3, 12, 6, 4, ['#ffe1bd', '#f7bf8a', '#c98a55']); g.box(8, 20, 9, 3, R); for (const [x, y, a, b] of [[1, 2, 4, 5], [11, 0, 11, 3], [21, 2, 18, 5]]) g.line(x, y, a, b, Y[1], 2); },
    rayo(g) { g.tri(14, 0, 3, 14, 12, 13, Y[1]); g.tri(20, 9, 11, 10, 8, 23, Y[1]); g.tri(14, 0, 3, 14, 8, 12, Y[0]); },
    moneda(g) { for (const [x, y] of [[7, 17], [16, 17], [12, 9]]) { g.ellipse(x, y, 6, 5.6, Y); g.ellipse(x, y, 4, 3.8, Y[2]); g.ellipse(x, y, 3.2, 3, Y[1]); g.rect(x, y - 2, 1, 4, Y[0]); } },
    huevo(g) { g.ellipse(11.5, 12, 7.5, 9.5, Y); g.ellipse(9, 8, 2, 2.6, '#ffffff'); for (const [x, y] of [[3, 4], [20, 6], [19, 19]]) { g.rect(x, y - 1, 1, 3, '#fff'); g.rect(x - 1, y, 3, 1, '#fff'); } },
    polera(g) { g.tri(6, 3, 0, 11, 6, 14, R[1]); g.tri(17, 3, 23, 11, 17, 14, R[1]); g.box(6, 3, 12, 18, R); g.ellipse(11.5, 3, 3, 2, DARK); star(g, 11.5, 12.5, 4, Y[0]); },
    percha(g) { g.line(11, 9, 11, 5, S[1], 2); g.ellipse(12, 3, 3, 2.6, S[1]); g.ellipse(12, 3.4, 1.4, 1.2, null); g.line(11, 9, 1, 15, S[0], 2); g.line(12, 9, 21, 15, S[1], 2); g.box(4, 14, 16, 8, ['#d0b0ff', '#8a5cf0', '#4f2fa8']); g.rect(1, 15, 22, 2, S[1]); star(g, 11.5, 18.6, 2.8, Y[1]); },
    estrella(g) { star(g, 11.5, 12.5, 12, Y[1]); star(g, 10.8, 11.6, 7, Y[0]); star(g, 11, 12, 3.6, '#ffffff'); },
    fuego(g) { g.tri(12, 0, 3, 16, 20, 16, '#ff6a2e'); g.ellipse(11.5, 15, 8, 7.6, '#ff6a2e'); g.tri(18, 5, 13, 14, 20, 15, '#ff6a2e'); g.tri(11, 8, 6, 17, 17, 17, Y[1]); g.ellipse(11.5, 17, 5, 5, Y[1]); g.ellipse(11.5, 19, 2.6, 3, '#ffffff'); },
    engranaje(g) { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.ellipse(11.5 + Math.cos(a) * 9, 11.5 + Math.sin(a) * 9, 2.2, 2.2, S[1]); } g.ellipse(11.5, 11.5, 8.4, 8.4, S); g.ellipse(11.5, 11.5, 3.4, 3.4, DARK); },
    brazo(g) { g.box(2, 18, 11, 5, S); g.line(7, 17, 5, 8, Y[1], 3); g.line(6, 7, 17, 4, Y[1], 3); g.ellipse(6.5, 8, 2.6, 2.6, Y); g.line(18, 6, 15, 12, S[1], 2); g.line(19, 6, 21, 12, S[1], 2); g.box(15, 13, 7, 6, R); },
    hamaca(g) { g.rect(1, 3, 3, 19, N[1]); g.rect(20, 3, 3, 19, N[1]); for (let x = 3; x < 21; x++) { const y = 8 + Math.sin(((x - 3) / 18) * Math.PI) * 8; g.rect(x, y, 1, 4, x % 4 < 2 ? R[1] : '#ffffff'); } g.ellipse(9, 12, 3, 3, B); g.ellipse(14, 14, 4, 2.4, B); g.rows(13, 1, ['####', '..#.', '.#..', '####'], { '#': '#ffffff' }); },
    caja(g) { g.box(2, 11, 9, 9, Y); g.box(13, 11, 9, 9, Y); g.box(7, 2, 9, 9, Y); for (const [x, y] of [[6, 11], [17, 11], [11, 2]]) g.rect(x, y, 2, 9, Y[2]); },
    mapa(g) { g.box(2, 5, 20, 15, ['#fff0c8', '#ecd29a', '#b98d52']); for (const x of [8, 15]) g.rect(x, 5, 1, 15, '#c9a468'); for (const [x, y] of [[4, 16], [6, 14], [9, 13], [12, 14]]) g.rect(x, y, 2, 1, DARK); g.line(15, 8, 19, 12, R[1], 2); g.line(19, 8, 15, 12, R[1], 2); },
    cerebro(g) { g.ellipse(8, 12, 7, 8, ['#ffc6d8', '#f58ab0', '#b54a78']); g.ellipse(16, 12, 6.6, 8, ['#ffc6d8', '#f58ab0', '#b54a78']); g.rect(11, 4, 1, 16, '#b54a78'); for (const [x, y] of [[4, 9], [6, 14], [14, 9], [16, 14]]) g.rows(x, y, ['##..', '..##'], { '#': '#b54a78' }); },
    torre(g) { g.box(5, 8, 14, 14, S); for (const x of [3, 10, 17]) g.box(x, 2, 4, 6, S); g.rect(3, 7, 18, 3, S[1]); g.rect(9, 14, 6, 8, DARK); g.rect(3, 9, 18, 1, S[2]); },
    bomba(g) { g.ellipse(10.5, 14, 8.6, 8.4, ['#6b7290', '#30344c', '#15172a']); g.rect(12, 3, 5, 4, S[1]); g.line(16, 3, 20, 1, N[0]); g.rect(20, 0, 3, 3, Y[1]); g.rect(6, 10, 3, 3, '#ffffff'); },
    lingote(g) { for (const [x, y] of [[1, 14], [12, 14], [6, 6]]) { for (let i = 0; i < 7; i++) g.rect(x + 2 - i * 0.3, y + i, 7 + i * 0.6, 1, i < 2 ? Y[0] : Y[1]); g.rect(x, y + 7, 11, 1, Y[2]); } },
    cohete(g) { g.ellipse(11.5, 9, 5, 9, W); g.tri(7, 11, 1, 19, 8, 17, R[1]); g.tri(16, 11, 22, 19, 15, 17, R[1]); g.ellipse(11.5, 8, 2.2, 2.2, B); g.tri(8, 18, 15, 18, 11.5, 24, '#ff8a2e'); g.tri(10, 18, 13, 18, 11.5, 22, '#fff0a0'); g.rect(9, 1, 5, 2, R[1]); },
  };

  // La medalla completa en 56×64. Cada metal tiene su propia forma.
  const baked = {};
  function medal(id, won = true) {
    const key = id + won;
    if (baked[key]) return baked[key];
    const t = T.ALL[id];
    const c = won ? T.TIERS[t.tier].metal : ['#565c78', '#3a3f58', '#252839'];
    const g = new Art.Grid(56, 64);
    const ribbon = won ? { bronce: R, plata: B, oro: R, diamante: ['#d0b0ff', '#8a5cf0', '#4f2fa8'] }[t.tier] : c;
    for (const s of [-1, 1]) { g.tri(28 + s * 4, 38, 28 + s * 18, 60, 28 + s * 4, 58, ribbon[1]); g.tri(28 + s * 4, 38, 28 + s * 16, 38, 28 + s * 18, 60, ribbon[s < 0 ? 0 : 2]); }
    const [x, y] = [27.5, 27.5];
    if (t.tier === 'oro') for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.tri(x + Math.cos(a) * 27, y + Math.sin(a) * 27, x + Math.cos(a - 0.2) * 20, y + Math.sin(a - 0.2) * 20, x + Math.cos(a + 0.2) * 20, y + Math.sin(a + 0.2) * 20, i % 2 ? c[1] : c[0]); }
    if (t.tier === 'plata') for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.ellipse(x + Math.cos(a) * 20, y + Math.sin(a) * 20, 5, 5, c); }
    if (t.tier === 'diamante') { // gema facetada con alas de cristal
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.tri(28 + s * 14, 18 + i * 7, 28 + s * (28 - i * 3), 8 + i * 9, 28 + s * 14, 28 + i * 5, c[i % 2]);
      for (let i = 0; i < 8; i++) { const [a, b] = [(i / 8) * Math.PI * 2 + 0.39, ((i + 1) / 8) * Math.PI * 2 + 0.39]; g.tri(x, y, x + Math.cos(a) * 24, y + Math.sin(a) * 24, x + Math.cos(b) * 24, y + Math.sin(b) * 24, [c[2], c[1], c[1], c[0], won ? '#ffffff' : c[0], c[0], c[1], c[2]][i]); }
    } else g.ellipse(x, y, 22, 22, c);
    g.ellipse(x, y, 18.5, 18.5, c[2]);
    g.ellipse(x, y, 17, 17, won ? ['#3a3566', '#29254d', '#1c1938'] : ['#2b2f43', '#232638', '#1a1c2b']);
    for (let a = 2.6; a < 4.4; a += 0.05) g.set(x + Math.cos(a) * 20.4, y + Math.sin(a) * 20.4, won ? '#ffffff' : c[0]);
    const mark = new Art.Grid(26, 26);
    const inner = new Art.Grid(24, 24);
    ICONS[t.icon](inner);
    for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) if (inner.get(i, j)) mark.set(i + 1, j + 1, won ? inner.get(i, j) : '#4a506c');
    mark.outline(DARK);
    for (let j = 0; j < 26; j++) for (let i = 0; i < 26; i++) if (mark.get(i, j)) g.set(15 + i, 15 + j, mark.get(i, j));
    g.outline(DARK);
    return (baked[key] = g.canvas());
  }
  function picture(src, scale) {
    const cv = Object.assign(document.createElement('canvas'), { width: src.width, height: src.height, className: 'px' });
    cv.getContext('2d').drawImage(src, 0, 0);
    Object.assign(cv.style, { width: `${src.width * scale}px`, height: `${src.height * scale}px` });
    return cv;
  }

  // ---------- Avisos ----------
  const box = make('div', { id: 'prizes' });
  box.setAttribute('role', 'status');
  document.body.append(box);
  const queue = [];
  let busy = false;
  function next() {
    const job = queue.shift();
    busy = !!job;
    if (!job) return;
    box.replaceChildren(job.node);
    job.sound?.();
    setTimeout(() => { job.node.classList.add('out'); setTimeout(() => { job.node.remove(); next(); }, 260); }, job.time);
  }
  const push = (job) => { queue.push(job); if (!busy) next(); };

  function sparks(color) { // papel picado en píxeles
    return Array.from({ length: 26 }, (_, i) => {
      const s = make('i', { className: 'bit' });
      const a = (i / 26) * Math.PI * 2;
      const d = 90 + ((i * 53) % 90);
      s.style.cssText = `--x:${Math.round(Math.cos(a) * d * 1.7)}px;--y:${Math.round(Math.sin(a) * d - 30)}px;background:${[color, '#ffffff', '#ff5a7a', '#5fdc7a', '#4fb8ff'][i % 5]};animation-delay:${(i % 4) * 30}ms`;
      return s;
    });
  }
  // tune(notas): cada ventana pone su propio sonido.
  function award(id, tune) {
    const t = T.ALL[id];
    const tier = T.TIERS[t.tier];
    const node = make('div', { className: `award ${t.tier}` }, make('span', { className: 'rays' }), ...sparks(tier.glow),
      make('span', { className: 'medal' }, picture(medal(id), 2)),
      make('div', { className: 'plate' }, make('small', { textContent: `Logro de ${tier.name.toLowerCase()}` }), make('b', { textContent: t.name }), make('span', { textContent: t.text }), make('em', { textContent: `+${t.coins} monedas` })));
    node.style.setProperty('--glow', tier.glow);
    push({ node, time: 4300, sound: () => tune?.({ bronce: [523, 659, 784], plata: [523, 659, 784, 1047], oro: [523, 659, 784, 1047, 1319], diamante: [523, 659, 784, 1047, 1319, 1568, 2093] }[t.tier]) });
  }
  function garment(id, note, tune) {
    if (queue.length > 2) return; // en plena pelea no se acumulan avisos viejos
    const i = Wear.ITEMS[id];
    const r = Wear.RARITY[i.rarity];
    const node = make('div', { className: 'found' }, make('span', { className: 'pic' }, Wardrobe.icon(id, 2)), make('div', {}, make('small', { textContent: `Prenda ${r.name.toLowerCase()}` }), make('b', { textContent: i.name }), make('span', { textContent: note })));
    node.style.setProperty('--glow', r.color);
    push({ node, time: 2300, sound: () => tune?.([660, 880, 1320]) });
  }

  // ---------- Vitrina ----------
  function cabinet(game, have, data, owned = []) {
    const list = Object.values(T.ALL).filter((t) => t.game === game);
    return make('div', { className: 'cabinet' }, ...list.map((t) => {
      const won = have.includes(t.id);
      const tier = T.TIERS[t.tier];
      const [n, of] = data && !won ? T.progress(t.id, data, owned) : [0, 1];
      const node = make('div', { className: `trophy${won ? ' won' : ''}` }, picture(medal(t.id, won), 1.5),
        make('div', {}, make('b', { textContent: t.name }), make('span', { textContent: t.text }),
          won ? make('small', { textContent: `${tier.name}, ganado` }) : make('small', { textContent: `${tier.name}: ${t.coins} monedas${data && of > 1 ? `. Llevas ${num(Math.min(n, of))} de ${num(of)}` : ''}` }),
          !won && data && of > 1 ? make('i', { className: 'bar' }, Object.assign(make('i'), { style: `width:${Math.min(100, (n / of) * 100)}%` })) : null));
      node.style.setProperty('--glow', tier.glow);
      return node;
    }));
  }
  const count = (game, have) => [Object.values(T.ALL).filter((t) => t.game === game && have.includes(t.id)).length, Object.values(T.ALL).filter((t) => t.game === game).length];

  globalThis.Prize = { award, garment, cabinet, count, medal };
})();
