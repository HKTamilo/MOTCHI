// Reglas del juego, sin nada de Electron: se pueden probar con `npm test`.
const C = require('./catalog');
const Web = require('./web');
const Factory = require('./factory');
const Wear = require('./wear');
const Trophies = require('./trophies');
const voice = require('./voice');

const HOUR = 3600e3;
const MIN = 60e3;
const OFFLINE_AFTER = 10 * MIN; // un hueco mayor es que el PC o la app estuvieron apagados
const OFFLINE_RATE = 0.35;
const OFFLINE_FLOOR = 20; // nadie vuelve de vacaciones a una mascota en las últimas
const DECAY = { hambre: 9, energia: 6, animo: 6, higiene: 5 };
const SLEEP_GAIN = 100;
const EXPLORE_MS = 5 * MIN;
const PET_COOLDOWN = 15e3;
const DIARY_MAX = 120;

const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const dayKey = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

function create(now, rng = Math.random) {
  const foods = Object.keys(C.FOODS).filter((id) => id !== 'manzana');
  const like = voice.pick(foods, rng);
  const dislike = voice.pick(foods.filter((id) => id !== like), rng);
  return {
    version: 1,
    born: now,
    last: now,
    name: '',
    form: 'egg',
    xp: 0,
    chips: 40,
    asleep: false,
    explore: null,
    nextFind: now + 25 * MIN,
    lastPet: 0,
    stats: { hambre: 70, energia: 90, animo: 70, higiene: 90 },
    traits: { curioso: 0, jugueton: 0, mimoso: 0, gloton: 0 },
    tastes: { like, dislike },
    skin: C.START,
    pets: {}, // especies conseguidas: { id: cantidad }
    pulls: 0,
    pity: 0,
    combo: { color: null, n: 0 }, // bolas seguidas del mismo color
    spot: null, // dónde quedó en el escritorio, para volver al mismo monitor
    runes: { earned: 0, nodes: [] }, // telaraña de runas: puntos ganados y runas desbloqueadas
    factory: [], // objetivos de La Fábrica ya pagados
    wear: { owned: {}, on: {} }, // prendas de Oleadas: cuántas de cada una y cuál llevas en cada lugar
    trophies: [], // logros de Oleadas y La Fábrica
    arena: false, // hay una partida de oleadas por cobrar
    hotel: { rooms: 2, coins: 0, x: null, visible: true },
    customs: [], // mascotas cargadas: { id, name, png, eyes }
    items: {},
    owned: Object.keys(C.DECOR).filter((id) => C.DECOR[id].price === 0),
    room: { pared: 'pared-lisa', piso: 'piso-madera', izquierda: 'izq-planta', carcasa: 'carcasa-laguna' },
    memory: {
      pets: 0, cleans: 0, explores: 0, collects: 0, missions: 0, wave: 0, bestStreak: 1, foods: {}, games: {},
      knowsLike: false, knowsDislike: false, lastDay: dayKey(now), streak: 1, diary: [],
    },
    settings: { userName: '', quiet: false, size: 2 },
    daily: null, // misiones de hoy: { day, list: [{ id, from, paid }], bonus }
    medals: {}, // metas cobradas de cada logro: { id: cantidad }
  };
}

// Lo que miden las misiones y los logros. Son contadores que solo suben, menos la racha.
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const progress = {
  mimos: (s) => s.memory.pets,
  comidas: (s) => sum(s.memory.foods),
  banos: (s) => s.memory.cleans,
  exploraciones: (s) => s.memory.explores,
  minijuegos: (s) => Object.entries(s.memory.games).reduce((n, [id, g]) => n + (id === 'arena' ? 0 : g.plays), 0),
  batallas: (s) => s.memory.games.arena?.plays || 0,
  tiradas: (s) => s.pulls,
  cobros: (s) => s.memory.collects,
  especies: (s) => Object.keys(s.pets).filter((id) => C.SPECIES[id]).length,
  tesoros: (s) => Object.keys(s.items).length,
  oleada: (s) => s.memory.wave,
  racha: (s) => s.memory.bestStreak,
  decoracion: (s) => s.owned.length,
  misiones: (s) => s.memory.missions,
};

// Para la pantalla y los avisos: cuánto va de cada una y si ya se puede cobrar.
function goals(state) {
  const missions = (state.daily?.list || []).map((m) => {
    const { goal, of } = C.MISSIONS[m.id];
    const n = Math.min(goal, progress[of](state) - m.from);
    return { id: m.id, n, goal, paid: m.paid, ready: !m.paid && n >= goal };
  });
  const medals = Object.entries(C.MEDALS).map(([id, m]) => {
    const got = state.medals[id] || 0;
    const step = m.steps[got];
    const n = progress[m.of](state);
    return { id, n, got, goal: (step || m.steps.at(-1))[0], pay: step?.[1] || 0, ready: !!step && n >= step[0] };
  });
  const bonus = missions.length > 0 && missions.every((m) => m.paid) && !state.daily.bonus;
  return { missions, medals, bonus, ready: missions.filter((m) => m.ready).length + medals.filter((m) => m.ready).length + (bonus ? 1 : 0) };
}

function payMission(state, m) {
  m.paid = true;
  state.memory.missions += 1;
  state.chips += C.MISSIONS[m.id].pay;
  return C.MISSIONS[m.id].pay;
}

// Cada día trae misiones nuevas. Las cumplidas que no se cobraron ayer se pagan solas.
function newDay(state, now, rng) {
  const day = dayKey(now);
  if (state.daily?.day === day) return;
  let late = 0;
  for (const g of goals(state).missions) if (g.ready) late += payMission(state, state.daily.list.find((m) => m.id === g.id));
  if (late) note(state, now, `Cobraste ${late} monedas de las misiones del día anterior.`);
  const yesterday = state.daily?.list.map((m) => m.id) || [];
  const pool = Object.keys(C.MISSIONS).filter((id) => !yesterday.includes(id));
  const list = [];
  while (list.length < C.MISSIONS_A_DAY) {
    const [id] = pool.splice(Math.min(pool.length - 1, Math.floor(rng() * pool.length)), 1);
    list.push({ id, from: progress[C.MISSIONS[id].of](state), paid: false });
  }
  state.daily = { day, list, bonus: false };
}

// Avisa solo de lo que se acaba de cumplir.
function announce(state, before, events) {
  const after = goals(state);
  after.missions.forEach((m, i) => {
    if (m.ready && before.missions[i]?.id === m.id && !before.missions[i].ready) events.push({ fx: 'sparkle', say: `¡Misión lista! ${C.MISSIONS[m.id].text}.` });
  });
  after.medals.forEach((m, i) => {
    if (m.ready && !before.medals[i].ready && m.got === before.medals[i].got) events.push({ fx: 'sparkle', say: `¡Logro! ${C.MEDALS[m.id].name}.` });
  });
}

// Completa partidas de versiones anteriores con los campos que falten.
function migrate(saved, now) {
  if (!saved || typeof saved !== 'object' || !C.FORMS[saved.form]) throw new Error('Partida no válida');
  const base = create(now);
  const out = { ...base, ...saved };
  for (const key of ['stats', 'traits', 'tastes', 'memory', 'settings', 'hotel']) out[key] = { ...base[key], ...saved[key] };
  if (!ownsSkin(out, out.skin)) out.skin = C.START;
  out.memory.bestStreak = Math.max(out.memory.bestStreak, out.memory.streak);
  // Quien ya jugaba parte con puntos por su mejor oleada.
  const earned = Math.floor(clamp(Number(saved.runes ? saved.runes.earned : Web.reward(out.memory.wave)) || 0, 0, 99999));
  out.runes = { earned, nodes: Web.clean(saved.runes?.nodes, earned) };
  out.factory = Array.isArray(saved.factory) ? Factory.GOALS.map((g) => g.id).filter((id) => saved.factory.includes(id)) : [];
  out.wear = Wear.clean(saved.wear);
  out.trophies = Array.isArray(saved.trophies) ? Object.keys(Trophies.ALL).filter((id) => saved.trophies.includes(id)) : [];
  if (out.daily?.list.some((m) => !C.MISSIONS[m.id])) out.daily = null;
  return out;
}

function ownsSkin(state, id) {
  return id === C.START || !!(Object.hasOwn(C.SPECIES, id) && state.pets[id]) || state.customs.some((c) => c.id === id);
}

function dominant(state) {
  return Object.entries(state.traits).sort((a, b) => b[1] - a[1])[0][0];
}

function note(state, now, text) {
  state.memory.diary.unshift({ t: now, text });
  state.memory.diary.length = Math.min(state.memory.diary.length, DIARY_MAX);
}

function gainXp(state, amount, now, events) {
  state.xp += amount;
  const stage = C.FORMS[state.form].stage;
  if (stage >= C.STAGE_XP.length || state.xp < C.STAGE_XP[stage]) return;
  const trait = dominant(state);
  state.form = ['bit', 'byte', C.TRAITS[trait].form][stage];
  const formName = C.FORMS[state.form].name;
  const who = state.name || 'Tu mascota';
  if (stage === 0) {
    note(state, now, `${who} salió del huevo.`);
    events.push({ fx: 'evolve', say: '¡Hola, mundo!' });
  } else {
    const why = stage === 2 ? ` por ser tan ${C.TRAITS[trait].adj}` : '';
    note(state, now, `${who} evolucionó a ${formName}${why}.`);
    events.push({ fx: 'evolve', say: `¡Evolucioné! Ahora soy ${formName}.` });
  }
}

function rollItem(rng) {
  const roll = rng();
  const rarity = roll < 0.05 ? 'legendario' : roll < 0.3 ? 'raro' : 'común';
  return voice.pick(Object.keys(C.ITEMS).filter((id) => C.ITEMS[id].rarity === rarity), rng);
}

function giveItem(state, now, rng, events, how) {
  const id = rollItem(rng);
  const item = C.ITEMS[id];
  const isNew = !state.items[id];
  state.items[id] = (state.items[id] || 0) + 1;
  if (isNew) {
    note(state, now, `${how}: ${item.name} (${item.rarity}).`);
    events.push({ fx: 'sparkle', say: `¡Mira! ${item.name}.`, item: id });
  } else {
    const chips = { común: 5, raro: 12, legendario: 40 }[item.rarity];
    state.chips += chips;
    events.push({ fx: 'sparkle', say: `Otro ${item.name}. Lo cambié por ${chips} monedas.`, item: id });
  }
}

function touchDay(state, now) {
  const m = state.memory;
  const today = dayKey(now);
  if (m.lastDay === today) return;
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  m.streak = m.lastDay === dayKey(y) ? m.streak + 1 : 1;
  m.bestStreak = Math.max(m.bestStreak, m.streak);
  m.lastDay = today;
}

// Avanza el tiempo. Devuelve lo que pasó: [{ say, fx, item }].
function tick(state, now, rng = Math.random) {
  const events = [];
  const elapsed = now - state.last;
  if (elapsed > 0 || !state.daily) newDay(state, now, rng);
  const before = goals(state);
  state.last = now;
  if (elapsed <= 0) return events; // reloj atrasado
  const offline = elapsed > OFFLINE_AFTER;
  touchDay(state, now);

  const rate = C.income(state);
  state.hotel.coins = Math.max(state.hotel.coins, Math.min(rate * C.HOTEL_CAP_HOURS, state.hotel.coins + (rate * elapsed) / HOUR));

  if (state.form !== 'egg') {
    const s = state.stats;
    let hours = elapsed / HOUR;
    if (state.asleep) {
      const slept = Math.min(hours, (100 - s.energia) / SLEEP_GAIN);
      s.energia = clamp(s.energia + slept * SLEEP_GAIN);
      s.hambre = clamp(s.hambre - slept * DECAY.hambre * 0.5);
      hours -= slept;
      if (s.energia >= 99.99) {
        state.asleep = false;
        events.push({ say: '¡Dormí de maravilla!' });
        gainXp(state, 5, now, events);
      }
    }
    if (!state.asleep && hours > 0) {
      for (const key of Object.keys(DECAY)) {
        const next = s[key] - DECAY[key] * hours * (offline ? OFFLINE_RATE : 1);
        s[key] = offline ? Math.max(Math.min(s[key], OFFLINE_FLOOR), next) : clamp(next);
      }
    }
    if (state.explore && now >= state.explore.until) {
      state.explore = null;
      state.memory.explores += 1;
      state.traits.curioso += 4;
      giveItem(state, now, rng, events, 'Volvió de explorar con');
      gainXp(state, 10, now, events);
    }
    if (!state.asleep && !state.explore && s.energia <= 8) {
      state.asleep = true;
      events.push({ say: 'No puedo más... zzz' });
    }
    if (now >= state.nextFind) {
      state.nextFind = now + (25 + rng() * 25) * MIN;
      if (!offline && !state.asleep && !state.explore) {
        giveItem(state, now, rng, events, 'Encontró en el escritorio');
        gainXp(state, 3, now, events);
      }
    }
  }
  announce(state, before, events);
  if (elapsed > HOUR) events.unshift({ say: voice.greeting(state, elapsed) });
  return events;
}

function scoreboard(state, id, pts, now) {
  const g = (state.memory.games[id] ||= { plays: 0, best: 0 });
  const record = pts > g.best;
  if (record && g.plays > 0) note(state, now, `Nuevo récord en ${C.GAMES[id].name}: ${pts}.`);
  g.plays += 1;
  g.best = Math.max(g.best, pts);
  return record;
}

// Saca una mascota según las probabilidades publicadas, sin las rarezas vetadas.
function draw(state, banned, now, rng) {
  const pool = Object.entries(C.RARITIES).filter(([id, r]) => r.weight && !banned.includes(id));
  let roll = rng() * pool.reduce((sum, [, r]) => sum + r.weight, 0);
  const rarity = (pool.find(([, r]) => (roll -= r.weight) < 0) || pool.at(-1))[0];
  if (rarity !== 'comun' && rarity !== 'raro') state.pity = 0;
  const id = voice.pick(Object.keys(C.SPECIES).filter((s) => C.SPECIES[s].rarity === rarity), rng);
  const isNew = !state.pets[id];
  state.pets[id] = (state.pets[id] || 0) + 1;
  const refund = isNew ? 0 : C.RARITIES[rarity].refund;
  state.chips += refund;
  if (isNew) note(state, now, `Llegó ${C.SPECIES[id].name} al hotel (${C.RARITIES[rarity].name.toLowerCase()}).`);
  return { id, rarity, isNew, refund };
}

const ACTIONS = {
  setup(state, { name, userName }, now) {
    const clean = String(name || '').trim().slice(0, 16);
    if (!clean) return { error: 'Ponle un nombre a tu mascota.' };
    const first = !state.name;
    state.name = clean;
    state.settings.userName = String(userName || '').trim().slice(0, 20);
    if (first) note(state, now, `Llegó un huevo. Se va a llamar ${clean}.`);
  },

  settings(state, patch) {
    if (typeof patch.quiet === 'boolean') state.settings.quiet = patch.quiet;
    if (Object.hasOwn(C.SIZES, patch.size)) state.settings.size = Number(patch.size);
    if (typeof patch.hotel === 'boolean') state.hotel.visible = patch.hotel;
  },

  pet(state, _, now, rng, events) {
    if (state.form === 'egg') {
      gainXp(state, 1, now, events);
      if (state.form === 'egg') events.push({ fx: 'wiggle', say: voice.pick(['...', '¡Toc, toc!', 'Se movió.'], rng) });
      return;
    }
    if (state.asleep) return void events.push({ fx: 'heart', say: 'zzz...' });
    state.memory.pets += 1;
    if (now - state.lastPet < PET_COOLDOWN) return void events.push({ fx: 'heart' });
    state.lastPet = now;
    state.stats.animo = clamp(state.stats.animo + 6);
    state.traits.mimoso += 1;
    events.push({ fx: 'heart', say: rng() < 0.4 ? voice.pick(['¡Jiji!', 'Más, más.', 'Prrr...'], rng) : undefined });
    gainXp(state, 1, now, events);
  },

  feed(state, { food }, now, rng, events) {
    const f = Object.hasOwn(C.FOODS, food) && C.FOODS[food];
    if (!f) return { error: 'Esa comida no existe.' };
    if (state.stats.hambre > 92) return { error: 'No tiene hambre ahora.' };
    if (state.chips < f.price) return { error: `Te faltan ${f.price - state.chips} monedas.` };
    state.chips -= f.price;
    state.stats.hambre = clamp(state.stats.hambre + f.fill);
    state.stats.higiene = clamp(state.stats.higiene - 3);
    state.traits.gloton += 1;
    const m = state.memory;
    m.foods[food] = (m.foods[food] || 0) + 1;
    let say = '¡Ñam!';
    if (food === state.tastes.like) {
      state.stats.animo = clamp(state.stats.animo + 12);
      say = '¡Mi comida favorita!';
      if (!m.knowsLike) note(state, now, `Descubriste su comida favorita: ${f.name}.`);
      m.knowsLike = true;
    } else if (food === state.tastes.dislike) {
      state.stats.animo = clamp(state.stats.animo - 8);
      say = 'Puaj. Esto no me gusta.';
      if (!m.knowsDislike) note(state, now, `Descubriste que no le gusta: ${f.name}.`);
      m.knowsDislike = true;
    }
    events.push({ fx: 'eat', say, food });
    gainXp(state, 4, now, events);
  },

  clean(state, _, now, rng, events) {
    if (state.stats.higiene > 90) return { error: 'Ya está impecable.' };
    state.stats.higiene = 100;
    state.memory.cleans += 1;
    state.traits.mimoso += 1;
    events.push({ fx: 'bubbles', say: '¡Reluciente!' });
    gainXp(state, 4, now, events);
  },

  sleep(state, _, now, rng, events) {
    if (state.asleep) {
      state.asleep = false;
      events.push({ say: state.stats.energia < 50 ? 'Cinco minutos más...' : '¡Arriba!' });
    } else {
      if (state.stats.energia > 95) return { error: 'No tiene nada de sueño.' };
      state.asleep = true;
      events.push({ say: 'Buenas noches.' });
    }
  },

  explore(state, _, now, rng, events) {
    if (state.stats.energia < 20) return { error: 'Está muy cansado para explorar.' };
    state.stats.energia = clamp(state.stats.energia - 12);
    state.explore = { until: now + EXPLORE_MS };
    events.push({ say: '¡Vuelvo en cinco minutos!' });
  },

  game(state, { id, score }, now, rng, events) {
    if (!Object.hasOwn(C.GAMES, id) || C.GAMES[id].window) return { error: 'Ese juego no existe.' };
    const pts = Math.floor(clamp(Number(score) || 0, 0, 999));
    if (state.stats.energia < 15) return { error: 'Necesita descansar antes de jugar.' };
    const record = scoreboard(state, id, pts, now);
    const chips = pts === 0 ? 0 : Math.min(25, 3 + Math.floor(pts / 2));
    state.chips += chips;
    state.stats.energia = clamp(state.stats.energia - 8);
    state.stats.animo = clamp(state.stats.animo + 14);
    state.traits.jugueton += 3;
    events.push({ fx: 'sparkle', say: record ? `¡Récord! ${pts} puntos.` : '¡Otra, otra!' });
    gainXp(state, 8, now, events);
    return { chips, record };
  },

  // Las oleadas duran varios minutos: la energía se gasta al empezar y el premio se cobra siempre, aunque se haya dormido.
  arenaStart(state) {
    if (state.stats.energia < 15) return { error: 'Tu mascota necesita descansar antes de jugar.' };
    state.stats.energia = clamp(state.stats.energia - 8);
    state.arena = true;
  },

  arenaEnd(state, { score, wave }, now, rng, events) {
    if (!state.arena) return { error: 'Esa partida ya se cobró.' };
    state.arena = false;
    const pts = Math.floor(clamp(Number(score) || 0, 0, 99999));
    const record = scoreboard(state, 'arena', pts, now);
    state.memory.wave = Math.max(state.memory.wave, Math.floor(clamp(Number(wave) || 0, 0, 999)));
    const chips = Math.min(240, Math.floor(pts / 8));
    const points = Web.reward(Math.floor(clamp(Number(wave) || 0, 0, 999)));
    state.runes.earned += points;
    state.chips += chips;
    state.stats.animo = clamp(state.stats.animo + 14);
    state.traits.jugueton += 5;
    events.push({ fx: 'sparkle', say: record ? `¡Récord en Oleadas! ${pts} puntos.` : '¡Qué batalla!' });
    gainXp(state, pts ? 14 : 0, now, events);
    return { chips, record, points };
  },

  // Paga un objetivo de La Fábrica, una sola vez aunque se empiece otra.
  factoryGoal(state, { id }, now, rng, events) {
    const g = Factory.GOALS.find((o) => o.id === id);
    if (!g) return { error: 'Ese objetivo no existe.' };
    if (state.factory.includes(id)) return { chips: 0 };
    state.factory.push(id);
    state.chips += g.coins;
    state.stats.animo = clamp(state.stats.animo + 5);
    if (id === 'cohete') { note(state, now, 'Lanzamos un cohete a la nube desde nuestra fábrica.'); events.push({ fx: 'sparkle', say: '¡Nuestro cohete llegó a la nube!' }); }
    return { chips: g.coins };
  },

  // Una prenda que soltó un monstruo. Las repetidas se cambian por monedas.
  wearFound(state, { id }, now) {
    if (!state.arena) return { error: 'No hay una partida en curso.' };
    if (!Object.hasOwn(Wear.ITEMS, id)) return { error: 'Esa prenda no existe.' };
    const { owned } = state.wear;
    const fresh = !owned[id];
    owned[id] = (owned[id] || 0) + 1;
    const { name, rarity } = Wear.ITEMS[id];
    const chips = fresh ? 0 : Wear.RARITY[rarity].dup;
    state.chips += chips;
    if (fresh && ['mitico', 'secreto', 'mega'].includes(rarity)) note(state, now, `Encontramos una prenda ${Wear.RARITY[rarity].name.toLowerCase()}: ${name}.`);
    return { fresh, chips, wear: state.wear };
  },

  // Se pone la prenda, o se la quita si ya la llevaba.
  wearPut(state, { id }) {
    if (!Object.hasOwn(Wear.ITEMS, id) || !state.wear.owned[id]) return { error: 'Todavía no tienes esa prenda.' };
    const { slot } = Wear.ITEMS[id];
    if (state.wear.on[slot] === id) delete state.wear.on[slot];
    else state.wear.on[slot] = id;
    return { wear: state.wear };
  },

  // Logros: cada uno paga una sola vez.
  trophy(state, { id }, now) {
    if (!Object.hasOwn(Trophies.ALL, id)) return { error: 'Ese logro no existe.' };
    if (state.trophies.includes(id)) return { coins: 0 };
    state.trophies.push(id);
    const { coins, name, tier } = Trophies.ALL[id];
    state.chips += coins;
    state.stats.animo = clamp(state.stats.animo + 4);
    if (tier === 'oro' || tier === 'diamante') note(state, now, `Ganamos el logro "${name}".`);
    return { coins };
  },

  // Desbloquea una runa de la telaraña.
  rune(state, { id }) {
    if (!Object.hasOwn(Web.NODES, id)) return { error: 'Esa runa no existe.' };
    const { nodes, earned } = state.runes;
    if (nodes.includes(id)) return { error: 'Ya tienes esa runa.' };
    if (!Web.reachable(nodes, id)) return { error: 'Primero desbloquea una runa que la toque.' };
    const lack = Web.spent(nodes) + Web.NODES[id].cost - earned;
    if (lack > 0) return { error: `Te faltan ${lack} puntos de runa.` };
    nodes.push(id);
    return { nodes: [...nodes], earned };
  },

  // Devuelve todos los puntos para repartirlos de nuevo.
  resetRunes(state) {
    state.runes.nodes = [];
    return { nodes: [], earned: state.runes.earned };
  },

  skin(state, { id }) {
    if (!ownsSkin(state, id)) return { error: 'Todavía no tienes esa mascota.' };
    state.skin = id;
  },

  // color es el de la bola: no dice qué trae, pero tres seguidas iguales aseguran raro o mejor.
  pull(state, { color } = {}, now, rng) {
    if (state.chips < C.PULL_PRICE) return { error: `Te faltan ${C.PULL_PRICE - state.chips} monedas. Gánalas en los minijuegos.` };
    state.chips -= C.PULL_PRICE;
    state.pulls += 1;
    state.pity += 1;
    const tint = Number.isInteger(color) && color >= 0 && color < C.BALLS.length ? color : null;
    const last = state.combo || { color: null, n: 0 };
    state.combo = tint === null ? { color: null, n: 0 } : { color: tint, n: last.color === tint ? last.n + 1 : 1 };
    const combo = state.combo.n >= C.COMBO;
    if (combo) state.combo = { color: null, n: 0 };
    const banned = state.pity >= C.PITY ? ['comun', 'raro'] : combo ? ['comun'] : [];
    const prize = { ...draw(state, banned, now, rng), combo };
    const luck = rng();
    if (luck > 1 - C.LUCK.doble) prize.extra = draw(state, [], now, rng);
    else if (luck > 1 - C.LUCK.doble - C.LUCK.lluvia) {
      prize.rain = 10 + Math.floor(rng() * 31);
      state.chips += prize.rain;
    }
    return prize;
  },

  openRoom(state) {
    const room = C.ROOMS[state.hotel.rooms];
    if (!room) return { error: 'Ya abriste todas las habitaciones.' };
    if (state.chips < room.price) return { error: `Te faltan ${room.price - state.chips} monedas.` };
    state.chips -= room.price;
    state.hotel.rooms += 1;
  },

  collect(state) {
    const coins = Math.floor(state.hotel.coins);
    if (!coins) return { error: 'Todavía no hay monedas.' };
    state.hotel.coins -= coins;
    state.chips += coins;
    state.memory.collects += 1;
    return { coins };
  },

  // kind: 'mission', 'medal' o 'bonus' (las tres misiones del día).
  claim(state, { kind, id }, now, rng, events) {
    const all = goals(state);
    let pay;
    if (kind === 'bonus' && all.bonus) {
      state.daily.bonus = true;
      pay = C.ALL_DONE;
      state.chips += pay;
      events.push({ fx: 'sparkle', say: '¡Hicimos todo lo de hoy!' });
    } else if (kind === 'mission' && all.missions.find((m) => m.id === id)?.ready) {
      pay = payMission(state, state.daily.list.find((m) => m.id === id));
    } else if (kind === 'medal' && all.medals.find((m) => m.id === id)?.ready) {
      const m = all.medals.find((x) => x.id === id);
      pay = m.pay;
      state.chips += pay;
      state.medals[id] = m.got + 1;
      note(state, now, `Logro ${['de bronce', 'de plata', 'de oro'][m.got]}: ${C.MEDALS[id].name}.`);
      events.push({ fx: 'evolve', say: `¡${C.MEDALS[id].name}!` });
    } else return { error: 'Todavía no está lista.' };
    return { pay };
  },

  addSkin(state, { name, png, eyes }, now, rng, events) {
    if (typeof png !== 'string' || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(png) || png.length > 60000) return { error: 'La imagen no es válida.' };
    if (state.customs.length >= C.MAX_CUSTOMS) return { error: `Puedes tener hasta ${C.MAX_CUSTOMS} mascotas propias. Borra una primero.` };
    const okEye = (e) => Array.isArray(e) && e.length === 4 && e.every((n) => Number.isInteger(n) && n >= 0 && n <= 64);
    const custom = {
      id: `propia-${now}-${Math.floor(rng() * 1e6)}`,
      name: String(name || '').trim().slice(0, 16) || 'Mi mascota',
      png,
      eyes: Array.isArray(eyes) ? eyes.filter(okEye).slice(0, 4) : [],
    };
    state.customs.push(custom);
    state.skin = custom.id;
    note(state, now, `Cambió de aspecto: ${custom.name}.`);
    events.push({ fx: 'evolve', say: '¡Mírame! ¿Qué tal me veo?' });
  },

  removeSkin(state, { id }) {
    state.customs = state.customs.filter((c) => c.id !== id);
    if (state.skin === id) state.skin = C.START;
  },

  buy(state, { id }) {
    const d = Object.hasOwn(C.DECOR, id) && C.DECOR[id];
    if (!d) return { error: 'Ese objeto no existe.' };
    if (!state.owned.includes(id)) {
      if (state.chips < d.price) return { error: `Te faltan ${d.price - state.chips} monedas.` };
      state.chips -= d.price;
      state.owned.push(id);
      state.room[d.slot] = id;
      return;
    }
    if (state.room[d.slot] !== id) state.room[d.slot] = id;
    else if (!C.REQUIRED_SLOTS.includes(d.slot)) delete state.room[d.slot];
  },
};

const ANYTIME = ['wearFound', 'wearPut', 'trophy', 'setup', 'settings', 'buy', 'skin', 'addSkin', 'removeSkin', 'pull', 'openRoom', 'collect', 'arenaEnd', 'claim', 'rune', 'resetRunes', 'factoryGoal'];
const WHILE_ASLEEP = ['pet', 'sleep'];

function act(state, action, payload = {}, now = Date.now(), rng = Math.random) {
  const events = [];
  if (!Object.hasOwn(ACTIONS, action)) return { error: 'Acción desconocida.', events };
  if (!ANYTIME.includes(action)) {
    if (state.form === 'egg' && action !== 'pet') return { error: 'Primero tiene que nacer. ¡Dale calor!', events };
    if (state.explore) return { error: 'Está explorando. Vuelve pronto.', events };
    if (state.asleep && !WHILE_ASLEEP.includes(action)) return { error: 'Está durmiendo.', events };
  }
  newDay(state, now, rng);
  const before = goals(state);
  const result = ACTIONS[action](state, payload || {}, now, rng, events) || {};
  if (!result.error) announce(state, before, events);
  return { ...result, events };
}

module.exports = { create, migrate, tick, act, goals, dominant, EXPLORE_MS };
