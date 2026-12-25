// Las armas y todo lo que sale de ellas. Cada arma se dibuja apuntando a la derecha en 26×18.
(() => {
  const DARK = '#150d20';
  const STEEL = ['#eef3ff', '#a9b6cf', '#5d6985'];
  const GUN = ['#5b6b92', '#35415f', '#1f2740'];
  const BRASS = ['#ffe3a3', '#d9a94e', '#96682a'];
  const [W, H] = [26, 18];
  const { tri } = Villains;

  // Caja con luz arriba y sombra abajo.
  function box(g, x, y, w, h, c) { g.rect(x, y, w, h, c[1]); g.rect(x, y, w, 1, c[0]); g.rect(x, y + h - 1, w, 1, c[2]); }
  function ring(g, cx, cy, r, color, from = 0, to = Math.PI * 2) { for (let a = from; a <= to; a += 0.5 / r) g.set(cx + Math.cos(a) * r, cy + Math.sin(a) * r, color); }

  const DRAW = {
    // Lo que se pilla en el mapa 3D
    bazuca(g) {
      box(g, 1, 4, 20, 8, ['#a5d97a', '#5b9440', '#335c2b']); box(g, 0, 3, 3, 10, GUN); box(g, 20, 2, 4, 12, ['#ffd98a', '#e09a34', '#96591c']); g.rect(24, 5, 2, 6, '#ff5a3c'); g.rect(25, 6, 1, 4, '#ffd04a');
      g.rect(6, 6, 9, 2, '#d6ffb0'); box(g, 8, 12, 4, 6, GUN); box(g, 15, 12, 3, 4, GUN); box(g, 9, 0, 6, 4, STEEL);
    },
    metralleta(g, f) {
      box(g, 0, 6, 5, 6, ['#d08a4e', '#94562c', '#5e3219']); box(g, 5, 4, 11, 8, GUN); for (const y of [4, 7, 10]) box(g, 16, y, 9, 2, STEEL); g.rect(20, 3, 2, 10, f ? GUN[0] : GUN[1]);
      box(g, 7, 12, 5, 6, BRASS); for (const x of [8, 10]) g.rect(x, 13, 1, 4, '#fff3c4'); g.rect(6, 6, 7, 1, '#ff5a3c'); box(g, 9, 2, 5, 2, STEEL);
    },
    cohete(g, f) {
      for (const x of [3, 14]) { tri(g, x, 5, x + 4, 0, x + 8, 5, '#ff5a4a'); box(g, x, 5, 8, 9, ['#ffffff', '#d5dcec', '#8f9bb8']); g.rect(x, 8, 8, 2, '#e8405f'); g.rect(x + 1, 14, 6, 1, GUN[1]); tri(g, x + 1, 15, x + 7, 15, x + 4, 18, f ? '#ffd04a' : '#ff8a2e'); }
      box(g, 11, 7, 3, 4, GUN);
    },
    patineta(g) {
      g.rect(3, 7, 20, 3, '#ff4d8d'); g.rect(3, 7, 20, 1, '#ffb0d0'); g.rect(0, 5, 4, 3, '#ff4d8d'); g.rect(22, 5, 4, 3, '#ff4d8d'); g.rect(3, 10, 20, 1, '#7a1f4a'); g.rect(8, 8, 9, 1, '#ffe14d');
      for (const x of [7, 19]) { g.rect(x - 1, 11, 3, 1, STEEL[1]); g.ellipse(x, 14, 2.8, 2.8, ['#b8fbff', '#4fd6e8', '#1f8ba0']); }
    },
    resortes(g) {
      for (const x of [3, 15]) { box(g, x, 1, 8, 6, ['#ffa08a', '#e8503c', '#96281f']); for (let i = 0; i < 4; i++) g.rect(x + (i % 2), 8 + i * 2, 7, 1, i % 2 ? STEEL[2] : STEEL[0]); g.rect(x - 1, 16, 10, 2, '#ffd04a'); }
    },
    cursor(g) { // daga con hoja de cursor
      box(g, 1, 7, 7, 4, ['#d0506a', '#8f2744', '#5b1730']); g.rect(3, 7, 1, 4, '#5b1730'); g.rect(5, 7, 1, 4, '#5b1730'); g.rect(0, 7, 1, 4, BRASS[1]);
      tri(g, 9, 1, 24, 9, 9, 9, '#ffffff'); tri(g, 9, 9, 24, 9, 9, 16, '#a9bfe6'); tri(g, 11, 5, 19, 9, 11, 9, '#dfe9ff'); g.rect(9, 8, 14, 1, '#7d97ea');
      box(g, 8, 3, 2, 12, BRASS);
    },
    teclado(g) { // ametralladora de teclas
      box(g, 1, 3, 17, 12, GUN); for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) { g.rect(3 + x * 3, 5 + y * 3, 2, 2, (x + y) % 4 ? '#e8eef8' : ['#ff7a66', '#ffd04a', '#6fd4ff'][y]); }
      for (const y of [4, 8, 12]) { box(g, 18, y, 5, 3, STEEL); g.set(22, y + 1, DARK); } g.rect(5, 15, 3, 3, GUN[2]);
    },
    laser(g) {
      box(g, 2, 5, 14, 7, ['#8b95b8', '#4b5678', '#2a3250']); g.rect(4, 7, 8, 2, '#ff4d63'); g.rect(4, 7, 8, 1, '#ffb0ba'); g.rect(5, 12, 4, 5, GUN[1]); g.rect(5, 12, 1, 5, GUN[0]);
      box(g, 15, 4, 3, 9, BRASS); box(g, 18, 6, 4, 5, STEEL); g.rect(22, 7, 2, 3, '#ff4d63'); g.rect(24, 8, 1, 1, '#ffffff'); g.rect(3, 3, 6, 2, '#2a3250'); g.rect(8, 3, 1, 1, '#ff4d63');
    },
    ventilador(g, f) {
      g.ellipse(13, 9, 8.6, 8.6, STEEL); g.ellipse(13, 9, 7, 7, '#17304a');
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + f * 0.8; tri(g, 13, 9, 13 + Math.cos(a) * 7, 9 + Math.sin(a) * 7, 13 + Math.cos(a + 0.75) * 6.4, 9 + Math.sin(a + 0.75) * 6.4, i % 2 ? '#8fe3f0' : '#d6fbff'); }
      g.ellipse(13, 9, 2, 2, BRASS);
    },
    cable(g) {
      box(g, 0, 7, 7, 4, ['#7fb4ff', '#2f63b8', '#1b3b78']); g.rect(2, 7, 1, 4, '#1b3b78'); g.rect(4, 7, 1, 4, '#1b3b78');
      for (let x = 7; x < 21; x++) { const y = 9 + Math.sin((x - 7) * 0.62) * 5; g.rect(x, y - 1, 2, 3, x % 3 ? '#3f86f0' : '#b6d6ff'); }
      box(g, 20, 6, 5, 6, STEEL); for (const y of [7, 9]) g.rect(23, y, 2, 1, BRASS[1]);
    },
    correo(g) { // lanzacartas
      box(g, 1, 4, 16, 10, ['#d0704a', '#96412a', '#5e2418']); g.rect(3, 4, 2, 10, BRASS[1]); g.rect(12, 4, 2, 10, BRASS[1]); g.rect(6, 14, 4, 4, '#5e2418');
      box(g, 16, 2, 3, 14, BRASS); g.rect(18, 5, 7, 8, '#fff6e4'); g.rect(18, 12, 7, 1, '#c9b894'); for (let i = 0; i < 4; i++) { g.set(18 + i, 5 + i, '#c9b894'); g.set(24 - i, 5 + i, '#c9b894'); } g.rect(20, 8, 3, 2, '#e0304a');
    },
    wifi(g) {
      box(g, 0, 8, 12, 3, ['#c9a6ff', '#7a4fd0', '#472a88']); g.rect(3, 11, 3, 5, '#472a88');
      tri(g, 9, 9, 17, 0, 17, 18, '#7a4fd0'); tri(g, 12, 9, 17, 3, 17, 15, '#c9a6ff'); g.rect(17, 0, 2, 18, '#ece0ff'); g.rect(18, 8, 6, 2, STEEL[1]); g.ellipse(23, 8.5, 2, 2, ['#fffbd0', '#ffd23d', '#e08a1e']);
    },
    hielo(g) {
      box(g, 1, 5, 12, 8, ['#a9ecff', '#3f8fc8', '#22527e']); g.rect(3, 7, 7, 3, '#d9f8ff'); g.rect(3, 9, 7, 1, '#7fd0ee'); g.rect(4, 13, 4, 5, '#22527e');
      tri(g, 12, 3, 25, 9, 12, 9, '#eefdff'); tri(g, 12, 9, 25, 9, 12, 15, '#7fd0ee'); tri(g, 11, 1, 18, 5, 12, 6, '#bdf0ff'); tri(g, 11, 17, 18, 13, 12, 12, '#5fb4dc');
    },
    torreta(g) {
      tri(g, 4, 17, 9, 10, 11, 17, GUN[1]); tri(g, 12, 17, 13, 10, 19, 17, GUN[2]); g.ellipse(10, 7, 7, 6, ['#b8f5a8', '#4fae5c', '#22663c']); g.ellipse(11, 7, 3, 3, DARK); g.rect(11, 6, 2, 2, '#ff4d4d');
      box(g, 16, 4, 8, 2, STEEL); box(g, 16, 8, 8, 2, STEEL); g.rect(23, 3, 2, 8, GUN[1]);
    },
    soplete(g, f) {
      g.ellipse(5, 11, 5, 6, ['#ff9a6a', '#c8412a', '#7a1f1c']); g.rect(3, 9, 2, 4, '#ffd9c0'); g.rect(3, 3, 4, 3, BRASS[1]);
      box(g, 7, 6, 10, 5, GUN); g.rect(9, 8, 6, 1, '#ffb52e'); g.rect(11, 11, 3, 5, GUN[2]); box(g, 16, 5, 4, 7, STEEL);
      tri(g, 20, 6, 25 - f, 8, 20, 11, '#ff7a1f'); tri(g, 20, 7, 23, 8, 20, 10, '#ffe27a');
    },
    disco(g, f) {
      for (let i = 0; i < 10; i++) { const a = ((i + f * 0.5) / 10) * Math.PI * 2; tri(g, 13 + Math.cos(a) * 6, 9 + Math.sin(a) * 6, 13 + Math.cos(a + 0.35) * 9, 9 + Math.sin(a + 0.35) * 9, 13 + Math.cos(a + 0.6) * 6, 9 + Math.sin(a + 0.6) * 6, i % 2 ? '#ffffff' : '#a9b6cf'); }
      g.ellipse(13, 9, 7, 7, STEEL); ring(g, 13, 9, 4.6, '#7887a8'); g.ellipse(13, 9, 2.6, 2.6, ['#ff9aa8', '#c22f48', '#6e1428']); g.set(13, 9, DARK);
    },
    escudo(g) {
      for (let y = 1; y < 17; y++) { const w = y < 8 ? 8 : 8 * Math.sqrt(Math.max(0, 1 - ((y - 8) / 9) ** 2)); for (let x = -w; x <= w; x++) { const edge = w - Math.abs(x) < 1.6 || y < 3; g.set(13 + x, y, edge ? (x < 0 ? '#e6fffb' : '#4fb7c4') : x < 0 ? '#2fa39a' : '#1c6f78'); } }
      for (let i = 0; i < 3; i++) g.rect(9 + i, 8 + i, 2, 2, '#ffffff'); for (let i = 0; i < 6; i++) g.rect(12 + i, 10 - i, 2, 2, '#ffffff');
    },
    mina(g, f) {
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; tri(g, 13 + Math.cos(a - 0.3) * 5, 9 + Math.sin(a - 0.3) * 5, 13 + Math.cos(a) * 9, 9 + Math.sin(a) * 9, 13 + Math.cos(a + 0.3) * 5, 9 + Math.sin(a + 0.3) * 5, STEEL[1]); }
      g.ellipse(13, 9, 6.6, 6.6, ['#7a6aa8', '#3c2f63', '#1f1738']); g.ellipse(13, 9, 2.8, 2.8, f ? ['#ffffff', '#ff5a5a', '#c21f3a'] : ['#ff8080', '#a8203a', '#5e0f20']); g.rect(9, 5, 2, 1, '#cbbdf0');
    },
    nube(g, f) {
      g.ellipse(8, 7, 6, 4.6, ['#8b93b8', '#565e85', '#343a5c']); g.ellipse(18, 7, 6, 4, ['#8b93b8', '#565e85', '#343a5c']); g.ellipse(13, 5, 6, 5, ['#a8b0d2', '#6a7299', '#3f4669']); g.rect(4, 9, 18, 2, '#343a5c');
      const x = f ? 1 : 0; tri(g, 12 + x, 9, 17 + x, 9, 11 + x, 14, '#ffe14d'); tri(g, 11 + x, 12, 16 + x, 12, 11 + x, 18, '#ffb52e');
      both5(g);
    },
    misil(g, f) {
      tri(g, 4, 6, 9, 1, 11, 6, '#c22f48'); tri(g, 4, 12, 9, 17, 11, 12, '#8f1f36'); box(g, 5, 5, 13, 8, ['#ffffff', '#d7deee', '#8a97b5']); g.rect(9, 5, 2, 8, '#ffcf4a'); g.ellipse(14, 9, 1.8, 1.8, ['#bfeaff', '#3f8fc8', '#22527e']);
      tri(g, 18, 5, 25, 9, 18, 9, '#ff6b7c'); tri(g, 18, 9, 25, 9, 18, 13, '#a8203a'); tri(g, 5, 6, f, 9, 5, 12, '#ff7a1f'); tri(g, 5, 7, 2, 9, 5, 11, '#ffe27a');
    },
    agujero(g, f) {
      for (let i = 0; i < 34; i++) { const a = i * 0.42 + f * 0.6; const r = 9 - i * 0.12; g.rect(13 + Math.cos(a) * r * 1.25, 9 + Math.sin(a) * r * 0.9, 2, 1, ['#f0b3ff', '#a24fe0', '#5b2a9c'][i % 3]); }
      g.ellipse(13, 9, 6.4, 6.4, ['#c86bff', '#7434c4', '#3d1a78']); g.ellipse(13, 9, 4.4, 4.4, '#07030f'); g.set(11, 7, '#ffffff');
    },
    torre(g) { Pieces.draw(g, 'r', 5, 0, ['#eaf4ff', '#7fa2d8', '#3d558f']); g.rect(12, 8, 2, 3, '#ffe27a'); },
    alfil(g) { Pieces.draw(g, 'b', 5, 0, ['#fff6cf', '#e8b64a', '#96612a']); },
    caballo(g) { Pieces.draw(g, 'n', 5, 0, ['#ffd9b0', '#c97a45', '#6e3a22']); g.rect(11, 6, 1, 1, DARK); g.rect(17, 3, 2, 6, '#ff6b4a'); g.rect(16, 1, 2, 4, '#ffb52e'); },
    reina(g) { Pieces.draw(g, 'q', 5, 0, ['#ffd3ea', '#e0408a', '#7c1650']); g.rect(12, 11, 2, 2, '#ffe27a'); },
    dado(g, f) { box(g, 6, 2, 14, 14, ['#ffffff', '#f3ead6', '#b9a88a']); g.rect(18, 3, 2, 13, '#d6c8a8'); for (const [x, y] of f ? [[8, 4], [15, 4], [8, 11], [15, 11], [11, 7]] : [[8, 4], [15, 11], [11, 7]]) g.rect(x, y, 3, 3, x === 11 ? '#e0304a' : '#2b2140'); },
    monedero(g) { // tragamonedas de mano
      box(g, 2, 2, 15, 13, ['#ff8fa0', '#c22f48', '#6e1428']); g.rect(4, 4, 11, 5, '#fff6e4'); for (const [x, c] of [[5, '#e0304a'], [8, '#ffb52e'], [11, '#46b45c']]) g.rect(x, 5, 3, 3, c); g.rect(4, 11, 11, 2, BRASS[2]); g.rect(4, 11, 11, 1, BRASS[0]);
      box(g, 17, 6, 6, 6, BRASS); g.rect(22, 7, 2, 4, DARK); g.rect(0, 3, 2, 8, STEEL[1]); g.ellipse(1, 3, 1.8, 1.8, ['#ffb0ba', '#ff4d63', '#a8203a']); g.rect(6, 15, 4, 3, '#6e1428');
    },
    rebote(g, f) { g.ellipse(13, 9, 8, 8, ['#c9ffb0', '#58c84a', '#22723a']); for (let x = -7; x < 8; x++) g.rect(13 + x, 9 + Math.sin(x * 0.45 + f) * 3, 1, 2, '#f4ffe0'); g.rect(9, 3, 3, 2, '#ffffff'); g.rect(9, 11, 2, 2, DARK); g.rect(15, 11, 2, 2, DARK); },
    cubitos(g) {
      box(g, 1, 6, 14, 10, ['#d9f4ff', '#5fa8d8', '#2c5f94']); g.rect(1, 9, 14, 2, '#ffffff'); g.rect(5, 16, 4, 2, '#2c5f94');
      for (const [x, y, n] of [[3, 1, 6], [9, 2, 5], [16, 5, 7], [18, 11, 5]]) { box(g, x, y, n, n, ['#ffffff', '#a5e6fb', '#5bb4dc']); g.rect(x + 1, y + 1, 2, 1, '#ffffff'); }
    },
  };
  function both5(g) { g.rect(8, 6, 3, 1, DARK); g.rect(15, 6, 3, 1, DARK); g.rect(9, 7, 2, 1, '#ffe14d'); g.rect(15, 7, 2, 1, '#ffe14d'); } // la nube también está enojada

  const baked = {};
  function get(id, frame = 0) {
    const key = id + (frame % 2);
    if (baked[key]) return baked[key];
    const g = new Art.Grid(W + 2, H + 2);
    const inner = { set: (x, y, c) => g.set(x + 1, y + 1, c), rect: (x, y, w, h, c) => g.rect(x + 1, y + 1, w, h, c), ellipse: (x, y, a, b, c) => g.ellipse(x + 1, y + 1, a, b, c) };
    DRAW[id](inner, frame % 2);
    g.outline(DARK);
    const cv = Object.assign(document.createElement('canvas'), { width: W + 2, height: H + 2 });
    g.blit(cv.getContext('2d', { willReadFrequently: true }), 0, 0);
    return (baked[key] = cv);
  }

  // Resplandores por color, ya difuminados.
  const halos = {};
  function halo(rgb) {
    if (halos[rgb]) return halos[rgb];
    const cv = Object.assign(document.createElement('canvas'), { width: 32, height: 32 });
    const c = cv.getContext('2d', { willReadFrequently: true });
    const r = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, `rgba(${rgb},.7)`); r.addColorStop(0.35, `rgba(${rgb},.25)`); r.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = r; c.fillRect(0, 0, 32, 32);
    return (halos[rgb] = cv);
  }
  const GLOW = { bazuca: '255,150,60', metralleta: '255,220,110', cohete: '255,120,80', patineta: '255,110,180', resortes: '255,220,90', cursor: '140,180,255', teclado: '255,220,150', laser: '255,60,90', correo: '255,150,70', hielo: '120,220,255', torreta: '130,255,150', soplete: '255,130,40', disco: '220,230,255', misil: '255,140,60', agujero: '180,90,255', wifi: '180,130,255', nube: '255,235,120', cable: '90,160,255', ventilador: '160,240,255', escudo: '100,240,225', mina: '255,90,90', torre: '130,180,255', alfil: '255,210,90', caballo: '255,170,100', reina: '255,90,170', dado: '255,240,210', monedero: '255,205,80', rebote: '140,255,110', cubitos: '170,235,255' };

  function light(ctx, x, y, r, look, power = 1) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = power;
    ctx.drawImage(halo(GLOW[look] || GLOW.cursor), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  function turned(ctx, img, x, y, angle, k = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (Math.abs(angle) > Math.PI / 2) ctx.scale(1, -1); // que no quede de cabeza
    ctx.scale(k, k);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    ctx.restore();
  }
  // Estela de cuadritos que se achican hacia atrás.
  function tail(ctx, p, colors, n, size, gap) {
    const v = Math.hypot(p.vx, p.vy) || 1;
    for (let i = n; i > 0; i--) {
      const s = Math.max(1, Math.round(size * (1 - i / (n + 1))));
      ctx.globalAlpha = 0.9 * (1 - i / (n + 1));
      ctx.fillStyle = colors[Math.min(colors.length - 1, Math.floor((i / (n + 1)) * colors.length))];
      ctx.fillRect(Math.round(p.x - (p.vx / v) * i * gap - s / 2), Math.round(p.y - (p.vy / v) * i * gap - s / 2), s, s);
    }
    ctx.globalAlpha = 1;
  }

  const SHOTS = {
    cursor(ctx, p, a) { light(ctx, p.x, p.y, 11, 'cursor'); tail(ctx, p, ['#ffffff', '#8fb4ff', '#4a6fd0'], 7, 4, 3); turned(ctx, get('cursor'), p.x, p.y, a, 0.5); },
    teclado(ctx, p, a, now) { tail(ctx, p, ['#ffe9b8', '#d99a4e'], 4, 4, 3); turned(ctx, Sprites.sprite('tecla'), p.x, p.y, now / 90, 1.4); },
    laser(ctx, p) {
      const [x2, y2] = [p.x - p.vx * 0.075, p.y - p.vy * 0.075];
      light(ctx, p.x, p.y, 15, 'laser');
      ctx.lineCap = 'round';
      for (const [w, c] of [[7, 'rgba(255,40,80,.3)'], [4, '#ff3d5e'], [1.5, '#ffffff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x2, y2); ctx.stroke(); }
      ctx.lineCap = 'butt';
    },
    correo(ctx, p, a, now) { light(ctx, p.x, p.y, 14, 'correo'); tail(ctx, p, ['#ffe27a', '#ff8a2e', '#7a4a4a'], 7, 5, 4); turned(ctx, Sprites.sprite('sobre'), p.x, p.y, now / 160); },
    hielo(ctx, p, a) {
      light(ctx, p.x, p.y, 12, 'hielo'); tail(ctx, p, ['#eefdff', '#8fdcf5', '#4a9ccc'], 6, 4, 3);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a);
      ctx.fillStyle = '#22527e'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-1, -5); ctx.lineTo(-7, 0); ctx.lineTo(-1, 5); ctx.fill();
      ctx.fillStyle = '#8fdcf5'; ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-1, -3.5); ctx.lineTo(-5, 0); ctx.lineTo(-1, 3.5); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-1, -3.5); ctx.lineTo(-5, 0); ctx.fill();
      ctx.restore();
    },
    torreta(ctx, p) { light(ctx, p.x, p.y, 9, 'torreta'); tail(ctx, p, ['#ffffff', '#8ff0a0', '#2f9c55'], 5, 4, 2.5); ctx.fillStyle = '#eaffea'; ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 4, 4); },
    soplete(ctx, p, a, now) {
      const t = 1 - p.life / p.full;
      const r = 4 + t * 9;
      light(ctx, p.x, p.y, r * 2, 'soplete', 1 - t * 0.7);
      const c = t < 0.25 ? ['#ffb52e', '#fff6c9'] : t < 0.6 ? ['#ff6a1f', '#ffd04a'] : ['#a8321f', '#ff7a2e'];
      ctx.globalAlpha = 1 - t * 0.75;
      for (let i = 0; i < 5; i++) { const q = i * 2.4 + p.vx; const d = r * 0.45; const s = Math.round(r * (0.95 - i * 0.12)); ctx.fillStyle = c[i % 2]; ctx.fillRect(Math.round(p.x + Math.cos(q + now / 110) * d - s / 2), Math.round(p.y + Math.sin(q + now / 110) * d - s / 2 - t * 5), s, s); }
      ctx.globalAlpha = 1;
    },
    disco(ctx, p, a, now) { light(ctx, p.x, p.y, 16, 'disco', 0.7); tail(ctx, p, ['#dfe8ff', '#7f8fc0'], 5, 7, 4); turned(ctx, get('disco'), p.x, p.y, (now / 55) % 1.5); },
    misil(ctx, p, a) { light(ctx, p.x - Math.cos(a) * 9, p.y - Math.sin(a) * 9, 13, 'misil'); tail(ctx, p, ['#ffe27a', '#ff8a2e', '#8a8094', '#5b5468'], 9, 6, 4); turned(ctx, get('misil', 1), p.x, p.y, a, 0.65); },
    agujero(ctx, p, a, now) {
      const k = Math.min(1, (p.full - p.life) * 4, p.life * 4);
      const r = p.pull * k;
      light(ctx, p.x, p.y, r * 1.2, 'agujero', 0.8);
      for (let i = 0; i < 26; i++) { const t = (now / 900 + i / 26) % 1; const q = i * 2.4 + t * 5; const d = r * (1 - t); ctx.globalAlpha = t; ctx.fillStyle = i % 3 ? '#a24fe0' : '#f0b3ff'; ctx.fillRect(Math.round(p.x + Math.cos(q) * d), Math.round(p.y + Math.sin(q) * d), 2, 2); }
      ctx.globalAlpha = 1;
      for (const [q, c] of [[13, '#5b2a9c'], [11, '#c86bff'], [9, '#07030f']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p.x, p.y, q * k, 0, Math.PI * 2); ctx.fill(); }
    },
    torre(ctx, p, a) { ray(ctx, p, 'torre', '#4f7fe0'); },
    alfil(ctx, p, a) { ray(ctx, p, 'alfil', '#e8a52e'); },
    reina(ctx, p, a) { ray(ctx, p, 'reina', '#e0308a'); },
    dado(ctx, p, a, now) {
      light(ctx, p.x, p.y, 8 + p.face * 2, 'dado', 0.8); tail(ctx, p, ['#fff6e4', '#c9a878'], 5, 5, 3);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(now / 120);
      ctx.fillStyle = '#2b2140'; ctx.fillRect(-7, -7, 14, 14); ctx.fillStyle = p.face > 4 ? '#ffe27a' : '#ffffff'; ctx.fillRect(-6, -6, 12, 12); ctx.fillStyle = '#c22f48';
      for (const [x, y] of PIPS[p.face] || PIPS[1]) ctx.fillRect(x * 3.5 - 1, y * 3.5 - 1, 2.5, 2.5);
      ctx.restore();
    },
    monedero(ctx, p, a, now) { light(ctx, p.x, p.y, 10, 'monedero'); tail(ctx, p, ['#fff0b0', '#ffc93d', '#a8641e'], 5, 4, 3); ctx.save(); ctx.translate(p.x, p.y); ctx.scale(Math.max(0.25, Math.abs(Math.cos(now / 80))), 1); ctx.drawImage(Sprites.sprite('moneda'), -4, -4, 8, 8); ctx.restore(); },
    rebote(ctx, p, a, now) { light(ctx, p.x, p.y, 15, 'rebote'); tail(ctx, p, ['#eaffd8', '#7be05a', '#2f9c55'], 8, 6, 4); turned(ctx, get('rebote'), p.x, p.y, now / 90, 0.6); },
    cubitos(ctx, p, a, now) { light(ctx, p.x, p.y, 8, 'cubitos', 0.8); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(now / 140 + p.vx); ctx.fillStyle = '#2c6f9f'; ctx.fillRect(-4, -4, 8, 8); ctx.fillStyle = '#a5e6fb'; ctx.fillRect(-3, -3, 6, 6); ctx.fillStyle = '#ffffff'; ctx.fillRect(-3, -3, 3, 2); ctx.restore(); },
  };
  const PIPS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]]];
  // Punta de lanza con estela: los rayos rectos de las piezas.
  function ray(ctx, p, look, color) {
    const [x2, y2] = [p.x - p.vx * 0.07, p.y - p.vy * 0.07];
    light(ctx, p.x, p.y, 13, look);
    ctx.globalAlpha = Math.min(1, (p.life / p.full) * 3);
    for (const [w, c] of [[6, `rgba(${GLOW[look]},.35)`], [3, color], [1.2, '#ffffff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x2, y2); ctx.stroke(); }
    ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 4, 4);
    ctx.globalAlpha = 1;
  }
  function shot(ctx, p, now) { (SHOTS[p.look] || SHOTS.cursor)(ctx, p, Math.atan2(p.vy, p.vx), now); }

  // Balas enemigas: siempre rojas, para reconocerlas entre todo lo demás.
  function dart(ctx, p, now) {
    light(ctx, p.x, p.y, 11, 'mina', 0.9);
    tail(ctx, p, ['#ff8a8a', '#a8203a'], 4, 4, 3);
    const r = 3 + (Math.floor(now / 90) % 2);
    ctx.fillStyle = '#5e0f20'; ctx.fillRect(Math.round(p.x) - r, Math.round(p.y) - r, r * 2, r * 2);
    ctx.fillStyle = '#ff3d4d'; ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 4, 4); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 1, 1);
  }

  // Rayo con quiebres: brillo ancho por fuera y blanco por dentro.
  function bolt(ctx, pts, rgb, core = '#ffffff', wide = 1) {
    const path = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      const n = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 13));
      for (let k = 1; k <= n; k++) { const j = k === n ? 0 : 9; path.push({ x: a.x + ((b.x - a.x) * k) / n + (Math.random() - 0.5) * j, y: a.y + ((b.y - a.y) * k) / n + (Math.random() - 0.5) * j }); }
    }
    for (const [w, c] of [[7 * wide, `rgba(${rgb},.28)`], [3 * wide, `rgb(${rgb})`], [1.2 * wide, core]]) {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); path.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
    }
  }

  const HEAT = [['#fffbe0', '#ffd04a', '#ff7a1f', '#7a3a3a'], ['#ffffff', '#f0b3ff', '#a24fe0', '#3d1a78'], ['#ffffff', '#fff3a0', '#ffd23d', '#6a7299']];
  function effect(ctx, e) {
    const k = e.age / e.life;
    if (e.t === 'blast') { // núcleo, onda y humo
      const c = HEAT[e.look === 'agujero' ? 1 : e.look === 'nube' ? 2 : 0];
      light(ctx, e.x, e.y, e.r * 1.5, e.look === 'agujero' ? 'agujero' : 'correo', 1 - k);
      ctx.globalAlpha = 1 - k * k;
      for (let i = 0; i < 16; i++) { const a = i * 2.4 + e.x; const d = e.r * (0.25 + 0.7 * Math.sqrt(k)) * ((i % 5) / 5 + 0.25); const s = Math.max(1, Math.round((e.r / 3.2) * (1 - k * 0.8) * (1 - (i % 4) * 0.15))); ctx.fillStyle = c[Math.min(3, Math.floor(k * 3 + (i % 3) * 0.6))]; ctx.fillRect(Math.round(e.x + Math.cos(a) * d - s / 2), Math.round(e.y + Math.sin(a) * d - s / 2 - k * 6), s, s); }
      ctx.strokeStyle = c[1]; ctx.lineWidth = 3 * (1 - k) + 0.5; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (0.4 + 0.6 * Math.sqrt(k)), 0, Math.PI * 2); ctx.stroke();
    } else if (e.t === 'area') { // aspas de viento
      const rgb = e.hot ? '255,140,50' : '170,240,255';
      for (let i = 0; i < 3; i++) for (const [w, o] of [[5, 0.3], [2, 0.95]]) { const a = (i / 3) * Math.PI * 2 + k * 3.4; ctx.strokeStyle = `rgba(${rgb},${o * (1 - k)})`; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (0.72 + 0.28 * k), a, a + 1.45); ctx.stroke(); }
    } else if (e.t === 'whip') {
      ctx.globalAlpha = 1 - k;
      const [mx, my] = [(e.x + e.tx) / 2 - (e.ty - e.y) * 0.45 * (1 - k), (e.y + e.ty) / 2 + (e.tx - e.x) * 0.45 * (1 - k)];
      for (const [w, c] of [[8, 'rgba(90,160,255,.3)'], [4, '#3f86f0'], [1.5, '#ffffff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.quadraticCurveTo(mx, my, e.tx, e.ty); ctx.stroke(); }
      light(ctx, e.tx, e.ty, 24, 'cable', 1 - k);
    } else if (e.t === 'chain') {
      ctx.globalAlpha = 1 - k * 0.6;
      bolt(ctx, e.points, '170,120,255');
      for (const p of e.points.slice(1)) light(ctx, p.x, p.y, 13, 'wifi', 1 - k);
    } else if (e.t === 'strike') {
      ctx.globalAlpha = 1 - k * 0.7;
      bolt(ctx, [{ x: e.x + 16, y: e.y - 150 }, { x: e.x - 8, y: e.y - 70 }, { x: e.x, y: e.y }], '255,225,90', '#ffffff', 1.4);
      light(ctx, e.x, e.y, 34, 'nube', 1 - k);
    } else if (e.t === 'stomp') { // el caballo cae desde arriba
      const img = get('caballo');
      const drop = Math.max(0, 1 - k * 2.4);
      ctx.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
      light(ctx, e.x, e.y, 26, 'caballo', 1 - k);
      ctx.drawImage(img, Math.round(e.x - img.width / 2), Math.round(e.y - img.height + 6 - drop * 60));
    } else if (e.t === 'slam') {
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = '#ff5a6e'; ctx.lineWidth = 4 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(e.x, e.y + 4, e.r * (0.5 + k * 0.8), e.r * (0.3 + k * 0.45), 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#c9b8d8';
      for (let i = 0; i < 10; i++) { const a = i * 0.63; const d = e.r * (0.4 + k * 0.9); const s = Math.round(4 * (1 - k)) + 1; ctx.fillRect(Math.round(e.x + Math.cos(a) * d), Math.round(e.y + 4 + Math.sin(a) * d * 0.55 - k * 6), s, s); }
    } else if (e.t === 'mend') { // cruces verdes que suben
      ctx.globalAlpha = 0.8 * (1 - k);
      ctx.strokeStyle = '#6ff09a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * Math.sqrt(k), 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#b8ffcf';
      for (let i = 0; i < 9; i++) { const a = i * 2.4; const d = e.r * (0.2 + (i % 4) * 0.2); const [x, y] = [Math.round(e.x + Math.cos(a) * d), Math.round(e.y + Math.sin(a) * d - k * 18)]; ctx.fillRect(x - 2, y, 5, 1); ctx.fillRect(x, y - 2, 1, 5); }
    } else if (e.t === 'mate') { // la onda dorada del jaque mate
      const r = e.r * Math.sqrt(k);
      light(ctx, e.x, e.y, r * 1.1 + 20, 'alfil', 1 - k);
      ctx.globalAlpha = 1 - k;
      for (const [w, c] of [[16, 'rgba(255,205,90,.35)'], [7, '#ffd04a'], [2, '#ffffff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, Math.PI * 2); ctx.stroke(); }
    } else if (e.t === 'flash') { // fogonazo en la boca del arma
      const s = 1 - k;
      light(ctx, e.x, e.y, 15, e.look, s);
      ctx.fillStyle = '#ffffff';
      for (const [d, a, n] of [[2, 0, 4], [7, 0, 3], [5, 0.6, 2], [5, -0.6, 2]]) ctx.fillRect(Math.round(e.x + Math.cos(e.a + a) * d - n / 2), Math.round(e.y + Math.sin(e.a + a) * d - n / 2), Math.ceil(n * s), Math.ceil(n * s));
    } else if (e.t === 'spark') {
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = `rgb(${GLOW[e.look] || '255,255,255'})`;
      for (let i = 0; i < 5; i++) { const a = e.seed + i * 1.26; const d = 3 + k * 13; const s = k < 0.5 ? 2 : 1; ctx.fillRect(Math.round(e.x + Math.cos(a) * d), Math.round(e.y + Math.sin(a) * d), s, s); }
    }
    ctx.globalAlpha = 1;
  }

  globalThis.Arsenal = { get, GLOW, has: (id) => id in DRAW, turned, light, shot, dart, effect };
})();
