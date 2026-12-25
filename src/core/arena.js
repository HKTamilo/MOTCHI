// Oleadas: tu mascota contra los bugs. Reglas puras: misma semilla y mismas teclas, misma partida.
// Daño de un golpe = (daño del arma + fichas) × multi. El multi sale de la mano que forman tus armas y de los comodines.
(() => {
  const SLOTS = 6;
  const MAX_JOKERS = 5;
  const RANKS = [2, 10];
  const REROLL = 2;

  const SUITS = { corazon: 'Corazones', diamante: 'Diamantes', trebol: 'Tréboles', pica: 'Picas' };
  const SUIT_IDS = Object.keys(SUITS);

  // Familias: con 2 armas de una familia se activa su primer bono y con 4 el segundo.
  const FAMILIES = {
    fuego: { name: 'Fuego', two: 'Todos tus golpes queman', four: 'La quemadura hace el doble' },
    frio: { name: 'Frío', two: 'Tus golpes pueden enfriar, y lo frío recibe 25 % más', four: 'Enfrían el doble de veces, y lo frío recibe 50 % más' },
    voltaje: { name: 'Voltaje', two: '15 % de que un golpe salte a otro enemigo', four: '35 % de que un golpe salte a otro enemigo' },
    filo: { name: 'Filo', two: '+15 % de golpes críticos', four: 'Además, los críticos hacen ×3' },
    maquina: { name: 'Máquina', two: 'Atacas 15 % más rápido', four: 'Atacas 40 % más rápido' },
    impacto: { name: 'Impacto', two: 'Explosiones y golpes 25 % más grandes', four: '50 % más grandes, y todo empuja' },
  };
  // Dúos: dos armas que juntas hacen algo nuevo.
  const DUOS = {
    tormenta: { name: 'Tormenta de fuego', pair: ['ventilador', 'soplete'], text: 'El ventilador quema y llega más lejos' },
    superconductor: { name: 'Superconductor', pair: ['hielo', 'wifi'], text: 'El wifi salta a 4 más y hace el doble a lo frío' },
    centinela: { name: 'Centinela', pair: ['torreta', 'laser'], text: 'Las torretas disparan láser que atraviesa' },
    bombardeo: { name: 'Bombardeo', pair: ['correo', 'misil'], text: 'Un misil más, y explosiones más grandes' },
    implosion: { name: 'Implosión', pair: ['agujero', 'mina'], text: 'El agujero negro explota al cerrarse' },
    sierras: { name: 'Jaula de sierras', pair: ['escudo', 'disco'], text: 'Dos escudos más, y giran más lejos' },
  };

  // kind: shot dispara, area golpea alrededor, whip golpea cerca del blanco, chain salta entre enemigos,
  // turret coloca torretas, mine deja minas, strike cae del cielo, orbit gira a tu alrededor.
  const WEAPONS = {
    cursor: { name: 'Cursor', text: 'Dispara rápido al más cercano', tags: ['filo', 'maquina'], kind: 'shot', dmg: 6, cd: 0.5, range: 150, price: 7 },
    teclado: { name: 'Teclado', text: 'Lanza 4 teclas en abanico', tags: ['maquina', 'impacto'], kind: 'shot', dmg: 4, cd: 1, range: 105, count: 4, spread: 0.6, price: 8 },
    laser: { name: 'Láser USB', text: 'Atraviesa a todos en línea', tags: ['voltaje', 'filo'], kind: 'shot', dmg: 9, cd: 1.05, range: 190, pierce: 99, speed: 420, price: 9 },
    ventilador: { name: 'Ventilador', text: 'Golpea a todos a tu alrededor', tags: ['frio', 'impacto'], kind: 'area', dmg: 6, cd: 0.7, range: 50, price: 8 },
    cable: { name: 'Látigo de red', text: 'Golpe fuerte de cerca que empuja', tags: ['voltaje', 'filo'], kind: 'whip', dmg: 13, cd: 0.85, range: 62, radius: 26, push: 26, price: 8 },
    correo: { name: 'Correo bomba', text: 'Explota al chocar', tags: ['fuego', 'impacto'], kind: 'shot', dmg: 11, cd: 1.5, range: 165, blast: 34, speed: 170, price: 10 },
    wifi: { name: 'Wifi', text: 'Rayo que salta a 4 enemigos', tags: ['voltaje', 'maquina'], kind: 'chain', dmg: 7, cd: 1.05, range: 130, jumps: 4, price: 10 },
    hielo: { name: 'Refrigerante', text: 'Enfría: los enemigos van más lentos', tags: ['frio', 'maquina'], kind: 'shot', dmg: 5, cd: 0.65, range: 140, slow: 1.6, price: 8 },
    torreta: { name: 'Torreta', text: 'Coloca torretas que disparan solas', tags: ['maquina', 'fuego'], kind: 'turret', dmg: 5, cd: 4.5, range: 150, life: 11, price: 10 },
    soplete: { name: 'Soplete', text: 'Llamarada corta que quema a todos', tags: ['fuego', 'maquina'], kind: 'shot', dmg: 3.5, cd: 0.3, range: 64, speed: 170, jitter: 0.3, pierce: 99, burn: 0.2, price: 9 },
    disco: { name: 'Disco duro', text: 'Sierra que va y vuelve', tags: ['filo', 'impacto'], kind: 'shot', dmg: 8, cd: 1.3, range: 120, speed: 210, pierce: 99, back: true, price: 9 },
    escudo: { name: 'Antivirus', text: 'Dos escudos giran a tu alrededor', tags: ['frio', 'voltaje'], kind: 'orbit', dmg: 4, cd: 0.25, range: 42, orbs: 2, price: 9 },
    mina: { name: 'Bomba lógica', text: 'Deja minas que explotan al pisarlas', tags: ['fuego', 'impacto'], kind: 'mine', dmg: 15, cd: 1.7, range: 200, blast: 42, life: 14, price: 9 },
    nube: { name: 'Nube negra', text: 'Cae un rayo sobre un enemigo al azar', tags: ['voltaje', 'impacto'], kind: 'strike', dmg: 12, cd: 1.1, range: 170, blast: 26, price: 10 },
    misil: { name: 'Descarga', text: 'Dos misiles que persiguen', tags: ['fuego', 'maquina'], kind: 'shot', dmg: 7, cd: 1.6, range: 200, count: 2, spread: 1.4, speed: 165, home: 5, blast: 20, price: 11 },
    agujero: { name: 'Agujero negro', text: 'Atrae a los enemigos y los muele', tags: ['frio', 'impacto'], kind: 'shot', dmg: 4, cd: 3.4, range: 150, speed: 55, life: 2.6, pull: 74, price: 12 },
  };
  const MAX_TIER = 6;

  const HANDS = {
    alta: { name: 'Carta alta', mult: 1 },
    par: { name: 'Par', mult: 1.2 },
    doble: { name: 'Doble par', mult: 1.4 },
    trio: { name: 'Trío', mult: 1.6 },
    escalera: { name: 'Escalera', mult: 2.1 },
    color: { name: 'Color', mult: 2.1 },
    full: { name: 'Full', mult: 2.3 },
    poker: { name: 'Póker', mult: 2.7 },
    real: { name: 'Escalera de color', mult: 3.5 },
  };
  const PAIRS = ['par', 'doble', 'trio', 'full', 'poker'];

  // apply se ejecuta de izquierda a derecha: por eso importa el orden de los comodines.
  // n es lo que el comodín lleva acumulado.
  const JOKERS = {
    ficha: { name: 'Ficha gorda', text: '+3 fichas', rarity: 'comun', price: 5, apply: (s) => { s.chips += 3; } },
    cafe: { name: 'Café doble', text: 'Atacas 18 % más rápido', rarity: 'comun', price: 6, apply: (s) => { s.haste += 0.18; } },
    patines: { name: 'Patines', text: '+14 % de velocidad', rarity: 'comun', price: 5, apply: (s) => { s.speed *= 1.14; } },
    bateria: { name: 'Batería extra', text: '+12 de vida máxima', rarity: 'comun', price: 5, apply: (s) => { s.max += 12; } },
    funda: { name: 'Funda', text: '+4 de armadura', rarity: 'comun', price: 5, apply: (s) => { s.armor += 4; } },
    iman: { name: 'Imán', text: 'Atraes monedas desde muy lejos', rarity: 'comun', price: 4, apply: (s) => { s.pickup *= 2.4; } },
    corazones: { name: 'Bugambilia', text: '+0.2 multi por cada arma de corazones', rarity: 'comun', price: 6, suit: 'corazon' },
    diamantes: { name: 'Pixel de oro', text: '+0.2 multi por cada arma de diamantes', rarity: 'comun', price: 6, suit: 'diamante' },
    treboles: { name: 'Trébol digital', text: '+0.2 multi por cada arma de tréboles', rarity: 'comun', price: 6, suit: 'trebol' },
    picas: { name: 'Pica hierro', text: '+0.2 multi por cada arma de picas', rarity: 'comun', price: 6, suit: 'pica' },
    gemelos: { name: 'Gemelos', text: '+0.6 multi si tu mano tiene un par o mejor', rarity: 'comun', price: 6, apply: (s, run) => { if (PAIRS.includes(s.hand)) s.mult += 0.6; } },
    critico: { name: 'Ojo de halcón', text: '+15 % de golpes críticos (×2)', rarity: 'raro', price: 7, apply: (s) => { s.crit += 0.15; } },
    banquero: { name: 'Banquero', text: 'Puedes ganar 5 monedas más de interés', rarity: 'raro', price: 6, apply: (s) => { s.interest += 5; } },
    ahorrista: { name: 'Chanchito', text: '+0.02 multi por moneda que guardes (máx. +1)', rarity: 'raro', price: 7, apply: (s, run) => { s.mult += Math.min(1, run.coins * 0.02); } },
    contador: { name: 'Contador', text: 'Acumula +0.01 multi cada 6 enemigos', rarity: 'raro', price: 8, grows: true, apply: (s, run, n) => { s.mult += Math.floor(n / 6) * 0.01; }, onKill: (j) => { j.n += 1; } },
    racha: { name: 'Racha', text: 'Acumula +0.02 multi por enemigo (máx. +2). Si te golpean, vuelve a cero', rarity: 'raro', price: 7, grows: true, apply: (s, run, n) => { s.mult += Math.min(2, n * 0.02); }, onKill: (j) => { j.n += 1; }, onHurt: (j) => { j.n = 0; } },
    explorador: { name: 'Explorador', text: 'Acumula +0.12 multi por cofre que abras', rarity: 'raro', price: 7, grows: true, apply: (s, run, n) => { s.mult += n * 0.12; }, onChest: (j) => { j.n += 1; } },
    reciclador: { name: 'Reciclador', text: 'Acumula +0.3 multi por cada carta que vendas', rarity: 'raro', price: 7, grows: true, apply: (s, run, n) => { s.mult += n * 0.3; }, onSell: (j) => { j.n += 1; } },
    vampiro: { name: 'Vampiro', text: 'Te cura 1 cada 9 enemigos', rarity: 'raro', price: 7, apply: () => {}, onKill: (j, run) => { j.n += 1; if (j.n % 9 === 0) heal(run, 1); } },
    minimalista: { name: 'Minimalista', text: '+0.45 multi por cada espacio de arma vacío', rarity: 'epico', price: 8, apply: (s, run) => { s.mult += (SLOTS - run.weapons.length) * 0.45; } },
    club: { name: 'Club de comodines', text: '+0.2 multi por cada comodín que tengas', rarity: 'epico', price: 8, apply: (s, run) => { s.mult += run.jokers.length * 0.2; } },
    surtido: { name: 'Surtido', text: '×1.5 multi con 4 o más armas, todas distintas', rarity: 'epico', price: 10, apply: (s, run) => { if (run.weapons.length > 3 && new Set(run.weapons.map((w) => w.id)).size === run.weapons.length) s.mult *= 1.5; } },
    monocromo: { name: 'Monocromo', text: '×1.6 multi si tu mano es color o escalera', rarity: 'epico', price: 10, apply: (s) => { if (['color', 'escalera', 'real'].includes(s.hand)) s.mult *= 1.6; } },
    cristal: { name: 'Cristal', text: '×2 multi. Al terminar cada oleada, 1 en 6 de romperse', rarity: 'legendario', price: 11, apply: (s) => { s.mult *= 2; } },
    espejo: { name: 'Espejo', text: 'Copia al comodín de su derecha', rarity: 'legendario', price: 11 },
  };
  for (const j of Object.values(JOKERS)) if (j.suit) j.apply = (s, run) => { s.mult += 0.2 * run.weapons.filter((w) => w.suit === j.suit).length; };
  const JOKER_ODDS = { comun: 55, raro: 29, epico: 12, legendario: 4 };

  // Retoques: cambian una carta que ya tienes, o suben de nivel tu mano.
  const TWEAKS = {
    sube: { name: 'Uno más', text: 'Sube 1 el número de un arma', price: 3, target: true },
    baja: { name: 'Uno menos', text: 'Baja 1 el número de un arma', price: 3, target: true },
    corazon: { name: 'Tinta roja', text: 'Pasa un arma a corazones', price: 4, target: true },
    diamante: { name: 'Tinta naranja', text: 'Pasa un arma a diamantes', price: 4, target: true },
    trebol: { name: 'Tinta verde', text: 'Pasa un arma a tréboles', price: 4, target: true },
    pica: { name: 'Tinta azul', text: 'Pasa un arma a picas', price: 4, target: true },
    ensayo: { name: 'Ensayo', text: '+0.25 multi para siempre cuando juegues tu mano actual', price: 6 },
  };

  // move: chase persigue, shoot guarda distancia y dispara, charge embiste, boss hace de todo.
  const FOES = {
    bug: { name: 'Carroñero', hp: 9, dmg: 4, speed: 40, r: 9, move: 'chase', from: 1, weight: 10 },
    spam: { name: 'Carta maldita', hp: 5, dmg: 3, speed: 62, r: 8, move: 'chase', from: 2, weight: 7 },
    gusano: { name: 'Devorador', hp: 30, dmg: 7, speed: 25, r: 11, move: 'chase', from: 3, weight: 5, coins: 2 },
    popup: { name: 'Vigía', hp: 13, dmg: 5, speed: 34, r: 10, move: 'shoot', from: 4, weight: 4, coins: 2 },
    virus: { name: 'Peste', hp: 20, dmg: 5, speed: 46, r: 10, move: 'chase', from: 5, weight: 5, splits: true },
    troyano: { name: 'Troyano', hp: 40, dmg: 10, speed: 30, r: 12, move: 'charge', from: 7, weight: 3, coins: 3 },
    ventana: { name: 'Ventana Eterna', title: 'La que nunca se cierra', hp: 330, dmg: 8, speed: 30, r: 28, move: 'boss', boss: true },
    kernel: { name: 'Kernel Rojo', title: 'El corazón podrido del sistema', hp: 430, dmg: 10, speed: 36, r: 27, move: 'boss', boss: true },
    pantallazo: { name: 'Pantallazo Azul', title: 'El último error', hp: 560, dmg: 12, speed: 40, r: 27, move: 'boss', boss: true },
  };

  // Cada mapa dura cuatro oleadas y termina en un jefe.
  const MAPS = [
    { id: 'placa', name: 'Placa madre', w: 1500, h: 1100, blocks: 38, boss: 'ventana' },
    { id: 'papelera', name: 'Papelera de reciclaje', w: 1800, h: 1200, blocks: 54, boss: 'kernel' },
    { id: 'nube', name: 'La nube', w: 2100, h: 1400, blocks: 60, boss: 'pantallazo' },
  ];

  // Corruptos: enemigos de élite. Aparecen desde la oleada 6 y cada vez hay más.
  const ELITES = {
    veloz: { name: 'Veloz', color: '#ffd23d', speed: 1.55, hp: 2 },
    blindado: { name: 'Blindado', color: '#7db4ff', speed: 0.9, hp: 3.4 },
    explosivo: { name: 'Explosivo', color: '#ff5a2e', speed: 1.1, hp: 2.2 },
  };
  // Los mapas se repiten para siempre; cada vuelta son tres mapas y tres jefes.
  const mapOf = (wave) => MAPS[Math.floor((wave - 1) / 4) % MAPS.length];
  const lapOf = (wave) => Math.floor((wave - 1) / (4 * MAPS.length)) + 1;

  // ---------- Azar repetible ----------
  function rnd(run) {
    run.rng = (run.rng + 0x6d2b79f5) | 0;
    let t = Math.imul(run.rng ^ (run.rng >>> 15), 1 | run.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const between = (run, lo, hi) => lo + rnd(run) * (hi - lo);
  const pick = (run, list) => list[Math.floor(rnd(run) * list.length)];
  function weighted(run, entries) {
    let roll = rnd(run) * entries.reduce((sum, [, w]) => sum + w, 0);
    return (entries.find(([, w]) => (roll -= w) < 0) || entries.at(-1))[0];
  }
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

  // ---------- Mano y multi ----------
  function hand(weapons) {
    const count = {};
    const suits = {};
    for (const w of weapons) {
      count[w.rank] = (count[w.rank] || 0) + 1;
      suits[w.suit] = (suits[w.suit] || 0) + 1;
    }
    const isStraight = (cards) => {
      const have = new Set(cards.map((w) => w.rank));
      return [...have].some((r) => [1, 2, 3, 4].every((k) => have.has(r + k)));
    };
    const flush = Object.keys(suits).find((s) => suits[s] >= 5);
    if (flush && isStraight(weapons.filter((w) => w.suit === flush))) return 'real';
    const groups = Object.values(count).sort((a, b) => b - a);
    if (groups[0] >= 4) return 'poker';
    if (groups[0] === 3 && groups[1] >= 2) return 'full';
    if (flush) return 'color';
    if (isStraight(weapons)) return 'escalera';
    if (groups[0] === 3) return 'trio';
    if (groups[0] === 2) return groups[1] === 2 ? 'doble' : 'par';
    return 'alta';
  }

  function synergies(weapons) {
    const count = {};
    const level = {};
    const duos = {};
    for (const id of Object.keys(FAMILIES)) {
      count[id] = weapons.filter((w) => WEAPONS[w.id].tags.includes(id)).length;
      level[id] = count[id] >= 4 ? 2 : count[id] >= 2 ? 1 : 0;
    }
    for (const [id, d] of Object.entries(DUOS)) duos[id] = d.pair.every((k) => weapons.some((w) => w.id === k));
    return { count, level, duos };
  }

  function stats(run) {
    const id = hand(run.weapons);
    const s = { hand: id, chips: 0, mult: HANDS[id].mult + (run.levels[id] || 0) * 0.25, haste: 1, speed: 82, max: 30, armor: 0, crit: 0.05, pickup: 34, interest: 5 };
    Object.assign(s, synergies(run.weapons));
    s.haste += [0, 0.15, 0.4][s.level.maquina];
    s.crit += s.level.filo ? 0.15 : 0;
    s.critMult = s.level.filo > 1 ? 3 : 2;
    s.reach = [1, 1.25, 1.5][s.level.impacto];
    run.jokers.forEach((j, i) => {
      let from = i;
      while (run.jokers[from] && run.jokers[from].id === 'espejo') from++; // varios espejos seguidos copian al mismo
      const real = run.jokers[from];
      if (real) JOKERS[real.id].apply(s, run, real.n);
    });
    s.mult = Math.round(s.mult * 100) / 100;
    return s;
  }

  const tell = (run, hook) => { for (const j of run.jokers) JOKERS[j.id][hook]?.(j, run); };
  const tierPower = (tier) => 1.65 ** (tier - 1);
  const weaponChips = (w) => (WEAPONS[w.id].dmg + w.rank * 0.25) * tierPower(w.tier);
  const damage = (w, s) => (weaponChips(w) + s.chips) * s.mult;

  function heal(run, n) {
    run.hero.hp = Math.min(run.hero.max, run.hero.hp + n);
  }

  // ---------- Partida ----------
  const newWeapon = (run, id) => ({ id, suit: pick(run, SUIT_IDS), rank: RANKS[0] + Math.floor(rnd(run) * (RANKS[1] - RANKS[0] + 1)), tier: 1, cd: 0 });

  function create({ seed }) {
    const run = {
      v: 1, seed, rng: seed | 0, phase: 'pick', wave: 0, time: 0, clock: 0, coins: 0, kills: 0, key: 1, rerolls: 0,
      hero: { x: 0, y: 0, hp: 30, max: 30, safe: 0, dir: 1, moving: false },
      weapons: [], jokers: [], levels: {}, offers: [], map: null, foes: [], shots: [], darts: [], loot: [], turrets: [], mines: [], chests: [],
      spawnIn: 0, best: 0,
    };
    const pool = ['cursor', 'teclado', 'cable', 'hielo', 'ventilador', 'torreta', 'soplete', 'disco', 'escudo', 'nube'];
    while (run.offers.length < 3) run.offers.push({ type: 'weapon', price: 0, card: newWeapon(run, pool.splice(Math.floor(rnd(run) * pool.length), 1)[0]) });
    return run;
  }

  function buildMap(run) {
    const base = mapOf(run.wave);
    const map = { id: base.id, name: base.name, w: base.w, h: base.h, blocks: [] };
    for (let i = 0; i < 900 && map.blocks.length < base.blocks; i++) {
      const b = { w: Math.round(between(run, 3, 10)) * 8, h: Math.round(between(run, 3, 7)) * 8, look: Math.floor(rnd(run) * 3) };
      b.x = Math.round(between(run, 40, map.w - b.w - 40));
      b.y = Math.round(between(run, 40, map.h - b.h - 40));
      const nearStart = Math.abs(b.x + b.w / 2 - map.w / 2) < 110 && Math.abs(b.y + b.h / 2 - map.h / 2) < 90;
      const clear = map.blocks.every((o) => b.x > o.x + o.w + 44 || o.x > b.x + b.w + 44 || b.y > o.y + o.h + 44 || o.y > b.y + b.h + 44);
      if (clear && !nearStart) map.blocks.push(b);
    }
    run.map = map;
    run.hero.x = map.w / 2;
    run.hero.y = map.h / 2;
  }

  // Empuja un círculo fuera de los bloques y de los bordes. Devuelve si chocó.
  function collide(map, o, r) {
    let touched = false;
    for (const b of map.blocks) {
      const nx = clamp(o.x, b.x, b.x + b.w);
      const ny = clamp(o.y, b.y, b.y + b.h);
      const dx = o.x - nx;
      const dy = o.y - ny;
      const d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      touched = true;
      if (d2 > 0) {
        const d = Math.sqrt(d2);
        o.x = nx + (dx / d) * r;
        o.y = ny + (dy / d) * r;
      } else { // el centro quedó dentro: sale por el lado más cercano
        const sides = [[o.x - b.x, () => { o.x = b.x - r; }], [b.x + b.w - o.x, () => { o.x = b.x + b.w + r; }], [o.y - b.y, () => { o.y = b.y - r; }], [b.y + b.h - o.y, () => { o.y = b.y + b.h + r; }]];
        sides.sort((a, c) => a[0] - c[0])[0][1]();
      }
    }
    o.x = clamp(o.x, r, map.w - r);
    o.y = clamp(o.y, r, map.h - r);
    return touched;
  }

  const inBlock = (map, x, y, r = 0) => map.blocks.some((b) => x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r);

  function spotNear(run, lo, hi, r) {
    const h = run.hero;
    for (let i = 0; i < 60; i++) {
      const a = between(run, 0, Math.PI * 2);
      const d = between(run, lo, hi);
      const p = { x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d };
      if (p.x > r && p.y > r && p.x < run.map.w - r && p.y < run.map.h - r && !inBlock(run.map, p.x, p.y, r)) return p;
    }
    return null;
  }

  const isBossWave = (wave) => wave % 4 === 0;
  const waveTime = (wave) => Math.min(45, 24 + wave * 2);
  // Hasta la 12 crece suave; después cada oleada multiplica, así que ninguna partida es eterna.
  const toughness = (wave) => (1 + 0.3 * (wave - 1) + 0.045 * (wave - 1) ** 2) * 1.07 ** Math.max(0, wave - 12);

  function startWave(run) {
    run.wave += 1;
    if (!run.map || (run.wave - 1) % 4 === 0) buildMap(run);
    Object.assign(run, { phase: 'wave', foes: [], shots: [], darts: [], loot: [], turrets: [], mines: [], chests: [], offers: [], spawnIn: 0.6, time: waveTime(run.wave), clock: 0 });
    run.hero.max = stats(run).max;
    run.hero.hp = run.hero.max;
    run.hero.safe = 1;
    for (const w of run.weapons) w.cd = between(run, 0.1, 0.6);
    for (let i = 0; i < 3; i++) {
      const p = spotNear(run, 300, 720, 14);
      if (p) run.chests.push(p);
    }
    if (isBossWave(run.wave)) {
      for (let i = 0; i < Math.min(3, lapOf(run.wave)); i++) { // un jefe más por cada vuelta
        const p = spotNear(run, 190, 260, 26) || { x: run.hero.x, y: run.hero.y - 200 };
        spawn(run, i ? MAPS[(MAPS.indexOf(mapOf(run.wave)) + i) % MAPS.length].boss : mapOf(run.wave).boss, p);
      }
    }
  }

  function spawn(run, id, p, extra = {}) {
    const base = FOES[id];
    const hp = Math.round(base.hp * toughness(run.wave));
    const foe = { key: run.key++, id, x: p.x, y: p.y, hp, max: hp, r: base.r, cd: between(run, 1, 2.2), slow: 0, rush: 0, dx: 0, dy: 0, side: rnd(run) < 0.5 ? 1 : -1, bite: 0, burn: 0, ...extra };
    run.foes.push(foe);
    return foe;
  }

  // sub marca los golpes que nacen de otro golpe (quemadura, chispa): no encadenan más efectos.
  function hurtFoe(run, foe, amount, s, events, { sub = false, look = '', burn = 0 } = {}) {
    if (foe.hp <= 0) return;
    const crit = !sub && rnd(run) < s.crit;
    let k = crit ? s.critMult : 1;
    if (foe.slow > 0) k *= [1, 1.25, 1.5][s.level.frio];
    if (foe.elite === 'blindado') k *= 0.7;
    const n = Math.max(1, Math.round(amount * k));
    foe.hp -= n;
    run.best = Math.max(run.best, n);
    events.push({ t: 'hit', x: foe.x, y: foe.y - foe.r, n, crit, key: foe.key, look });
    if (!sub) {
      const heat = Math.max(burn, [0, 0.12, 0.24][s.level.fuego]);
      if (heat) { foe.heat = Math.max(foe.burn > 0 ? foe.heat : 0, amount * heat); foe.burn = 2; foe.tick ??= 0.5; }
      if (s.level.frio && rnd(run) < 0.2 * s.level.frio) foe.slow = Math.max(foe.slow, 1.2);
      if (s.level.voltaje && rnd(run) < [0, 0.15, 0.35][s.level.voltaje]) {
        const other = closest(run.foes, foe, 80, [foe.key]);
        if (other) {
          events.push({ t: 'chain', points: [{ x: foe.x, y: foe.y }, { x: other.x, y: other.y }] });
          hurtFoe(run, other, amount * 0.5, s, events, { sub: true, look: 'wifi' });
        }
      }
    }
    if (foe.hp > 0) return;
    const base = FOES[foe.id];
    run.kills += 1;
    tell(run, 'onKill');
    events.push({ t: 'die', x: foe.x, y: foe.y, id: foe.id });
    if (foe.elite === 'explosivo') for (let i = 0; i < 8; i++) dart(run, foe, (i / 8) * Math.PI * 2, 80, base.dmg * 0.7);
    const coins = base.boss ? 12 : foe.elite ? 4 : foe.child ? 0 : rnd(run) < 0.36 ? base.coins || 1 : 0;
    for (let i = 0; i < coins; i++) run.loot.push({ x: foe.x + between(run, -9, 9) * (base.boss ? 3 : 1), y: foe.y + between(run, -9, 9) * (base.boss ? 3 : 1), n: 1 });
    if (base.splits && !foe.child) {
      for (const d of [-1, 1]) spawn(run, foe.id, { x: foe.x + d * 9, y: foe.y }, { child: true, r: 6, hp: Math.ceil(foe.max * 0.35), max: Math.ceil(foe.max * 0.35) });
    }
  }

  function explode(run, x, y, r, dmg, s, events, look) {
    for (const f of [...run.foes]) if (near(f, { x, y }, r + f.r)) hurtFoe(run, f, dmg, s, events, { look });
    events.push({ t: 'blast', x, y, r, look });
  }

  function hurtHero(run, amount, s, events) {
    const h = run.hero;
    if (h.safe > 0 || run.phase !== 'wave') return;
    const grow = 1 + (run.wave - 1) * 0.09 + Math.max(0, run.wave - 12) * 0.08;
    const n = Math.max(1, Math.round((amount * grow * 12) / (12 + s.armor)));
    h.hp -= n;
    h.safe = 0.45;
    tell(run, 'onHurt');
    events.push({ t: 'ouch', x: h.x, y: h.y, n });
    if (h.hp <= 0) {
      h.hp = 0;
      run.phase = 'lost';
      events.push({ t: 'lost' });
    }
  }

  const near = (a, b, r) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r;
  function closest(foes, p, range, skip) {
    let best = null;
    let bestD = Infinity;
    for (const f of foes) {
      if (f.hp <= 0 || (skip && skip.includes(f.key))) continue;
      const d = Math.hypot(f.x - p.x, f.y - p.y) - f.r;
      if (d < range && d < bestD) { best = f; bestD = d; }
    }
    return best;
  }

  // Las armas flotan alrededor de la mascota: desde ahí salen los disparos.
  function hold(run, i) {
    const n = run.weapons.length;
    const a = n === 1 ? 0 : (i / n) * Math.PI * 2 - Math.PI / 2;
    return { x: run.hero.x + Math.cos(a) * 27, y: run.hero.y - 5 + Math.sin(a) * 21 };
  }

  // Posición de cada escudo del Antivirus.
  function orbs(run, i, s) {
    const base = WEAPONS[run.weapons[i].id];
    const n = base.orbs + (s.duos.sierras ? 2 : 0);
    const r = base.range * (s.duos.sierras ? 1.25 : 1) * s.reach;
    return Array.from({ length: n }, (_, k) => {
      const a = run.clock * 2.8 + i + (k / n) * Math.PI * 2;
      return { x: run.hero.x + Math.cos(a) * r, y: run.hero.y + Math.sin(a) * r };
    });
  }

  function fire(run, i, s, events) {
    const w = run.weapons[i];
    const base = WEAPONS[w.id];
    const h = run.hero;
    const dmg = damage(w, s);
    const look = w.id;
    if (base.kind === 'orbit') {
      const list = orbs(run, i, s);
      for (const f of [...run.foes]) if (list.some((o) => near(f, o, f.r + 8))) hurtFoe(run, f, dmg, s, events, { look });
      return true;
    }
    if (base.kind === 'turret' || base.kind === 'mine') {
      if (!run.foes.length) return false;
      if (base.kind === 'turret') run.turrets.push({ x: h.x, y: h.y, life: base.life, cd: 0.3, dmg, range: base.range });
      else run.mines.push({ x: h.x, y: h.y, life: base.life, arm: 0.35, dmg, blast: base.blast });
      events.push({ t: 'turret', x: h.x, y: h.y });
      return true;
    }
    if (base.kind === 'strike') {
      const near170 = run.foes.filter((f) => f.hp > 0 && near(f, h, base.range + f.r));
      if (!near170.length) return false;
      const f = pick(run, near170);
      events.push({ t: 'strike', x: f.x, y: f.y });
      explode(run, f.x, f.y, base.blast * s.reach, dmg, s, events, look);
      return true;
    }
    const foe = closest(run.foes, h, base.range);
    if (!foe) return false;
    const from = hold(run, i);
    const angle = Math.atan2(foe.y - h.y, foe.x - h.x);
    if (base.kind === 'shot') {
      const aim = Math.atan2(foe.y - from.y, foe.x - from.x);
      const count = (base.count || 1) + (w.id === 'misil' && s.duos.bombardeo ? 1 : 0);
      for (let k = 0; k < count; k++) {
        const a = aim + (count > 1 ? (k / (count - 1) - 0.5) * base.spread : 0) + (base.jitter ? between(run, -base.jitter, base.jitter) : 0);
        const speed = base.speed || 260;
        const life = base.life || (base.range + 30) / speed;
        run.shots.push({
          x: from.x, y: from.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life, full: life, dmg, look, hit: [], pierce: base.pierce || 0, slow: base.slow || 0, burn: base.burn || 0,
          blast: (base.blast || 0) * s.reach * (s.duos.bombardeo ? 1.3 : 1), pull: (base.pull || 0) * s.reach, home: base.home || 0, back: !!base.back, r: base.back ? 9 : base.jitter ? 10 : 4,
        });
      }
      events.push({ t: 'shot', id: w.id, i, x: from.x, y: from.y, a: aim });
    } else if (base.kind === 'area') {
      const r = base.range * s.reach * (s.duos.tormenta ? 1.3 : 1);
      for (const f of [...run.foes]) if (near(f, h, r + f.r)) hurtFoe(run, f, dmg, s, events, { look, burn: s.duos.tormenta ? 0.2 : 0 });
      events.push({ t: 'area', x: h.x, y: h.y, r, hot: s.duos.tormenta });
    } else if (base.kind === 'whip') {
      const reach = Math.min(base.range * s.reach, Math.hypot(foe.x - h.x, foe.y - h.y));
      const p = { x: h.x + Math.cos(angle) * reach, y: h.y + Math.sin(angle) * reach };
      for (const f of [...run.foes]) {
        if (!near(f, p, base.radius * s.reach + f.r)) continue;
        if (!FOES[f.id].boss) { f.x += Math.cos(angle) * base.push; f.y += Math.sin(angle) * base.push; }
        hurtFoe(run, f, dmg, s, events, { look });
      }
      events.push({ t: 'whip', x: from.x, y: from.y, tx: p.x, ty: p.y });
    } else if (base.kind === 'chain') {
      const done = [];
      const points = [from];
      const jumps = base.jumps + (s.duos.superconductor ? 4 : 0);
      let f = foe;
      while (f && done.length < jumps) {
        done.push(f.key);
        points.push({ x: f.x, y: f.y });
        hurtFoe(run, f, dmg * (s.duos.superconductor && f.slow > 0 ? 2 : 1), s, events, { look });
        f = closest(run.foes, f, 75, done);
      }
      events.push({ t: 'chain', points });
    }
    return true;
  }

  // Un paso de cada disparo: perseguir, volver, atraer y golpear.
  function moveShot(run, p, s, dt, events) {
    if (p.home) {
      const f = closest(run.foes, p, 220);
      if (f) {
        const speed = Math.hypot(p.vx, p.vy);
        const want = Math.atan2(f.y - p.y, f.x - p.x);
        const now = Math.atan2(p.vy, p.vx);
        const turn = clamp(Math.atan2(Math.sin(want - now), Math.cos(want - now)), -p.home * dt, p.home * dt);
        p.vx = Math.cos(now + turn) * speed;
        p.vy = Math.sin(now + turn) * speed;
      }
    }
    if (p.back && p.life < p.full / 2) {
      if (!p.turned) { p.turned = true; p.hit = []; p.life = 2; p.full = 0; }
      const [dx, dy] = [run.hero.x - p.x, run.hero.y - p.y];
      const d = Math.hypot(dx, dy) || 1;
      if (d < 14) p.life = 0;
      p.vx = (dx / d) * 240;
      p.vy = (dy / d) * 240;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.pull) {
      p.beat = (p.beat || 0) - dt;
      const bite = p.beat <= 0;
      if (bite) p.beat = 0.35;
      for (const f of [...run.foes]) {
        const d = Math.hypot(p.x - f.x, p.y - f.y) || 1;
        if (d > p.pull + f.r || f.hp <= 0) continue;
        if (!FOES[f.id].boss && d > 6) { f.x += ((p.x - f.x) / d) * 78 * dt; f.y += ((p.y - f.y) / d) * 78 * dt; }
        if (bite) hurtFoe(run, f, p.dmg, s, events, { look: p.look });
      }
      if (p.life <= 0 && s.duos.implosion) explode(run, p.x, p.y, p.pull, p.dmg * 5, s, events, 'agujero');
      return;
    }
    for (const f of [...run.foes]) {
      if (f.hp <= 0 || p.life <= 0 || !near(f, p, f.r + p.r) || p.hit.includes(f.key)) continue;
      p.hit.push(f.key);
      if (p.slow) f.slow = p.slow;
      if (s.level.impacto > 1 && !FOES[f.id].boss) { const v = Math.hypot(p.vx, p.vy) || 1; f.x += (p.vx / v) * 9; f.y += (p.vy / v) * 9; }
      if (p.blast) explode(run, p.x, p.y, p.blast, p.dmg, s, events, p.look);
      else hurtFoe(run, f, p.dmg, s, events, { look: p.look, burn: p.burn });
      if (p.hit.length > p.pierce) p.life = 0;
    }
  }

  function dart(run, foe, angle, speed, dmg) {
    run.darts.push({ x: foe.x, y: foe.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 3.2, dmg });
  }

  function moveFoe(run, f, s, dt, events) {
    const base = FOES[f.id];
    const h = run.hero;
    const dx = h.x - f.x;
    const dy = h.y - f.y;
    const d = Math.hypot(dx, dy) || 1;
    f.cd -= dt;
    f.bite -= dt;
    f.slow = Math.max(0, f.slow - dt);
    let speed = base.speed * (f.child ? 1.25 : 1) * (1 + run.wave * 0.012) * (f.slow > 0 ? (base.boss ? 0.8 : 0.5) : 1) * (f.elite ? ELITES[f.elite].speed : 1);
    if (f.burn > 0) {
      f.burn -= dt;
      f.tick -= dt;
      if (f.tick <= 0) { f.tick = 0.5; hurtFoe(run, f, f.heat, s, events, { sub: true, look: 'soplete' }); if (f.hp <= 0) return; }
    }
    let [mx, my] = [dx / d, dy / d];

    if (base.move === 'shoot') {
      if (d < 95) { mx = -mx; my = -my; } else if (d < 135) { [mx, my] = [-my * f.side, mx * f.side]; }
      if (f.cd <= 0 && d < 200) { dart(run, f, Math.atan2(dy, dx), 95, base.dmg); f.cd = 2.4; }
    }
    if (base.move === 'charge' || base.move === 'boss') {
      if (f.rush > 0) { // embestida en marcha: primero avisa, después corre
        f.rush -= dt;
        if (f.rush > 0.75) speed = 0;
        else { [mx, my] = [f.dx, f.dy]; speed = base.boss ? 190 : 170; }
      } else if (f.cd <= 0 && d < 230) {
        const move = base.boss ? f.turn = ((f.turn || 0) + 1) % 3 : 0;
        const angry = base.boss && f.hp < f.max / 2;
        if (move === 1) { // anillo de balas
          const count = angry ? 18 : 12;
          for (let i = 0; i < count; i++) dart(run, f, (i / count) * Math.PI * 2 + rnd(run), 85, base.dmg * 0.7);
          events.push({ t: 'ring', x: f.x, y: f.y });
        } else if (move === 2) {
          for (let i = 0; i < (angry ? 5 : 3); i++) { const p = spotNear(run, 120, 190, 8); if (p) spawn(run, 'bug', p); }
        } else { f.rush = 1.3; [f.dx, f.dy] = [dx / d, dy / d]; }
        f.cd = base.boss ? (angry ? 1.5 : 2.2) : 3.2;
      }
    }
    f.x += mx * speed * dt;
    f.y += my * speed * dt;
    if (collide(run.map, f, f.r) && f.rush <= 0) { // rodea el bloque en vez de quedarse pegado
      f.x += -my * f.side * speed * dt;
      f.y += mx * f.side * speed * dt;
      if (rnd(run) < dt * 0.4) f.side *= -1;
    }
    if (f.bite <= 0 && near(f, h, f.r + 7)) {
      hurtHero(run, base.dmg, s, events);
      f.bite = 0.8;
    }
  }

  function step(run, input, dt) {
    const events = [];
    if (run.phase !== 'wave') return events;
    const s = stats(run);
    const h = run.hero;
    run.clock += dt;
    h.max = s.max;
    h.safe = Math.max(0, h.safe - dt);

    const len = Math.hypot(input.x, input.y);
    h.moving = len > 0.1;
    if (h.moving) {
      h.x += (input.x / Math.max(1, len)) * s.speed * dt;
      h.y += (input.y / Math.max(1, len)) * s.speed * dt;
      if (Math.abs(input.x) > 0.1) h.dir = input.x < 0 ? -1 : 1;
      collide(run.map, h, 7);
    }

    // Llegada de enemigos
    const boss = isBossWave(run.wave);
    run.spawnIn -= dt;
    if (run.spawnIn <= 0 && run.foes.length < 120) {
      const kinds = Object.entries(FOES).filter(([, f]) => f.from && f.from <= run.wave).map(([id, f]) => [id, f.weight]);
      const count = boss ? lapOf(run.wave) : 1 + Math.floor(run.wave / 3) + Math.floor(rnd(run) * 2);
      const eliteOdds = clamp((run.wave - 5) * 0.022, 0, 0.4);
      for (let i = 0; i < count; i++) {
        const p = spotNear(run, 215, 290, 10);
        if (!p) continue;
        const foe = spawn(run, weighted(run, kinds), p);
        if (rnd(run) < eliteOdds) {
          foe.elite = pick(run, Object.keys(ELITES));
          foe.hp = foe.max = Math.round(foe.max * ELITES[foe.elite].hp);
          foe.r = Math.round(foe.r * 1.3);
        }
      }
      run.spawnIn = Math.max(0.55 - Math.min(0.25, Math.max(0, run.wave - 12) * 0.02), 1.35 - run.wave * 0.07) * (boss ? 2 : 1);
    }

    run.weapons.forEach((w, i) => {
      w.cd -= dt * s.haste;
      if (w.cd <= 0) w.cd = fire(run, i, s, events) ? WEAPONS[w.id].cd : 0.05;
    });
    for (const t of run.turrets) {
      t.life -= dt;
      t.cd -= dt * s.haste;
      if (t.cd > 0) continue;
      const foe = closest(run.foes, t, t.range);
      if (!foe) continue;
      const a = Math.atan2(foe.y - t.y, foe.x - t.x);
      const beam = s.duos.centinela;
      run.shots.push({ x: t.x, y: t.y - 6, vx: Math.cos(a) * (beam ? 420 : 260), vy: Math.sin(a) * (beam ? 420 : 260), life: 0.7, full: 0.7, dmg: t.dmg, look: beam ? 'laser' : 'torreta', pierce: beam ? 99 : 0, blast: 0, slow: 0, burn: 0, pull: 0, r: 4, hit: [] });
      t.a = a;
      t.cd = 0.6;
    }
    run.turrets = run.turrets.filter((t) => t.life > 0);
    for (const m of run.mines) {
      m.life -= dt;
      m.arm -= dt;
      if (m.arm > 0 || !run.foes.some((f) => f.hp > 0 && near(f, m, f.r + 10))) continue;
      m.life = 0;
      explode(run, m.x, m.y, m.blast * s.reach * (s.duos.bombardeo ? 1.3 : 1), m.dmg, s, events, 'mina');
    }
    run.mines = run.mines.filter((m) => m.life > 0);

    for (const p of run.shots) moveShot(run, p, s, dt, events);
    run.shots = run.shots.filter((p) => p.life > 0);

    for (const f of [...run.foes]) if (f.hp > 0) moveFoe(run, f, s, dt, events);
    // Que no se amontonen todos en el mismo punto.
    for (let i = 0; i < run.foes.length; i++) {
      const a = run.foes[i];
      for (let k = i + 1; k < run.foes.length; k++) {
        const b = run.foes[k];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = (a.r + b.r) * 0.8;
        if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
        const d = Math.hypot(dx, dy) || 1;
        if (d >= min) continue;
        const push = ((min - d) / d) * 0.25;
        a.x -= dx * push; a.y -= dy * push;
        b.x += dx * push; b.y += dy * push;
      }
    }

    for (const p of run.darts) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (inBlock(run.map, p.x, p.y)) p.life = 0; // los bloques sirven para cubrirse
      else if (near(p, h, 8)) { hurtHero(run, p.dmg, s, events); p.life = 0; }
    }
    run.darts = run.darts.filter((p) => p.life > 0);
    run.foes = run.foes.filter((f) => f.hp > 0);

    run.loot = run.loot.filter((c) => {
      const d = Math.hypot(h.x - c.x, h.y - c.y);
      if (d < 11) { run.coins += c.n; events.push({ t: 'coin', x: c.x, y: c.y }); return false; }
      if (d < s.pickup || c.pulled) { c.pulled = true; c.x += ((h.x - c.x) / d) * 230 * dt; c.y += ((h.y - c.y) / d) * 230 * dt; }
      return true;
    });
    run.chests = run.chests.filter((c) => {
      if (!near(c, h, 18)) return true;
      const coins = 3 + Math.floor(run.wave / 3);
      for (let i = 0; i < coins; i++) run.loot.push({ x: c.x + between(run, -14, 14), y: c.y + between(run, -14, 14), n: 1 });
      heal(run, 5);
      tell(run, 'onChest');
      events.push({ t: 'chest', x: c.x, y: c.y });
      return false;
    });

    if (run.phase !== 'wave') return events;
    if (boss) {
      if (!run.foes.some((f) => FOES[f.id].boss)) endWave(run, s, events);
    } else {
      run.time -= dt;
      if (run.time <= 0) endWave(run, s, events);
    }
    return events;
  }

  function endWave(run, s, events) {
    for (const c of run.loot) run.coins += c.n; // lo que quedó en el suelo no se pierde
    run.loot = [];
    run.foes = [];
    run.darts = [];
    run.shots = [];
    const interest = Math.min(s.interest, Math.floor(run.coins / 5));
    const bonus = 4 + Math.floor(run.wave / 2) + (isBossWave(run.wave) ? 5 : 0);
    run.coins += interest + bonus;
    const broken = run.jokers.filter((j) => j.id === 'cristal' && rnd(run) < 1 / 6);
    run.jokers = run.jokers.filter((j) => !broken.includes(j));
    run.report = { bonus, interest, broken: broken.length };
    run.phase = 'shop';
    run.rerolls = 0;
    stock(run);
    events.push({ t: 'shop' });
  }

  // ---------- Tienda ----------
  function stock(run) {
    const offers = [];
    const taken = run.jokers.map((j) => j.id);
    for (let i = 0; i < 2; i++) {
      // A veces ofrece un arma que ya tienes, para poder fusionar.
      const own = run.weapons.length && rnd(run) < 0.3;
      const card = newWeapon(run, own ? pick(run, run.weapons).id : pick(run, Object.keys(WEAPONS)));
      if (run.wave >= 5 && rnd(run) < 0.12 + run.wave * 0.02) card.tier = 2;
      offers.push({ type: 'weapon', card, price: Math.round(WEAPONS[card.id].price * (card.tier === 2 ? 1.8 : 1) + run.wave * 0.4) });
    }
    for (let i = 0; i < 2; i++) {
      const rarity = weighted(run, Object.entries(JOKER_ODDS));
      const free = Object.keys(JOKERS).filter((id) => !taken.includes(id));
      const same = free.filter((id) => JOKERS[id].rarity === rarity);
      const id = pick(run, same.length ? same : free);
      taken.push(id);
      offers.push({ type: 'joker', id, price: JOKERS[id].price + Math.floor(run.wave * 0.4) });
    }
    const id = pick(run, Object.keys(TWEAKS));
    offers.push({ type: 'tweak', id, price: TWEAKS[id].price });
    run.offers = offers;
  }

  const rerollPrice = (run) => REROLL + run.rerolls + Math.floor(run.wave / 4);

  function tweakError(run, id, w) {
    if (!TWEAKS[id].target) return null;
    if (!w) return 'Elige un arma.';
    if (id === 'sube' && w.rank >= RANKS[1]) return 'Ese número ya es el más alto.';
    if (id === 'baja' && w.rank <= RANKS[0]) return 'Ese número ya es el más bajo.';
    if (w.suit === id) return 'Ya es de ese palo.';
    return null;
  }

  function buy(run, index, target) {
    const o = run.offers[index];
    if (!o || (run.phase !== 'shop' && run.phase !== 'pick')) return { error: 'Eso ya no está.' };
    if (run.coins < o.price) return { error: `Te faltan ${o.price - run.coins} monedas.` };
    if (o.type === 'weapon') {
      if (run.weapons.length >= SLOTS) return { error: 'Llevas 6 armas. Vende o fusiona una.' };
      run.weapons.push(o.card);
    } else if (o.type === 'joker') {
      if (run.jokers.length >= MAX_JOKERS) return { error: 'Llevas 5 comodines. Vende uno.' };
      run.jokers.push({ id: o.id, n: 0, price: o.price });
    } else {
      const w = run.weapons[target];
      const error = tweakError(run, o.id, w);
      if (error) return { error };
      if (o.id === 'sube') w.rank += 1;
      else if (o.id === 'baja') w.rank -= 1;
      else if (o.id === 'ensayo') { const id = hand(run.weapons); run.levels[id] = (run.levels[id] || 0) + 1; } else w.suit = o.id;
    }
    run.coins -= o.price;
    if (run.phase === 'pick') startWave(run);
    else run.offers[index] = null;
    return {};
  }

  const sellPrice = (run, kind, i) => (kind === 'weapon' ? Math.floor((WEAPONS[run.weapons[i].id].price * tierPower(run.weapons[i].tier)) / 2) : Math.floor(run.jokers[i].price / 2));

  function sell(run, kind, i) {
    const list = kind === 'weapon' ? run.weapons : run.jokers;
    if (run.phase !== 'shop' || !list[i]) return { error: 'No se puede vender ahora.' };
    if (kind === 'weapon' && list.length === 1) return { error: 'Necesitas al menos un arma.' };
    run.coins += sellPrice(run, kind, i);
    list.splice(i, 1);
    tell(run, 'onSell');
    return {};
  }

  const partner = (run, i) => run.weapons.findIndex((w, k) => k !== i && w.id === run.weapons[i].id && w.tier === run.weapons[i].tier && w.tier < MAX_TIER);

  // Une dos armas iguales: queda la elegida, con su número y su palo, un nivel más fuerte.
  function fuse(run, i) {
    if (run.phase !== 'shop' || !run.weapons[i]) return { error: 'No se puede fusionar ahora.' };
    const other = partner(run, i);
    if (other < 0) return { error: 'Necesitas otra igual y del mismo nivel.' };
    run.weapons[i].tier += 1;
    run.weapons.splice(other, 1);
    return {};
  }

  function moveJoker(run, i, dir) {
    const k = i + dir;
    if (!run.jokers[i] || !run.jokers[k]) return { error: 'No puede moverse más.' };
    [run.jokers[i], run.jokers[k]] = [run.jokers[k], run.jokers[i]];
    return {};
  }

  function reroll(run) {
    const price = rerollPrice(run);
    if (run.phase !== 'shop') return { error: 'La tienda está cerrada.' };
    if (run.coins < price) return { error: `Te faltan ${price - run.coins} monedas.` };
    run.coins -= price;
    run.rerolls += 1;
    stock(run);
    return {};
  }

  function next(run) {
    if (run.phase !== 'shop') return { error: 'La oleada ya empezó.' };
    startWave(run);
    return {};
  }

  // Oleadas superadas y puntos que se convierten en monedas para la máquina.
  const cleared = (run) => (run.phase === 'shop' ? run.wave : Math.max(0, run.wave - 1));
  const score = (run) => cleared(run) * 50 + Math.floor(run.kills / 5);

  const api = {
    SLOTS, MAX_JOKERS, RANKS, SUITS, FAMILIES, DUOS, ELITES, WEAPONS, HANDS, JOKERS, TWEAKS, FOES, MAPS,
    create, step, stats, hand, damage, weaponChips, buy, sell, sellPrice, fuse, partner, moveJoker, reroll, rerollPrice, tweakError, next, inBlock, isBossWave, mapOf, lapOf, cleared, score, startWave, synergies, hold, orbs, closest,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.Arena = api;
})();
