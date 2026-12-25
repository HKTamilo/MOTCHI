const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../src/core/arena');
const Web = require('../src/core/web');
const Chess = require('../src/core/chess');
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
    run.chessAt = [];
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
  const [a, b] = [at(16), at(32)];
  const bosses = (r) => r.foes.filter((f) => A.FOES[f.id].boss);
  assert.deepEqual([bosses(a).length, bosses(b).length, bosses(at(64)).length], [1, 2, 3]);
  assert.equal(bosses(a)[0].id, bosses(b)[0].id);
  assert.ok(bosses(b)[0].hp > bosses(a)[0].hp * 5);
  assert.deepEqual([at(5).map.id, at(17).map.id], ['tablero', 'placa']);
  const run = at(18);
  run.chessAt = [];
  for (let i = 0; i < 60 * 20 && !run.foes.some((f) => f.elite); i++) { run.hero.safe = 9; A.step(run, { x: 0, y: 0 }, 1 / 60); }
  assert.ok(run.foes.some((f) => f.elite));
});

test('cada problema de ajedrez es legal y tiene un solo mate en una jugada', () => {
  assert.equal(Chess.moves(Chess.parse('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'), true).length, 20);
  assert.ok(Chess.isMate(Chess.parse('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR'), true)); // mate del loco
  assert.ok(!Chess.isMate(Chess.parse('7k/8/8/8/8/8/8/K6R'), false)); // jaque, pero puede escapar
  assert.ok(!Chess.moves(Chess.parse('7k/5Q2/8/8/8/8/8/K7'), false).length && !Chess.isMate(Chess.parse('7k/5Q2/8/8/8/8/8/K7'), false)); // ahogado
  for (const text of Chess.PUZZLES.flat()) {
    const board = Chess.parse(text);
    assert.equal(board.length, 64, text);
    assert.deepEqual([board.filter((p) => p === 'K').length, board.filter((p) => p === 'k').length], [1, 1], text);
    assert.ok(!Chess.inCheck(board, true) && !Chess.inCheck(board, false), text);
    assert.equal(Chess.mates(board).length, 1, text);
    assert.equal(Chess.mates(Chess.flip(board)).length, 1, text);
  }
});

test('el duelo congela la pelea; ganarlo limpia la pantalla y perderlo duele sin matar', () => {
  const duel = () => {
    const run = shopRun({ jokers: [{ id: 'maestro', n: 0, price: 8 }] });
    A.next(run);
    for (let i = 0; i < 60 * 40 && run.phase === 'wave'; i++) { run.hero.hp = run.hero.max; A.step(run, { x: 0, y: 0 }, 1 / 60); }
    assert.equal(run.phase, 'chess'); // en la oleada 2 llega siempre
    return run;
  };
  const won = duel();
  const [clock, mult, coins] = [won.clock, A.stats(won).mult, won.coins];
  A.step(won, { x: 1, y: 0 }, 1);
  assert.equal(won.clock, clock);
  assert.ok(A.chessMove(won, 0, 0).error);
  const [m] = Chess.mates(won.chess.board);
  const bad = Chess.moves(won.chess.board, true).find((o) => o.from !== m.from || o.to !== m.to);
  const time = won.chess.time;
  assert.ok(A.chessMove(won, bad.from, bad.to).wrong);
  assert.equal(won.chess.time, time - A.SLIP);
  assert.ok(A.chessMove(won, m.from, m.to).mate);
  assert.equal(won.phase, 'wave');
  assert.ok(won.coins > coins);
  assert.equal(A.stats(won).mult, Math.round((mult + 0.4) * 100) / 100); // 0.1 del duelo y 0.3 del Gran maestro
  assert.ok(won.foes.every((f) => Math.hypot(f.x - won.hero.x, f.y - won.hero.y) >= 330));

  const lost = duel();
  lost.hero.hp = 2;
  for (let i = 0; i < 16 && lost.phase === 'chess'; i++) A.step(lost, { x: 0, y: 0 }, 1);
  assert.deepEqual([lost.phase, lost.hero.hp], ['wave', 1]);
  assert.ok(lost.foes.some((f) => f.id === 'peon'));
});

test('los monstruos nuevos hacen lo suyo', () => {
  const alone = (id, extra) => {
    const run = shopRun();
    A.next(run);
    Object.assign(run, { chessAt: [], foes: [], spawnIn: 99 });
    run.weapons[0].cd = 99;
    run.foes.push({ key: 999, id, x: run.hero.x + 90, y: run.hero.y, hp: 500, max: 500, r: 10, cd: 0, slow: 0, rush: 0, dx: 0, dy: 0, side: 1, bite: 0, burn: 0, ...extra });
    return run;
  };
  const go = (run, seconds) => { const all = []; for (let i = 0; i < seconds * 60; i++) all.push(...A.step(run, { x: 0, y: 0 }, 1 / 60)); return all; };
  const ghost = alone('fantasma');
  go(ghost, 0.1);
  assert.ok(ghost.foes[0].ghost && !A.closest(ghost.foes, ghost.hero, 500));
  const horse = alone('jinete');
  assert.ok(go(horse, 2.5).some((e) => e.t === 'slam'));
  assert.ok(horse.hero.hp < horse.hero.max); // quieto, te cae encima
  const healer = alone('respaldo');
  healer.foes.push({ ...healer.foes[0], key: 1000, id: 'gusano', hp: 100, cd: 9 });
  go(healer, 0.1);
  assert.equal(healer.foes[1].hp, 175);
  const zip = alone('zip', { hp: 1, burn: 1, tick: 0, heat: 5 });
  go(zip, 0.1);
  assert.equal(zip.foes.filter((f) => f.id === 'spam').length, 4);
});

test('las runas cambian solo a su arma, caben según el nivel y resuenan de a tres', () => {
  const run = shopRun({ weapons: cards([5, H], [6, D], [7, T]) });
  const give = (id, k) => { run.offers = [{ type: 'rune', id, price: 1 }]; return A.buy(run, 0, k); };
  const base = A.damage(run.weapons[0], A.stats(run));
  assert.ok(give('gigante').error); // falta elegir arma
  assert.deepEqual(give('gigante', 0), {});
  assert.ok(give('gigante', 0).error);
  assert.ok(Math.abs(A.damage(run.weapons[0], A.stats(run)) / base - 1.45) < 1e-9);
  give('prisa', 0);
  assert.deepEqual(run.weapons[0].runes, ['prisa']); // nivel 1: una sola, la nueva reemplaza
  give('prisa', 1);
  assert.ok(!A.stats(run).resonance.prisa);
  give('prisa', 2);
  assert.ok(A.stats(run).resonance.prisa);
  run.weapons = cards([5, H, 'cursor', 2], [6, D, 'cursor', 2]);
  give('eco', 0); give('filo', 1);
  A.fuse(run, 0);
  assert.deepEqual([...run.weapons[0].runes].sort(), ['eco', 'filo']); // nivel 3: caben dos y se conservan

  for (const id of Object.keys(A.RUNES)) { // con cada runa, un arma de cada tipo sigue pegando
    const r = shopRun({ weapons: ['cursor', 'ventilador', 'cable', 'wifi', 'torreta', 'mina', 'nube', 'escudo', 'torre', 'agujero'].map((w) => ({ ...cards([5, H, w])[0], runes: [id] })) });
    A.next(r);
    r.chessAt = [];
    let hits = 0;
    for (let i = 0; i < 60 * 8 && r.phase === 'wave'; i++) { r.hero.safe = 9; hits += A.step(r, { x: 0, y: 0 }, 1 / 60).filter((e) => e.t === 'hit').length; }
    assert.ok(hits > 0 && Number.isFinite(r.best), id);
  }
});

test('cada oleada da a elegir una mejora, una sola vez y sin pasar su máximo', () => {
  const run = shopRun({ gifts: ['vida', 'fuerza', 'multi'] });
  const before = A.stats(run);
  assert.equal(A.choose(run, 0).id, 'vida');
  assert.ok(A.choose(run, 1).error);
  assert.equal(A.stats(run).max, before.max + 6);
  for (const [id, u] of Object.entries(A.UPGRADES)) {
    const s = A.stats(shopRun({ ups: { [id]: u.max } }));
    for (const v of [s.mult, s.haste, s.speed, s.max, s.armor, s.crit, s.pickup, s.reach, s.power]) assert.ok(Number.isFinite(v) && v >= 0, id);
    assert.ok(s.off < 0.5);
  }
  assert.equal(A.jokerSlots(shopRun({ ups: { bolsillo: 1 } })), A.MAX_JOKERS + 1);

  const end = (wave, extra) => { // termina una oleada y mira qué ofrece
    const r = shopRun({ wave: wave - 1, map: null, ...extra });
    A.next(r);
    r.chessAt = [];
    r.foes = [];
    r.time = 0.01;
    r.spawnIn = 99;
    A.step(r, { x: 0, y: 0 }, 1 / 60);
    return r;
  };
  const ups = { vida: A.UPGRADES.vida.max };
  for (let i = 0; i < 20; i++) {
    const r = end(3, { ups, rng: i * 999 });
    assert.equal(new Set(r.gifts).size, 3);
    assert.ok(!r.gifts.includes('vida'));
  }
  const boss = end(4);
  assert.ok(boss.gifts.every((id) => A.UPGRADES[id].rarity !== 'comun'));
  assert.ok(boss.offers.some((o) => o.type === 'rune'));

  const last = shopRun({ ups: { aliento: 1 } });
  A.next(last);
  last.chessAt = [];
  last.hero.hp = 1;
  let revived = 0;
  for (let i = 0; i < 60 * 60 && !revived; i++) { last.weapons[0].cd = 99; revived += A.step(last, { x: 0, y: 0 }, 1 / 60).filter((e) => e.t === 'revive').length; }
  assert.deepEqual([revived, last.phase, last.ups.aliento], [1, 'wave', undefined]);
});

test('la grieta lleva a un mapa gigante, con salto y altares, y después se vuelve', () => {
  const run = shopRun({ wave: 2, map: null });
  run.weapons[0].tier = 3;
  A.next(run);
  const { map } = run;
  run.chessAt = [];
  for (let i = 0; i < 60 * 8 && !run.deep; i++) { run.hero.safe = 9; A.step(run, { x: 0, y: 0 }, 1 / 60); }
  assert.ok(run.deep && run.map.deep && !map.deep); // en la oleada 3 llega siempre
  assert.ok(!A.inBlock(run.map, run.hero.x, run.hero.y) && run.altars.length > 0 && run.chests.length > 0);
  run.hero.safe = 0;
  A.step(run, { x: 0, y: 0, jump: true }, 1 / 60);
  for (let i = 0; i < 12; i++) A.step(run, { x: 0, y: 0 }, 1 / 60);
  const { hp } = run.hero;
  run.darts.push({ x: run.hero.x, y: run.hero.y, vx: 0, vy: 0, life: 0.1, dmg: 9 });
  A.step(run, { x: 0, y: 0 }, 1 / 60);
  assert.equal(run.hero.hp, hp); // en el aire la bala pasa por debajo
  for (let i = 0; i < 60; i++) { run.hero.safe = 9; A.step(run, { x: 0, y: 0 }, 1 / 60); }
  assert.equal(run.hero.z, 0);
  // terreno disparejo, y saltar seguido corre más
  const hills = Array.from({ length: 1600 }, (_, i) => A.ground(run.map, (i % 40) * 50, Math.floor(i / 40) * 50));
  assert.ok(Math.max(...hills) - Math.min(...hills) > 120);
  let top = 0;
  for (let i = 0; i < 60 * 8; i++) {
    run.hero.safe = 9;
    const was = { ...run.hero };
    A.step(run, { x: Math.cos(i / 90), y: Math.sin(i / 90), jump: true }, 1 / 60);
    run.phase = 'wave';
    top = Math.max(top, run.hero.hop);
    assert.ok(run.hero.z >= 0 && Number.isFinite(run.hero.z));
    assert.ok(Math.abs(A.surface(run.map, run.hero.x, run.hero.y, true) + run.hero.z - A.surface(run.map, was.x, was.y, true) - was.z) < 45); // sin saltos bruscos de altura
  }
  assert.ok(top > 0.3);
  assert.ok(run.map.low.length > 20);
  Object.assign(run.hero, { x: run.altars[0].x, y: run.altars[0].y });
  for (let i = 0; i < 60 * 3; i++) { run.hero.safe = 9; A.step(run, { x: 0, y: 0 }, 1 / 60); }
  assert.equal(A.runesOf(run.weapons[0]).length, 1);
  run.time = 0.01;
  A.step(run, { x: 0, y: 0 }, 1 / 60);
  assert.equal(run.phase, 'shop');
  assert.equal(run.map, map);
  assert.ok(!run.deep && !A.inBlock(map, run.hero.x, run.hero.y));
});

test('en la grieta se pillan armas y vehículos', () => {
  const run = shopRun({ wave: 2, map: null });
  A.next(run);
  run.chessAt = [];
  for (let i = 0; i < 60 * 8 && !run.deep; i++) { run.hero.safe = 9; A.step(run, { x: 0, y: 0 }, 1 / 60); }
  const h = run.hero;
  const tick = (input = {}, n = 1) => { const all = []; for (let i = 0; i < n; i++) { h.safe = 9; run.time = 30; all.push(...A.step(run, { x: 0, y: 0, ...input }, 1 / 60)); } return all; };
  const take = (id) => { run.drops = [{ x: h.x, y: h.y, id }]; tick(); };
  assert.ok(run.drops.some((d) => d.id === 'bazuca') && run.drops.length > 5);
  const peak = (input) => { let top = 0; tick({ jump: true }); for (let i = 0; i < 900 && h.z > 0; i++) { tick(input); top = Math.max(top, h.z); } return top; };
  run.weapons.forEach((w) => { w.cd = 1e9; });
  const plain = peak({});
  take('resortes');
  const high = peak({});
  assert.ok(high > plain * 2);
  run.gear.time = {};
  take('cohete');
  assert.ok(peak({ jump: true }) > 200); // vuela y, al quedarse sin combustible, cae
  assert.ok(!run.gear.time.cohete && h.z === 0);
  take('bazuca');
  assert.equal(run.gear.gun.ammo, A.GEAR.bazuca.ammo);
  tick({}, 20);
  tick({ jump: true });
  assert.ok(tick({ shoot: true }).some((e) => e.t === 'boost')); // en el aire, la bazuca lanza hacia arriba
  assert.ok(h.vz > 300);
  while (h.z > 0) tick();
  run.foes = [{ key: 1e6, id: 'bug', x: h.x + 120, y: h.y, hp: 1, max: 1, r: 9, cd: 99, slow: 0, rush: 0, dx: 0, dy: 0, side: 1, bite: 9, burn: 0 }];
  const { kills } = run;
  tick({ shoot: true, aim: 0.2 }, 60);
  assert.ok(run.kills > kills);
  take('metralleta');
  tick({ shoot: true }, 60 * 13);
  assert.ok(!run.gear.gun || run.gear.gun.id !== 'metralleta'); // se acaba la munición
  // subirse a una torre no sirve de refugio: la horda trepa
  const b = run.map.blocks[0];
  Object.assign(h, { x: b.x + b.w / 2, y: b.y + b.h / 2, z: 5, vz: 0 });
  tick({}, 30);
  assert.ok(h.roof && h.z === 0 && A.surface(run.map, h.x, h.y, true) === b.top);
  run.foes = [{ key: 2e6, id: 'bug', x: b.x - 40, y: h.y, hp: 1e9, max: 1e9, r: 9, cd: 99, slow: 0, rush: 0, dx: 0, dy: 0, side: 1, bite: 9, burn: 0 }];
  const [climber] = run.foes;
  tick({}, 150);
  assert.ok(climber.x > b.x);
});

test('la telaraña de runas se desbloquea de a una, desde el centro', () => {
  const all = Object.values(Web.NODES);
  assert.equal(all.length, 32);
  for (const n of all) for (const id of n.links) assert.ok(Web.NODES[id].links.includes(n.id)); // los hilos van en los dos sentidos
  const s = pet.create(0);
  s.form = 'bit';
  assert.ok(pet.act(s, 'rune', { id: 'furia0' }, 1).error); // sin puntos
  s.memory.wave = 0;
  pet.act(s, 'arenaStart', {}, 1);
  assert.equal(pet.act(s, 'arenaEnd', { score: 100, wave: 9 }, 1).points, Web.reward(9));
  assert.equal(Web.reward(1), 0); // empezar y salir no da puntos
  s.runes.earned = 9;
  assert.ok(pet.act(s, 'rune', { id: 'furia1' }, 1).error); // todavía no toca nada
  assert.ok(pet.act(s, 'rune', { id: '__proto__' }, 1).error);
  assert.equal(pet.act(s, 'rune', { id: 'furia0' }, 1).error, undefined);
  assert.ok(pet.act(s, 'rune', { id: 'furia0' }, 1).error);
  assert.equal(pet.act(s, 'rune', { id: 'furia1' }, 1).error, undefined);
  assert.equal(pet.act(s, 'rune', { id: 'filo1' }, 1).error, undefined); // de lado, por el anillo
  assert.equal(pet.act(s, 'rune', { id: 'filo2' }, 1).error, undefined);
  assert.ok(pet.act(s, 'rune', { id: 'filo3' }, 1).error); // no alcanza
  const back = pet.migrate(JSON.parse(JSON.stringify(s)), 1);
  assert.deepEqual(back.runes, s.runes);
  assert.deepEqual(pet.migrate({ ...back, runes: { earned: 3, nodes: ['vida3', 'vida0', 'vida0', 'x', 'vida1', 'vida2'] } }, 1).runes.nodes, ['vida0', 'vida1']); // un guardado imposible se corrige
  const old = { ...back, memory: { ...back.memory, wave: 11 } };
  delete old.runes;
  assert.equal(pet.migrate(old, 1).runes.earned, Web.reward(11)); // quien ya jugaba parte con puntos
  pet.act(s, 'resetRunes', {}, 1);
  assert.deepEqual(s.runes, { earned: 9, nodes: [] });
});

test('las runas de la telaraña cambian la partida', () => {
  const plain = A.create({ seed: 1 });
  const full = A.create({ seed: 1, web: Object.keys(Web.NODES) });
  assert.equal(full.coins, 5);
  assert.ok(full.offers.every((o) => o.card.tier === 2) && plain.offers.every((o) => o.card.tier === 1));
  const [a, b] = [plain, full].map((r) => { A.buy(r, 0); return A.stats(r); });
  for (const k of ['power', 'haste', 'crit', 'critMult', 'speed', 'pickup', 'max', 'armor', 'regen', 'thorns', 'off', 'interest', 'think', 'gear', 'jump']) assert.ok(b[k] > a[k], k);
  assert.equal(A.jokerSlots(full), A.jokerSlots(plain) + 1);
  full.hero.hp = 5;
  assert.ok(A.stats(full).power > b.power); // furia total, con poca vida
  // la burbuja aguanta un golpe y después se recarga
  const run = Object.assign(full, { phase: 'shop', wave: 0 });
  A.next(run);
  run.hero.hp = run.hero.max;
  const hit = () => { run.hero.safe = 0; run.foes = []; run.darts = [{ x: run.hero.x, y: run.hero.y, vx: 0, vy: 0, life: 1, dmg: 5 }]; return A.step(run, { x: 0, y: 0 }, 1 / 60).map((e) => e.t); };
  assert.ok(hit().includes('ward'));
  assert.ok(hit().includes('ouch'));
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

test('en partidas completas nadie se pierde ni queda dentro de un bloque', () => {
  for (const seed of [11, 22, 33]) {
    const run = play(seed, {
      check: (r) => {
        if (r.phase !== 'wave') return;
        for (const o of [r.hero, ...r.foes]) assert.ok(Number.isFinite(o.x) && Number.isFinite(o.y));
        assert.ok((r.deep && r.hero.roof) || !A.inBlock(r.map, r.hero.x, r.hero.y)); // en la grieta se puede estar sobre un techo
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
