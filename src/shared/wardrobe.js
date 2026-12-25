// Las 50 prendas, dibujadas por código, y cómo se le ponen a cualquier mascota: busca su cabeza, sus ojos y su espalda.
(() => {
  const { INK } = Art;
  // Tamaño del dibujo y el punto que se apoya en la mascota: tope de la cabeza, medio de los ojos, cuello o centro del cuerpo.
  const FIT = { cabeza: [38, 38, 19, 31], cara: [38, 28, 19, 10], cuello: [38, 28, 19, 8], espalda: [56, 46, 28, 23] };
  const RED = ['#ff8a7a', '#e23b3f', '#94202f'];
  const GOLD = ['#fff3a8', '#ffc93d', '#c07f1e'];
  const WHITE = ['#ffffff', '#eef1fa', '#b7bfd6'];
  const BLUE = ['#8ec5ff', '#3f7fd9', '#274b8f'];
  const BLACK = ['#565d78', '#2b2f45', '#171a2b'];
  const STRAW = ['#fff0b8', '#ecc877', '#b98b3e'];
  const BROWN = ['#c98d58', '#8f5a34', '#5a341f'];
  const PURPLE = ['#b592ff', '#6c43c9', '#3f2387'];
  const STEEL = ['#f3f7ff', '#aab6cf', '#64708f'];
  const GREEN = ['#a4ee86', '#46b45c', '#1f7045'];
  const RAINBOW = ['#ff5a6e', '#ff9d3c', '#ffe14d', '#5fdc7a', '#4fb8ff', '#a77bff'];
  const both = (cx, fn) => { fn((d) => Math.round(cx - d - 0.5), -1); fn((d) => Math.round(cx + d - 0.5), 1); };
  const star = (g, x, y, r, c) => { g.tri(x, y - r, x - r * 0.45, y + r * 0.2, x + r * 0.45, y + r * 0.2, c); g.tri(x - r, y - r * 0.25, x + r, y - r * 0.25, x, y + r * 0.55, c); g.tri(x - r * 0.65, y + r, x, y - r * 0.1, x + r * 0.2, y + r * 0.4, c); g.tri(x + r * 0.65, y + r, x, y - r * 0.1, x - r * 0.2, y + r * 0.4, c); };

  // g: cuadrícula. f: cuadro de animación. d: distancia del centro a cada ojo.
  const DRAW = {
    // ---------- Cabeza: el pelo queda en y = 31 ----------
    lana(g) { g.ellipse(18.5, 26, 10, 9, ['#8fe0c8', '#3aa88f', '#1f6b62']); g.rect(7, 27, 24, 11, null); g.box(8, 26, 22, 5, WHITE); for (let x = 9; x < 30; x += 3) g.rect(x, 27, 1, 3, '#cfd6ea'); g.ellipse(18.5, 15, 3.6, 3.6, WHITE); for (let i = 0; i < 4; i++) g.rect(11 + i * 5, 21 + (i % 2), 2, 2, '#ffd86b'); },
    platano(g) { g.ellipse(18.5, 25, 6, 5, ['#fff6b0', '#ffe14d', '#dba51f']); for (const [x, y] of [[4, 33], [12, 36], [25, 36], [33, 33]]) g.tri(x, y, 14, 21, 23, 21, '#ffe14d'); g.tri(4, 33, 14, 22, 16, 26, '#fff6b0'); g.tri(12, 36, 15, 24, 18, 25, '#fffbe0'); g.tri(25, 36, 20, 25, 22, 24, '#fffbe0'); g.box(17, 14, 4, 8, ['#e8d24a', '#c9a52c', '#8a6a1a']); g.rect(17, 13, 4, 2, '#5a4316'); },
    cubeta(g) { for (let y = 0; y < 17; y++) { const w = 9 + y * 0.22; g.rect(19 - w, 14 + y, w * 2, 1, y < 2 ? STEEL[0] : STEEL[1]); g.rect(19 + w * 0.45, 14 + y, w * 0.55, 1, STEEL[2]); g.rect(19 - w * 0.75, 14 + y, 2, 1, '#ffffff'); } g.rect(9, 19, 20, 1, STEEL[2]); g.box(5, 30, 28, 3, STEEL); g.line(8, 27, 6, 34, '#5a6480'); },
    cono(g) { for (let y = 0; y < 24; y++) { const w = 1.5 + y * 0.33; const white = (y > 7 && y < 12) || (y > 16 && y < 20); g.rect(19 - w, 6 + y, w * 2, 1, white ? '#ffffff' : '#ff7a2b'); g.rect(19 + w * 0.35, 6 + y, w * 0.65, 1, white ? '#cfd6ea' : '#c9501a'); } g.box(7, 29, 24, 4, ['#ffa25e', '#ff7a2b', '#a83c12']); },
    cumple(g) { for (let y = 0; y < 22; y++) { const w = 1 + y * 0.36; for (let x = -w; x < w; x++) g.set(19 + x, 9 + y, ['#ff5fa2', '#ffffff', '#4fb8ff'][Math.floor((y + x * 0.6 + 60) / 4) % 3]); } both(19, (at) => { g.rect(at(3), 29, 2, 2, '#ffe14d'); g.rect(at(7), 30, 2, 2, '#ffe14d'); }); g.rect(11, 30, 16, 2, '#ffe14d'); star(g, 18.5, 6, 4.5, '#ffe14d'); },
    chef(g) { g.ellipse(12, 16, 6, 6, WHITE); g.ellipse(26, 16, 6, 6, WHITE); g.ellipse(19, 12, 8, 7.5, WHITE); g.rect(11, 16, 16, 8, WHITE[1]); g.box(10, 23, 18, 9, WHITE); for (const x of [14, 19, 24]) g.rect(x, 24, 1, 6, WHITE[2]); g.rect(10, 29, 18, 1, WHITE[2]); },
    chupalla(g) { g.ellipse(19, 30, 17, 3.6, STRAW); g.ellipse(19, 24, 8.5, 6.5, STRAW); g.rect(11, 24, 17, 5, STRAW[1]); for (let y = 20; y < 26; y += 2) for (let x = 12 + (y % 4) / 2; x < 27; x += 3) g.set(x, y, STRAW[2]); g.rect(10, 26, 18, 3, '#d5283a'); g.rect(10, 26, 18, 1, '#ffffff'); g.rect(27, 26, 3, 6, '#274b8f'); for (let x = 5; x < 34; x += 4) g.set(x, 30, STRAW[2]); },
    helice(g, f) { for (let i = 0; i < 6; i++) { const a = -Math.PI + (i / 6) * Math.PI; const b = a + Math.PI / 6; g.tri(19, 30, 19 + Math.cos(a) * 11, 30 + Math.sin(a) * 11, 19 + Math.cos(b) * 11, 30 + Math.sin(b) * 11, RAINBOW[i]); } g.box(7, 29, 24, 3, BLUE); g.rect(18, 13, 2, 7, STEEL[1]); if (f) { g.box(5, 11, 28, 3, RED); g.rect(5, 11, 14, 3, GOLD[1]); } else { g.box(13, 11, 12, 3, RED); g.rect(13, 11, 6, 3, GOLD[1]); } g.rect(17, 10, 4, 5, STEEL[2]); },
    vaquero(g) { g.ellipse(19, 30, 18, 3.4, BROWN); g.tri(1, 26, 7, 31, 1, 31, BROWN[0]); g.tri(37, 26, 31, 31, 37, 31, BROWN[1]); g.ellipse(14.5, 20, 5.5, 7, BROWN); g.ellipse(23.5, 20, 5.5, 7, BROWN); g.rect(10, 20, 18, 9, BROWN[1]); g.rect(18, 15, 2, 6, BROWN[2]); g.box(10, 25, 18, 4, BLACK); star(g, 19, 26.6, 3.6, GOLD[1]); },
    pato(g) { g.ellipse(17, 26, 9, 6, ['#fff6a0', '#ffd83a', '#d59a1c']); g.ellipse(24, 17, 6, 6, ['#fff6a0', '#ffd83a', '#d59a1c']); g.tri(7, 20, 7, 27, 13, 26, '#ffd83a'); g.tri(29, 16, 36, 19, 29, 21, '#ff8a2e'); g.rect(29, 18, 6, 1, '#c9501a'); g.rect(25, 15, 2, 3, INK); g.set(25, 15, '#fff'); g.ellipse(15, 26, 4, 3, ['#ffe873', '#f0bd2c', '#d59a1c']); },
    pirata(g) { g.tri(2, 30, 19, 10, 36, 30, BLACK[1]); g.ellipse(19, 22, 14, 9, BLACK); g.rect(3, 29, 32, 3, BLACK[1]); for (let x = 3; x < 35; x++) g.set(x, 29 - Math.sin(((x - 3) / 32) * Math.PI) * 9, GOLD[1]); g.rect(3, 31, 32, 1, GOLD[2]); g.ellipse(18.5, 24, 3.6, 3, WHITE[0]); g.rect(17, 26, 4, 3, WHITE[0]); g.rect(16, 23, 2, 2, INK); g.rect(20, 23, 2, 2, INK); g.line(12, 21, 25, 29, WHITE[2]); g.line(25, 21, 12, 29, WHITE[2]); g.ellipse(18.5, 24, 3.6, 3, WHITE[0]); g.rect(16, 23, 2, 2, INK); g.rect(20, 23, 2, 2, INK); },
    mago(g) { g.tri(27, 2, 9, 30, 29, 30, PURPLE[1]); g.tri(27, 2, 9, 30, 15, 30, PURPLE[0]); g.tri(27, 2, 25, 30, 29, 30, PURPLE[2]); g.tri(27, 2, 34, 7, 24, 9, PURPLE[1]); g.ellipse(19, 30, 15, 3.4, PURPLE); g.box(10, 25, 19, 3, GOLD); star(g, 19, 19, 3.6, GOLD[0]); star(g, 25, 12, 2.4, '#ffffff'); g.rect(14, 26, 1, 1, '#fff'); },
    casco(g) { g.ellipse(19, 21, 15, 15, WHITE); for (let y = -15; y <= 15; y++) for (let x = -15; x <= 15; x++) if (x * x / 144 + (y - 1) ** 2 / 130 <= 1) g.set(19 + x, 24 + y, null); both(19, (at) => { g.box(at(14) - 1, 20, 4, 9, RED); }); g.rect(17, 1, 2, 6, STEEL[1]); g.ellipse(17.5, 1.6, 1.8, 1.8, RED); g.line(9, 13, 13, 9, '#d8f4ff', 2); g.rect(27, 14, 2, 2, '#d8f4ff'); },
    corona(g) { for (const [x, h] of [[8, 11], [13, 8], [19, 14], [25, 8], [30, 11]]) { g.tri(x, 30 - h - 5, x - 4, 29, x + 4, 29, GOLD[1]); g.ellipse(x - 0.5, 29 - h - 5, 1.8, 1.8, x === 19 ? RED : BLACK); } g.box(7, 24, 25, 7, GOLD); g.rect(7, 29, 25, 2, GOLD[2]); for (const [x, c] of [[10, '#c22b48'], [18, '#7a3bff'], [27, '#c22b48']]) { g.rect(x, 25, 3, 3, c); g.set(x, 25, '#fff'); } g.rect(9, 25, 1, 3, GOLD[0]); },
    cuernos(g) { both(19, (at, s) => { for (let i = 0; i < 20; i++) { const t = i / 19; const x = 19 + s * (7 + Math.sin(t * 2.4) * 9); const w = 7 * (1 - t) + 1; g.rect(x - w / 2, 31 - i * 1.35, w, 2, i % 4 === 3 ? '#4a0d1c' : i > 14 ? '#ffcf74' : '#a31f36'); g.rect(x - w / 2, 31 - i * 1.35, 1, 2, i > 14 ? '#fff0b0' : '#ff5f6e'); } }); g.box(10, 29, 18, 3, ['#6d1b3a', '#40102a', '#1c0713']); g.rect(17, 28, 4, 4, '#ff8a2e'); g.rect(18, 29, 2, 2, '#ffe14d'); },
    monitor(g, f) { g.box(3, 4, 32, 25, ['#f1ead8', '#d9cfb6', '#9a8f74']); g.rect(6, 7, 26, 18, '#0f1b5e'); g.rect(7, 8, 24, 16, '#1f57e0'); g.rect(11, 12, 3, 4, '#fff'); g.rect(24, 12, 3, 4, '#fff'); for (let x = -5; x <= 5; x++) g.rect(19 + x, 19 + Math.round((x * x) / 9) - 1, 1, 2, '#fff'); g.rect(8, 9, 10, 1, '#7da2ff'); g.rect(29, 26, 3, 2, f ? '#5dff8a' : '#2b7a4a'); g.box(12, 29, 14, 3, ['#c8bd9f', '#a99d7d', '#7d7258']); },
    dragon(g) { both(19, (at, s) => { g.tri(at(5), 14, at(14), 1, at(11), 16, '#ffe9b0'); g.tri(at(9), 19, at(18), 12, at(12), 26, '#1f9a6a'); }); g.ellipse(18.5, 21, 13, 12, ['#7cf0b0', '#2fb87c', '#146b52']); g.rect(4, 29, 30, 9, null); for (let i = 0; i < 4; i++) g.tri(16, 7 + i * 4, 21, 7 + i * 4, 18.5, 2 + i * 4, '#ffcf3d'); both(19, (at) => { g.ellipse(at(6), 20, 3, 3.4, '#fff3b0'); g.rect(at(6), 17, 1, 7, '#c01f3a'); g.rect(at(2), 26, 2, 2, '#0e4638'); }); g.rect(6, 28, 26, 2, '#0e4638'); for (let x = 7; x < 31; x += 4) g.tri(x, 30, x + 3, 30, x + 1.5, 35, '#ffffff'); },

    // ---------- Cara: los ojos quedan en y = 10 ----------
    narizota(g) { g.ellipse(18.5, 13.5, 3.8, 3.6, RED); g.rect(17, 11, 2, 2, '#ffd0c8'); },
    abuelita(g, f, d) { g.rect(19 - d, 10, d * 2, 1, GOLD[1]); both(19, (at) => { ring(g, at(d), 10, 3.6, GOLD[1]); g.rect(at(d) - 1, 8, 1, 2, '#ffffff'); }); },
    chupete(g) { g.ellipse(18.5, 14.5, 5.4, 3.4, ['#bfe6ff', '#6bb8ff', '#3a78c9']); g.ellipse(18.5, 14.5, 2.2, 2, ['#ffffff', '#ffe08a', '#e0a83a']); ring(g, 18.5, 19, 3, '#ffe08a'); },
    bigote(g) { both(19, (at) => { g.ellipse(at(3), 14.5, 3.6, 2.2, BROWN[2]); g.tri(at(5), 13, at(11), 9, at(6), 17, BROWN[2]); g.rect(at(3), 13, 2, 1, BROWN[1]); }); },
    esnorquel(g, f, d) { const w = d + 5; g.box(19 - w, 5, w * 2, 11, ['#ffd36b', '#ff9d2e', '#b9601a']); g.rect(19 - w + 2, 7, w * 2 - 4, 7, '#8fe3f0'); g.rect(19 - w + 3, 8, 4, 1, '#ffffff'); g.rect(19 - w + 3, 9, 2, 1, '#ffffff'); g.rect(17, 12, 4, 4, '#ff9d2e'); g.rect(19 + w, 0, 3, 19, '#3a78c9'); g.rect(19 + w, 0, 3, 4, '#ff5a6e'); g.rect(22, 18, w - 1, 3, '#3a78c9'); },
    lentes3d(g, f, d) { const w = d + 5; g.rect(19 - w, 6, w * 2, 9, '#ffffff'); g.rect(17, 12, 4, 3, null); g.rect(19 - w + 2, 8, w - 4, 5, '#ff3d55'); g.rect(21, 8, w - 4, 5, '#2dc8f0'); g.rect(19 - w + 2, 8, 2, 1, '#ffb0ba'); g.rect(21, 8, 2, 1, '#c0f4ff'); },
    parche(g, f, d) { g.line(19 - d - 6, 4, 19 + d + 7, 9, INK, 1); g.line(19 - d - 6, 5, 19 + d + 7, 10, INK, 1); g.ellipse(18.5 + d, 10.5, 4, 4.2, BLACK); g.rect(17 + d, 8, 2, 1, '#8a93b5'); },
    barba(g) { for (let y = 0; y < 15; y++) { const w = y < 4 ? 8 + y * 0.4 : 9.6 * Math.sqrt(1 - ((y - 3) / 12) ** 2); g.rect(19 - w, 12 + y, w * 2, 1, WHITE[1]); g.rect(19 + w * 0.4, 12 + y, w * 0.6, 1, WHITE[2]); } for (const x of [13, 17, 21, 24]) g.line(x, 17, 18 + (x - 18) * 0.5, 24, '#cfd6ea'); g.rect(16, 13, 6, 2, '#8c2438'); both(19, (at) => { g.ellipse(at(4), 12, 4, 2, WHITE[0]); }); },
    monoculo(g, f, d) { ring(g, 18.5 + d, 10, 4.2, GOLD[1]); g.rect(17 + d, 8, 1, 2, '#ffffff'); g.line(19 + d + 4, 12, 19 + d + 5, 22, GOLD[2]); g.rect(19 + d + 4, 21, 3, 3, GOLD[1]); },
    colmillos(g) { g.rect(13, 14, 12, 3, '#6d0f24'); both(19, (at) => { g.tri(at(3) - 1, 15, at(3) + 2, 15, at(3) + 0.5, 21, '#ffffff'); g.rect(at(1), 15, 1, 1, '#ffffff'); }); g.set(16, 21, '#ff3b52'); },
    laser(g, f, d) { both(19, (at, s) => { g.ellipse(at(d), 10, 3.4, 3.4, ['#ffb0a0', '#ff2f45', '#a30f2a']); g.rect(at(d), 9, 2, 2, '#ffffff'); for (let i = 0; i < 8; i++) g.rect(at(d) + s * (3 + i) - 0.5, 10 + i * (0.6 + f * 0.15), 2, 2, i % 3 ? '#ff5a4a' : '#ffd0a0'); }); g.rect(19 - d, 6, d * 2, 1, '#7d0a1e'); },
    pixelado(g, f, d) { const w = d + 5; g.rect(19 - w, 7, w * 2, 2, '#0b0d16'); for (const x of [19 - w + 1, 20]) { g.rect(x, 9, w - 2, 2, '#0b0d16'); g.rect(x + 1, 11, w - 4, 2, '#0b0d16'); g.rect(x + 2, 13, w - 6, 1, '#0b0d16'); g.rect(x + 1, 9, 2, 1, '#ffffff'); g.rect(x + 2, 10, 2, 1, '#ffffff'); } },

    // ---------- Cuello: la garganta queda en y = 8 ----------
    corbata(g) { g.box(10, 6, 18, 2, WHITE); g.tri(15, 7, 23, 7, 19, 12, RED[1]); g.tri(19, 9, 15, 20, 23, 20, RED[1]); g.tri(15, 20, 23, 20, 19, 25, RED[1]); for (const y of [13, 17, 21]) g.line(17, y + 1, 21, y - 1, GOLD[1]); g.line(19, 10, 16, 20, RED[0]); },
    bufanda(g) { g.ellipse(18.5, 8, 11.5, 4, ['#ffb0c0', '#ef5f86', '#a5325a']); for (let x = 9; x < 29; x += 5) g.rect(x, 5, 2, 6, '#ffffff'); g.box(22, 9, 6, 14, ['#ffb0c0', '#ef5f86', '#a5325a']); g.rect(22, 13, 6, 2, '#ffffff'); g.rect(22, 18, 6, 2, '#ffffff'); for (const x of [22, 24, 26]) g.rect(x, 23, 1, 3, '#ef5f86'); },
    panuelo(g) { g.box(8, 6, 22, 3, RED); g.tri(8, 8, 30, 8, 19, 20, RED[1]); g.tri(8, 8, 19, 20, 14, 8, RED[0]); for (const [x, y] of [[14, 10], [19, 10], [24, 10], [17, 13], [21, 13], [19, 16]]) g.set(x, y, '#ffffff'); },
    humita(g) { g.rect(10, 7, 18, 2, BLACK[2]); both(19, (at) => { g.tri(at(1), 9, at(8), 3, at(8), 14, PURPLE[1]); g.tri(at(2), 8, at(8), 3, at(8), 7, PURPLE[0]); }); g.box(17, 6, 4, 6, GOLD); },
    empanada(g) { g.line(9, 4, 17, 11, BROWN[1]); g.line(28, 4, 20, 11, BROWN[1]); for (let y = 0; y < 9; y++) { const w = 9 * Math.sqrt(1 - (y / 9) ** 2); g.rect(19 - w, 12 + y, w * 2, 1, y < 2 ? '#ffe0a0' : '#eeb458'); } for (let a = 0.2; a < 3; a += 0.33) g.ellipse(18.5 + Math.cos(a) * 9, 12.5 + Math.sin(a) * 8.6, 1.4, 1.4, '#c9803a'); g.rect(15, 14, 2, 1, '#c9803a'); g.rect(20, 15, 2, 1, '#c9803a'); g.rect(17, 11, 4, 2, GOLD[1]); },
    flotador(g) { for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; g.ellipse(18.5 + Math.cos(a) * 13, 13 + Math.sin(a) * 3.4, 3, 3, Math.floor(i / 7.5) % 2 ? ['#ffffff', '#ffffff', '#c9d3ea'] : RED); } g.ellipse(33, 6, 3, 3, ['#fff6a0', '#ffd83a', '#d59a1c']); g.rect(33, 5, 1, 2, INK); g.rect(35, 6, 3, 2, '#ff8a2e'); },
    medalla(g) { g.tri(10, 4, 15, 4, 20, 14, BLUE[1]); g.tri(23, 4, 28, 4, 18, 14, BLUE[0]); g.ellipse(18.5, 17, 6.4, 6.4, ['#ffffff', '#d3daea', '#8993ad']); g.ellipse(17, 15.5, 1.6, 1.6, '#a9b3c9'); g.ellipse(21, 18.5, 1.3, 1.3, '#a9b3c9'); g.ellipse(17, 20, 1, 1, '#a9b3c9'); ring(g, 18.5, 17, 6.6, GOLD[1]); },
    cadena(g) { for (let i = 0; i <= 12; i++) { const a = Math.PI * (i / 12); g.ellipse(18.5 + Math.cos(a) * 11, 6 + Math.sin(a) * 9, 1.9, 1.7, i % 2 ? GOLD : ['#ffffff', '#ffe27a', '#c07f1e']); } g.box(13, 15, 12, 10, GOLD); g.rows(16, 17, ['####..', '#...#.', '####..', '#...#.', '####..'], { '#': '#7a4a10' }); },
    agujero(g, f) { g.line(9, 4, 16, 11, '#8a63d0'); g.line(28, 4, 21, 11, '#8a63d0'); g.ellipse(18.5, 16, 9, 3.6 + f, ['#fff0c0', '#ff9d3c', '#b53f7a']); g.ellipse(18.5, 16, 6, 6, ['#e0a0ff', '#8f3cff', '#3b0f7a']); g.ellipse(18.5, 16, 4.4, 4.4, '#05020c'); g.rect(10, 17, 17, 1, '#ffe9a0'); for (const [x, y] of f ? [[7, 12], [30, 21], [24, 8]] : [[8, 21], [29, 11], [13, 8]]) g.rect(x, y, 1, 1, '#ffffff'); },

    // ---------- Espalda: el cuerpo tapa el medio, así que lo bueno asoma por los lados y por arriba ----------
    mochila(g) { g.box(14, 8, 28, 30, ['#ff9a8a', '#e0554f', '#94303a']); g.box(17, 20, 22, 13, ['#ffc07a', '#ef8a3c', '#a8541f']); g.rect(26, 24, 4, 3, GOLD[1]); g.rect(22, 4, 12, 5, null); ring(g, 27.5, 7, 4, '#94303a'); g.box(10, 22, 5, 12, BLUE); g.box(41, 22, 5, 12, BLUE); star(g, 28, 14, 4, '#fff'); },
    sarten(g) { g.line(28, 22, 48, 2, BLACK[1], 4); g.line(29, 22, 48, 3, BLACK[0], 1); g.ellipse(24, 26, 14, 14, STEEL[2]); g.ellipse(24, 26, 12, 12, BLACK); g.ellipse(23, 27, 7, 6, '#ffffff'); g.ellipse(24, 26, 3, 3, GOLD); },
    globos(g, f) { for (const [x, y, c] of [[10, 10, RED], [27, 6 + f, GOLD], [45, 11, BLUE], [18, 18 - f, GREEN], [38, 19, PURPLE]]) { g.line(x, y + 7, 28, 44, '#dfe4f2'); g.ellipse(x, y, 6, 7, c); g.rect(x - 3, y - 4, 2, 3, '#ffffff'); g.rect(x - 1, y + 7, 2, 1, c[2]); } },
    guitarra(g) { g.line(24, 26, 46, 3, BROWN[2], 4); g.line(25, 26, 46, 4, '#e8c890', 1); g.box(43, 0, 8, 6, BROWN); g.ellipse(18, 33, 11, 10, ['#ffcf8a', '#d9853c', '#8f4a1c']); g.ellipse(25, 25, 8, 7, ['#ffcf8a', '#d9853c', '#8f4a1c']); g.ellipse(22, 28, 3.6, 3.6, '#40200f'); g.line(14, 36, 40, 9, '#fff6df'); },
    loro(g, f) { g.tri(39, 24, 47, 24, 44, 44, BLUE[1]); g.tri(39, 24, 42, 24, 40, 40, GOLD[1]); g.ellipse(43, 17, 6, 9, ['#a4ee86', '#3fbf55', '#1f7045']); g.ellipse(43, 8, 5.4, 5.4, RED); g.ellipse(46, 18, 3, 6 - f, ['#ffe14d', '#ff9d2e', '#c9501a']); g.tri(37, 6, 37, 12, 32, 11, '#2b2f45'); g.ellipse(40.5, 7, 1.8, 1.8, '#ffffff'); g.set(40, 7, INK); g.rect(40, 26, 2, 3, '#ff9d2e'); g.rect(44, 26, 2, 3, '#ff9d2e'); },
    chamanto(g) { for (let y = 0; y < 27; y++) { const w = 12 + y * 0.42; const c = y < 3 ? '#1d1730' : ['#c4283a', '#c4283a', '#c4283a', '#ffd04a', '#1f7045', '#1f7045', '#ffffff', '#274b8f', '#274b8f'][(y - 3) % 9]; g.rect(28 - w, 12 + y, w * 2, 1, c); } for (let x = 6; x < 50; x += 3) g.rect(x, 39, 1, 4, '#ffd04a'); for (let x = 9; x < 48; x += 6) { g.rect(x, 24, 2, 2, '#ffd04a'); } },
    murcielago(g, f) { both(28, (at) => { const u = f * 3; g.tri(at(6), 16, at(27), 4 + u, at(22), 26 + u, '#4a2a68'); g.tri(at(6), 16, at(22), 24 + u, at(6), 32, '#4a2a68'); g.tri(at(24), 22 + u, at(27), 30 + u, at(19), 24, '#35194f'); g.tri(at(17), 24 + u, at(18), 34, at(11), 27, '#35194f'); g.line(at(6), 16, at(27), 4 + u, '#8f5cc0', 2); g.line(at(6), 17, at(26), 25 + u, '#7a48a8'); g.line(at(6), 18, at(17), 31, '#7a48a8'); g.rect(at(27), 2 + u, 2, 3, '#ffe9b0'); }); },
    cohetes(g, f) { both(28, (at) => { g.tri(at(17), 0, at(21), 9, at(12), 9, RED[1]); for (let x = 12; x < 22; x++) g.rect(at(x), 9, 1, 22, x < 14 ? STEEL[0] : x > 19 ? STEEL[2] : STEEL[1]); g.rect(at(21), 14, 10, 0, RED[1]); for (let x = 12; x < 22; x++) g.rect(at(x), 14, 1, 3, RED[1]); g.tri(at(20), 23, at(26), 33, at(20), 31, RED[1]); g.tri(at(13), 31, at(20), 31, at(16.5), 40 + f * 5, '#ff8a2e'); g.tri(at(15), 31, at(18), 31, at(16.5), 36 + f * 4, '#fff0a0'); }); g.box(20, 16, 16, 8, BLACK); },
    capa(g, f) { for (let y = 0; y < 34; y++) { const w = 9 + y * 0.46; for (let x = -w; x < w; x++) g.set(28 + x, 9 + y, x / w < -0.7 ? '#5a4ac0' : x / w > 0.6 ? '#1a1450' : '#2f2590'); g.set(28 - w, 9 + y, GOLD[1]); g.set(28 + w - 1, 9 + y, GOLD[2]); } both(28, (at) => { g.tri(at(8), 12, at(16), 2, at(13), 15, '#5a4ac0'); g.tri(at(9), 11, at(15), 4, at(12), 13, GOLD[1]); }); star(g, 11, 36, 3, '#fff6b0'); star(g, 44, 30, 3.4, '#fff6b0'); for (const [x, y] of [[16, 27], [40, 38], [28, 38], [17, 20], [39, 20], [33, 32], [22, 34]]) g.rect(x, y + f, 1, 1, '#ffffff'); g.rect(22, 9, 12, 2, GOLD[1]); },
    manto(g) { for (let y = 0; y < 35; y++) { const w = 11 + y * 0.44; for (let x = -w; x < w; x++) g.set(28 + x, 8 + y, x / w > 0.6 ? '#6d0f24' : x / w < -0.7 ? '#e8405f' : '#b01f3c'); } const fur = (x, y) => { g.ellipse(x, y, 3, 2.6, WHITE); }; for (let i = 0; i <= 8; i++) { fur(28 - 26 + i * 6.5, 42); } both(28, (at) => { for (let i = 0; i < 6; i++) fur(at(10 + i * 3), 12 + i * 6); }); g.ellipse(28, 9, 16, 5, WHITE); for (const [x, y] of [[16, 9], [22, 11], [34, 11], [40, 9], [6, 42], [19, 42], [32, 42], [45, 42]]) g.rect(x, y, 1, 2, INK); },
    alas(g, f) { both(28, (at) => { const u = f * 3; for (let i = 0; i < 5; i++) { const y = 6 + i * 6 + u * (1 - i / 5); const l = 27 - i * 3.4; g.tri(at(5), 14 + i * 3, at(l), y - 2, at(l - 5), y + 7, i % 2 ? '#dbe6ff' : '#ffffff'); g.tri(at(5), 14 + i * 3, at(l - 5), y + 7, at(6), 22 + i * 3, i % 2 ? '#c4d3f7' : '#eef3ff'); } g.line(at(5), 13, at(26), 3 + u, '#ffffff', 2); }); },
    arcoiris(g, f) { both(28, (at) => { for (let i = 0; i < 6; i++) { const u = (f ? 2 : 0) * (1 - i / 6); g.tri(at(5), 11 + i * 3, at(27 - i * 2.4), 1 + i * 6 + u, at(25 - i * 2.6), 9 + i * 6 + u, RAINBOW[i]); g.tri(at(5), 11 + i * 3, at(25 - i * 2.6), 9 + i * 6 + u, at(6), 17 + i * 3, RAINBOW[i]); g.line(at(5), 11 + i * 3, at(27 - i * 2.4), 1 + i * 6 + u, '#ffffff'); } }); for (const [x, y] of f ? [[4, 20], [51, 12], [14, 40]] : [[8, 32], [48, 26], [42, 41]]) star(g, x, y, 2.4, '#ffffff'); },
  };
  function ring(g, cx, cy, r, c) { for (let a = 0; a < 64; a++) g.set(cx + Math.cos((a / 32) * Math.PI) * r, cy + Math.sin((a / 32) * Math.PI) * r, c); }

  const MOVES = ['helice', 'monitor', 'laser', 'agujero', 'globos', 'loro', 'murcielago', 'cohetes', 'capa', 'alas', 'arcoiris'];
  const WRAP = ['bufanda', 'panuelo', 'flotador', 'corbata', 'humita', 'cadena']; // se ven también por detrás
  const baked = {};
  function get(id, frame = 0, d = 4) {
    const { slot } = Wear.ITEMS[id];
    const f = MOVES.includes(id) ? frame % 2 : 0;
    d = slot === 'cara' ? Math.max(3, Math.min(9, Math.round(d))) : 4;
    const key = `${id}${f}${d}`;
    if (baked[key]) return baked[key];
    const g = new Art.Grid(FIT[slot][0], FIT[slot][1]);
    DRAW[id](g, f, d);
    g.outline(INK);
    return (baked[key] = g.canvas());
  }

  // ---------- Medidas de cada mascota ----------
  const [PAD, SKY, WIDE, TALL] = [14, 34, 60, 80]; // borde a los lados y arriba de la caja de 32×32, y tamaño total
  const paint = (k) => Object.assign(document.createElement('canvas'), { width: Math.round(WIDE * k), height: Math.round(TALL * k) }).getContext('2d', { willReadFrequently: true });
  const topOf = (data, n, k) => { for (let y = 0; y < TALL * k; y++) for (let x = Math.floor((PAD + 12) * k); x < (PAD + 20) * k; x++) if (data[(y * n + x) * 4 + 3] > 120) return y / k; return SKY + 10; };
  const names = new WeakMap();
  let count = 0;
  const nameOf = (skin) => { if (typeof skin !== 'object') return skin; if (!names.has(skin)) names.set(skin, `propia${++count}`); return names.get(skin); };
  const known = new Map();
  function measure(o, k) {
    const key = `${nameOf(o.skin)}|${o.form}|${k}`;
    if (known.has(key)) return known.get(key);
    const [n, tall] = [Math.round(WIDE * k), Math.round(TALL * k)];
    const c = paint(k);
    c.scale(k, k);
    Art.drawPet(c, PAD, SKY, { form: o.form, skin: o.skin, frame: 0, mood: 'calm', dir: 1 });
    const { data } = c.getImageData(0, 0, n, tall);
    const solid = (x, y) => x >= 0 && y >= 0 && x < n && y < tall && data[(y * n + x) * 4 + 3] > 120;
    const top = topOf(data, n, k);
    let low = tall - 1;
    while (low > 0 && !Array.from({ length: n }, (_, x) => solid(x, low)).some(Boolean)) low--;
    const foot = (low + 1) / k;
    const widths = [];
    for (let y = Math.round((top + 2) * k); y < (foot - 4) * k; y++) { let [a, b] = [n, -1]; for (let x = 0; x < n; x++) if (solid(x, y)) { a = Math.min(a, x); b = x; } if (b >= 0) widths.push((b - a + 1) / k); }
    widths.sort((a, b) => a - b);
    const width = widths[Math.floor(widths.length * 0.4)] || 20;
    // Los ojos: lo oscuro que está rodeado de cuerpo, a ambos lados del centro.
    const far = Math.round(2.6 * k);
    const mid = (PAD + 16) * k;
    const dark = [];
    for (let y = Math.round((top + 2) * k); y < (top + (foot - top) * 0.68) * k; y++) {
      for (let x = 0; x < n; x++) {
        const i = (y * n + x) * 4;
        if (!solid(x, y) || data[i] + data[i + 1] + data[i + 2] > 170 || Math.abs(x + 0.5 - mid) < 1.6 * k) continue;
        if (solid(x - far, y) && solid(x + far, y) && solid(x, y - far) && solid(x, y + far)) dark.push([x + 0.5, y + 0.5]);
      }
    }
    const first = dark.length ? dark[0][1] : 0;
    const near = dark.filter((p) => p[1] < first + 4 * k);
    const mean = (list, i) => list.reduce((s, p) => s + p[i], 0) / list.length;
    const [l, r] = [near.filter((p) => p[0] < mid), near.filter((p) => p[0] > mid)];
    const seen = l.length && r.length;
    const m = {
      top, foot, width,
      eyes: seen ? mean(near, 1) / k - top : (foot - top) * 0.4,
      gap: seen ? (mean(r, 0) - mean(l, 0)) / 2 / k : 4,
      size: Math.max(0.6, Math.min(1.25, width / 21)),
    };
    m.neck = Math.min(foot - top - 5, m.eyes + (foot - top - m.eyes) * 0.5);
    known.set(key, m);
    return m;
  }

  // Cuánto baja cada lugar desde el tope de la cabeza.
  const LOWER = { casco: 19, monitor: 5, cubeta: 4, dragon: 5, lana: 2 }; // estos se calzan más abajo
  const drop = (slot, m, id) => ({ cabeza: (LOWER[id] || 1) * m.size, cara: m.eyes, cuello: m.neck, espalda: (m.foot - m.top) * 0.45 })[slot];
  const list = (wear) => ['espalda', 'cuello', 'cara', 'cabeza'].map((slot) => wear?.[slot]).filter((id) => id && Wear.ITEMS[id]);

  const lows = {};
  function lowest(id, img) { // última fila con dibujo
    if (lows[id]) return lows[id];
    const { data } = img.getContext('2d').getImageData(0, 0, img.width, img.height);
    let y = img.height - 1;
    while (y > 0 && !Array.from({ length: img.width }, (_, x) => data[(y * img.width + x) * 4 + 3]).some(Boolean)) y--;
    return (lows[id] = ((y + 1) * FIT[Wear.ITEMS[id].slot][1]) / img.height);
  }

  const looks = new Map(); // un dibujo por pose: vestirla no cuesta nada cuadro a cuadro
  function draw(ctx, x, y, o) {
    const k = Math.max(1, Math.round(ctx.getTransform().a));
    const ids = list(o.wear);
    const key = [nameOf(o.skin), o.form, k, o.frame % 4, o.mood, !!o.blink, o.look?.x, o.look?.y, !!o.walking, !!o.eating, !!o.held, o.hat, o.dir < 0, ids].join('|');
    let cv = looks.get(key);
    if (!cv) {
      const c = paint(k);
      c.imageSmoothingEnabled = false;
      c.scale(k, k);
      Art.drawPet(c, PAD, SKY, { ...o, wear: null, hat: o.wear.cabeza ? null : o.hat });
      const m = measure(o, k);
      const top = topOf(c.getImageData(0, 0, c.canvas.width, c.canvas.height).data, c.canvas.width, k);
      const size = Math.max(1, Math.round(m.size * k)) / k;
      for (const id of ids) {
        const { slot } = Wear.ITEMS[id];
        const [w, h, ax, ay] = FIT[slot];
        c.save();
        c.globalCompositeOperation = slot === 'espalda' ? 'destination-over' : 'source-over';
        c.translate(PAD + 16, Math.round((top + drop(slot, m, id)) * k) / k);
        c.scale(o.dir < 0 ? -size : size, size);
        const img = get(id, o.frame, m.gap / size);
        // En mascotas bajitas la prenda se acorta: se saltan filas del medio y el ruedo toca justo el suelo.
        const low = lowest(id, img);
        const cut = slot === 'cabeza' ? 0 : Math.min(low - ay - 2, Math.ceil((low - ay) - (m.foot - top - drop(slot, m, id)) / size));
        if (cut > 0) {
          const hem = slot === 'espalda' ? Math.max(3, low - cut - 15) : 3; // la capa pliega arriba, tapada por el cuerpo
          const rows = low - hem - cut;
          const f = img.height / h;
          c.drawImage(img, 0, 0, img.width, rows * f, -ax, -ay, w, rows);
          c.drawImage(img, 0, (low - hem) * f, img.width, hem * f, -ax, rows - ay, w, hem);
        } else c.drawImage(img, -ax, -ay, w, h);
        c.restore();
      }
      if (looks.size > 160) looks.clear();
      looks.set(key, (cv = c.canvas));
    }
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cv, x - PAD, y - SKY, WIDE, TALL);
    ctx.restore();
  }

  // Para el 3D: cada prenda por separado, con su altura sobre los pies.
  function parts(o) {
    const m = measure(o, 1);
    return list(o.wear).map((id) => {
      const { slot } = Wear.ITEMS[id];
      const [, h, , ay] = FIT[slot];
      return { id, slot, wrap: WRAP.includes(id), size: m.size, img: get(id, o.frame, m.gap / m.size), y: m.foot - m.top - drop(slot, m, id) - (h - ay) * m.size };
    });
  }

  // El dibujo recortado, para mostrarla sola.
  const icons = {};
  function icon(id, scale, dark = false) {
    const key = id;
    if (!icons[key]) {
      const src = get(id);
      const { data, width: w, height: h } = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, src.width, src.height);
      let [x0, y0, x1, y1] = [w, h, 0, 0];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      icons[key] = [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
    }
    const [x, y, w, h] = icons[key];
    const cv = Object.assign(document.createElement('canvas'), { width: w, height: h, className: 'px' });
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(get(id), -x, -y);
    if (dark) { c.globalCompositeOperation = 'source-in'; c.fillStyle = dark; c.fillRect(0, 0, w, h); }
    Object.assign(cv.style, { width: `${w * scale}px`, height: `${h * scale}px` });
    return cv;
  }

  globalThis.Wardrobe = { get, draw, parts, icon };
})();
