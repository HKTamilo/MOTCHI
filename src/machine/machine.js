const $ = (id) => document.getElementById(id);
const C = Catalog;
const ctx = $('cab').getContext('2d');
const U = 3; // 130×190 unidades
const GLASS = { x: 9, y: 27, w: 112, h: 86 };
const FLOOR = GLASS.y + GLASS.h - 4;
const CHUTE = 20;
const RAD = 6;
const PIT = { left: GLASS.x + 23 + RAD, right: GLASS.x + GLASS.w - RAD, top: GLASS.y + 20, floor: FLOOR - RAD };
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;

let state = null;
let claw = { x: 70, y: 0, open: 1, hold: null };
let phase = 'mix'; // mix, idle, down, slip, up, carry, fall, show, prize
let target = null;
let result = null;
let queue = []; // mascotas por mostrar
let mixing = 0; // cuadros que le quedan al ventilador
let awake = true;
const held = new Set();
const sparks = [];
const balls = [];
const fresh = (x, y) => ({ x, y, vx: 0, vy: 0, a: Math.random() * 6.28, c: Math.floor(Math.random() * C.BALLS.length) });
for (let i = 0; i < 19; i++) balls.push(fresh(PIT.left + (i % 7) * 12.4, PIT.floor - Math.floor(i / 7) * 12));

// La misma cápsula en 16 giros, ya dibujada.
const baked = {};
function capsule(c, turn, r = RAD) {
  const k = ((Math.round((turn / 6.2832) * 16) % 16) + 16) % 16;
  const key = `${c}-${k}-${r}`;
  if (baked[key]) return baked[key];
  const g = new Art.Grid(r * 2 + 1, r * 2 + 1);
  const [cos, sin] = [Math.cos((k / 16) * 6.2832), Math.sin((k / 16) * 6.2832)];
  const base = C.BALLS[c][1];
  // Huevo sorpresa: todo del mismo color, con dos franjas claras y un signo de pregunta que gira con él.
  const mark = r > 10 ? ['.####.', '##..##', '....##', '..###.', '..##..', '......', '..##..'] : ['###', '..#', '.#.', '...', '.#.'];
  const size = r > 10 ? 2.6 : 1;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = Math.hypot(x, y);
    if (d > r + 0.3) continue;
    const [u, v] = [x * cos + y * sin, y * cos - x * sin];
    const low = x * 0.5 + y > r * 0.62;
    let color = low ? shade(base) : base;
    if (Math.abs(Math.abs(v) - r * 0.78) < r * 0.1) color = low ? '#d8bf9c' : '#fff3dc';
    if (mark[Math.floor(v / size + mark.length / 2)]?.[Math.floor(u / size + mark[0].length / 2)] === '#') color = '#ffffff';
    if (d > r - 0.7) color = '#1a0e1a';
    g.set(x + r, y + r, color);
  }
  const s = Math.max(1, Math.round(r / 7));
  g.rect(r - Math.round(r * 0.6), r - Math.round(r * 0.6), s * 2, s, '#ffffff');
  return (baked[key] = g.canvas());
}
const shade = (hex) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.72).toString(16).padStart(2, '0')).join('')}`;
const ball = (b) => ctx.drawImage(capsule(b.c, b.a), b.x - RAD - 0.5, b.y - RAD - 0.5);

function physics() {
  if (mixing > 0) {
    mixing--;
    awake = true;
    for (const b of balls) { b.vx += (Math.random() - 0.5) * 1.5; b.vy -= Math.random() * 0.95; }
  }
  if (!awake) return;
  settling = mixing ? 0 : settling + 1;
  let energy = 0;
  for (const b of balls) {
    b.vy += 0.24;
    b.vx *= 0.985; b.vy *= 0.985;
    b.x += b.vx; b.y += b.vy;
    b.a += b.vx / RAD;
    if (b.x < PIT.left) { b.x = PIT.left; b.vx = Math.abs(b.vx) * 0.5; }
    if (b.x > PIT.right) { b.x = PIT.right; b.vx = -Math.abs(b.vx) * 0.5; }
    if (b.y < PIT.top) { b.y = PIT.top; b.vy = Math.abs(b.vy) * 0.4; }
  }
  for (let pass = 0; pass < 5; pass++) {
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const [p, q] = [balls[i], balls[j]];
      const [dx, dy] = [q.x - p.x, q.y - p.y];
      const d = Math.hypot(dx, dy) || 0.01;
      if (d >= RAD * 2) continue;
      const [nx, ny, push] = [dx / d, dy / d, (RAD * 2 - d) / 2];
      p.x -= nx * push; p.y -= ny * push; q.x += nx * push; q.y += ny * push;
      const hit = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
      if (hit < 0) { p.vx += nx * hit * 0.6; p.vy += ny * hit * 0.6; q.vx -= nx * hit * 0.6; q.vy -= ny * hit * 0.6; }
    }
    for (const b of balls) {
      if (b.y > PIT.floor) { b.y = PIT.floor; b.vy = b.vy > 0.7 ? -b.vy * 0.35 : 0; b.vx *= 0.94; }
      b.x = Math.max(PIT.left, Math.min(PIT.right, b.x));
    }
  }
  for (const b of balls) energy = Math.max(energy, Math.hypot(b.vx, b.vy));
  quiet = energy < 0.45 ? quiet + 1 : 0;
  // Un montón apretado puede vibrar para siempre: pasado un rato se da por quieto.
  if (!mixing && (quiet > 25 || settling > 110)) { awake = false; for (const b of balls) b.vx = b.vy = 0; }
}
let quiet = 0;
let settling = 0;
const mix = (frames) => { mixing = CALM ? 0 : frames; awake = true; quiet = 0; };

function draw() {
  ctx.setTransform(U, 0, 0, U, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 130, 190);
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  const INK = '#1a0e1a';
  // Mueble
  R(4, 2, 122, 184, INK); R(1, 1, 128, 25, INK); R(2, 2, 126, 23, '#1a2450'); R(2, 2, 126, 1, '#ffe3a3'); R(2, 23, 126, 2, '#d9a94e'); R(2, 24.33, 126, .67, '#96682a');
  for (let i = 0; i < 16; i++) R(6 + i * 7.8, 3, 2, 2, (Math.floor(Date.now() / (phase === 'idle' ? 350 : 110)) + i) % (phase === 'idle' ? 2 : 4) ? '#ffe3a3' : '#8a6a34');
  R(5, 26, 120, 159, '#7c2340'); R(5, 26, 1, 159, '#a53556'); R(123, 26, 2, 159, '#581529'); R(5, 116, 120, 20, '#581529'); R(5, 116, 120, 1, '#d9a94e'); R(5, 135, 120, .67, '#d9a94e');
  R(56, 140, 64, 41, '#96682a'); R(56.67, 140.67, 62.67, 39.67, '#651a33');
  // Vitrina
  R(GLASS.x - 2, GLASS.y - 1, GLASS.w + 4, GLASS.h + 2, '#d9a94e'); R(GLASS.x - .67, GLASS.y - .67, GLASS.w + 1.33, GLASS.h + 1.33, INK);
  ['#24305f', '#33427a', '#4a5a96', '#6a79b0'].forEach((c, i) => R(GLASS.x, GLASS.y + i * 21.5, GLASS.w, 22, c));
  for (let i = 0; i < 9; i++) R(GLASS.x + ((i * 29) % 108), GLASS.y + 8 + ((i * 17) % 46), 1, 1, '#ffe3a3');
  R(GLASS.x, FLOOR, GLASS.w, 4, '#d9a94e'); R(GLASS.x, FLOOR, GLASS.w, 1, '#ffe3a3');
  // Boca de salida
  R(GLASS.x, FLOOR - 24, 22, 28, 'rgba(43,34,51,.82)'); R(GLASS.x + 22, FLOOR - 26, 1, 30, '#fff8ea');
  if (mixing > 0) for (let i = 0; i < 9; i++) R(PIT.left + ((i * 23 + mixing * 3) % 82), FLOOR - ((mixing * 4 + i * 19) % 60), 0.67, 5, 'rgba(255,255,255,.4)'); // aire del ventilador
  balls.forEach(ball);
  // Garra
  const cy = GLASS.y + 14 + claw.y;
  R(GLASS.x, GLASS.y, GLASS.w, 3, '#7a8496'); R(claw.x - 5, GLASS.y, 10, 5, INK);
  R(claw.x - 0.67, GLASS.y + 5, 1.34, cy - GLASS.y - 5, INK);
  R(claw.x - 4, cy, 8, 4, INK); R(claw.x - 3, cy + 1, 6, 2, '#c3cad6');
  const spread = 4.5 + claw.open * 3.5;
  if (claw.hold) { if (phase !== 'fall') { claw.hold.x = claw.x; claw.hold.y = cy + 11; } ball(claw.hold); }
  for (const d of [-1, 1]) {
    R(claw.x + d * spread * 0.7 - 1, cy + 4, 2, 4, '#7a8496');
    R(claw.x + d * spread - 1, cy + 7, 2, 5, '#7a8496');
    R(claw.x + d * (spread - 1.5) - 1, cy + 11, 2, 2, '#7a8496');
  }
  // Reflejo del vidrio
  ctx.globalAlpha = 0.2;
  for (let i = 0; i < 44; i++) R(GLASS.x + 60 - i, GLASS.y + i, 12, 1, '#fff');
  ctx.globalAlpha = 1;
  // Puerta de premios y pie
  R(14, 142, 38, 36, INK); R(14.67, 142.67, 36.67, 34.67, '#d9a94e'); R(16, 144, 34, 32, '#3a0f20'); R(16, 144, 34, 5, '#1a0e1a');
  if (phase === 'show' || phase === 'prize') ball({ x: 33, y: 169, a: 0.4, c: result.ball });
  // Bolas seguidas del mismo color
  const combo = state?.combo || { n: 0 };
  for (let i = 0; i < C.COMBO; i++) {
    const x = 100 + i * 6.33;
    R(x, 167.67, 5, 5, '#1a0e1a'); R(x + 0.67, 168.33, 3.67, 3.67, i < combo.n ? C.BALLS[combo.color][1] : '#3a0f20');
    if (i < combo.n) R(x + 1.33, 169, 1, 1, '#ffffff');
  }
  R(8, 185, 16, 4, INK); R(106, 185, 16, 4, INK);
}

function step() {
  const speed = 1.5;
  const near = (key, to, by) => { claw[key] += Math.sign(to - claw[key]) * Math.min(by, Math.abs(to - claw[key])); return claw[key] === to; };
  physics();
  if (phase === 'mix') {
    if (!mixing && !awake) { phase = 'idle'; refresh(); }
  } else if (phase === 'idle') {
    if (held.has('left')) claw.x -= speed;
    if (held.has('right')) claw.x += speed;
    claw.x = Math.max(38, Math.min(114, claw.x));
  } else if (phase === 'down') {
    near('x', target.x, 1);
    if (near('y', target.y - GLASS.y - 25, 1.5) && near('open', 0, 0.12)) {
      balls.splice(balls.indexOf(target), 1);
      claw.hold = target;
      awake = true;
      settling = 0;
      phase = 'up';
    }
  } else if (phase === 'up') {
    if (slip && claw.y < 16) { // se le resbala: la bola cae, todo se revuelve y vuelve a bajar
      slip = false;
      Object.assign(claw.hold, { vx: (Math.random() - 0.5) * 3, vy: 0 });
      balls.push(claw.hold);
      claw.hold = null;
      claw.open = 1;
      mix(26);
      phase = 'slip';
    } else if (near('y', 0, 1.4)) phase = 'carry';
  } else if (phase === 'slip') {
    near('y', 0, 1.4);
    if (!mixing && !awake) phase = 'down';
  } else if (phase === 'carry') {
    if (near('x', CHUTE, 1.7)) phase = 'fall';
  } else if (phase === 'fall') {
    near('open', 1, 0.15);
    claw.hold.y += 3;
    if (claw.hold.y > FLOOR + 6) { claw.hold = null; reveal(); }
  }
}
let slip = false;

function refresh() {
  if (!state) return;
  const busy = phase !== 'idle';
  const poor = state.chips < C.PULL_PRICE;
  const { color, n } = state.combo || { n: 0 };
  $('money').textContent = `${state.chips} monedas. ${poor ? `Te faltan ${C.PULL_PRICE - state.chips}.` : n === C.COMBO - 1 ? `Otra ${C.BALLS[color][0]} asegura raro.` : `Cada tirada cuesta ${C.PULL_PRICE}.`}`;
  $('drop').disabled = busy || poor;
  $('left').disabled = $('right').disabled = busy;
  $('again').disabled = poor && !queue.length;
}

async function drop() {
  if (phase !== 'idle') return;
  phase = 'busy';
  refresh();
  // La garra no es exacta: se desvía un poco. Entre las cercanas agarra la más alta.
  const aim = claw.x + (Math.random() - 0.5) * 9;
  const gap = Math.min(...balls.map((b) => Math.abs(b.x - aim)));
  target = balls.filter((b) => Math.abs(b.x - aim) < gap + 5).sort((a, b) => a.y - b.y)[0];
  result = await byte.act('pull', { color: target.c });
  if (result.error) { phase = 'idle'; refresh(); $('money').textContent = result.error; return; }
  result.ball = target.c;
  slip = !CALM && Math.random() < 0.25;
  queue = [result, result.extra].filter(Boolean);
  phase = 'down';
}

// ---------- La sorpresa: la cápsula tiembla, los colores giran y recién al abrirse se sabe quién es ----------
const show = $('show').getContext('2d');
const RAYS = Object.values(C.RARITIES).filter((r) => r.weight).map((r) => r.color);
let prize = null; // { id, rarity, isNew, refund }
let born = 0;
let suspense = 0;

function reveal() {
  phase = 'show';
  prize = queue.shift();
  born = performance.now();
  suspense = CALM ? 0 : 1500 + Math.random() * 900; // al azar, para que la espera no delate la rareza
  sparks.length = 0;
  $('prize').classList.add('closed');
  $('prize').hidden = false;
  $('odds').hidden = true;
  $('skip').hidden = CALM;
  drawShow();
}

function opened() {
  phase = 'prize';
  const s = C.SPECIES[prize.id];
  $('rarity').textContent = C.RARITIES[prize.rarity].name;
  $('rarity').style.background = C.RARITIES[prize.rarity].color;
  $('pet-name').textContent = s.name;
  const first = prize === result;
  $('pet-note').textContent = [
    first ? '' : '¡Venían dos!',
    prize.isNew ? '¡Nueva! Ya está en tu hotel.' : `Repetida: ${prize.refund} monedas de vuelta.`,
    first && result.combo ? '¡Combo de color!' : '',
    first && result.rain ? `¡Lluvia de ${result.rain} monedas!` : '',
  ].filter(Boolean).join(' ');
  $('again').textContent = queue.length ? '¡Hay otra más!' : 'Otra vez';
  $('take').hidden = queue.length > 0;
  $('prize').classList.remove('closed');
  refresh();
  $('again').focus({ preventScroll: true });
}

function drawShow() {
  const now = performance.now();
  const t = now - born;
  const [W, H, cx, cy] = [112, 86, 56, 26];
  const R = (x, y, w, h, c) => { show.fillStyle = c; show.fillRect(Math.round(x), Math.round(y), w, h); };
  const open = t >= suspense;
  const after = t - suspense;
  const pace = 70 + (t / Math.max(1, suspense)) ** 3 * 260; // la ruleta de colores se va frenando
  const color = open ? C.RARITIES[prize.rarity].color : RAYS[Math.floor(t / pace) % RAYS.length];
  show.imageSmoothingEnabled = false;
  R(0, 0, W, H, '#150f30');
  const y0 = open ? cy : 43;
  for (let i = 0; i < 12; i++) { // rayos
    const q = (i / 12) * 6.2832 + now / 2600;
    show.globalAlpha = open ? 0.42 : 0.2;
    show.fillStyle = color;
    show.beginPath(); show.moveTo(cx, y0); show.lineTo(cx + Math.cos(q) * 90, y0 + Math.sin(q) * 90); show.lineTo(cx + Math.cos(q + 0.26) * 90, y0 + Math.sin(q + 0.26) * 90); show.fill();
  }
  show.globalAlpha = 1;
  if (!open) {
    const k = t / suspense;
    const beat = Math.sin(t / (90 - k * 55)) * (1 + k * 4) * (Math.sin(t / 260) > -0.3 ? 1 : 0.1);
    const drop = Math.max(0, 1 - t / 260) * -40;
    R(cx - 17, 64, 34, 2, 'rgba(0,0,0,.4)');
    show.drawImage(capsule(result.ball, beat * 0.09, 20), Math.round(cx - 20 + beat), Math.round(y0 - 20 + drop));
    if (k > 0.55) for (let i = 0; i < 4; i++) { const q = i * 1.7 + 0.4; R(cx + Math.cos(q) * 9 + beat, y0 + Math.sin(q) * 5, 3, 1, '#fff7c9'); } // grietas de luz
  } else {
    if (!sparks.length) for (let i = 0; i < 46; i++) { const q = Math.random() * 6.28; const v = 0.4 + Math.random() * 1.9; sparks.push({ x: cx, y: cy + 8, vx: Math.cos(q) * v, vy: Math.sin(q) * v - 0.8, c: [color, '#ffe3a3', '#ffffff', C.BALLS[result.ball][1]][i % 4] }); }
    if (prize === result && result.rain) for (let i = 0; i < 12; i++) { const y = (after / 14 + i * 31) % 120; if (after < 2600) { R((i * 37) % 108, y - 10, 4, 4, '#c98a1e'); R((i * 37) % 108 + 1, y - 9, 2, 2, '#ffe27a'); } }
    const grow = Math.min(1, 0.4 + after / 300);
    const size = Math.round(40 * grow);
    const hop = phase === 'prize' ? Math.abs(Math.sin(now / 260)) * 2 : 0;
    const shot = petShot(prize.id, after < 520, Math.floor(now / 260) % 2);
    show.drawImage(shot, Math.round(cx - size / 2), Math.round(42 - size - hop + 3), size, size);
    for (const p of sparks) { p.x += p.vx; p.y += p.vy; p.vy += 0.045; if (after < 1500) R(p.x, p.y, 2, 2, p.c); }
    if (after < 130) { show.globalAlpha = 1 - after / 130; R(0, 0, W, H, '#ffffff'); show.globalAlpha = 1; }
    if (phase === 'show' && after > (CALM ? 0 : 760)) opened();
  }
}

// Primero solo la silueta; después, la mascota a color.
const pic = Object.assign(document.createElement('canvas'), { width: 160, height: 160 });
function petShot(id, dark, frame) {
  const c = pic.getContext('2d', { willReadFrequently: true });
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, 160, 160);
  c.setTransform(5, 0, 0, 5, 0, 0);
  Art.drawPet(c, 0, 0, { form: 'cursor', skin: id, frame, mood: 'happy', dir: 1 });
  if (dark) { c.globalCompositeOperation = 'source-in'; c.fillStyle = '#0c0720'; c.fillRect(0, 0, 32, 32); }
  return pic;
}

function next() {
  if (queue.length) return reveal();
  $('prize').hidden = true;
  balls.push(fresh(PIT.left + Math.random() * (PIT.right - PIT.left), PIT.top));
  claw = { x: 70, y: 0, open: 1, hold: null };
  phase = 'mix';
  mix(48);
  if (CALM) awake = true;
  refresh();
}

for (const side of ['left', 'right']) {
  $(side).onpointerdown = () => held.add(side);
  $(side).onpointerup = $(side).onpointerleave = () => held.delete(side);
}
addEventListener('blur', () => held.clear());
addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') held.add('left');
  if (e.key === 'ArrowRight') held.add('right');
  if (e.key === 'Escape') byte.close();
});
addEventListener('keyup', (e) => { held.delete('left'); held.delete('right'); });
$('drop').onclick = drop;
$('again').onclick = next;
$('skip').onclick = () => { born = Math.min(born, performance.now() - suspense); $('skip').hidden = true; };
$('take').onclick = async () => { await byte.act('skin', { id: prize.id }); next(); };
$('close').onclick = () => byte.close();
$('odds-btn').onclick = () => { if ($('prize').hidden) $('odds').hidden = !$('odds').hidden; };
for (const r of Object.values(C.RARITIES).filter((x) => x.weight)) {
  const row = document.createElement('div');
  const dot = document.createElement('i');
  const pct = document.createElement('b');
  dot.style.background = r.color;
  pct.textContent = `${String(r.weight).replace('.', ',')} %`;
  row.append(dot, r.name, pct);
  $('odds').append(row);
}
$('odds').append(Object.assign(document.createElement('p'), { textContent: `El color de la bola no dice quién viene. ${C.COMBO} iguales seguidas: raro o mejor. ${C.PITY - 1} tiradas sin épico: la siguiente lo asegura. ${C.LUCK.doble * 100} % trae dos mascotas y ${C.LUCK.lluvia * 100} %, monedas extra.` }));

byte.onState((next) => { state = next; refresh(); });
byte.init().then((boot) => { state = boot.state; refresh(); });
mix(40);
let blink = -1;
setInterval(() => {
  step();
  if (phase === 'show' || phase === 'prize') drawShow();
  const tick = Math.floor(Date.now() / 350);
  if ((phase === 'idle' || phase === 'prize') && !awake && !held.size && tick === blink) return; // en reposo solo parpadean las luces
  blink = tick;
  draw();
}, 1000 / 40);
