// Piezas de ajedrez en 16×18. Sirven para los duelos, las armas de la familia Realeza y los monstruos del tablero.
(() => {
  const IVORY = ['#ffffff', '#f3e3bf', '#b8986a'];
  const BLOOD = ['#8a3a5c', '#4a1836', '#240a1c'];
  const { tri } = Villains;
  const bar = (g, x, y, w, h, c) => { g.rect(x, y, w, h, c[1]); g.rect(x, y, Math.max(1, Math.floor(w / 4)), h, c[0]); g.rect(x + w - Math.max(1, Math.floor(w / 4)), y, Math.max(1, Math.floor(w / 4)), h, c[2]); };
  const foot = (g, x, y, c) => { bar(g, x + 3, y + 13, 10, 2, c); bar(g, x + 2, y + 15, 12, 3, c); g.rect(x + 2, y + 15, 12, 1, c[0]); };

  const DRAW = {
    p(g, x, y, c) { foot(g, x, y, c); tri(g, x + 7.5, y + 5, x + 4, y + 13, x + 11, y + 13, c[1]); tri(g, x + 7.5, y + 5, x + 4, y + 13, x + 6, y + 13, c[0]); bar(g, x + 4, y + 8, 8, 1, c); g.ellipse(x + 7.5, y + 5, 3.4, 3.4, c); },
    r(g, x, y, c) { foot(g, x, y, c); bar(g, x + 4, y + 6, 8, 7, c); bar(g, x + 2, y + 3, 12, 3, c); for (const d of [2, 6, 10]) bar(g, x + d + (d === 6 ? 0 : 0), y, d === 6 ? 4 : 4 - (d === 2 ? 1 : 0), 3, c); g.rect(x + 5, y, 1, 3, null); g.rect(x + 10, y, 1, 3, null); g.rect(x + 7, y + 8, 2, 3, c[2]); },
    n(g, x, y, c) {
      foot(g, x, y, c);
      tri(g, x + 6, y + 3, x + 13, y + 7, x + 12, y + 13, c[1]); tri(g, x + 6, y + 3, x + 4, y + 13, x + 12, y + 13, c[1]); tri(g, x + 7, y + 2, x + 1, y + 8, x + 8, y + 8, c[1]);
      g.rect(x + 1, y + 7, 5, 3, c[1]); g.rect(x + 1, y + 7, 4, 1, c[0]); tri(g, x + 7, y, x + 6, y + 4, x + 10, y + 4, c[1]); tri(g, x + 10, y + 3, x + 14, y + 8, x + 13, y + 13, c[2]); g.rect(x + 5, y + 4, 2, 1, c[0]); g.set(x + 1, y + 8, c[2]);
    },
    b(g, x, y, c) { foot(g, x, y, c); bar(g, x + 6, y + 9, 4, 4, c); g.ellipse(x + 7.5, y + 6.4, 4, 4.6, c); g.ellipse(x + 7.5, y + 1, 1.4, 1.4, c); for (let i = 0; i < 4; i++) g.set(x + 7 + i, y + 7 - i, c[2]); bar(g, x + 4, y + 10, 8, 1, c); },
    q(g, x, y, c) { foot(g, x, y, c); tri(g, x + 1, y + 4, x + 7, y + 12, x + 5, y + 13, c[0]); for (const d of [1, 4.5, 8, 11.5, 14]) tri(g, x + d, y + 2, x + 4, y + 13, x + 11.5, y + 13, c[1]); tri(g, x + 14, y + 3, x + 9, y + 13, x + 12, y + 13, c[2]); g.rect(x + 4, y + 10, 8, 1, c[0]); for (const [d, e] of [[1, 2], [5, 1], [10, 1], [14, 2]]) g.ellipse(x + d, y + e, 1.2, 1.2, c); },
    k(g, x, y, c) { foot(g, x, y, c); tri(g, x + 1, y + 8, x + 14, y + 8, x + 11, y + 13, c[1]); tri(g, x + 1, y + 8, x + 4, y + 13, x + 11, y + 13, c[1]); g.ellipse(x + 3.6, y + 8.6, 2.8, 2, c); g.ellipse(x + 11.4, y + 8.6, 2.8, 2, c); g.rect(x + 7, y, 2, 11, c[0]); g.rect(x + 5, y + 2, 6, 2, c[0]); g.rect(x + 8, y + 4, 1, 7, c[1]); g.rect(x + 4, y + 12, 8, 1, c[0]); },
  };
  // Las negras miran con ojos rojos: son del enemigo.
  const EYES = { p: [[6, 5], [9, 5]], r: [[5, 4], [10, 4]], n: [[6, 6]], b: [[6, 5], [9, 5]], q: [[6, 8], [9, 8]], k: [[6, 9], [9, 9]] };

  function draw(g, kind, x, y, colors, eyes = false) {
    DRAW[kind](g, x, y, colors);
    if (eyes) for (const [a, b] of EYES[kind]) g.set(x + a, y + b, '#ff3b52');
  }
  const baked = {};
  function get(p) { // 'Q' blanca, 'q' negra
    if (baked[p]) return baked[p];
    const kind = p.toLowerCase();
    const g = new Art.Grid(18, 20);
    draw(g, kind, 1, 1, p === kind ? BLOOD : IVORY, p === kind);
    g.outline(p === kind ? '#12040d' : '#3a2a24');
    return (baked[p] = g.canvas());
  }
  globalThis.Pieces = { draw, get, IVORY, BLOOD };
})();
