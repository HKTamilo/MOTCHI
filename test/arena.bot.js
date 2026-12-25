// Un jugador automático: esquiva, recoge y compra. Sirve para probar las reglas y medir la dificultad.
const A = require('../src/core/arena');
const Chess = require('../src/core/chess');

function steer(run) {
  const h = run.hero;
  let [x, y] = [0, 0];
  const flee = (o, reach, power) => {
    const dx = h.x - o.x;
    const dy = h.y - o.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < reach) { const k = (power * (reach - d)) / reach / d; x += dx * k - dy * k * 0.45; y += dy * k + dx * k * 0.45; }
  };
  for (const f of run.foes) flee(f, 62 + f.r * 2, 2.4);
  for (const f of run.foes) if (f.air > 0) flee({ x: f.tx, y: f.ty }, 60, 4); // la marca de dónde caerá
  for (const p of run.darts) flee(p, 42, 2);
  const m = run.map;
  if (h.x < 90) x += 1.5; if (h.x > m.w - 90) x -= 1.5;
  if (h.y < 90) y += 1.5; if (h.y > m.h - 90) y -= 1.5;
  const goal = [...run.loot, ...run.chests, ...(run.drops || [])].sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
  if (goal) { const d = Math.hypot(goal.x - h.x, goal.y - h.y) || 1; x += ((goal.x - h.x) / d) * 0.6; y += ((goal.y - h.y) / d) * 0.6; }
  const foe = run.deep && A.closest(run.foes, h, 300);
  return { x, y, jump: run.deep && run.foes.some((f) => Math.hypot(f.x - h.x, f.y - h.y) < 60 + f.r), shoot: !!foe, aim: foe ? Math.atan2(foe.y - h.y, foe.x - h.x) : 0 };
}

const power = (run) => {
  const s = A.stats(run);
  const dps = run.weapons.reduce((sum, w) => sum + (A.damage(w, s) / A.WEAPONS[w.id].cd) * (A.tempo(w, s) / s.haste) * (1 + A.runesOf(w).length * 0.12), 0);
  const synergy = Object.values(s.level).reduce((a, b) => a + b, 0) * 0.12 + Object.values(s.duos).filter(Boolean).length * 0.15;
  return dps * (1 + synergy) * s.haste * (1 + s.crit) * (1 + s.max / 120 + s.armor / 40 + s.speed / 300);
};
const copy = (run) => JSON.parse(JSON.stringify(run));

function shop(run, smart) {
  if (run.gifts) { // la mejora que más fuerza da; sin cabeza, la primera
    const value = (i) => { const trial = copy(run); A.choose(trial, i); return power(trial); };
    A.choose(run, smart ? run.gifts.map((_, i) => i).sort((a, b) => value(b) - value(a))[0] : 0);
  }
  for (let turn = 0; turn < 14; turn++) {
    let best = null;
    const attempt = (fn, bonus = 1) => {
      const trial = copy(run);
      if (fn(trial).error) return;
      const value = smart ? power(trial) * bonus : 1e9 + turn;
      if (value > power(run) * 1.01 && (!best || value > best.value)) best = { value, fn };
    };
    run.offers.forEach((o, i) => {
      if (!o) return;
      if (A.needsTarget(o)) run.weapons.forEach((_, k) => attempt((r) => A.buy(r, i, k)));
      else attempt((r) => A.buy(r, i, 0), o.type === 'joker' && A.JOKERS[o.id].grows ? 1.2 : 1);
    });
    if (smart) run.weapons.forEach((_, i) => attempt((r) => A.fuse(r, i)));
    if (best) best.fn(run);
    else if (!smart || run.coins < A.rerollPrice(run) + 12 || A.reroll(run).error) return;
  }
}

function play(seed, { smart = true, skill = 0.6, check, web = [], dt = 1 / 30, maxWave = 99 } = {}) {
  const run = A.create({ seed, web });
  A.buy(run, 0);
  for (let i = 0; i < 150000 && run.phase !== 'lost'; i++) {
    if (run.phase === 'shop') {
      if (run.wave >= maxWave) break;
      shop(run, smart);
      A.next(run);
    }
    if (run.phase === 'chess') { // resuelve una parte de los duelos, siempre los mismos para cada semilla
      if (((seed * 31 + run.wave * 17 + run.kills) % 100) / 100 < skill) { const m = Chess.mates(run.chess.board)[0]; A.chessMove(run, m.from, m.to); } else run.chess.time = 0;
    }
    A.step(run, steer(run), dt);
    if (check && i % 15 === 0) check(run);
  }
  return run;
}

module.exports = { play };
