const test = require('node:test');
const assert = require('node:assert/strict');
const pet = require('../src/core/pet');
const C = require('../src/core/catalog');

const T0 = new Date(2026, 0, 10, 12).getTime();
const HOUR = 3600e3;
const rng = () => 0.5;

function hatched() {
  const s = pet.create(T0, rng);
  pet.act(s, 'setup', { name: 'Pixi' }, T0, rng);
  for (let i = 0; i < 5; i++) pet.act(s, 'pet', {}, T0, rng);
  return s;
}

test('el huevo nace con cinco caricias y no admite otras acciones', () => {
  const s = pet.create(T0, rng);
  assert.ok(pet.act(s, 'feed', { food: 'manzana' }, T0, rng).error);
  for (let i = 0; i < 5; i++) pet.act(s, 'pet', {}, T0, rng);
  assert.equal(s.form, 'bit');
});

test('la forma adulta depende del rasgo dominante', () => {
  for (const [trait, info] of Object.entries(C.TRAITS)) {
    const s = hatched();
    s.form = 'byte';
    s.xp = 259;
    s.traits[trait] = 50;
    pet.act(s, 'pet', {}, T0 + 60e3, rng);
    assert.equal(s.form, info.form);
  }
});

test('el tiempo gasta las necesidades', () => {
  const s = hatched();
  const before = s.stats.hambre;
  for (let i = 1; i <= 60; i++) pet.tick(s, T0 + i * 60e3, rng);
  assert.ok(Math.abs(before - s.stats.hambre - 9) < 0.01);
});

test('una ausencia larga nunca deja las necesidades en cero ni las sube', () => {
  const s = hatched();
  s.stats.higiene = 10;
  const events = pet.tick(s, T0 + 30 * 24 * HOUR, rng);
  assert.equal(s.stats.hambre, 20);
  assert.equal(s.stats.higiene, 10);
  assert.match(events[0].say, /30 días/);
});

test('un reloj atrasado no rompe nada', () => {
  const s = hatched();
  const before = { ...s.stats };
  pet.tick(s, T0 - HOUR, rng);
  assert.deepEqual(s.stats, before);
});

test('dormir recupera energía y se despierta solo', () => {
  const s = hatched();
  s.stats.energia = 40;
  pet.act(s, 'sleep', {}, T0, rng);
  assert.ok(pet.act(s, 'feed', { food: 'manzana' }, T0, rng).error);
  pet.tick(s, T0 + 2 * HOUR, rng);
  assert.equal(s.asleep, false);
  assert.ok(s.stats.energia > 90);
});

test('recuerda gustos y los anota una sola vez', () => {
  const s = hatched();
  s.chips = 100;
  s.stats.hambre = 10;
  pet.act(s, 'feed', { food: s.tastes.like }, T0, rng);
  pet.act(s, 'feed', { food: s.tastes.like }, T0, rng);
  assert.equal(s.memory.knowsLike, true);
  assert.equal(s.memory.foods[s.tastes.like], 2);
  assert.equal(s.memory.diary.filter((d) => /favorita/.test(d.text)).length, 1);
});

test('explorar trae un objeto, también con la app cerrada', () => {
  const s = hatched();
  pet.act(s, 'explore', {}, T0, rng);
  assert.ok(pet.act(s, 'pet', {}, T0, rng).error);
  pet.tick(s, T0 + 3 * HOUR, rng);
  assert.equal(s.explore, null);
  assert.equal(Object.keys(s.items).length, 1);
});

test('comprar cobra una vez, equipa y luego quita', () => {
  const s = hatched();
  s.chips = 30;
  pet.act(s, 'buy', { id: 'gorro-mono' }, T0, rng);
  assert.equal(s.chips, 10);
  assert.equal(s.room.gorro, 'gorro-mono');
  pet.act(s, 'buy', { id: 'gorro-mono' }, T0, rng);
  assert.equal(s.room.gorro, undefined);
  assert.equal(s.chips, 10);
  assert.ok(pet.act(s, 'buy', { id: 'gorro-corona' }, T0, rng).error);
});

test('los puntos inválidos no dan chips', () => {
  const s = hatched();
  const chips = s.chips;
  assert.equal(pet.act(s, 'game', { id: 'eco', score: NaN }, T0, rng).chips, 0);
  assert.equal(s.chips, chips);
  assert.ok(pet.act(s, 'game', { id: 'constructor', score: 5 }, T0, rng).error);
});

test('la racha cuenta días seguidos y se reinicia', () => {
  const s = hatched();
  pet.tick(s, T0 + 24 * HOUR, rng);
  assert.equal(s.memory.streak, 2);
  pet.tick(s, T0 + 96 * HOUR, rng);
  assert.equal(s.memory.streak, 1);
});

test('migrar completa campos y rechaza basura', () => {
  const s = pet.migrate({ form: 'byte', stats: { hambre: 5 } }, T0);
  assert.equal(s.stats.hambre, 5);
  assert.equal(typeof s.stats.energia, 'number');
  assert.throws(() => pet.migrate({ foo: 1 }, T0));
});

test('las mascotas propias se agregan, se validan y se borran', () => {
  const s = pet.create(T0, rng);
  const png = 'data:image/png;base64,AAAA';
  assert.ok(pet.act(s, 'addSkin', { name: 'x', png: 'https://ejemplo.com/a.png' }, T0, rng).error);
  assert.equal(pet.act(s, 'addSkin', { name: ' Gato ', png, eyes: [[1, 2, 3, 4], 'no'] }, T0, rng).error, undefined);
  assert.equal(s.customs[0].name, 'Gato');
  assert.deepEqual(s.customs[0].eyes, [[1, 2, 3, 4]]);
  assert.equal(s.skin, s.customs[0].id);
  pet.act(s, 'removeSkin', { id: s.skin }, T0, rng);
  assert.equal(s.skin, C.START);
});

test('la máquina cobra, asegura épico cada diez y devuelve monedas por repetidas', () => {
  const s = pet.create(T0, rng);
  s.chips = 20;
  assert.ok(pet.act(s, 'pull', {}, T0, rng).error);
  s.chips = 1000;
  const always = () => 0; // sin garantía saldría siempre común
  const got = Array.from({ length: 10 }, () => pet.act(s, 'pull', {}, T0, always));
  assert.deepEqual(got.map((r) => r.rarity), [...Array(9).fill('comun'), 'epico']);
  assert.equal(got[0].isNew, true);
  assert.equal(got[1].refund, 8);
  assert.equal(s.chips, 1000 - 300 + 8 * 8);
  assert.equal(s.pity, 0);
});

test('las probabilidades reales se acercan a las anunciadas', () => {
  const s = pet.create(T0);
  const seen = {};
  for (let i = 0; i < 40000; i++) { s.chips = 99; s.pity = 0; const r = pet.act(s, 'pull', {}, T0); seen[r.rarity] = (seen[r.rarity] || 0) + 1; }
  for (const [id, r] of Object.entries(C.RARITIES)) if (r.weight) assert.ok(Math.abs(seen[id] / 400 - r.weight) < 1.2, id);
});

test('tres bolas del mismo color seguidas aseguran raro o mejor', () => {
  const s = pet.create(T0, rng);
  s.chips = 1000;
  const always = () => 0;
  const go = (color) => pet.act(s, 'pull', { color }, T0, always);
  assert.deepEqual([2, 2, 1, 1, 1].map((c) => go(c).rarity), ['comun', 'comun', 'comun', 'comun', 'raro']);
  assert.equal(go(1).rarity, 'comun'); // la cuenta parte de cero
  assert.equal(go(99).combo, false);
  assert.equal(s.combo.n, 0);
});

test('una bola puede traer otra mascota o monedas', () => {
  const s = pet.create(T0, rng);
  pet.tick(s, T0 + 1, rng); // reparte las misiones del día
  const seq = (...v) => () => v.shift() ?? 0;
  s.chips = 30;
  assert.ok(pet.act(s, 'pull', {}, T0, seq(0, 0, 0.95)).extra.id);
  s.chips = 30;
  const r = pet.act(s, 'pull', {}, T0, seq(0, 0.99, 0.8, 0.5));
  assert.equal(r.extra, undefined);
  assert.equal(r.rain, 25);
  assert.equal(s.chips, 25 + r.refund);
});

test('el hotel aloja, paga hasta el tope y se cobra una vez', () => {
  const s = pet.create(T0, rng);
  Object.assign(s.pets, { gato: 1, glitch: 1 });
  assert.ok(pet.act(s, 'skin', { id: 'dragon' }, T0, rng).error);
  pet.act(s, 'skin', { id: 'gato' }, T0, rng);
  assert.deepEqual(C.guests(s), ['glitch', C.START]);
  pet.tick(s, T0 + 100 * HOUR, rng);
  const before = s.chips;
  assert.equal(pet.act(s, 'collect', {}, T0, rng).coins, 23 * 8);
  assert.equal(s.chips, before + 184);
  assert.ok(pet.act(s, 'collect', {}, T0, rng).error);
});

test('abrir habitaciones cobra en orden', () => {
  const s = pet.create(T0, rng);
  s.chips = 60;
  assert.equal(pet.act(s, 'openRoom', {}, T0, rng).error, undefined);
  assert.equal(s.hotel.rooms, 3);
  assert.ok(pet.act(s, 'openRoom', {}, T0, rng).error);
});

test('el tamaño solo acepta los del catálogo y las partidas viejas reciben uno', () => {
  const s = pet.migrate({ form: 'bit', settings: { quiet: true } }, T0);
  assert.equal(s.settings.size, 2);
  pet.act(s, 'settings', { size: '4' }, T0, rng);
  assert.equal(s.settings.size, 4);
  pet.act(s, 'settings', { size: 99 }, T0, rng);
  assert.equal(s.settings.size, 4);
});

test('cada día trae tres misiones distintas y se pagan una vez', () => {
  const s = pet.create(T0, rng);
  pet.tick(s, T0 + 1000, rng);
  const ids = s.daily.list.map((m) => m.id);
  assert.equal(new Set(ids).size, 3);
  s.daily.list = [{ id: 'garra', from: s.pulls, paid: false }, { id: 'hotel', from: 0, paid: true }, { id: 'bano', from: 0, paid: true }];
  s.chips = 60;
  assert.ok(pet.act(s, 'claim', { kind: 'mission', id: 'garra' }, T0, rng).error);
  pet.act(s, 'pull', {}, T0, () => 0);
  const last = pet.act(s, 'pull', {}, T0, () => 0);
  assert.ok(last.events.some((e) => /Misión lista/.test(e.say)));
  const before = s.chips;
  assert.equal(pet.act(s, 'claim', { kind: 'mission', id: 'garra' }, T0, rng).pay, 25);
  assert.ok(pet.act(s, 'claim', { kind: 'mission', id: 'garra' }, T0, rng).error);
  assert.equal(pet.act(s, 'claim', { kind: 'bonus' }, T0, rng).pay, C.ALL_DONE);
  assert.ok(pet.act(s, 'claim', { kind: 'bonus' }, T0, rng).error);
  assert.equal(s.chips, before + 25 + C.ALL_DONE);
  pet.tick(s, T0 + 24 * HOUR, rng);
  assert.ok(s.daily.list.every((m) => !m.paid && !['garra', 'hotel', 'bano'].includes(m.id)));
});

test('una misión cumplida y sin cobrar se paga sola al otro día', () => {
  const s = hatched();
  s.daily.list = [{ id: 'mimos', from: 0, paid: false }];
  s.memory.pets = 8;
  const before = s.chips;
  pet.tick(s, T0 + 24 * HOUR, rng);
  assert.equal(s.chips, before + 12);
  assert.equal(s.memory.missions, 1);
});

test('los logros avanzan por metas y guardan la mejor racha', () => {
  const s = hatched();
  s.memory.wave = 11;
  assert.equal(pet.act(s, 'claim', { kind: 'medal', id: 'oleada' }, T0, rng).pay, 30);
  assert.equal(pet.act(s, 'claim', { kind: 'medal', id: 'oleada' }, T0, rng).pay, 80);
  assert.ok(pet.act(s, 'claim', { kind: 'medal', id: 'oleada' }, T0, rng).error);
  assert.ok(pet.act(s, 'claim', { kind: 'medal', id: 'toString' }, T0, rng).error);
  s.memory.streak = 7;
  pet.tick(s, T0 + 24 * HOUR, rng);
  pet.tick(s, T0 + 96 * HOUR, rng);
  assert.equal(s.memory.streak, 1);
  assert.equal(s.memory.bestStreak, 8);
});

test('las partidas anteriores reciben misiones y logros', () => {
  const old = hatched();
  delete old.daily; delete old.medals; delete old.memory.wave; delete old.memory.bestStreak; delete old.memory.missions; delete old.memory.collects;
  old.memory.streak = 5;
  old.skin = 'no-existe';
  const s = pet.migrate(JSON.parse(JSON.stringify(old)), T0);
  assert.equal(s.skin, C.START);
  assert.equal(s.memory.bestStreak, 5);
  assert.equal(pet.goals(s).medals.length, Object.keys(C.MEDALS).length);
});
