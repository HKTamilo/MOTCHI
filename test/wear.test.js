const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../src/core/arena');
const Land = require('../src/core/land');
const Wear = require('../src/core/wear');
const Trophies = require('../src/core/trophies');
const Factory = require('../src/core/factory');
const Pet = require('../src/core/pet');

const T0 = new Date(2026, 5, 10, 12).getTime();
const fight = (extra = {}) => { const run = A.create({ seed: 5, ...extra }); A.buy(run, 0); run.chessAt = []; run.riftAt = 0; return run; };
const still = { x: 0, y: 0 };

test('son 50 prendas, todas de un monstruo que existe y con efecto', () => {
  const all = Object.values(Wear.ITEMS);
  assert.equal(all.length, 50);
  for (const i of all) {
    assert.ok(A.FOES[i.from] && Wear.RARITY[i.rarity] && Wear.SLOTS[i.slot] && i.joke);
    assert.ok(Wear.read(i.gives).length > 5);
    const run = fight();
    const before = JSON.stringify(A.stats(run));
    run.wear = [i.id];
    assert.notEqual(JSON.stringify(A.stats(run)), before);
  }
  for (const [id, f] of Object.entries(A.FOES)) if (f.from || f.boss) assert.ok(all.some((i) => i.from === id), id);
  for (const s of Object.values(Wear.SETS)) assert.equal(new Set(s.pieces.map((id) => Wear.ITEMS[id].slot)).size, 3); // se pueden llevar juntas
});

test('todas las prendas se pueden sortear y las repetidas salen menos', () => {
  for (const i of Object.values(Wear.ITEMS)) assert.ok(Array.from({ length: 2000 }, (_, k) => Wear.roll(i.from, [], k / 2000)).includes(i.id), i.id);
  const share = (owned) => Array.from({ length: 1000 }, (_, k) => Wear.roll('bug', owned, k / 1000)).filter((id) => id === 'lana').length;
  assert.ok(share(['lana']) < share([]) * 0.75);
});

test('un jefe siempre suelta una prenda suya', () => {
  const run = fight();
  Object.assign(run, { wave: 3, phase: 'shop' });
  A.next(run);
  run.chessAt = [];
  const boss = run.foes.find((f) => A.FOES[f.id].boss);
  Object.assign(run.hero, { safe: 1e9 });
  run.weapons = [{ id: 'cursor', suit: 'pica', rank: 5, tier: 1, cd: 0 }];
  boss.hp = 1;
  const seen = [];
  for (let i = 0; i < 60 * 60 && run.phase === 'wave'; i++) seen.push(...A.step(run, still, 1 / 60));
  assert.equal(run.phase, 'shop');
  const got = seen.filter((e) => e.t === 'wear').map((e) => Wear.ITEMS[e.id].from);
  assert.ok(got.includes(boss.id));
  assert.equal(run.bosses, 1);
  assert.ok(run.found.every((id) => run.owned.includes(id)));
});

test('un conjunto completo da su bono', () => {
  const run = fight();
  const base = A.stats(run);
  A.dress(run, ['corona', 'monoculo']);
  assert.deepEqual(Wear.full(run.wear), []);
  A.dress(run, ['corona', 'monoculo', 'manto']);
  assert.deepEqual(Wear.full(run.wear), ['realeza']);
  assert.ok(Math.abs(A.stats(run).mult - base.mult - 0.25 - 0.2 - 0.6) < 0.011);
});

test('el mundo no se acaba y es igual para la misma semilla', () => {
  for (const deep of [false, true]) {
    const make = (seed) => Land.create({ id: 'x', name: 'x', deep, seed });
    const [a, b, c] = [make(9), make(9), make(10)];
    for (const m of [a, b, c]) Land.settle(m, 1e6, -1e6);
    assert.ok(a.blocks.length > 15);
    assert.deepEqual(a.blocks, b.blocks);
    assert.notDeepEqual(a.blocks, c.blocks);
    const counts = Array.from({ length: 200 }, (_, i) => Land.chunk(a, i * 3, 5)).map((k) => k.blocks.length + k.low.length);
    assert.ok(Math.max(...counts) >= Math.min(...counts) + 4); // hay plazas y hay callejones
    if (deep) for (let x = 0; x < 5000; x += 7) assert.ok(Math.abs(Land.ground(a, x, 30) - Land.ground(a, x + 1, 30)) < 6); // sin escalones entre trozos
  }
});

test('correr siempre hacia el mismo lado no deja atrás a la horda', () => {
  const run = fight();
  Object.assign(run, { wave: 4, phase: 'shop' });
  A.next(run);
  run.chessAt = []; run.riftAt = 0; run.gagAt = 0;
  run.weapons.forEach((w) => { w.cd = 1e9; });
  for (let i = 0; i < 60 * 25; i++) { run.hero.safe = 9; A.step(run, { x: 1, y: 0 }, 1 / 60); }
  assert.ok(run.hero.x > 1200);
  assert.ok(run.foes.length > 5);
  for (const f of run.foes) assert.ok(Math.hypot(f.x - run.hero.x, f.y - run.hero.y) < 500);
});

test('las bromas empiezan, hacen lo suyo y terminan', () => {
  for (const id of Object.keys(A.GAGS)) {
    const run = fight();
    Object.assign(run, { wave: 5, phase: 'shop' });
    A.next(run);
    run.chessAt = []; run.riftAt = 0; run.gagAt = 0;
    run.weapons.forEach((w) => { w.cd = 1e9; });
    const go = (n) => { const out = []; for (let i = 0; i < n; i++) { run.hero.safe = 9; run.time = 30; out.push(...A.step(run, still, 1 / 60)); } return out; };
    go(120);
    run.gag = { id, time: A.GAGS[id].time, next: 0.4 };
    if (id === 'gallina') run.foes.push({ ...run.foes[0], id: 'gallina', key: 1e6, x: run.hero.x + 60, y: run.hero.y });
    const spot = run.foes.map((f) => [f, f.x]);
    const seen = go(30);
    if (id === 'baile') for (const [f, x] of spot) assert.ok(Math.abs(f.x - x) < 6);
    if (id === 'patos') assert.ok(go(60).concat(seen).some((e) => e.t === 'duck'));
    const end = go(60 * 15);
    assert.equal(run.gag, null);
    if (id === 'gallina') assert.ok(end.some((e) => e.t === 'escape') && !run.foes.some((f) => f.id === 'gallina'));
  }
});

test('las prendas y los logros se guardan, pagan una vez y se reparan', () => {
  const s = Pet.create(T0);
  assert.ok(Pet.act(s, 'wearFound', { id: 'lana' }, T0).error); // sin partida no hay prendas
  s.arena = true;
  Pet.act(s, 'wearFound', { id: 'lana' }, T0);
  const { chips } = s;
  Pet.act(s, 'wearFound', { id: 'lana' }, T0);
  assert.equal(s.chips, chips + Wear.RARITY.comun.dup);
  Pet.act(s, 'wearPut', { id: 'lana' }, T0);
  assert.equal(s.wear.on.cabeza, 'lana');
  Pet.act(s, 'wearPut', { id: 'corona' }, T0);
  assert.equal(s.wear.on.cabeza, 'lana'); // no la tiene
  Pet.act(s, 'trophy', { id: 'primero' }, T0);
  const paid = s.chips;
  Pet.act(s, 'trophy', { id: 'primero' }, T0);
  assert.equal(s.chips, paid);
  assert.deepEqual(Wear.clean({ owned: { lana: 2, nada: 1, corona: -1 }, on: { cabeza: 'corona', cara: 'lana' } }), { owned: { lana: 2 }, on: {} });
  assert.deepEqual(Wear.clean(null), { owned: {}, on: {} });
});

test('los logros parten sin cumplirse y todos se pueden calcular', () => {
  const run = fight();
  const w = Factory.create({ seed: 1 });
  assert.deepEqual(Trophies.check('arena', run, []), []);
  assert.deepEqual(Trophies.check('fabrica', w, []), []);
  for (const t of Object.values(Trophies.ALL)) {
    const [n, of] = Trophies.progress(t.id, t.game === 'arena' ? run : w);
    assert.ok(Number.isFinite(n) && n < of, t.id);
  }
  run.kills = 100;
  assert.deepEqual(Trophies.check('arena', run, ['primero']), ['centena']);
  assert.ok(Trophies.check('arena', run, [], Object.keys(Wear.ITEMS)).includes('prendas50'));
});

test('una partida guardada antes de las prendas sigue funcionando y también las suelta', () => {
  const A = require('../src/core/arena.js');
  const run = A.create({ seed: 9 });
  A.buy(run, 0);
  for (const k of ['wear', 'owned', 'clothes', 'found', 'gag', 'gagAt']) delete run[k]; // como la guardaba la 0.8.0
  Object.assign(run, { phase: 'shop', wave: 4, map: { id: 'viejo', w: 1500, h: 1100, blocks: [] } });
  run.weapons.forEach((w) => { w.tier = 4; });
  A.next(run);
  let drops = 0;
  for (let i = 0; i < 9000 && !drops; i++) {
    run.phase = 'wave'; run.chessAt = []; run.hero.hp = run.hero.max; run.time = Math.max(run.time, 5);
    for (const f of run.foes) f.hp = Math.min(f.hp, 1);
    A.step(run, { x: Math.sin(i / 90), y: Math.cos(i / 70) }, 1 / 30);
    drops += run.clothes.length + run.found.length;
  }
  assert.ok(drops > 0);
});
