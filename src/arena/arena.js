// Ventana de las oleadas: teclado, cámara, dibujo y sonido. Las reglas viven en core/arena.js.
const A = Arena;
const { el, num, coins, screen: page } = Cards;
const $ = (id) => document.getElementById(id);
const world = $('world');
const ctx = world.getContext('2d');
const SAVE = 'oleadas';
const STEP = 1 / 60;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let pet; // estado de la mascota, para dibujarla
let run = null;
let paused = false;
let look = [0, -1]; // hacia dónde mira la mascota en 3D
const in3d = () => !!run?.deep && Deep.ok;
let duel = null; // tablero a la vista
let hold = 0; // segundos que se queda el tablero mostrando el resultado
let pending = []; // lo que pasa en la pelea cuando el tablero se va
let ui = { sel: null, aim: null, msg: '' };
let view = { scale: 3, w: 400, h: 250, x: 0, y: 0 };
let fx = [];
let stains = []; // manchas que dejan al morir
let flashing = new Map();
let shake = 0;
let ground = null;
let muted = localStorage.getItem('oleadas-mudo') === '1';
const keys = new Set();
let mouse = null;
let recoil = 0; // culatazo del arma que pillaste

// ---------- Sonido ----------
let audio;
const heard = {};
function beep(from, to, ms, volume = 0.05, type = 'square') {
  if (muted) return;
  const now = performance.now();
  if (now - (heard[from] || 0) < 45) return; // muchos golpes a la vez suenan como uno
  heard[from] = now;
  audio ||= new AudioContext();
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const vol = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + ms / 1000);
  vol.gain.setValueAtTime(volume, t);
  vol.gain.exponentialRampToValueAtTime(0.0005, t + ms / 1000);
  osc.connect(vol).connect(audio.destination);
  osc.start();
  osc.stop(t + ms / 1000);
}

// ---------- Pantallas ----------
function show(node) {
  $('panel').hidden = !node;
  $('panel').replaceChildren(...(node ? [node] : []));
  $('panel').classList.toggle('over', !!duel && node === duel.node);
  $('hud').hidden = !run || run.phase !== 'wave';
  Deep.canvas.hidden = !in3d();
}

function save() {
  if (run && run.phase === 'shop') localStorage.setItem(SAVE, JSON.stringify(run));
}

function saved() {
  try {
    const old = JSON.parse(localStorage.getItem(SAVE));
    return old && old.v === 1 && old.phase === 'shop' ? old : null;
  } catch { return null; }
}

function rules() {
  return el('div', { className: 'cols' },
    el('ul', {},
      el('li', { textContent: 'Muévete con WASD o las flechas, o mantén apretado el clic. Tus armas disparan solas.' }),
      el('li', { textContent: 'Tus armas son cartas. Si forman una jugada de póker, todo tu daño se multiplica.' }),
      el('li', { textContent: 'Cada arma tiene dos familias. Con 2 de la misma ganas un bono, y con 4 uno mayor. Algunas parejas esconden un dúo.' }),
      el('li', { textContent: 'Busca los cofres del mapa: dan monedas y vida.' }),
      el('li', { textContent: 'Si se abre una grieta, pasas a 3D: gira con el mouse, Q o E, y mantén espacio para saltar cada vez más rápido.' }),
      el('li', { textContent: 'En 3D, pilla lo que brilla: bazuca y metralleta se disparan con clic o F. Quédate en un altar morado y te graba un sello gratis.' }),
      el('li', { textContent: 'Graba sellos en tus armas: con 3 armas del mismo sello, su efecto se duplica. Y tras cada oleada eliges una mejora gratis.' }),
      el('li', { textContent: 'De repente aparece un duelo de ajedrez: tienes entre 10 y 15 segundos para dar jaque mate en una jugada.' }),
      el('li', { textContent: 'No hay oleada final: cada una es más difícil, con un jefe cada 4. Esc pausa, M silencia.' })),
    Cards.hands());
}

function villainRow() {
  return el('div', { className: 'villains', 'aria-hidden': 'true' }, ...['peon', 'bug', 'fantasma', 'rey', 'pantallazo', 'zip', 'jinete', 'virus'].map((id) => {
    const v = Villains.get(id);
    const cv = el('canvas', { width: v.w, height: v.h, className: 'px' });
    cv.getContext('2d').drawImage(v.img, 0, 0);
    cv.style.width = `${v.w * 2}px`;
    return cv;
  }));
}

function intro(error) {
  run = null;
  const old = saved();
  const view = page('Oleadas', [villainRow(), error ? el('p', { textContent: error }) : null, rules()].filter(Boolean),
    old && el('button', { className: 'go', textContent: `Seguir en la oleada ${old.wave + 1}`, onclick: () => { run = old; openShop(); } }),
    el('button', { className: old ? '' : 'go', textContent: 'Partida nueva', onclick: begin }),
    treeButton(() => intro()),
    el('button', { textContent: 'Salir', onclick: () => byte.close() }));
  view.querySelector('.cols').before(view.querySelector('.buttons')); // a la vista, antes de las instrucciones
  show(view);
}

// ---------- Telaraña de runas ----------
function openTree(back) {
  const send = async (action, payload) => { const r = await byte.act(action, payload); if (!r.error) { pet.runes = { nodes: r.nodes, earned: r.earned }; beep(action === 'rune' ? 360 : 700, action === 'rune' ? 1500 : 240, 380, 0.06); } return r; };
  show(Tree.create(pet.runes, { unlock: (id) => send('rune', { id }), reset: () => send('resetRunes'), back }));
}
const free = () => pet.runes.earned - Web.spent(pet.runes.nodes);
const treeButton = (back) => { const n = free(); return el('button', { className: n ? 'web-button ready' : 'web-button', onclick: () => openTree(back) }, Sprites.icon('arana', 1), `Telaraña de runas${n ? ` (${n})` : ''}`); };

async function begin() {
  const old = saved();
  if (old) { // cobra la partida que quedó a medias antes de empezar otra
    localStorage.removeItem(SAVE);
    await byte.act('arenaEnd', { score: A.score(old), wave: old.wave });
  }
  const { error } = await byte.act('arenaStart');
  if (error) return intro(error);
  run = A.create({ seed: (Math.random() * 2 ** 31) | 0, web: pet.runes.nodes });
  show(Cards.pick(run, { buy: (i) => { A.buy(run, i); startWave(); } }));
}

function startWave() {
  ground = null;
  fx = [];
  stains = [];
  trails.clear();
  flashing.clear();
  keys.clear();
  mouse = null;
  paused = false;
  duel = null;
  hold = 0;
  pending = [];
  show(null);
  drawMiniJokers();
  const lap = A.lapOf(run.wave);
  if (run.riftAt) setTimeout(() => Deep.warm(Object.keys(A.FOES).filter((id) => A.FOES[id].from <= run?.wave)), 1200);
  if (run.wave % 4 === 1) banner(run.map.name, lap > 1 ? `Vuelta ${lap}: todo es más fuerte` : '');
  if (run.wave === 5) banner('Corruptos', 'Algunos enemigos brillan: aguantan más y sueltan más monedas');
  if (A.isBossWave(run.wave)) {
    const boss = A.FOES[run.foes.find((f) => A.FOES[f.id].boss).id];
    banner(boss.name, boss.title);
    beep(90, 45, 900, 0.09, 'sawtooth');
  }
}

const banner = (text, title = '') => fx.push({ t: 'banner', text, title, age: 0, life: title ? 3 : 2 });

function openShop() {
  ui = { sel: null, aim: null, msg: '' };
  save();
  drawShop();
}

function drawShop() {
  if (run.gifts) fx = fx.filter((e) => e.t !== 'banner'); // el cartel de la pelea no se cuela detrás
  if (run.gifts) return show(Cards.upgrade(run, { choose(i) { A.choose(run, i); save(); beep(520, 1560, 220, 0.06); drawShop(); } }));
  show(Cards.shop(run, ui, shopActions));
}

function apply(result, sound) {
  ui.msg = result.error || '';
  if (result.error) beep(180, 120, 120);
  else { beep(...sound); save(); }
  drawShop();
}
const BUY = [520, 880, 110];
const shopActions = {
  buy(i) {
    const o = run.offers[i];
    ui.sel = null;
    if (A.needsTarget(o) && run.coins >= o.price) {
      ui.aim = ui.aim === i ? null : i;
      ui.msg = '';
      return drawShop();
    }
    ui.aim = null;
    apply(A.buy(run, i), BUY);
  },
  target(k) {
    const result = A.buy(run, ui.aim, k);
    if (!result.error) ui.aim = null;
    apply(result, BUY);
  },
  cancel() { ui.aim = null; ui.msg = ''; drawShop(); },
  select(kind, i) {
    const same = ui.sel && ui.sel.kind === kind && ui.sel.i === i;
    ui = { sel: same ? null : { kind, i }, aim: null, msg: '' };
    drawShop();
  },
  sell(kind, i) { const r = A.sell(run, kind, i); if (!r.error) ui.sel = null; apply(r, [700, 1100, 90]); },
  fuse(i) { const r = A.fuse(run, i); if (!r.error) ui.sel = null; apply(r, [300, 1200, 260]); },
  move(i, dir) { const r = A.moveJoker(run, i, dir); if (!r.error) ui.sel.i += dir; apply(r, [440, 500, 50]); },
  reroll() { ui.sel = null; ui.aim = null; apply(A.reroll(run), [400, 640, 90]); },
  next() { A.next(run); startWave(); },
};

// La pelea salta a 3D: la cámara parte desde arriba, como siempre, y baja hasta quedar detrás de la mascota.
function enterRift() {
  fx = [];
  stains = [];
  trails.clear();
  flashing.clear();
  mouse = null;
  ground = null;
  look = [0, -1];
  Deep.enter();
  Deep.canvas.hidden = !in3d();
  document.body.classList.remove('rift');
  void document.body.offsetWidth;
  if (!calm) document.body.classList.add('rift');
  shake = 0.7;
  banner('¡La tercera dimensión!', Deep.ok ? 'Pilla las armas y la patineta. Espacio: saltar. Clic o F: disparar. Mouse, Q y E: girar' : run.map.name);
  beep(60, 900, 900, 0.1, 'sawtooth');
}

function openDuel() {
  keys.clear();
  mouse = null;
  duel = Duel.create(run.chess, {
    move(from, to) {
      const r = A.chessMove(run, from, to);
      if (r.wrong) beep(160, 90, 220, 0.08, 'sawtooth');
      if (r.mate) { pending = r.events; hold = 1.1; beep(520, 1560, 420, 0.08); }
      return r;
    },
  });
  show(duel.node);
  duel.focus();
  beep(220, 880, 260, 0.08);
}
function closeDuel() {
  hold = 0;
  duel = null;
  show(null);
  react(pending);
  pending = [];
}

function setPaused(value) {
  if (!run || !['wave', 'chess'].includes(run.phase) || paused === value) return;
  paused = value;
  keys.clear();
  mouse = null;
  show(paused ? page('Pausa', [Cards.upgrades(run), rules()].filter(Boolean),
    el('button', { className: 'go', textContent: 'Seguir', onclick: () => setPaused(false) }),
    el('button', { textContent: muted ? 'Activar sonido' : 'Silenciar', onclick: (e) => { toggleMute(); e.target.textContent = muted ? 'Activar sonido' : 'Silenciar'; } }),
    el('button', { textContent: 'Terminar partida', onclick: () => { paused = false; duel = null; hold = 0; run.phase = 'lost'; finish(true); } })) : duel?.node);
  if (!paused) duel?.focus();
}

function toggleMute() {
  muted = !muted;
  localStorage.setItem('oleadas-mudo', muted ? '1' : '0');
}

async function finish(quit = false) {
  const done = run;
  const seen = pet.runes.earned;
  localStorage.removeItem(SAVE);
  const s = A.stats(done);
  const prize = await byte.act('arenaEnd', { score: A.score(done), wave: done.wave });
  const best = Math.max(done.wave, Number(localStorage.getItem('oleadas-mejor')) || 0);
  localStorage.setItem('oleadas-mejor', best);
  const title = quit ? 'Partida terminada' : `Caíste en la oleada ${done.wave}`;
  if (!prize.error && pet.runes.earned === seen) pet.runes.earned += prize.points; // por si el estado nuevo aún no llega
  const result = () => show(page(title, [
    el('p', { textContent: `Venciste a ${done.kills} enemigos. Tu mejor golpe hizo ${done.best} de daño, con ${A.HANDS[s.hand].name.toLowerCase()} y ×${num(s.mult)} multi. Tu oleada más alta: ${best}.` }),
    el('p', { textContent: prize.error || `Ganaste ${prize.chips} monedas para la máquina de mascotas.${prize.record ? ' ¡Nuevo récord!' : ''}` }),
    prize.points ? el('p', { textContent: `Y ${prize.points} ${prize.points === 1 ? 'punto' : 'puntos'} para tu telaraña de runas.` }) : null].filter(Boolean),
  el('button', { className: 'go', textContent: 'Otra partida', onclick: begin }),
  treeButton(() => result()),
  el('button', { textContent: 'Ir a la máquina', onclick: () => byte.open('machine') }),
  el('button', { textContent: 'Salir', onclick: () => byte.close() })));
  result();
}

// ---------- Marcadores ----------
function drawMiniJokers() {
  $('mini-jokers').replaceChildren(...run.jokers.map((j) => el('span', {}, Sprites.icon(j.id, 2))));
}
let lastMult = 0;
const put = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
function drawHud() {
  const h = run.hero;
  const s = A.stats(run);
  $('life-bar').style.transform = `scaleX(${h.hp / h.max})`;
  put('life-text', `${Math.ceil(h.hp)} / ${h.max}`);
  const foe = run.foes.find((f) => A.FOES[f.id].boss);
  put('time', A.isBossWave(run.wave) ? 'Jefe' : String(Math.ceil(run.time)));
  $('clock').classList.toggle('late', !foe && run.time < 6);
  put('wave', `Oleada ${run.wave}`);
  if ($('purse').dataset.n !== String(run.coins)) { $('purse').dataset.n = run.coins; $('purse').replaceChildren(coins(run.coins)); }
  $('boss').hidden = !foe;
  if (foe) { put('boss-name', A.FOES[foe.id].name); $('boss-bar').style.transform = `scaleX(${Math.max(0, foe.hp / foe.max)})`; }
  const { gun, time } = run.gear || { time: {} };
  const held = [...(gun ? [[gun.id, gun.ammo, Math.min(1, gun.ammo / A.GEAR[gun.id].ammo)]] : []), ...Object.entries(time).map(([id, t]) => [id, `${Math.ceil(t)} s`, Math.min(1, t / A.GEAR[id].time)])];
  const ids = held.map((x) => x[0]).join();
  if ($('gear').dataset.ids !== ids) {
    $('gear').dataset.ids = ids;
    $('gear').replaceChildren(...held.map(([id]) => { const box = document.createElement('div'); box.append(Sprites.icon(id, 2), document.createElement('b'), document.createElement('i')); return box; }));
  }
  held.forEach(([, text, k], i) => { const box = $('gear').children[i]; if (box.children[1].textContent !== String(text)) box.children[1].textContent = text; box.children[2].style.transform = `scaleX(${k})`; });
  put('hand-name', A.HANDS[s.hand].name);
  put('mult', `×${num(s.mult)}`);
  if (s.mult > lastMult + 0.001) { $('score').classList.remove('bump'); void $('score').offsetWidth; $('score').classList.add('bump'); }
  lastMult = s.mult;

  const c = $('map').getContext('2d');
  const m = run.map;
  const k = Math.min(126 / m.w, 92 / m.h);
  const [ox, oy] = [(126 - m.w * k) / 2, (92 - m.h * k) / 2];
  const dot = (color, o, r) => { c.fillStyle = color; c.fillRect(Math.round(ox + o.x * k - r / 2), Math.round(oy + o.y * k - r / 2), r, r); };
  c.fillStyle = '#1f2433';
  c.fillRect(0, 0, 126, 92);
  c.fillStyle = Sprites.LOOK[m.id].ground;
  c.fillRect(ox, oy, m.w * k, m.h * k);
  c.fillStyle = Sprites.LOOK[m.id].edge;
  for (const b of [...m.blocks, ...(m.low || [])]) c.fillRect(ox + b.x * k, oy + b.y * k, b.w * k, b.h * k);
  for (const f of run.foes) dot('#e5484d', f, A.FOES[f.id].boss ? 6 : 2);
  for (const o of run.chests) dot('#ffd04a', o, 5);
  for (const o of run.altars || []) dot('#c9a0ff', o, 5);
  for (const o of run.drops || []) dot('#7dffb0', o, 4);
  if (in3d()) for (let i = 1; i < 5; i++) dot('#ffffff', { x: h.x + (Math.cos(Deep.cam.yaw) * i * 2.4) / k, y: h.y + (Math.sin(Deep.cam.yaw) * i * 2.4) / k }, 1.5);
  dot('#ffffff', h, 5);
}

// ---------- Efectos ----------
function react(events) {
  for (const e of events) {
    if (e.t === 'chess') openDuel();
    else if (e.t === 'rift') enterRift();
    else if (e.t === 'jump') beep(260 + e.hop * 260, 620 + e.hop * 700, 130, 0.04);
    else if (e.t === 'land') fx.push({ t: 'area', x: e.x, y: e.y, r: 20, age: 0, life: 0.25 });
    else if (e.t === 'gear') { banner(A.GEAR[e.id].name, A.GEAR[e.id].text); fx.push({ t: 'mate', x: e.x, y: e.y, r: 60, age: 0, life: 0.5 }); beep(440, 1320, 260, 0.06); }
    else if (e.t === 'ward') { fx.push({ t: 'area', x: e.x, y: e.y, r: 46, age: 0, life: 0.4 }); beep(900, 500, 200, 0.05); }
    else if (e.t === 'spent') beep(420, 160, 220, 0.04);
    else if (e.t === 'gun') { recoil = 1; if (e.id === 'bazuca') { shake = Math.max(shake, 0.15); beep(180, 60, 220, 0.07, 'sawtooth'); } else beep(520, 180, 40, 0.025, 'sawtooth'); }
    else if (e.t === 'boost') { recoil = 1; shake = Math.max(shake, 0.25); beep(120, 900, 420, 0.07, 'sawtooth'); }
    else if (e.t === 'altar') { banner(A.RUNES[e.id].name, `Grabado en ${A.WEAPONS[e.weapon].name}: ${A.RUNES[e.id].text.toLowerCase()}`); fx.push({ t: 'mate', x: e.x, y: e.y, r: 120, age: 0, life: 0.8 }); beep(400, 1600, 520, 0.07); }
    else if (e.t === 'revive') { banner('¡Segundo aliento!', 'Vuelves con media vida'); fx.push({ t: 'mend', x: e.x, y: e.y, r: 90, age: 0, life: 0.8 }); beep(300, 1200, 500, 0.08); }
    else if (e.t === 'unmated') { duel?.finish(e, false); hold = 2; } else if (e.t === 'mate') { fx.push({ ...e, age: 0, life: 0.9 }); shake = 0.5; beep(110, 45, 700, 0.09, 'sawtooth'); banner('¡Jaque mate!', `+${num(A.MATE_MULT)} multi para siempre`); } else if (e.t === 'slam') { fx.push({ ...e, age: 0, life: 0.35 }); beep(120, 50, 160, 0.05, 'sawtooth'); } else if (e.t === 'mend') fx.push({ ...e, age: 0, life: 0.7 });
    else if (e.t === 'stomp') { fx.push({ ...e, age: 0, life: 0.45 }); beep(260, 70, 150, 0.05); } else if (e.t === 'hit') {
      flashing.set(e.key, 0.08);
      if (fx.length < 110 && e.look) fx.push({ t: 'spark', x: e.x, y: e.y + 8, look: e.look, seed: Math.random() * 6, age: 0, life: 0.22 });
      if (fx.length < 90) fx.push({ t: 'n', x: e.x + (Math.random() - 0.5) * 12, y: e.y, text: String(e.n), crit: e.crit, age: 0, life: 0.6 });
      beep(e.crit ? 330 : 240, 120, 50, 0.018);
    } else if (e.t === 'die') {
      const { goo } = Villains.get(e.id);
      stains.push({ x: e.x, y: e.y + 5, goo, seed: Math.random() * 99, age: 0, r: A.FOES[e.id].boss ? 26 : 8 });
      if (stains.length > 70) stains.shift();
      for (let i = 0; i < (A.FOES[e.id].boss ? 40 : 7); i++) fx.push({ t: 'bit', goo, x: e.x, y: e.y, vx: (Math.random() - 0.5) * 130, vy: (Math.random() - 0.5) * 130, age: 0, life: 0.35 });
      if (A.FOES[e.id].boss) shake = 0.6;
    } else if (e.t === 'ouch') {
      shake = 0.22;
      fx.push({ t: 'n', x: e.x, y: e.y - 20, text: `-${e.n}`, hurt: true, age: 0, life: 0.8 });
      beep(200, 60, 180, 0.09, 'sawtooth');
    } else if (e.t === 'coin') beep(900, 1350, 60, 0.03);
    else if (e.t === 'chest') { beep(500, 1500, 260, 0.05); drawMiniJokers(); } else if (e.t === 'blast') { fx.push({ ...e, age: 0, life: 0.42 }); beep(140, 45, 200, 0.05, 'sawtooth'); } else if (e.t === 'area') fx.push({ ...e, age: 0, life: 0.32 });
    else if (e.t === 'shot') { kick[e.i] = 1; fx.push({ t: 'flash', x: e.x + Math.cos(e.a) * 9, y: e.y + Math.sin(e.a) * 9, a: e.a, look: e.id, age: 0, life: 0.1 }); }
    else if (e.t === 'strike') { fx.push({ ...e, age: 0, life: 0.24 }); beep(1200, 90, 160, 0.04, 'sawtooth'); }
    else if (e.t === 'whip' || e.t === 'chain') fx.push({ ...e, age: 0, life: 0.18 });
    else if (e.t === 'shop') { beep(520, 1040, 300, 0.06); openShop(); } else if (e.t === 'lost') { beep(300, 50, 700, 0.08, 'sawtooth'); finish(); }
  }
}

// ---------- Dibujo ----------
function resize() {
  const dpr = devicePixelRatio || 1;
  world.width = Math.round(innerWidth * dpr);
  world.height = Math.round(innerHeight * dpr);
  view.scale = Math.max(2, Math.round(Math.min(world.width / 430, world.height / 270)));
  view.w = world.width / view.scale;
  view.h = world.height / view.scale;
}

function centered(img, x, y, flip = false, k = 1) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(flip ? -k : k, k);
  ctx.drawImage(img, -Math.round(img.width / 2), -Math.round(img.height / 2));
  ctx.restore();
}

const glows = []; // resplandor de los ojos: se pinta encima de la oscuridad
const trails = new Map(); // por dónde pasó cada Devorador, para dibujarle el cuerpo
function drawFoe(f, now) {
  const base = A.FOES[f.id];
  const v = Villains.get(f.id, Math.floor(now / (base.boss ? 380 : 190)) + f.key);
  const k = f.child ? 0.7 : f.elite ? 1.3 : 1;
  const hop = f.rush > 0.75 ? Math.sin(now / 25) * 2 : 0; // tiembla antes de embestir
  if (f.air > 0) { // marca de dónde va a caer
    ctx.strokeStyle = '#ff3b52'; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(now / 60);
    ctx.beginPath(); ctx.ellipse(f.tx, f.ty + 4, 30, 16, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,40,70,.25)'; ctx.beginPath(); ctx.ellipse(f.tx, f.ty + 4, 30 * (1 - f.air / A.LEAP), 16 * (1 - f.air / A.LEAP), 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  }
  const lift = f.air > 0 ? Math.sin(Math.PI * (1 - f.air / A.LEAP)) * 46 : 0;
  const y = f.y - 3 - lift + Math.round(Math.sin(now / 170 + f.key) * (base.boss ? 2 : 1));
  if (f.id === 'gusano') {
    const t = trails.get(f.key) || [];
    if (!t.length || Math.hypot(t[0].x - f.x, t[0].y - f.y) > 5) { t.unshift({ x: f.x, y: f.y }); t.length = Math.min(t.length, 9); trails.set(f.key, t); }
    const ring = Villains.get('anillo');
    for (const i of [8, 6, 4, 2]) if (t[i]) centered(ring.img, t[i].x, t[i].y + Math.sin(now / 160 + i) * 1.5, false, 1 - i * 0.05);
  }
  if (f.elite) { // corrupto: aro encendido a sus pies
    ctx.strokeStyle = A.ELITES[f.elite].color; ctx.lineWidth = 2; ctx.globalAlpha = 0.65 + 0.3 * Math.sin(now / 130);
    ctx.beginPath(); ctx.ellipse(f.x, f.y + (v.h * k) / 2 - 2, f.r * 1.4, f.r * 0.6, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
  }
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.fillRect(Math.round(f.x - f.r), Math.round(f.y + (v.h * k) / 2 - 3), f.r * 2, 3);
  if (f.ghost) ctx.globalAlpha = 0.28;
  const mirror = f.id === 'jinete' && run.hero.x > f.x; // el Caballo negro mira hacia ti
  centered(v.img, f.x + hop, y, mirror, k);
  ctx.globalAlpha = 1;
  if (flashing.has(f.key)) { // un jefe recibe golpes sin parar: destello suave para que se vea igual
    ctx.globalAlpha = base.boss ? 0.22 : 0.85;
    centered(v.flash, f.x + hop, y, mirror, k);
    ctx.globalAlpha = 1;
  } else {
    const pulse = 1 + Math.sin(now / 240 + f.key) * 0.15;
    if (!f.ghost && !mirror) for (const [sx, sy, s] of v.spots) { const r = s * 1.5 * k * pulse; glows.push([f.x + hop + (sx - v.w / 2) * k - r, y + (sy - v.h / 2) * k - r, r * 2]); }
  }
  if (f.burn > 0) { // llamitas
    for (let i = 0; i < 4; i++) { const t = (now / 420 + i * 0.27 + f.key * 0.13) % 1; const q = Math.max(1, Math.round(5 * (1 - t))); ctx.fillStyle = t < 0.35 ? '#ffe27a' : t < 0.7 ? '#ff8a2e' : '#a8321f'; ctx.fillRect(Math.round(f.x + (i - 1.5) * f.r * 0.5 - q / 2), Math.round(y + f.r * 0.3 - t * f.r * 1.8), q, q); }
  }
  if (f.slow > 0) { ctx.globalAlpha = 0.35; ctx.fillStyle = '#8fe3f0'; ctx.beginPath(); ctx.arc(f.x, y, f.r * 1.4, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
}

// Sombra alrededor de la mascota: lo que está lejos se intuye por los ojos.
let gloom = null;
function drawGloom() {
  if (!gloom || gloom.width !== Math.ceil(view.w) || gloom.height !== Math.ceil(view.h)) {
    gloom = Object.assign(document.createElement('canvas'), { width: Math.ceil(view.w), height: Math.ceil(view.h) });
    const c = gloom.getContext('2d', { willReadFrequently: true });
    const [w, h] = [gloom.width, gloom.height];
    const g = c.createRadialGradient(w / 2, h / 2, h * 0.28, w / 2, h / 2, w * 0.62);
    g.addColorStop(0, 'rgba(4,4,16,0)'); g.addColorStop(1, 'rgba(4,4,16,.62)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  ctx.drawImage(gloom, view.x, view.y, view.w, view.h);
}

function drawFx(e) {
  if (e.t === 'bit') { ctx.fillStyle = e.goo; ctx.fillRect(Math.round(e.x + e.vx * e.age), Math.round(e.y + e.vy * e.age + e.age * e.age * 160), 3, 3); } else Arsenal.effect(ctx, e);
}

// Cada arma flota junto a la mascota, apunta al enemigo que tiene a tiro y retrocede al disparar.
const TIER = [null, null, '#6fd47c', '#6db8ff', '#c08bff', '#ffb52e', '#ff5a6e'];
const kick = []; // retroceso que le queda a cada arma
const aims = [];
function drawWeapon(w, i, now) {
  const p = A.hold(run, i);
  const base = A.WEAPONS[w.id];
  const free = !['shot', 'whip', 'chain'].includes(base.kind);
  if (free) aims[i] = 0;
  const a = Math.atan2(Math.sin(aims[i]), Math.cos(aims[i]));
  const back = (kick[i] || 0) * 5;
  const y = p.y + Math.sin(now / 260 + i) * 1.2;
  if (w.tier > 1) { ctx.fillStyle = TIER[w.tier]; ctx.globalAlpha = 0.9; ctx.fillRect(Math.round(p.x) - w.tier * 2, Math.round(y) + 10, w.tier * 4 - 1, 1); ctx.globalAlpha = 1; }
  A.runesOf(w).forEach((id, k) => { ctx.fillStyle = Runes.color(id); ctx.fillRect(Math.round(p.x) - 1 + k * 4 - (A.runesOf(w).length - 1) * 2, Math.round(y) + 9, 3, 3); });
  Arsenal.turned(ctx, Arsenal.get(w.id, Math.floor(now / 110)), p.x - Math.cos(a) * back, y - Math.sin(a) * back, a, 0.64);
}

// Flecha en el borde hacia algo que está fuera de la vista.
function pointer(o, color) {
  const [x, y] = [o.x - view.x, o.y - view.y];
  if (x > 0 && y > 0 && x < view.w && y < view.h) return;
  const a = Math.atan2(y - view.h / 2, x - view.w / 2);
  const k = Math.min((view.w / 2 - 16) / Math.abs(Math.cos(a) || 1e-6), (view.h / 2 - 16) / Math.abs(Math.sin(a) || 1e-6));
  ctx.save();
  ctx.translate(view.x + view.w / 2 + Math.cos(a) * k, view.y + view.h / 2 + Math.sin(a) * k);
  ctx.rotate(a);
  ctx.fillStyle = '#1f2433'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -8); ctx.lineTo(-6, 8); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -5); ctx.lineTo(-4, 5); ctx.fill();
  ctx.restore();
}

// Hacia dónde apunta cada arma: gira suave hasta el enemigo que tiene a tiro.
function aimWeapons(rest) {
  run.weapons.forEach((w, i) => {
    const base = A.WEAPONS[w.id];
    const p = A.hold(run, i);
    const foe = A.closest(run.foes, run.hero, (base.range + 40) * (run.deep ? A.RIFT.reach : 1));
    const want = foe ? Math.atan2(foe.y - p.y, foe.x - p.x) : rest;
    const was = aims[i] ?? want;
    aims[i] = was + Math.atan2(Math.sin(want - was), Math.cos(want - was)) * 0.3;
  });
}
function draw3d(now) {
  const h = run.hero;
  aimWeapons(Math.atan2(look[1], look[0]));
  Deep.draw({
    recoil, run, fx, flashing, aims, kick, look, stats: A.stats(run), shake: calm ? 0 : shake,
    pet: { form: pet.form, skin: Skins.of(pet), frame: Math.floor(now / (h.moving ? 130 : 550)), mood: h.hp < h.max * 0.3 ? 'sad' : 'calm', blink: now % 4300 < 140, dir: 1, walking: h.moving, hat: pet.room.gorro, crack: pet.xp },
  }, now);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, world.width, world.height);
  drawTexts((e, k) => {
    const p = Deep.project(e.x, e.y, 24 + k * 22);
    return p && p[2] < 700 ? [p[0] * world.width, p[1] * world.height] : null;
  });
}

function draw(now) {
  if (in3d()) return draw3d(now);
  const { map: m, hero: h } = run;
  const S = view.scale;
  const follow = (p, size, total) => (total < size ? (total - size) / 2 : Math.max(0, Math.min(total - size, p - size / 2)));
  view.x = Math.round(follow(h.x, view.w, m.w) * S) / S;
  view.y = Math.round(follow(h.y, view.h, m.h) * S) / S;
  const jolt = shake > 0 && !calm ? () => Math.round((Math.random() - 0.5) * 6 * Math.min(1, shake * 3)) : () => 0;
  ctx.setTransform(S, 0, 0, S, -view.x * S + jolt() * S, -view.y * S + jolt() * S);
  ctx.imageSmoothingEnabled = false;
  const look = Sprites.LOOK[m.id];
  ctx.fillStyle = look.edge;
  ctx.fillRect(view.x - 20, view.y - 20, view.w + 40, view.h + 40);
  ground ||= Sprites.ground(m.id);
  for (let y = Math.floor(view.y / 160) * 160; y < Math.min(m.h, view.y + view.h + 8); y += 160) {
    for (let x = Math.floor(view.x / 160) * 160; x < Math.min(m.w, view.x + view.w + 8); x += 160) {
      if (x < 0 || y < 0) continue;
      const [w, hh] = [Math.min(160, m.w - x), Math.min(160, m.h - y)];
      ctx.drawImage(ground, 0, 0, w, hh, x, y, w, hh);
    }
  }
  const seen = (o, pad = 40) => o.x > view.x - pad && o.x < view.x + view.w + pad && o.y > view.y - pad && o.y < view.y + view.h + pad;
  for (const b of [...m.blocks, ...(m.low || [])]) if (b.x < view.x + view.w + 8 && b.x + b.w > view.x - 8 && b.y < view.y + view.h + 8 && b.y + b.h > view.y - 8) Sprites.block(ctx, m.id, b);
  for (const s of stains) {
    if (!seen(s)) continue;
    ctx.globalAlpha = Math.max(0, 0.42 * (1 - s.age / 9));
    ctx.fillStyle = s.goo;
    for (let i = 0; i < 7; i++) { const a = s.seed + i * 2.4; const d = (i / 7) * s.r; const n = Math.max(2, (s.r * (1 - i / 9)) / 2); ctx.fillRect(Math.round(s.x + Math.cos(a) * d - n / 2), Math.round(s.y + Math.sin(a) * d * 0.6 - n / 3), Math.round(n), Math.max(1, Math.round(n * 0.6))); }
    ctx.globalAlpha = 1;
  }
  for (const c of run.loot) if (seen(c)) centered(Sprites.sprite('moneda'), c.x, c.y);
  for (const c of run.chests) if (seen(c)) centered(Sprites.sprite('cofre'), c.x, c.y);
  for (const m of run.mines) if (seen(m)) { Arsenal.light(ctx, m.x, m.y, 14, 'mina', 0.4 + 0.3 * Math.sin(now / 150 + m.x)); centered(Arsenal.get('mina', Math.floor(now / 260)), m.x, m.y, false, 0.8); }
  for (const t of run.turrets) if (t.life > 1.5 || Math.floor(now / 120) % 2) centered(Arsenal.get('torreta'), t.x, t.y, Math.cos(t.a || 0) < 0);

  const actors = [...run.foes.filter((f) => seen(f)), h].sort((a, b) => a.y - b.y);
  for (const o of actors) {
    if (o !== h) { drawFoe(o, now); continue; }
    if (h.safe > 0 && Math.floor(now / 70) % 2 && run.clock > 1) continue;
    ctx.fillStyle = 'rgba(20,20,40,.25)';
    ctx.fillRect(Math.round(h.x) - 9, Math.round(h.y) + 7, 18, 2);
    Art.drawPet(ctx, Math.round(h.x) - 16, Math.round(h.y) - 21, {
      form: pet.form, skin: Skins.of(pet), frame: Math.floor(now / (h.moving ? 130 : 550)), mood: h.hp < h.max * 0.3 ? 'sad' : 'calm',
      blink: now % 4300 < 140, dir: h.dir, walking: h.moving, hat: pet.room.gorro, crack: pet.xp,
    });
    aimWeapons(h.dir < 0 ? Math.PI : 0);
    run.weapons.forEach((w, i) => drawWeapon(w, i, now));
  }
  drawGloom();
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, d] of glows) ctx.drawImage(Villains.glow, x, y, d, d);
  glows.length = 0;
  ctx.globalCompositeOperation = 'source-over';
  const s = A.stats(run);
  run.weapons.forEach((w, i) => { if (A.WEAPONS[w.id].kind === 'orbit') for (const o of A.orbs(run, i, s)) { Arsenal.light(ctx, o.x, o.y, 16, 'escudo', 0.8); centered(Arsenal.get('escudo'), o.x, o.y, false, 0.8); } });
  for (const p of run.shots) if (seen(p, 90)) Arsenal.shot(ctx, p, now);
  for (const p of run.darts) if (seen(p)) Arsenal.dart(ctx, p, now);
  for (const e of fx) drawFx(e);
  for (const o of run.altars || []) { // solo se ven en 2D si el equipo no puede con el 3D
    if (!seen(o, 60)) continue;
    ctx.strokeStyle = '#b98cff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(o.x, o.y, A.ALTAR.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(185,140,255,.35)'; ctx.beginPath(); ctx.arc(o.x, o.y, (A.ALTAR.r * o.charge) / A.ALTAR.time, 0, Math.PI * 2); ctx.fill();
  }
  for (const d of run.drops || []) if (seen(d, 40)) { const img = Arsenal.get(d.id); ctx.drawImage(img, Math.round(d.x - img.width / 2), Math.round(d.y - img.height / 2)); }
  for (const c of run.chests) pointer(c, '#ffd04a');
  for (const f of run.foes) if (A.FOES[f.id].boss) pointer(f, '#e5484d');

  // Números y carteles a resolución completa, para que se lean bien.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawTexts((e, k) => [(e.x - view.x) * S, (e.y - view.y - k * 14) * S]);
}

function drawTexts(place) {
  const S = view.scale;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  for (const e of fx) {
    if (e.t !== 'n' && e.t !== 'banner') continue;
    const k = e.age / e.life;
    const at = e.t === 'n' ? place(e, k) : [world.width / 2, world.height * 0.36];
    if (!at) continue;
    const [x, y] = at;
    ctx.font = `${(e.t === 'banner' ? 26 : e.crit || e.hurt ? 11 : 8) * S}px Jersey`;
    ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
    ctx.lineWidth = 1.6 * S;
    ctx.strokeStyle = '#1f2433';
    ctx.fillStyle = e.hurt ? '#ff8087' : e.crit || e.t === 'banner' ? '#ffd04a' : '#ffffff';
    ctx.strokeText(e.text, x, y);
    ctx.fillText(e.text, x, y);
    if (e.title) {
      ctx.font = `${9 * S}px Jersey`;
      ctx.fillStyle = '#ffffff';
      ctx.strokeText(e.title, x, y + 14 * S);
      ctx.fillText(e.title, x, y + 14 * S);
    }
  }
  ctx.globalAlpha = 1;
}

// ---------- Bucle ----------
function input() {
  const on = (...codes) => (codes.some((c) => keys.has(c)) ? 1 : 0);
  const v = { x: on('ArrowRight', 'KeyD') - on('ArrowLeft', 'KeyA'), y: on('ArrowDown', 'KeyS') - on('ArrowUp', 'KeyW') };
  if (in3d()) { // adelante es hacia donde mira la cámara; de lado, la cámara acompaña
    const turn = on('KeyE') - on('KeyQ');
    const side = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft');
    Deep.cam.yaw += (turn * 2.6 + side * 0.75) * STEP;
    const [fx3, fy3] = [Math.cos(Deep.cam.yaw), Math.sin(Deep.cam.yaw)];
    const go = { x: fx3 * -v.y - fy3 * v.x, y: fy3 * -v.y + fx3 * v.x, jump: keys.has('Space'), shoot: !!mouse || keys.has('KeyF'), aim: Deep.cam.yaw };
    if (go.x || go.y) look = [go.x, go.y];
    return go;
  }
  if (!v.x && !v.y && mouse) {
    const k = (devicePixelRatio || 1) / view.scale;
    const dx = mouse.x * k + view.x - run.hero.x;
    const dy = mouse.y * k + view.y - run.hero.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) return { x: dx / d, y: dy / d };
  }
  return v;
}

let last = performance.now();
let debt = 0;
let bot = null; // las pruebas lo usan para jugar solas
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.08, (now - last) / 1000);
  last = now;
  if (!run || paused) return;
  if (hold > 0) { // el tablero muestra la jugada un momento antes de volver a pelear
    hold -= dt;
    if (hold <= 0) closeDuel();
    return;
  }
  if (run.phase === 'chess') {
    react(A.step(run, { x: 0, y: 0 }, dt));
    if (run.phase === 'chess') duel.tick(run.chess.time);
    else duel.tick(0);
    return;
  }
  if (run.phase !== 'wave') return;
  debt += dt;
  while (debt >= STEP && run.phase === 'wave') {
    debt -= STEP;
    react(A.step(run, bot ? bot(run) : input(), STEP));
  }
  if (run.phase !== 'wave') return;
  shake = Math.max(0, shake - dt);
  recoil = Math.max(0, recoil - dt * 8);
  Deep.cam.intro = Math.max(0, Deep.cam.intro - dt / 1.5);
  if (look[0] || look[1]) { const d = Math.hypot(...look); look = [look[0] / d, look[1] / d]; }
  kick.forEach((k, i) => { kick[i] = Math.max(0, k - dt * 7); });
  for (const e of fx) e.age += dt;
  for (const s of stains) s.age += dt;
  stains = stains.filter((s) => s.age < 9);
  fx = fx.filter((e) => e.age < e.life);
  for (const [k, t] of flashing) { if (t <= dt) flashing.delete(k); else flashing.set(k, t - dt); }
  draw(now);
  drawHud();
}

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (run?.phase === 'shop') return shopActions.cancel();
    return setPaused(!paused);
  }
  if (e.code === 'KeyM') return toggleMute();
  if (run?.phase === 'wave' && !paused) { keys.add(e.code); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); }
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { if (!bot) setPaused(true); });
world.addEventListener('pointerdown', (e) => { mouse = { x: e.clientX, y: e.clientY }; world.setPointerCapture(e.pointerId); });
world.addEventListener('pointermove', (e) => { if (mouse && in3d()) Deep.cam.yaw += (e.clientX - mouse.x) * 0.006; if (mouse) mouse = { x: e.clientX, y: e.clientY }; });
world.addEventListener('pointerup', () => { mouse = null; });
addEventListener('resize', resize);
byte.onState((s) => { pet = s; });

byte.init().then(async ({ state }) => {
  pet = state;
  resize();
  await document.fonts.load('20px Jersey');
  intro();
  requestAnimationFrame(loop);
});
