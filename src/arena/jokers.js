// Los comodines y retoques, en 24×24: cada uno es un personaje. Para agregar uno: su regla en core/arena.js y su dibujo aquí.
(() => {
  const DARK = '#1c1226';
  const GOLD = ['#fff0b0', '#ffc93d', '#c07f1e'];
  const STEEL = ['#f4f7ff', '#b4c0d8', '#6b7896'];
  const RED = ['#ff8f8f', '#e0343f', '#8f1a33'];
  const PINK = ['#ffd0e0', '#ff86b0', '#c04a7c'];
  const GREEN = ['#a8f08a', '#46b45c', '#1f7045'];
  const BLUE = ['#a8ccff', '#4a86e0', '#264a94'];
  const PURPLE = ['#d8b8ff', '#9363dc', '#54308f'];
  const WOOD = ['#d99a66', '#9a5f3a', '#5c3422'];

  // Ojos con brillo y boca: 'feliz', 'malo', 'pillo' o 'serio'.
  function face(g, x, y, gap = 6, mood = 'feliz', ink = DARK) {
    for (const ex of [x - gap / 2 - 1, x + gap / 2 - 1]) { g.rect(ex, y, 2, 3, ink); g.set(ex, y, '#ffffff'); }
    if (mood === 'malo') { g.line(x - gap / 2 - 2, y - 2, x - gap / 2 + 1, y - 1, ink); g.line(x + gap / 2 + 1, y - 2, x + gap / 2 - 2, y - 1, ink); }
    if (mood === 'serio') g.rect(x - 1, y + 4, 3, 1, ink);
    else { g.rect(x - 1, y + 5, 2, 1, ink); g.set(x - 2, y + 4, ink); g.set(x + 1, y + 4, ink); if (mood === 'pillo') g.set(x + 2, y + 3, ink); }
  }
  const spark = (g, x, y, c = '#ffffff') => { g.rect(x - 1, y, 3, 1, c); g.rect(x, y - 1, 1, 3, c); };
  function heart(g, x, y, r, c) { g.ellipse(x - r * 0.52, y, r * 0.62, r * 0.6, c[0]); g.ellipse(x + r * 0.52, y, r * 0.62, r * 0.6, c[1]); g.tri(x - r * 1.1, y + 1, x + r * 1.1, y + 1, x, y + r * 1.5, c[1]); g.ellipse(x - r * 0.45, y + 0.4, r * 0.5, r * 0.5, c[1]); g.set(x - r * 0.7, y - r * 0.3, '#ffffff'); }

  const DRAW = {
    ficha(g) { for (let i = 0; i < 3; i++) { g.ellipse(12, 19 - i * 2, 10, 3.4, i % 2 ? BLUE : RED); } g.ellipse(12, 10, 8.6, 8.6, RED); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.rect(Math.cos(a) * 7.4 + 11, Math.sin(a) * 7.4 + 9, 3, 3, '#fff6e4'); } g.ellipse(12, 10, 5.6, 5.6, ['#ffffff', '#fff0d0', '#e0c79a']); face(g, 12, 8, 6); },
    cafe(g) { for (const [x, o] of [[8, 0], [12, 2], [16, 0]]) for (let y = 0; y < 6; y++) g.set(x + Math.round(Math.sin(y + o)), 1 + y, '#ffffff'); g.ellipse(12, 21, 10, 2, STEEL); g.ellipse(19, 13, 3.6, 4, '#e8dcc4'); g.ellipse(19, 13, 1.8, 2, null); g.box(4, 8, 14, 12, ['#ffffff', '#ff9a5c', '#c25e2c']); g.rect(4, 8, 2, 12, '#ffc79a'); g.ellipse(11, 8, 7, 1.8, '#4a2a22'); face(g, 11, 11, 6); g.rect(6, 15, 1, 1, '#ff5a6e'); g.rect(15, 15, 1, 1, '#ff5a6e'); },
    patines(g) { g.box(5, 3, 8, 12, BLUE); g.tri(12, 9, 12, 15, 21, 15, BLUE[1]); g.box(5, 12, 16, 4, BLUE); g.rect(4, 3, 10, 2, '#ffffff'); for (const y of [7, 10]) g.rect(9, y, 4, 1, '#fff6e4'); g.rect(4, 16, 18, 2, GOLD[1]); for (const x of [7, 18]) g.ellipse(x + 0.5, 20, 2.6, 2.4, RED); for (const [y, w] of [[8, 3], [12, 4], [18, 3]]) g.rect(0, y, w, 1, '#ffffff'); },
    bateria(g) { g.box(9, 1, 6, 3, STEEL); g.box(5, 4, 14, 18, STEEL); g.rect(7, 6, 10, 14, '#12321f'); for (let i = 0; i < 4; i++) g.box(7, 17 - i * 3.4, 10, 3, GREEN); face(g, 12, 11, 6); spark(g, 21, 5, '#c9ff8a'); spark(g, 2, 15, '#c9ff8a'); },
    funda(g) { for (let y = 0; y < 20; y++) { const w = y < 11 ? 9 : 9 * Math.sqrt(1 - ((y - 11) / 9.5) ** 2); g.rect(12 - w, 2 + y, w, 1, STEEL[0]); g.rect(12, 2 + y, w, 1, STEEL[1]); if (w > 3) { g.rect(14 - w, 4 + y * 0.82, w - 2, 1, BLUE[1]); g.rect(12, 4 + y * 0.82, w - 2, 1, BLUE[2]); } } g.rect(11, 5, 2, 14, GOLD[1]); g.rect(5, 9, 14, 2, GOLD[1]); g.ellipse(12, 10, 2.6, 2.6, GOLD); },
    iman(g) { for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const d = Math.hypot(x - 11.5, y - 13); const inU = y > 13 ? d > 4 && d < 9.5 : Math.abs(x - 11.5) > 4 && Math.abs(x - 11.5) < 9.5 && y > 4; if (inU) g.set(x, y, y < 8 ? (x < 4 || x === 17 ? '#ffffff' : STEEL[1]) : x < 5 ? RED[0] : x > 18 ? RED[2] : RED[1]); } for (const x of [4.5, 18.5]) g.rect(x - 1, 14, 2, 2, DARK); g.rect(10, 19, 4, 1, DARK); for (const [x, y] of [[5, 2], [18, 1], [12, 5]]) g.ellipse(x, y, 1.6, 1.6, GOLD); },
    corazones(g) { g.line(12, 14, 11, 23, GREEN[2], 2); g.ellipse(16, 20, 3, 1.5, GREEN); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; g.ellipse(12 + Math.cos(a) * 5.4, 9 + Math.sin(a) * 5.4, 3.7, 3.7, PINK); } g.ellipse(12, 9, 4, 4, GOLD); face(g, 12, 7, 4); heart(g, 4, 18, 2.6, RED); },
    diamantes(g) { g.tri(2, 9, 12, 22, 22, 9, GOLD[1]); g.tri(12, 22, 22, 9, 14, 9, GOLD[2]); g.tri(2, 9, 7, 3, 12, 9, GOLD[0]); g.rect(7, 3, 11, 6, GOLD[1]); g.tri(17, 3, 22, 9, 15, 9, GOLD[2]); g.tri(7, 3, 12, 9, 16, 3, '#fff8d8'); g.rect(2, 9, 21, 1, '#fff8d8'); face(g, 12, 11, 6); spark(g, 20, 2); },
    treboles(g) { g.line(12, 14, 15, 22, GREEN[2], 2); for (const [x, y] of [[7, 7], [17, 7], [7, 14], [17, 14]]) g.ellipse(x, y, 4.7, 4.4, GREEN); g.ellipse(12, 10.5, 3.6, 3.6, GREEN[1]); g.rect(12, 3, 1, 4, GREEN[2]); g.rect(12, 15, 1, 3, GREEN[2]); face(g, 12, 9, 6); spark(g, 21, 2, '#ffffff'); },
    picas(g) { g.tri(12, 0, 6, 9, 18, 9, STEEL[1]); g.tri(12, 0, 6, 9, 12, 9, STEEL[0]); g.box(5, 8, 14, 9, STEEL); g.rect(6, 11, 12, 2, DARK); g.rect(8, 11, 2, 2, '#ff5a6e'); g.rect(14, 11, 2, 2, '#ff5a6e'); g.rect(11, 9, 2, 8, STEEL[2]); g.box(3, 17, 18, 5, BLUE); g.rect(3, 17, 18, 1, GOLD[1]); g.ellipse(12, 19.5, 1.6, 1.6, GOLD); },
    gemelos(g) { g.ellipse(8, 9, 6, 6.6, ['#fff0dc', '#ffd2a8', '#d99a6a']); g.ellipse(16.5, 14, 6, 6.6, ['#dcecff', '#a8c8f5', '#6b90cc']); g.tri(2, 7, 8, 0, 14, 7, RED[1]); g.tri(10.5, 12, 16.5, 5, 22.5, 12, BLUE[1]); g.ellipse(8, 1.5, 1.6, 1.6, '#ffffff'); g.ellipse(16.5, 6, 1.6, 1.6, '#ffffff'); face(g, 7, 9, 4, 'pillo'); face(g, 17, 14, 4, 'pillo'); },
    critico(g) { for (let i = 0; i < 6; i++) { g.tri(8, 5 + i * 2, 0, 6 + i * 3, 9, 8 + i * 2, i % 2 ? WOOD[1] : WOOD[2]); g.tri(16, 5 + i * 2, 23, 6 + i * 3, 15, 8 + i * 2, i % 2 ? WOOD[1] : WOOD[2]); } g.ellipse(12, 10, 7, 7.4, WOOD); g.ellipse(12, 5, 6, 3.6, '#fff6e4'); for (const x of [8.5, 15.5]) { g.ellipse(x, 9, 2.8, 2.8, GOLD); g.rect(x - 0.6, 8, 2, 2, DARK); } g.line(5, 5, 10, 7, DARK); g.line(19, 5, 14, 7, DARK); g.tri(10, 11, 14, 11, 12, 17, '#ffb52e'); g.rect(12, 12, 1, 4, '#c07f1e'); },
    banquero(g) { g.box(5, 0, 14, 7, ['#6a7299', '#33395c', '#1c2040']); g.rect(5, 5, 14, 2, RED[1]); g.rect(2, 7, 20, 2, '#1c2040'); g.ellipse(12, 13, 7.4, 6.4, ['#ffe6cc', '#f7c79c', '#cf9062']); g.ellipse(8.5, 12, 2.6, 2.6, GOLD[1]); g.ellipse(8.5, 12, 1.6, 1.6, '#ffffff'); g.set(9, 12, DARK); g.rect(15, 11, 2, 3, DARK); g.ellipse(8.5, 17, 3.6, 1.6, '#fff6e4'); g.ellipse(15.5, 17, 3.6, 1.6, '#fff6e4'); g.box(7, 20, 10, 3, ['#6a7299', '#33395c', '#1c2040']); g.rect(11, 20, 2, 3, RED[1]); },
    ahorrista(g) { g.ellipse(12, 3, 2.6, 2.6, GOLD); g.ellipse(11.5, 13, 9.4, 7, PINK); g.tri(4, 9, 5, 3, 9, 7, PINK[1]); g.tri(15, 7, 19, 3, 19, 9, PINK[2]); g.rect(9, 7, 6, 1, DARK); for (const x of [5, 15]) g.box(x, 18, 4, 4, PINK); g.ellipse(6, 14, 3, 2.4, PINK[0]); g.rect(5, 13, 1, 2, PINK[2]); g.rect(7, 13, 1, 2, PINK[2]); g.rect(5, 10, 2, 2, DARK); g.rect(11, 10, 2, 2, DARK); g.set(5, 10, '#ffffff'); g.set(11, 10, '#ffffff'); g.line(20, 12, 22, 9, PINK[2]); },
    contador(g) { g.box(2, 2, 20, 20, WOOD); g.rect(5, 5, 14, 14, '#2a1820'); for (let i = 0; i < 4; i++) { const y = 6 + i * 3.6; g.rect(5, y + 1, 14, 1, GOLD[2]); for (let k = 0; k < 4; k++) { const x = 5 + k * 2.6 + (k > i ? 4 : 0); g.box(x, y, 2, 3, [RED, GREEN, BLUE, GOLD][i]); } } g.set(2, 2, GOLD[1]); g.set(21, 2, GOLD[1]); g.set(2, 21, GOLD[1]); g.set(21, 21, GOLD[1]); },
    racha(g) { g.ellipse(12, 15, 7.6, 7, '#ff5a1f'); g.tri(5, 14, 7, 3, 12, 12, '#ff5a1f'); g.tri(8, 12, 14, 0, 17, 13, '#ff5a1f'); g.tri(14, 12, 19, 5, 19.5, 15, '#e0343f'); g.ellipse(12, 16, 5.4, 5.4, '#ffa62e'); g.tri(8, 14, 12, 6, 15, 14, '#ffa62e'); g.ellipse(12, 18, 3.6, 3, '#fff0a0'); face(g, 12, 13, 6, 'malo'); },
    explorador(g) { g.ellipse(12, 13, 9, 9, GOLD); g.ellipse(12, 13, 7, 7, ['#ffffff', '#fff2d8', '#e0cba0']); g.rect(10, 0, 4, 4, GOLD[1]); g.tri(12, 7, 9.5, 13, 14.5, 13, RED[1]); g.tri(12, 19, 9.5, 13, 14.5, 13, BLUE[2]); g.tri(12, 7, 9.5, 13, 12, 13, RED[0]); g.ellipse(12, 13, 1.4, 1.4, GOLD); for (const [x, y] of [[12, 6], [12, 20], [5, 13], [18, 13]]) g.set(x, y, DARK); },
    reciclador(g) { g.box(5, 8, 14, 14, GREEN); g.rect(5, 8, 2, 14, GREEN[0]); g.box(3, 5, 18, 4, GREEN); g.rect(10, 3, 4, 2, GREEN[2]); face(g, 12, 11, 6); for (const [x1, y1, x2, y2] of [[9, 20, 11, 17], [11, 17, 14, 20], [9, 20, 14, 20]]) g.line(x1, y1, x2, y2, '#eaffd8'); g.box(15, 0, 5, 6, ['#ffffff', '#fff0d0', '#d6bf98']); g.set(17, 2, RED[1]); },
    vampiro(g) { g.tri(12, 12, 1, 22, 23, 22, '#4a1030'); g.tri(2, 13, 4, 23, 11, 19, RED[2]); g.tri(22, 13, 20, 23, 13, 19, RED[2]); g.ellipse(12, 10, 7, 7.4, ['#f4ecff', '#d4c4ee', '#9c86c4']); g.ellipse(12, 4, 7, 3.6, '#241433'); g.tri(9, 5, 15, 5, 12, 9, '#241433'); for (const x of [8, 14]) { g.rect(x, 9, 2, 3, '#ff3b52'); g.set(x, 9, '#ffffff'); } g.rect(9, 14, 6, 1, DARK); g.rect(9, 15, 1, 2, '#ffffff'); g.rect(14, 15, 1, 2, '#ffffff'); g.set(14, 17, '#ff3b52'); },
    minimalista(g) { g.box(2, 2, 20, 20, STEEL); g.rect(4, 4, 16, 16, '#fbf8f1'); g.rect(4, 4, 16, 1, '#ddd6c8'); g.ellipse(12, 14, 3, 3, ['#6a7299', '#33395c', '#1c2040']); g.set(11, 13, '#ffffff'); g.set(13, 13, '#ffffff'); g.rect(7, 18, 10, 1, '#d6cbb8'); },
    club(g) { g.tri(5, 11, 0, 3, 10, 8, RED[1]); g.tri(8, 9, 12, 0, 16, 9, GOLD[1]); g.tri(19, 11, 23.5, 3, 14, 8, BLUE[1]); g.ellipse(12, 14, 7, 7, ['#ffffff', '#fff0dc', '#d9bc98']); g.rect(5, 9, 14, 2, PURPLE[1]); for (const [x, y] of [[1, 3], [12, 1], [22, 3]]) g.ellipse(x, y, 1.6, 1.6, GOLD); face(g, 12, 12, 6, 'pillo'); g.ellipse(12, 16, 1.4, 1.2, RED); for (const x of [6, 17]) g.rect(x, 16, 1, 1, '#ff7a9a'); g.rect(8, 21, 8, 2, RED[1]); },
    surtido(g) { g.box(1, 1, 10, 10, ['#ffffff', '#fff6e4', '#d9c6a0']); g.box(13, 1, 10, 10, ['#ffffff', '#fff6e4', '#d9c6a0']); g.box(1, 13, 10, 10, ['#ffffff', '#fff6e4', '#d9c6a0']); g.box(13, 13, 10, 10, ['#ffffff', '#fff6e4', '#d9c6a0']); heart(g, 5.5, 5, 2.6, RED); g.tri(18, 2, 15, 6, 21, 6, '#f08a3c'); g.tri(18, 10, 15, 6, 21, 6, '#c9622a'); for (const [x, y] of [[5.5, 16], [4, 18.5], [7, 18.5]]) g.ellipse(x, y, 1.6, 1.6, GREEN[1]); g.rect(5, 18, 2, 4, GREEN[2]); g.tri(18, 14, 15, 19, 21, 19, BLUE[1]); g.rect(17, 19, 2, 3, BLUE[2]); },
    monocromo(g) { for (const [x, y, c] of [[2, 6, PURPLE[2]], [6, 4, PURPLE[1]], [10, 2, PURPLE[0]]]) { g.rect(x, y, 12, 17, DARK); g.rect(x + 1, y + 1, 10, 15, c); } g.rect(12, 4, 8, 13, '#f4ecff'); face(g, 16, 7, 4); g.tri(16, 12, 14, 15, 18, 15, PURPLE[1]); g.rect(15.5, 15, 1, 2, PURPLE[2]); },
    cristal(g) { g.tri(12, 0, 5, 8, 19, 8, '#e4fbff'); g.tri(5, 8, 12, 23, 12, 0, '#a5ecff'); g.tri(19, 8, 12, 23, 12, 0, '#5bbbe8'); g.tri(9, 8, 12, 23, 15, 8, '#d0f6ff'); g.tri(9, 8, 12, 1, 15, 8, '#ffffff'); g.tri(3, 13, 1, 19, 7, 21, '#7fd6f5'); g.tri(21, 12, 23, 18, 16, 21, '#3f8fc4'); g.line(14, 9, 13, 13, '#2f6f9f'); g.line(13, 13, 15, 16, '#2f6f9f'); spark(g, 20, 4); spark(g, 4, 4); },
    espejo(g) { g.ellipse(12, 9.5, 8.6, 9.5, GOLD); g.ellipse(12, 9.5, 6.4, 7.4, ['#ffffff', '#a8d8f0', '#5a94c0']); g.box(10, 18, 4, 6, GOLD); g.ellipse(12, 1, 2, 1.6, RED); g.line(8, 9, 12, 4, '#ffffff'); g.line(9, 11, 14, 5, '#e4f6ff'); face(g, 13, 9, 4, 'pillo', '#234a6b'); },
    sube(g) { g.box(4, 3, 14, 19, ['#ffffff', '#fff6e4', '#d9c6a0']); g.tri(11, 5, 5, 12, 17, 12, GREEN[1]); g.tri(11, 5, 5, 12, 11, 12, GREEN[0]); g.box(8, 12, 6, 7, GREEN); spark(g, 20, 4, '#c9ff8a'); },
    baja(g) { g.box(4, 3, 14, 19, ['#ffffff', '#fff6e4', '#d9c6a0']); g.tri(11, 20, 5, 13, 17, 13, '#f08a3c'); g.tri(11, 20, 11, 13, 17, 13, '#c9622a'); g.box(8, 6, 6, 7, ['#ffc79a', '#f08a3c', '#c9622a']); spark(g, 20, 20, '#ffd9a0'); },
    ensayo(g) { g.box(3, 5, 17, 17, PURPLE); g.rect(6, 5, 14, 15, '#fff6e4'); g.rect(4, 5, 1, 17, PURPLE[0]); for (let i = 0; i < 4; i++) g.rect(8, 8 + i * 3, i % 2 ? 7 : 10, 1, '#b8a98a'); g.line(20, 0, 12, 12, GOLD[1], 2); g.line(21, 1, 14, 12, GOLD[2]); g.rect(12, 13, 1, 1, DARK); spark(g, 4, 2, '#ffffff'); },
  };
  Object.assign(DRAW, {
    reloj(g) { g.box(1, 8, 22, 14, WOOD); for (const [x, a, b] of [[7, 0, -3], [17, 3, 0]]) { g.ellipse(x, 15, 4.6, 4.6, ['#ffffff', '#fff6e4', '#d9c6a0']); g.line(x, 15, x + a, 15 + b, DARK); g.set(x, 15, RED[1]); } g.box(4, 4, 5, 4, RED); g.box(15, 6, 5, 2, STEEL); g.rect(3, 22, 4, 2, WOOD[2]); g.rect(17, 22, 4, 2, WOOD[2]); g.rect(11, 12, 2, 6, WOOD[2]); },
    maestro(g) { g.ellipse(12, 12, 7, 7, ['#ffe6cc', '#f7c79c', '#cf9062']); g.tri(3, 8, 21, 8, 12, 2, PURPLE[1]); g.rect(5, 7, 14, 2, PURPLE[2]); g.line(19, 6, 21, 12, GOLD[1]); g.ellipse(21, 13, 1.4, 1.6, GOLD); face(g, 12, 10, 6, 'pillo'); g.tri(7, 16, 17, 16, 12, 24, '#f4f7ff'); g.rect(7, 15, 10, 2, '#ffffff'); },
    peon(g) { Pieces.draw(g, 'p', 4, 5, GREEN); face(g, 11.5, 9, 4, 'feliz'); g.tri(7, 4, 17, 4, 12, 0, GOLD[1]); g.rect(7, 4, 10, 2, GOLD[1]); g.rect(7, 4, 10, 1, GOLD[0]); g.set(12, 1, RED[1]); g.line(20, 7, 20, 22, STEEL[1], 1); g.tri(18, 8, 22, 8, 20, 3, STEEL[0]); g.rect(18, 17, 5, 1, GOLD[2]); },
    arcoiris(g) { for (const [r, c] of [[11, RED[1]], [9, GOLD[1]], [7, GREEN[1]], [5, BLUE[1]], [3, PURPLE[1]]]) for (let a = Math.PI; a <= Math.PI * 2; a += 0.04) g.rect(12 + Math.cos(a) * r - 1, 16 + Math.sin(a) * r - 1, 2, 2, c); for (const x of [4, 20]) { g.ellipse(x, 18, 4, 3, ['#ffffff', '#eaf2ff', '#b4c0d8']); g.ellipse(x - 2, 19, 2, 2, '#ffffff'); } face(g, 4, 16, 3); face(g, 20, 16, 3); },
    romance(g) { heart(g, 8, 8, 6, PINK); heart(g, 16, 14, 6, RED); face(g, 8, 7, 4, 'pillo'); face(g, 16, 13, 4, 'feliz'); spark(g, 20, 4, '#ffe27a'); spark(g, 3, 19, '#ffe27a'); },
  });
  Object.assign(DRAW, Runes.DRAW);
  // Retoques de tinta: un frasco del color del palo.
  for (const [id, c, ink] of [['corazon', RED, 'tinta-corazon'], ['diamante', ['#ffc79a', '#f08a3c', '#a84e1a'], 'tinta-diamante'], ['trebol', GREEN, 'tinta-trebol'], ['pica', BLUE, 'tinta-pica']]) {
    DRAW[ink] = (g) => { g.box(8, 1, 8, 4, WOOD); g.rect(9, 5, 6, 3, '#d8f3fd'); g.ellipse(12, 15, 8.6, 7.4, '#d8f3fd'); g.ellipse(12, 16, 7, 5.8, c); g.rect(5, 12, 1, 5, '#ffffff'); const s = Sprites.rows(id); s.forEach((row, y) => [...row].forEach((k, x) => { if (k !== '.') g.set(9 + x, 13 + y, '#ffffff'); })); };
  }

  const baked = {};
  function get(id) {
    if (baked[id]) return baked[id];
    const g = new Art.Grid(26, 26);
    const inner = new Art.Grid(24, 24);
    DRAW[id](inner);
    inner.px.forEach((c, i) => { if (c) g.set((i % 24) + 1, Math.floor(i / 24) + 1, c); });
    g.outline(DARK);
    return (baked[id] = g.canvas());
  }
  globalThis.Jokers = { get, has: (id) => id in DRAW };
})();
