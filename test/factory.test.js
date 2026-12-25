const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../src/core/factory');
const pet = require('../src/core/pet');

// Un mundo con el silicio a la izquierda y arriba, para construir siempre igual.
const SEED = Array.from({ length: 4000 }, (_, i) => i).find((seed) => { const w = F.create({ seed }); return Math.hypot(F.starts(w)[0][1] + 11, F.starts(w)[0][2] + 4) < 1; });
const world = (extra = {}) => Object.assign(F.create({ seed: SEED, hostile: false }), { bag: Object.fromEntries(Object.keys(F.ITEMS).map((id) => [id, 500])), done: Object.keys(F.TECHS).filter((t) => !F.TECHS[t].endless) }, extra);
const run = (w, secs, input = {}) => { const all = []; for (let i = 0; i < secs * 30; i++) all.push(...F.step(w, input, 1 / 30)); return all; };
const put = (w, k, x, y, d) => { const r = F.place(w, k, x, y, d); assert.equal(r.error, undefined, `${k} ${x},${y}: ${r.error}`); return r.ent; };
const count = (e, id) => e.lanes.flat().filter((i) => !id || i.i === id).length;
const power = (w, x, y) => { put(w, 'poste', x, y); const g = put(w, 'generador', x + 1, y - 1); F.give(w, g, 'carbon'); return g; };

test('todas las recetas y tecnologías se pueden alcanzar desde los minerales', () => {
  for (const [id, it] of Object.entries(F.ITEMS)) {
    assert.ok(it.ore || it.from || it.make, id);
    for (const part of Object.keys(it.make || {})) assert.ok(F.ITEMS[part], `${id} usa ${part}`);
    if (it.tech) assert.ok(F.TECHS[it.tech], id);
  }
  for (const id of Object.keys(F.BUILDS)) assert.ok(F.ITEMS[id].make, id);
  // investigando en orden, cada dato que se pide ya se puede fabricar
  const w = F.create({ seed: 1 });
  const can = (id) => F.ITEMS[id].ore || F.ITEMS[id].from || (F.unlocked(w, id) && Object.keys(F.ITEMS[id].make).every(can));
  for (let left = Object.keys(F.TECHS).filter((t) => !F.TECHS[t].endless); left.length;) {
    const next = left.find((t) => F.canStudy(w, t) && F.PACKS.slice(0, F.TECHS[t].packs).every(can));
    assert.ok(next, `atascado en ${left}`);
    w.done.push(next);
    left = left.filter((t) => t !== next);
  }
  assert.ok(Object.keys(F.ITEMS).every(can));
});

test('el mundo es infinito, repetible y parte con los cuatro minerales cerca', () => {
  const [a, b] = [F.create({ seed: 5 }), F.create({ seed: 5 })];
  const found = new Set();
  for (let y = -20; y < 20; y++) for (let x = -20; x < 20; x++) { const t = F.tile(a, x, y); assert.deepEqual(t, F.tile(b, x, y)); if (t.ore) found.add(t.ore); assert.ok(!t.lake); }
  assert.equal(found.size, 4);
  let far = 0;
  for (let i = 0; i < 4000; i++) if (F.tile(a, 3000 + (i % 80), -5000 + Math.floor(i / 80) * 3).ore) far++;
  assert.ok(far > 20);
  assert.ok(F.nestsNear(a, 0, 0, 55).length === 0 && F.nestsNear(a, 0, 0, 200).length > 3);
});

test('las cintas llevan objetos, doblan y se llenan sin perder ninguno', () => {
  const w = world();
  for (let x = 0; x < 5; x++) put(w, 'cinta', x, 0, 0);
  for (let y = 0; y < 4; y++) put(w, 'cinta', 5, y, 1);
  const first = F.at(w, 0, 0);
  const add = (n) => { let k = 0; for (let i = 0; i < 30 * 40 && k < n; i++) { for (const lane of first.lanes) if (k < n && (!lane.length || lane.at(-1).p >= 0.25)) { lane.push({ i: 'chip', p: 0 }); k++; } F.step(w, {}, 1 / 30); } return k; };
  const sent = add(500);
  run(w, 10);
  const belts = w.ents.filter(F.isBelt);
  assert.equal(belts.reduce((n, e) => n + count(e), 0), sent);
  assert.ok(sent >= 60 && sent <= 9 * 10); // 4 por carril y casilla, más el del borde
  for (const e of belts) for (const lane of e.lanes) for (let i = 1; i < lane.length; i++) assert.ok(lane[i - 1].p - lane[i].p > 0.249);
  assert.equal(F.view(w).link.get(F.at(w, 5, 0)).curve, 0);
});

test('el repartidor reparte parejo y el túnel pasa por debajo', () => {
  const w = world();
  put(w, 'cinta', 0, 0, 0);
  put(w, 'repartidor', 1, 0);
  put(w, 'cinta', 2, 0, 0); put(w, 'cinta', 1, 1, 1);
  put(w, 'cofre', 1, 3); put(w, 'cofre', 4, 0);
  const into = F.at(w, 0, 0);
  for (let i = 0; i < 30 * 6; i++) { if (into.lanes[0].length < 2 && (!into.lanes[0].length || into.lanes[0].at(-1).p > 0.3)) into.lanes[0].push({ i: 'cable', p: 0 }); F.step(w, {}, 1 / 30); }
  assert.ok(count(F.at(w, 2, 0)) > 2 && count(F.at(w, 1, 1)) > 2);
  put(w, 'tunel', 10, 0, 0); put(w, 'muro', 11, 0); put(w, 'muro', 12, 0); put(w, 'tunel', 13, 0, 0); put(w, 'cinta', 14, 0, 0);
  F.at(w, 10, 0).lanes[0].push({ i: 'chip', p: 0 });
  run(w, 5);
  assert.equal(count(F.at(w, 14, 0), 'chip'), 1);
});

test('una línea completa: taladro, cinta, brazo, horno y cofre', () => {
  const w = world();
  put(w, 'taladro', -12, -5, 0);
  for (let x = -10; x < -4; x++) put(w, 'cinta', x, -5, 0);
  put(w, 'brazo', -5, -4, 1);
  const oven = put(w, 'horno', -5, -3);
  F.give(w, oven, 'carbon');
  put(w, 'brazo', -5, -1, 1);
  const box = put(w, 'cofre', -5, 0);
  run(w, 5);
  assert.equal(w.drilled, 0); // sin electricidad no hay nada
  put(w, 'poste', -9, -3); put(w, 'poste', -6, -2);
  const g = put(w, 'generador', -8, -2);
  F.give(w, g, 'carbon');
  run(w, 60);
  assert.ok(box.inv.oblea >= 15, JSON.stringify(box.inv));
  assert.ok(w.heat > 0 && g.inv.carbon < 10);
  const before = F.oreLeft(w, -12, -5);
  run(w, 60);
  assert.ok(F.oreLeft(w, -12, -5) < before);
});

test('la ensambladora fabrica y el laboratorio investiga', () => {
  const w = world({ done: ['automatizacion'], study: 'logistica' });
  const a = put(w, 'ensambladora', 0, 0);
  assert.ok(!F.setMake(w, a, 'verde')); // todavía no se sabe hacer
  assert.ok(F.setMake(w, a, 'rojo'));
  put(w, 'brazo', 3, 1, 0);
  const lab = put(w, 'laboratorio', 4, 0);
  power(w, 3, 4); put(w, 'poste', 3, -1);
  assert.equal(F.give(w, a, 'chip'), 0); // no le sirve
  let done = false;
  for (let i = 0; i < 60 && !done; i++) { F.give(w, a, 'lamina'); F.give(w, a, 'engranaje'); F.give(w, F.at(w, 4, 3), 'carbon'); done = run(w, 5).some((e) => e.t === 'tech' && e.id === 'logistica'); }
  assert.ok(done && F.has(w, 'logistica') && w.study === null);
  assert.ok(lab && w.assembled >= 15);
});

test('fabricar a mano hace también las piezas, y cancelar devuelve todo', () => {
  const w = F.create({ seed: 1 });
  w.bag = { oblea: 20, lamina: 10 };
  assert.ok(F.craft(w, 'chip').ok);
  F.cancel(w, 0);
  assert.deepEqual(w.bag, { oblea: 20, lamina: 10 });
  F.craft(w, 'chip');
  run(w, 4);
  assert.deepEqual(w.bag, { oblea: 19, lamina: 8, chip: 1, cable: 1 }); // sobra un cable
  assert.match(F.craft(w, 'taladro', 9).error, /Te falta/);
  assert.ok(F.craft(w, 'torreta').error); // sin investigar
  w.bag = { cinta: 1 };
  assert.ok(F.craft(w, 'cinta').error); // tener cintas no sirve para hacer cintas
});

test('construir y quitar no crea ni pierde nada', () => {
  const w = world();
  const all = () => JSON.stringify(Object.entries(w.bag).sort());
  const before = all();
  const c = put(w, 'cofre', 0, 0);
  F.give(w, c, 'chip', 30);
  put(w, 'cinta', 1, 0, 0);
  F.at(w, 1, 0).lanes[0].push({ i: 'chip', p: 0.5 });
  w.bag.chip -= 1;
  put(w, 'cintarapida', 1, 0, 0); // mejora la cinta sin botar lo que lleva
  assert.equal(count(F.at(w, 1, 0)), 1);
  assert.ok(F.place(w, 'muro', 0, 0).error && F.place(w, 'taladro', 0, 3).error);
  const a = put(w, 'ensambladora', 4, 4);
  F.setMake(w, a, 'cable'); F.give(w, a, 'lamina', 4); F.setMake(w, a, 'chip');
  for (const [x, y] of [[0, 0], [1, 0], [5, 5]]) F.remove(w, x, y);
  assert.equal(all(), before);
  assert.equal(w.ents.length, 0);
});

test('los virus atacan según el calor, y las torretas y muros defienden', () => {
  const w = world({ hostile: true, waveIn: 0.5 });
  w.hero.x = -30;
  const oven = put(w, 'horno', 0, 0);
  F.give(w, oven, 'silicio', 20); F.give(w, oven, 'carbon');
  w.heat = 100;
  assert.ok(run(w, 1).some((e) => e.t === 'wave'));
  assert.ok(w.foes.length >= 3);
  w.waveIn = 1e9;
  for (const [x, y] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) F.give(w, put(w, 'torreta', x, y), 'bala');
  run(w, 70);
  assert.equal(w.foes.length, 0);
  assert.ok(w.kills >= 3 && w.ents.includes(oven));
  // sin defensa, rompen
  const bare = world({ hostile: true });
  put(bare, 'horno', 0, 0);
  bare.hero.x = -60;
  bare.foes = [1, 2, 3].map((key) => ({ id: 'virus', key, x: 5, y: key, hp: 45, bite: 0, home: null }));
  delete bare.bag.bala;
  assert.ok(run(bare, 25).some((e) => e.t === 'broken'));
});

test('un nido se destruye, y el cohete se lanza', () => {
  const w = world({ hostile: true });
  const n = F.nestsNear(w, 0, 0, 200)[0];
  Object.assign(w.hero, { x: n.x + 5, y: n.y });
  let fallen = false;
  for (let i = 0; i < 90 && !fallen; i++) { w.hero.hp = 100; fallen = run(w, 1).some((e) => e.t === 'nest'); }
  assert.ok(fallen && !F.nestsNear(w, 0, 0, 200).some((o) => o.id === n.id));
  const pad = put(w, 'plataforma', 0, 0);
  assert.ok(!F.launch(w, pad));
  for (const id of Object.keys(F.ROCKET)) F.give(w, pad, id);
  assert.ok(F.launch(w, pad) && w.launched === 1);
});

test('cada mundo parte distinto, con climas, tesoros y oro lejos', () => {
  const spots = new Set();
  for (let seed = 1; seed < 12; seed++) {
    const w = F.create({ seed });
    spots.add(F.starts(w).map((s) => Math.round(s[1])).join());
    const zones = new Set();
    let gold = Infinity;
    for (let y = -400; y < 400; y += 4) for (let x = -400; x < 400; x += 4) { zones.add(F.biome(w, x, y)); if (F.tile(w, x, y).ore === 'oro') gold = Math.min(gold, Math.hypot(x, y)); }
    assert.equal(zones.size, 4);
    assert.ok(gold > 80 && gold < 260, `oro a ${gold}`);
  }
  assert.ok(spots.size > 8);
  const w = F.create({ seed: 1 });
  const r = F.relicsNear(w, 0, 0, 120)[0];
  Object.assign(w.hero, { x: r.x, y: r.y });
  assert.equal(run(w, 1).filter((e) => e.t === 'loot').length, 1);
  assert.ok(!F.relicsNear(w, 0, 0, 120).some((o) => o.id === r.id));
});

test('los virus escupen, estallan, traen jefes y fundan nidos más cerca', () => {
  const foe = (id, x, y) => ({ id, key: x * 100 + y, x, y, hp: F.FOES[id].hp, max: F.FOES[id].hp, bite: 0, home: null });
  const w = world({ hostile: true, waveIn: 1e9, spreadIn: 1e9 });
  delete w.bag.bala;
  w.hero.x = -60;
  const g = put(w, 'generador', 0, 0);
  w.foes = [foe('popup', 5, 1)];
  run(w, 3);
  assert.ok(g.hp < 120 && w.foes[0].x > 4);
  w.foes = [foe('zip', 6, 1)];
  assert.ok(run(w, 6).some((e) => e.t === 'boom'));
  assert.ok(!w.foes.some((f) => f.id === 'zip'));
  Object.assign(w, { waves: 7, waveIn: 0, heat: 90, spreadIn: 0 });
  put(w, 'horno', 4, 4);
  const events = run(w, 0.2);
  assert.ok(events.find((e) => e.t === 'wave').boss && w.foes.some((f) => f.id === 'kernel'));
  assert.ok(events.some((e) => e.t === 'colony') && w.colonies.length === 1);
  const laser = put(w, 'laser', 8, 0);
  power(w, 8, 3);
  w.foes = [foe('virus', 14, 1)];
  run(w, 4);
  assert.ok(w.kills >= 1 && laser);
});

test('el tutorial se completa haciendo lo que pide', () => {
  const w = F.create({ seed: SEED });
  const on = (n) => { run(w, 1); assert.equal(w.lesson, n, F.lesson(w).text); };
  run(w, 2, { x: -1, y: 0 }); on(1);
  const dig = (id, n) => { while ((w.made[id] || 0) < n) { const o = F.LESSONS[id === 'silicio' ? 1 : 2].at(w); Object.assign(w.hero, { x: o.x + 1, y: o.y + 1 }); run(w, 0.2, { dig: o }); } };
  dig('silicio', 8); on(2);
  dig('carbon', 6); on(3);
  const oven = put(w, 'horno', -4, -1); on(4);
  F.give(w, oven, 'silicio'); F.give(w, oven, 'carbon', 3); on(5);
  run(w, 3); F.grab(w, oven, 'oblea'); on(6);
  put(w, 'taladro', -12, -4, 0); on(7);
  F.give(w, put(w, 'generador', -10, -7), 'carbon'); on(8);
  put(w, 'poste', -9, -5); run(w, 1); on(9);
  for (let x = -10; x < -2; x++) put(w, 'cinta', x, -3 - 1, 0);
  run(w, 3); on(10);
  put(w, 'poste', -5, -3); put(w, 'brazo', -4, -2, 1);
  F.place(w, 'cinta', -4, -3, 1); // baja hacia el brazo
  F.place(w, 'cinta', -4, -4, 1);
  run(w, 12); on(11);
  assert.ok(F.lesson(w).ok);
});

test('guardar y volver deja la fábrica igual', () => {
  const w = world();
  put(w, 'taladro', -12, -5, 0);
  for (let x = -10; x < -2; x++) put(w, 'cinta', x, -5, 0);
  power(w, -11, -2);
  run(w, 20);
  const back = F.load(JSON.parse(F.save(w)));
  assert.equal(back.ents.length, w.ents.length);
  run(back, 20); run(w, 20);
  assert.equal(back.drilled, w.drilled);
  assert.equal(F.load({ v: 2 }), null);
  assert.equal(F.load(null), null);
});

test('una fábrica grande se mueve rápido', () => {
  const w = world();
  w.bag.cinta = 9999;
  for (let y = 40; y < 90; y++) for (let x = 0; x < 80; x++) if (!F.tile(w, x, y).lake) F.place(w, 'cinta', x, y, y % 2 ? 0 : 2);
  for (const e of w.ents) for (const lane of e.lanes) lane.push({ i: 'chip', p: 0.6 }, { i: 'cable', p: 0.2 });
  F.step(w, {}, 1 / 30);
  const t0 = performance.now();
  for (let i = 0; i < 60; i++) F.step(w, {}, 1 / 30);
  assert.ok((performance.now() - t0) / 60 < 12, `${((performance.now() - t0) / 60).toFixed(1)} ms`);
});

test('cada objetivo da sus monedas una sola vez', () => {
  const s = pet.create(0);
  s.form = 'bit';
  const { chips } = s;
  assert.equal(pet.act(s, 'factoryGoal', { id: 'picar' }, 1).chips, 5);
  assert.equal(s.chips, chips + 5);
  assert.equal(pet.act(s, 'factoryGoal', { id: 'picar' }, 1).chips, 0);
  assert.ok(pet.act(s, 'factoryGoal', { id: 'nada' }, 1).error);
});
