const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../src/core/arena');
const pet = require('../src/core/pet');
const { play } = require('./arena.bot');

const cards = (...list) => list.map(([rank, suit, id = 'cursor', tier = 1]) => ({ id, rank, suit, tier, cd: 0 }));
const [H, D, T, P] = Object.keys(A.SUITS);
const shopRun = (extra = {}) => Object.assign(A.create({ seed: 1 }), { phase: 'shop', wave: 1, coins: 99, weapons: cards([5, H]), offers: [] }, extra);

test('reconoce cada jugada', () => {
  const is = (id, ...list) => assert.equal(A.hand(cards(...list)), id);
  is('alta', [2, H], [5, D], [9, T]);
  is('par', [2, H], [2, D], [9, T]);
  is('doble', [2, H], [2, D], [9, T], [9, P]);
  is('trio', [2, H], [2, D], [2, T]);
  is('escalera', [2, H], [3, D], [4, T], [5, P], [6, H], [6, D]);
  is('color', [2, H], [4, H], [6, H], [8, H], [10, H]);
  is('full', [2, H], [2, D], [2, T], [9, P], [9, H]);
  is('poker', [2, H], [2, D], [2, T], [2, P], [9, H]);
  is('real', [2, H], [3, H], [4, H], [5, H], [6, H]);
  is('color', [2, H], [3, H], [4, H], [5, H], [9, H], [6, D]); // la escalera tiene otro palo
});

test('el orden de los comodines importa y el espejo copia al de su derecha', () => {
  const j = (id, n = 0) => ({ id, n, price: 5 });
  const mult = (...jokers) => A.stats(shopRun({ weapons: cards([2, H], [2, D]), jokers })).mult;
  assert.equal(mult(), 1.2);
  assert.equal(mult(j('gemelos'), j('cristal')), 3.6); // (1.2 + 0.6) × 2
  assert.equal(mult(j('cristal'), j('gemelos')), 3); // 1.2 × 2 + 0.6
  assert.equal(mult(j('espejo'), j('cristal')), 4.8);
  assert.equal(mult(j('espejo')), 1.2);
  assert.equal(mult(j('espejo'), j('espejo'), j('gemelos')), 3);
});

test('comprar, vender, fusionar y retocar respetan sus límites', () => {
  const run = shopRun({ weapons: cards([5, H], [9, D], [5, T, 'laser']) });
  assert.deepEqual(A.fuse(run, 0), {});
  assert.deepEqual([run.weapons.length, run.weapons[0].tier, run.weapons[0].rank], [2, 2, 5]);
  assert.ok(A.fuse(run, 0).error);
  run.offers = [{ type: 'tweak', id: P, price: 4 }, { type: 'joker', id: 'cafe', price: 500 }];
  assert.ok(A.buy(run, 1).error);
  assert.ok(A.buy(run, 0).error); // falta elegir arma
  assert.deepEqual(A.buy(run, 0, 1), {});
  assert.equal(run.weapons[1].suit, P);
  assert.equal(run.coins, 95);
  assert.ok(A.buy(run, 0, 1).error); // ya comprado
  assert.deepEqual(A.sell(run, 'weapon', 1), {});
  assert.ok(A.sell(run, 'weapon', 0).error); // nunca te quedas sin armas
  run.weapons = cards(...Array.from({ length: 6 }, (_, i) => [2 + i, H]));
  run.offers = [{ type: 'weapon', card: cards([2, H])[0], price: 1 }];
  assert.ok(A.buy(run, 0).error);
});

test('cada comodín y cada arma funcionan sin romper los números', () => {
  for (const id of Object.keys(A.JOKERS)) {
    const s = A.stats(shopRun({ jokers: [{ id, n: 50, price: 5 }] }));
    for (const v of [s.mult, s.chips, s.haste, s.speed, s.max, s.armor, s.crit, s.pickup]) assert.ok(Number.isFinite(v) && v >= 0, id);
  }
  for (const id of Object.keys(A.WEAPONS)) {
    const run = shopRun({ weapons: cards([5, H, id]) });
    A.next(run);
    let hits = 0;
    for (let i = 0; i < 60 * 15 && run.phase === 'wave'; i++) hits += A.step(run, { x: 0, y: 0 }, 1 / 60).filter((e) => e.t === 'hit').length;
    assert.ok(hits > 0, id);
  }
});

test('las familias se activan con 2 y 4 armas, y los dúos con su pareja', () => {
  const s = (...ids) => A.stats(shopRun({ weapons: ids.map((id, i) => cards([2 + i, H, id])[0]) }));
  assert.equal(s('soplete').level.fuego, 0);
  assert.equal(s('soplete', 'mina').level.fuego, 1);
  assert.equal(s('soplete', 'mina', 'misil', 'correo').level.fuego, 2);
  assert.equal(s('disco', 'cursor', 'laser', 'cable').critMult, 3);
  for (const [id, d] of Object.entries(A.DUOS)) { assert.ok(s(...d.pair).duos[id], id); assert.ok(!s(d.pair[0]).duos[id], id); }
  for (const w of Object.values(A.WEAPONS)) for (const t of w.tags) assert.ok(A.FAMILIES[t], w.name);
});

test('no tiene final: después de la oleada 12 sigue, con más vida, élites y más jefes', () => {
  const at = (wave) => { const run = shopRun({ wave: wave - 1, map: null }); A.next(run); return run; };
  const [a, b] = [at(12), at(24)];
  const bosses = (r) => r.foes.filter((f) => A.FOES[f.id].boss);
  assert.deepEqual([bosses(a).length, bosses(b).length, bosses(at(60)).length], [1, 2, 3]);
  assert.equal(bosses(a)[0].id, bosses(b)[0].id);
  assert.ok(bosses(b)[0].hp > bosses(a)[0].hp * 5);
  assert.equal(at(13).map.id, 'placa');
  const run = at(18);
  for (let i = 0; i < 60 * 20 && !run.foes.some((f) => f.elite); i++) { run.hero.safe = 9; A.step(run, { x: 0, y: 0 }, 1 / 60); }
  assert.ok(run.foes.some((f) => f.elite));
});

test('la misma semilla da la misma partida, también tras guardarla en la tienda', () => {
  const a = play(7, { maxWave: 2 });
  assert.deepEqual(a, play(7, { maxWave: 2 }));
  const b = JSON.parse(JSON.stringify(a));
  A.next(a);
  A.next(b);
  for (let i = 0; i < 600; i++) { A.step(a, { x: 1, y: 0 }, 1 / 60); A.step(b, { x: 1, y: 0 }, 1 / 60); }
  assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
});

test('en partidas completas nadie sale del mapa ni queda dentro de un bloque', () => {
  for (const seed of [11, 22, 33]) {
    const run = play(seed, {
      check: (r) => {
        if (r.phase !== 'wave') return;
        for (const o of [r.hero, ...r.foes]) assert.ok(o.x >= 0 && o.y >= 0 && o.x <= r.map.w && o.y <= r.map.h);
        assert.ok(!A.inBlock(r.map, r.hero.x, r.hero.y));
        assert.ok(r.hero.hp > 0 && r.hero.hp <= r.hero.max && r.coins >= 0);
      },
    });
    assert.equal(run.phase, 'lost'); // es infinito: toda partida termina cayendo
    assert.ok(run.wave >= 4);
  }
});

test('el premio se cobra una sola vez, aunque la mascota se haya dormido', () => {
  const s = pet.create(0);
  s.form = 'bit';
  assert.ok(pet.act(s, 'arenaEnd', { score: 500 }, 1).error);
  assert.equal(pet.act(s, 'arenaStart', {}, 1).error, undefined);
  s.asleep = true;
  const before = s.chips;
  assert.equal(pet.act(s, 'arenaEnd', { score: 480 }, 2).chips, 60);
  assert.equal(s.chips, before + 60);
  assert.ok(pet.act(s, 'arenaEnd', { score: 480 }, 3).error);
  assert.ok(pet.act(s, 'game', { id: 'arena', score: 9 }, 4).error);
});
