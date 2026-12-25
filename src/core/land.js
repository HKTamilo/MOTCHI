// El mundo de Oleadas: infinito y procedural. Se arma por trozos alrededor de tu mascota y la misma semilla da siempre el mismo lugar.
(() => {
  const CELL = 50; // cuadrícula de alturas en 3D
  const REACH = 2; // trozos vivos hacia cada lado
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

  function dice(seed, x, y) { // azar propio de cada trozo
    let a = (Math.imul(seed ^ 0x9e3779b9, 1597334677) ^ Math.imul(x + 40503, 374761393) ^ Math.imul(y + 60493, 668265263)) | 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Lo calculado se guarda aparte: así la partida guardada pesa poco y se vuelve a armar sola.
  const memory = new WeakMap();
  function memo(map) {
    let m = memory.get(map);
    if (!m) {
      const r = dice(map.seed, 7, 7);
      memory.set(map, (m = { chunks: new Map(), heights: new Map(), p: Array.from({ length: 6 }, () => r() * Math.PI * 2) }));
    }
    return m;
  }

  // Ruido suave: hace que cada comarca tenga cerros más altos o llanuras.
  function noise(map, x, y) {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const s = (t) => t * t * (3 - 2 * t);
    const at = (a, b) => dice(map.seed + 91, a, b)();
    const [u, v] = [s(x - i), s(y - j)];
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  }

  function height(map, i, j) {
    const { heights, p } = memo(map);
    const key = `${i},${j}`;
    let h = heights.get(key);
    if (h !== undefined) return h;
    const [x, y] = [i * CELL, j * CELL];
    const wave = Math.sin(x / 210 + p[0]) * Math.cos(y / 190 + p[1]) * 56 + Math.sin((x + y) / 330 + p[2]) * 50 + Math.cos((x - y) / 420 + p[3]) * 44;
    const t = Math.max(0, wave * (0.55 + noise(map, x / 1500, y / 1500) * 0.95) + 130) / 62; // mesetas unidas por rampas
    const f = clamp((t % 1 - 0.35) / 0.65, 0, 1);
    h = Math.round((Math.floor(t) + f * f * (3 - 2 * f)) * 62);
    if (heights.size > 60000) heights.clear();
    heights.set(key, h);
    return h;
  }

  // Altura del suelo: el dibujo usa los mismos triángulos, así los pies calzan justo.
  function ground(map, x, y) {
    if (!map.deep) return 0;
    const [i, j] = [Math.floor(x / CELL), Math.floor(y / CELL)];
    const [fx, fy] = [x / CELL - i, y / CELL - j];
    const [b, c] = [height(map, i + 1, j), height(map, i, j + 1)];
    if (fx + fy < 1) { const a = height(map, i, j); return a + (b - a) * fx + (c - a) * fy; }
    const d = height(map, i + 1, j + 1);
    return d + (c - d) * (1 - fx) + (b - d) * (1 - fy);
  }

  // Un trozo: cada barrio tiene su estilo, desde plazas vacías hasta callejones.
  function chunk(map, cx, cy) {
    const { chunks } = memo(map);
    const key = `${cx},${cy}`;
    let c = chunks.get(key);
    if (c) return c;
    const r = dice(map.seed, cx, cy);
    const { size, deep } = map;
    c = { key, x: cx * size, y: cy * size, blocks: [], low: [], r: [r(), r(), r(), r(), r()] };
    const town = noise(map, cx / 2.6 + 50, cy / 2.6 + 50);
    const goal = Math.round((deep ? 5 : 3.7) * (town < 0.3 ? 0.35 : town > 0.68 ? 1.55 : 1) + r() - 0.5);
    const streets = town > 0.68;
    const all = [];
    for (let i = 0; i < 60 && all.length < goal; i++) {
      const b = { w: Math.round(3 + r() * 7) * 8, h: Math.round(3 + r() * 4) * 8, look: Math.floor(r() * 3) };
      if (streets && r() < 0.6) { if (r() < 0.5) b.w = Math.round(b.w * 1.7 / 8) * 8; else b.h = Math.round(b.h * 1.9 / 8) * 8; }
      if (deep) { const k = r() < 0.25 ? 3 : 1.5; b.w = Math.round(b.w * k); b.h = Math.round(b.h * k); }
      b.x = Math.round(c.x + 22 + r() * (size - 44 - b.w));
      b.y = Math.round(c.y + 22 + r() * (size - 44 - b.h));
      const start = Math.abs(b.x + b.w / 2) < 110 + b.w / 2 && Math.abs(b.y + b.h / 2) < 90 + b.h / 2; // la partida empieza en (0, 0)
      const clear = all.every((o) => b.x > o.x + o.w + 44 || o.x > b.x + b.w + 44 || b.y > o.y + o.h + 44 || o.y > b.y + b.h + 44);
      if (!clear || start) continue;
      if (deep) { // una de cada tres es una plataforma a la que se puede saltar; el resto, torres
        b.jump = r() < 0.34;
        b.top = Math.round(ground(map, b.x + b.w / 2, b.y + b.h / 2) + (b.jump ? 18 + r() * 18 : 80 + r() * (r() < 0.2 ? 260 : 90)));
        b.statue = !b.jump && r() < 0.25 ? 1 + Math.floor(r() * 6) : 0;
      }
      all.push(b);
    }
    for (const b of all) (b.jump ? c.low : c.blocks).push(b);
    if (chunks.size > 600) chunks.clear();
    chunks.set(key, c);
    return c;
  }

  function create({ id, name, deep = false, seed }) {
    const map = { id, name, deep, seed, size: deep ? 800 : 400, at: '', blocks: [], low: [], seen: {} };
    settle(map, 0, 0);
    return map;
  }

  // Deja vivos los trozos que rodean a (x, y). Devuelve los que se pisan por primera vez.
  function settle(map, x, y) {
    const [cx, cy] = [Math.floor(x / map.size), Math.floor(y / map.size)];
    const at = `${cx},${cy}`;
    if (map.at === at) return [];
    map.at = at;
    const near = around(map, cx, cy, REACH);
    map.blocks = near.flatMap((c) => c.blocks);
    map.low = near.flatMap((c) => c.low);
    const fresh = near.filter((c) => !map.seen[c.key]);
    for (const c of fresh) map.seen[c.key] = 1;
    return fresh;
  }
  function around(map, cx, cy, n) {
    const out = [];
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) out.push(chunk(map, cx + i, cy + j));
    return out;
  }
  // Empieza una oleada: lo que está a la vista ya cuenta como visto.
  function renew(map) { const keep = {}; const [cx, cy] = map.at.split(',').map(Number); for (const c of around(map, cx, cy, REACH)) keep[c.key] = 1; map.seen = keep; }

  const api = { CELL, create, settle, around, renew, ground, height, chunk };
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.Land = api;
})();
