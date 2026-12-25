// Dibujos de sellos y mejoras en 24×24. Se piden como 'runa-brasa' o 'mejora-vida'.
(() => {
  const DARK = '#1c1226';
  const STONE = ['#a79fc0', '#6d6488', '#3c3554'];
  const GLYPH = {
    brasa: ['#ff8a2e', ['...#...', '..##...', '..###..', '.####.#', '.######', '##.####', '##..###', '.#..##.', '..###..']],
    escarcha: ['#8fe3f0', ['...#...', '#..#..#', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '#..#..#', '...#...']],
    trueno: ['#ffe14d', ['...####', '..####.', '..###..', '.######', '...###.', '..###..', '..##...', '.##....', '.#.....']],
    filo: ['#dfe9ff', ['......#', '.....##', '....##.', '...##..', '#.##...', '.##....', '.###...', '##.#...', '#......']],
    prisa: ['#7be05a', ['#..#...', '##.##..', '.##.##.', '..##.##', '...##.#', '..##.##', '.##.##.', '##.##..', '#..#...']],
    gigante: ['#ff7a66', ['...#...', '..###..', '.#####.', '#######', '..###..', '..###..', '..###..', '.#####.', '#######']],
    eco: ['#c08bff', ['..###..', '.#...#.', '#..#..#', '#.#.#.#', '#.#.#.#', '#.#...#', '#..###.', '.#.....', '..####.']],
    sangre: ['#ff4d63', ['...#...', '...#...', '..###..', '..###..', '.#####.', '.#.###.', '.#.###.', '.##.##.', '..###..']],
    fortuna: ['#ffc93d', ['..###..', '.#####.', '##.#.##', '#.##.##', '##...##', '##.##.#', '##.#.##', '.#####.', '..###..']],
  };
  const GOLD = ['#fff0b0', '#ffc93d', '#c07f1e'];
  const RED = ['#ff9aa8', '#e8405f', '#9c1f43'];
  const BLUE = ['#a8ccff', '#4a86e0', '#264a94'];
  const GREEN = ['#a8f08a', '#46b45c', '#1f7045'];
  const STEEL = ['#f4f7ff', '#b4c0d8', '#6b7896'];
  const heart = (g, x, y, r, c) => { g.ellipse(x - r * 0.52, y, r * 0.62, r * 0.6, c[0]); g.ellipse(x + r * 0.52, y, r * 0.62, r * 0.6, c[1]); g.tri(x - r * 1.1, y + 1, x + r * 1.1, y + 1, x, y + r * 1.5, c[1]); };
  const UP = {
    vida(g) { heart(g, 12, 9, 8.6, RED); g.rect(11, 8, 3, 9, '#ffffff'); g.rect(8, 11, 9, 3, '#ffffff'); },
    fuerza(g) { g.rect(6, 11, 12, 3, STEEL[1]); g.rect(6, 11, 12, 1, STEEL[0]); for (const x of [2, 18]) { g.box(x, 5, 4, 15, RED); } for (const x of [0, 22]) g.box(x, 8, 2, 9, RED); },
    ritmo(g) { g.line(1, 12, 7, 12, RED[1], 2); g.line(7, 12, 10, 4, RED[1], 2); g.line(10, 4, 14, 20, RED[1], 2); g.line(14, 20, 17, 12, RED[1], 2); g.line(17, 12, 22, 12, RED[1], 2); g.ellipse(21, 12, 2, 2, '#ffffff'); },
    pies(g) { g.box(7, 7, 8, 10, BLUE); g.box(7, 14, 14, 5, BLUE); g.rect(6, 19, 16, 2, '#ffffff'); g.rect(7, 7, 8, 2, '#ffffff'); for (const y of [9, 13, 17]) g.rect(0, y, 5, 1, '#8fe3f0'); g.tri(7, 9, 0, 3, 8, 5, '#ffffff'); },
    piel(g) { for (let y = 0; y < 20; y++) { const w = y < 10 ? 9 : 9 * Math.sqrt(1 - ((y - 10) / 10) ** 2); g.rect(12 - w, 2 + y, w, 1, STEEL[0]); g.rect(12, 2 + y, w, 1, STEEL[1]); if (w > 3) { g.rect(14 - w, 4 + y * 0.8, w - 2, 1, BLUE[0]); g.rect(12, 4 + y * 0.8, w - 2, 1, BLUE[1]); } } },
    punteria(g) { g.ellipse(12, 12, 10, 10, RED[1]); g.ellipse(12, 12, 7.4, 7.4, '#ffffff'); g.ellipse(12, 12, 4.8, 4.8, RED[1]); g.ellipse(12, 12, 2, 2, '#ffffff'); g.line(22, 2, 12, 12, GOLD[1], 2); g.tri(18, 2, 23, 0, 22, 6, GOLD[0]); },
    onda(g) { for (const [r, c] of [[10.5, '#4a86e0'], [8.6, null], [7, '#6fd4ff'], [5.2, null], [3.6, '#ffffff']]) g.ellipse(12, 12, r, r, c); },
    manos(g) { g.box(5, 10, 12, 9, ['#ffe6cc', '#f7c79c', '#cf9062']); for (const x of [5, 8, 11, 14]) g.box(x, 4 + (x % 2), 3, 8, ['#ffe6cc', '#f7c79c', '#cf9062']); g.box(16, 11, 5, 3, ['#ffe6cc', '#f7c79c', '#cf9062']); g.rect(6, 19, 10, 4, BLUE[1]); g.ellipse(19, 5, 3.4, 3.4, GOLD); },
    regen(g) { g.ellipse(12, 12, 9.4, 9.4, GREEN); g.ellipse(12, 12, 6, 6, '#eaffe4'); g.rect(11, 8, 3, 9, GREEN[1]); g.rect(8, 11, 9, 3, GREEN[1]); g.rect(17, 2, 6, 6, null); g.tri(16, 1, 23, 7, 15, 9, GREEN[0]); },
    colmillo(g) { g.rect(3, 3, 18, 5, RED); g.rect(3, 3, 18, 2, RED[1]); g.tri(4, 8, 11, 8, 8, 22, '#ffffff'); g.tri(13, 8, 20, 8, 16, 22, '#e3d2b0'); g.tri(8, 8, 11, 8, 8, 22, '#e3d2b0'); g.rect(7, 20, 2, 3, RED[1]); },
    espinas(g) { for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; g.tri(12 + Math.cos(a - 0.3) * 6, 12 + Math.sin(a - 0.3) * 6, 12 + Math.cos(a + 0.3) * 6, 12 + Math.sin(a + 0.3) * 6, 12 + Math.cos(a) * 11.5, 12 + Math.sin(a) * 11.5, i % 2 ? '#e3d2b0' : '#ffffff'); } g.ellipse(12, 12, 6.6, 6.6, GREEN); g.rect(9, 10, 2, 3, DARK); g.rect(13, 10, 2, 3, DARK); },
    rebaja(g) { g.tri(2, 12, 10, 3, 10, 21, GOLD[1]); g.box(9, 3, 13, 18, GOLD); g.ellipse(7, 12, 1.8, 1.8, DARK); g.line(19, 7, 12, 17, RED[2], 2); g.ellipse(13, 8, 1.8, 1.8, RED[1]); g.ellipse(18, 16, 1.8, 1.8, RED[1]); },
    calma(g) { Pieces.draw(g, 'n', 3, 4, BLUE); g.ellipse(18, 6, 4.8, 4.8, ['#ffffff', '#fff6e4', '#d9c6a0']); g.line(18, 6, 18, 3, DARK); g.line(18, 6, 20, 7, DARK); },
    multi(g) { g.tri(12, 0, 2, 12, 22, 12, GOLD[0]); g.tri(12, 23, 2, 12, 22, 12, GOLD[1]); g.tri(12, 23, 12, 0, 22, 12, GOLD[2]); g.ellipse(12, 12, 5, 5, ['#ffffff', '#fff6c9', '#ffd04a']); g.rows(9, 9, ['##.##', '.###.', '..#..', '.###.', '##.##'], { '#': RED[2] }); },
    aliento(g) { g.tri(0, 6, 10, 12, 6, 20, '#ffffff'); g.tri(23, 6, 13, 12, 17, 20, '#d5e6ff'); g.tri(1, 12, 10, 14, 7, 21, '#eaf2ff'); g.tri(22, 12, 13, 14, 16, 21, '#b4c8ea'); heart(g, 12, 11, 5.4, RED); g.ellipse(12, 3, 5, 1.8, GOLD); g.ellipse(12, 3, 3, 0.8, null); },
    bolsillo(g) { g.box(3, 7, 18, 15, ['#8fa8e8', '#4a5fb0', '#2b3872']); g.rect(3, 7, 18, 4, '#33448a'); g.box(8, 1, 9, 10, ['#ffffff', '#fff6e4', '#d9c6a0']); g.tri(12, 3, 9, 7, 15, 7, RED[1]); g.rect(3, 9, 18, 2, '#2b3872'); for (let i = 4; i < 20; i += 3) g.rect(i, 19, 2, 1, GOLD[1]); },
  };
  const DRAW = {};
  for (const [id, [color, rows]] of Object.entries(GLYPH)) {
    DRAW[`runa-${id}`] = (g) => {
      g.ellipse(12, 12, 9.4, 11, STONE); g.rect(4, 17, 3, 2, STONE[2]); g.rect(16, 3, 3, 1, STONE[0]); g.rect(18, 15, 2, 3, STONE[2]);
      g.ellipse(12, 12, 6.4, 7.6, '#2a2340'); g.rows(9, 8, rows, { '#': color });
    };
  }
  DRAW.arana = (g) => { // la dueña de la telaraña
    for (const [x0, y0, x1, y1, x2, y2] of [[8, 11, 3, 6, 1, 10], [8, 13, 2, 12, 0, 17], [8, 15, 4, 18, 3, 22], [15, 11, 20, 6, 22, 10], [15, 13, 21, 12, 23, 17], [15, 15, 19, 18, 20, 22]]) { g.line(x0, y0, x1, y1, '#5a3a8c', 2); g.line(x1, y1, x2, y2, '#5a3a8c', 2); }
    g.ellipse(12, 8, 5.5, 5, ['#c9a0ff', '#8f5cff', '#5a34b0']); g.ellipse(12, 15, 6.6, 6, ['#b98cff', '#7a48e0', '#48289a']); g.ellipse(9, 8, 1.8, 2, '#ffffff'); g.ellipse(14, 8, 1.8, 2, '#ffffff'); g.rect(9, 8, 2, 2, DARK); g.rect(14, 8, 2, 2, DARK);
    g.rows(9, 13, ['.#.#.', '#####', '.###.', '..#..'], { '#': '#ffd04a' });
  };
  for (const [id, fn] of Object.entries(UP)) DRAW[`mejora-${id}`] = fn;
  globalThis.Runes = { DRAW, color: (id) => GLYPH[id][0] };
})();
