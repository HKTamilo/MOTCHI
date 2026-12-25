// Reglas de La Fábrica: un mundo infinito donde tu mascota arma máquinas que fabrican solas.
// Todo se mide en casillas. Direcciones: 0 derecha, 1 abajo, 2 izquierda, 3 arriba. No dibuja nada.
(() => {
  const DX = [1, 0, -1, 0];
  const DY = [0, 1, 0, -1];
  const GAP = 0.25; // separación mínima entre objetos de una cinta
  const COAL = 4000; // energía de un carbón

  // ---------- Objetos ----------
  // Los que tienen `make` se fabrican. machine: solo en una ensambladora.
  const ITEMS = {
    silicio: { name: 'Silicio', ore: true }, cobre: { name: 'Cobre', ore: true }, carbon: { name: 'Carbón', ore: true }, cuarzo: { name: 'Cuarzo', ore: true }, oro: { name: 'Oro', ore: true },
    oblea: { name: 'Oblea', from: 'silicio' }, lamina: { name: 'Lámina', from: 'cobre' }, vidrio: { name: 'Vidrio', from: 'cuarzo' }, lingote: { name: 'Lingote', from: 'oro' },
    engranaje: { name: 'Engranaje', make: { oblea: 2 }, time: 0.5 },
    cable: { name: 'Cable', make: { lamina: 1 }, n: 2, time: 0.5 },
    chip: { name: 'Chip', make: { oblea: 1, cable: 3 }, time: 0.6 },
    procesador: { name: 'Procesador', make: { chip: 4, vidrio: 2, cable: 4 }, time: 4, tech: 'procesadores' },
    aleacion: { name: 'Aleación', make: { oblea: 4, carbon: 2 }, time: 4, tech: 'metalurgia', machine: true },
    nucleo: { name: 'Núcleo cuántico', make: { procesador: 4, aleacion: 3, lingote: 6 }, time: 10, tech: 'cuantica', machine: true },
    fuselaje: { name: 'Fuselaje', make: { aleacion: 3, vidrio: 2, lamina: 3 }, time: 4, tech: 'nube' },
    bala: { name: 'Munición', make: { oblea: 3 }, n: 3, time: 1 },
    rojo: { name: 'Dato rojo', make: { lamina: 1, engranaje: 1 }, time: 4 },
    verde: { name: 'Dato verde', make: { cinta: 1, brazo: 1 }, time: 5, tech: 'logistica' },
    azul: { name: 'Dato azul', make: { procesador: 1, vidrio: 2, engranaje: 1 }, n: 2, time: 7, tech: 'procesadores' },
    morado: { name: 'Dato morado', make: { procesador: 1, aleacion: 1, lingote: 2 }, n: 2, time: 10, tech: 'cuantica' },
    cinta: { name: 'Cinta', make: { oblea: 1, engranaje: 1 }, n: 3, time: 0.5 },
    brazo: { name: 'Brazo', make: { oblea: 1, engranaje: 1, chip: 1 }, time: 0.5 },
    taladro: { name: 'Taladro', make: { oblea: 6, engranaje: 3, chip: 3 }, time: 2 },
    horno: { name: 'Horno', make: { cuarzo: 5 }, time: 1 },
    cofre: { name: 'Cofre', make: { oblea: 6 }, time: 0.5 },
    generador: { name: 'Generador', make: { oblea: 8, engranaje: 5, cuarzo: 5 }, time: 2 },
    poste: { name: 'Poste', make: { oblea: 1, cable: 2 }, n: 2, time: 0.5 },
    laboratorio: { name: 'Laboratorio', make: { chip: 5, engranaje: 5, cinta: 4 }, time: 2 },
    ensambladora: { name: 'Ensambladora', make: { oblea: 8, engranaje: 5, chip: 3 }, time: 1, tech: 'automatizacion' },
    repartidor: { name: 'Repartidor', make: { chip: 2, oblea: 4, cinta: 2 }, time: 1, tech: 'logistica' },
    tunel: { name: 'Túnel', make: { oblea: 6, cinta: 4 }, n: 2, time: 1, tech: 'logistica' },
    brazolargo: { name: 'Brazo largo', make: { oblea: 1, engranaje: 1, brazo: 1 }, time: 0.5, tech: 'alcance' },
    cintarapida: { name: 'Cinta rápida', make: { cinta: 1, engranaje: 2 }, time: 0.5, tech: 'velocidad' },
    hornoelectrico: { name: 'Horno eléctrico', make: { aleacion: 6, chip: 6, vidrio: 6 }, time: 3, tech: 'metalurgia' },
    panel: { name: 'Panel solar', make: { vidrio: 5, chip: 4, lamina: 4 }, time: 4, tech: 'solar' },
    torreta: { name: 'Torreta', make: { engranaje: 6, lamina: 6, oblea: 6 }, time: 3, tech: 'defensa' },
    laser: { name: 'Torreta láser', make: { aleacion: 10, procesador: 5, vidrio: 6 }, time: 5, tech: 'laser' },
    muro: { name: 'Muro', make: { cuarzo: 3 }, time: 0.5, tech: 'defensa' },
    plataforma: { name: 'Plataforma', make: { engranaje: 40, chip: 30, aleacion: 30, procesador: 15 }, time: 10, tech: 'nube' },
  };
  const SMELT = { silicio: 'oblea', cobre: 'lamina', cuarzo: 'vidrio', oro: 'lingote' };
  const SMELT_TIME = 2.2;
  const PACKS = ['rojo', 'verde', 'azul', 'morado'];

  // ---------- Construcciones ----------
  // use: energía que gasta trabajando. heat: calor por minuto, que atrae a los virus. flat: se camina por encima.
  const BUILDS = {
    cinta: { size: 1, turn: true, flat: true, belt: 1.9, text: 'Lleva objetos. Arrastra para trazar un camino.' },
    cintarapida: { size: 1, turn: true, flat: true, belt: 3.8, text: 'Una cinta al doble de velocidad.' },
    tunel: { size: 1, turn: true, flat: true, belt: 1.9, text: 'Pasa por debajo de otras cosas. Pon una entrada y, hasta 5 casillas más allá, una salida.' },
    repartidor: { size: 1, belt: 1.9, text: 'Reparte lo que le llega entre las cintas que salen de él.' },
    brazo: { size: 1, turn: true, use: 13, reach: 1, text: 'Saca de lo que tiene atrás y lo deja adelante. Usa electricidad.' },
    brazolargo: { size: 1, turn: true, use: 18, reach: 2, text: 'Como el brazo, pero alcanza dos casillas.' },
    taladro: { size: 2, turn: true, use: 90, heat: 10, text: 'Extrae el mineral que tiene debajo y lo deja donde apunta la flecha. Usa electricidad.' },
    horno: { size: 2, heat: 2, text: 'Funde minerales. Necesita carbón.' },
    hornoelectrico: { size: 2, use: 110, heat: 1, text: 'Funde sin carbón y más rápido. Usa electricidad.' },
    cofre: { size: 1, room: 600, text: 'Guarda hasta 600 objetos.' },
    generador: { size: 2, heat: 20, power: 300, text: 'Quema carbón y da electricidad a los postes que tenga cerca.' },
    panel: { size: 2, power: 50, text: 'Da electricidad gratis y sin calor.' },
    poste: { size: 1, cover: 3, wire: 8, text: 'Lleva electricidad a lo que esté a 3 casillas. Se une solo a otros postes.' },
    ensambladora: { size: 3, use: 75, heat: 4, text: 'Fabrica sola lo que le elijas. Usa electricidad.' },
    laboratorio: { size: 3, use: 60, text: 'Convierte datos en investigación. Usa electricidad.' },
    torreta: { size: 2, hp: 300, range: 9, text: 'Dispara a los virus. Necesita munición.' },
    laser: { size: 2, hp: 450, use: 140, range: 11, text: 'Dispara lejos y sin munición. Usa electricidad.' },
    muro: { size: 1, hp: 400, text: 'Frena a los virus.' },
    plataforma: { size: 5, hp: 800, text: 'Reúne lo necesario y lanza el cohete a la nube.' },
  };
  const ROCKET = { nucleo: 20, fuselaje: 60, carbon: 150 };

  // ---------- Investigación ----------
  const TECHS = {
    automatizacion: { name: 'Automatización', text: 'Ensambladora: fabrica sola', cost: 8, packs: 1 },
    logistica: { name: 'Logística', text: 'Túnel, repartidor y dato verde', cost: 15, packs: 1, needs: ['automatizacion'] },
    defensa: { name: 'Defensa', text: 'Torreta y muro', cost: 10, packs: 1 },
    patines: { name: 'Patines', text: 'Te mueves 40 % más rápido', cost: 15, packs: 1 },
    alcance: { name: 'Alcance', text: 'Brazo largo', cost: 15, packs: 1, needs: ['automatizacion'] },
    velocidad: { name: 'Cinta rápida', text: 'Cintas al doble de velocidad', cost: 25, packs: 2, needs: ['logistica'] },
    metalurgia: { name: 'Metalurgia', text: 'Aleación y horno eléctrico', cost: 30, packs: 2, needs: ['logistica'] },
    brocas: { name: 'Brocas duras', text: 'Los taladros sacan 40 % más rápido', cost: 40, packs: 2, needs: ['metalurgia'] },
    solar: { name: 'Energía solar', text: 'Panel solar', cost: 40, packs: 2, needs: ['metalurgia'] },
    cortafuegos: { name: 'Cortafuegos', text: 'Torretas y tu arma hacen el doble de daño', cost: 30, packs: 2, needs: ['defensa', 'logistica'] },
    procesadores: { name: 'Procesadores', text: 'Procesador y dato azul', cost: 40, packs: 2, needs: ['logistica'] },
    turbo: { name: 'Turbo', text: 'Ensambladoras y hornos 50 % más rápidos', cost: 40, packs: 3, needs: ['procesadores'] },
    laser: { name: 'Láser', text: 'Torreta sin munición', cost: 50, packs: 3, needs: ['cortafuegos', 'metalurgia'] },
    cuantica: { name: 'Computación cuántica', text: 'Dato morado y núcleo. Vas a necesitar oro', cost: 60, packs: 3, needs: ['procesadores', 'metalurgia'] },
    nube: { name: 'Viaje a la nube', text: 'Plataforma y fuselaje, para lanzar el cohete', cost: 100, packs: 4, needs: ['cuantica'] },
    optimizar: { name: 'Optimizar', text: 'Los taladros sacan 15 % más. Se puede repetir sin fin', cost: 50, packs: 4, needs: ['turbo'], endless: true },
  };

  const FOES = {
    bug: { hp: 18, dmg: 6, speed: 2.6, r: 0.5, evo: 0 },
    virus: { hp: 45, dmg: 9, speed: 2.2, r: 0.6, evo: 0.15 },
    gusano: { hp: 110, dmg: 14, speed: 1.7, r: 0.7, evo: 0.35 },
    popup: { hp: 55, dmg: 7, speed: 1.9, r: 0.6, evo: 0.2, range: 5.5 }, // ataca de lejos
    zip: { hp: 60, dmg: 90, speed: 2.7, r: 0.6, evo: 0.3, boom: 2.3 }, // estalla
    troyano: { hp: 320, dmg: 26, speed: 1.4, r: 0.9, evo: 0.6 },
    kernel: { hp: 1800, dmg: 70, speed: 1, r: 1.6, evo: 9, boss: true }, // cada ocho ataques
  };

  // Los objetivos enseñan a jugar en orden. coins: monedas para la máquina de mascotas, una sola vez.
  const made = (w, id) => w.made[id] || 0;
  const count = (w, kind, test = () => true) => w.ents.filter((e) => e.k === kind && test(e)).length;
  const GOALS = [
    { id: 'picar', text: 'Junta 10 de silicio y 5 de carbón', tip: 'Camina con WASD y mantén el clic sobre el mineral.', coins: 5, of: (w) => [Math.min(10, made(w, 'silicio')) + Math.min(5, made(w, 'carbon')), 15] },
    { id: 'fundir', text: 'Funde 5 obleas', tip: 'Pon un horno, ábrelo con un clic y dale silicio y carbón.', coins: 5, of: (w) => [made(w, 'oblea'), 5] },
    { id: 'luz', text: 'Pon un taladro con electricidad', tip: 'Un generador con carbón y un poste cerca de los dos. El taladro va sobre el mineral.', coins: 10, of: (w) => [w.drilled, 10] },
    { id: 'cinta', text: 'Que un brazo mueva 20 objetos', tip: 'Taladro, cinta y brazo hasta el horno. Gira con R antes de construir.', coins: 10, of: (w) => [w.moved, 20] },
    { id: 'lamina', text: 'Funde 30 láminas de cobre', tip: 'Repite la línea sobre el cobre. Los hornos también necesitan carbón: puede ir por la misma cinta.', coins: 10, of: (w) => [made(w, 'lamina'), 30] },
    { id: 'lab', text: 'Construye un laboratorio y fabrica 8 datos rojos', tip: 'Fabrica con la tecla E. El laboratorio también usa electricidad.', coins: 15, of: (w) => [Math.min(8, made(w, 'rojo')) + Math.min(1, count(w, 'laboratorio')), 9] },
    { id: 'auto', text: 'Investiga Automatización', tip: 'Abre la investigación con T y pon los datos en el laboratorio.', coins: 20, of: (w) => [w.done.includes('automatizacion') ? 1 : 0, 1] },
    { id: 'defensa', text: 'Protege tu fábrica con 2 torretas con munición', tip: 'Investiga Defensa. El calor de tus máquinas atrae a los virus.', coins: 25, of: (w) => [count(w, 'torreta', (e) => e.inv.bala > 0), 2] },
    { id: 'fabrica', text: 'Que tus ensambladoras fabriquen 50 cosas', tip: 'Haz clic en la ensambladora, elige qué fabricar y aliméntala con brazos.', coins: 25, of: (w) => [w.assembled, 50] },
    { id: 'verde', text: 'Fabrica 20 datos verdes', tip: 'Investiga Logística. Cada uno lleva una cinta y un brazo.', coins: 40, of: (w) => [made(w, 'verde'), 20] },
    { id: 'aleacion', text: 'Fabrica 30 de aleación', tip: 'Investiga Metalurgia. Solo la hace una ensambladora, con obleas y carbón.', coins: 50, of: (w) => [made(w, 'aleacion'), 30] },
    { id: 'nido', text: 'Destruye un nido de virus', tip: 'Lleva munición: tu mascota dispara sola. En el mapa (M) son los puntos rojos.', coins: 50, peace: true, of: (w) => [w.nests, 1] },
    { id: 'azul', text: 'Fabrica 20 datos azules', tip: 'Investiga Procesadores. Vas a necesitar vidrio, que sale del cuarzo.', coins: 70, of: (w) => [made(w, 'azul'), 20] },
    { id: 'jefe', text: 'Vence a un jefe', tip: 'Llega cada ocho ataques. Rodea tu fábrica de torretas y muros.', coins: 80, peace: true, of: (w) => [w.bosses, 1] },
    { id: 'oro', text: 'Funde 50 lingotes de oro', tip: 'El oro solo aparece lejos: búscalo en el mapa. Llévalo a mano o arma una línea larga.', coins: 80, of: (w) => [made(w, 'lingote'), 50] },
    { id: 'morado', text: 'Fabrica 20 datos morados', tip: 'Investiga Computación cuántica.', coins: 100, of: (w) => [made(w, 'morado'), 20] },
    { id: 'plataforma', text: 'Construye la plataforma de lanzamiento', tip: 'Investiga Viaje a la nube.', coins: 100, of: (w) => [count(w, 'plataforma'), 1] },
    { id: 'cohete', text: 'Lanza el cohete a la nube', tip: 'Llena la plataforma con brazos o a mano, y lánzalo desde su panel.', coins: 300, of: (w) => [w.launched, 1] },
  ];
  // ---------- Tutorial ----------
  // slot: casillero de abajo que hay que usar. at: casilla del mundo que se señala.
  const first = (w, kind) => w.ents.find((e) => e.k === kind);
  const LESSONS = [
    { text: 'Camina', tip: 'Usa WASD o las flechas. El mundo no se acaba nunca.', done: (w) => w.walked > 5 },
    { text: 'Junta 8 de silicio', tip: 'Mantén el clic sobre las piedras claras. Todo lo que junta tu mascota va a la mochila.', at: (w) => nearOre(w, 'silicio'), of: (w) => [made(w, 'silicio'), 8] },
    { text: 'Junta 6 de carbón', tip: 'Son las piedras negras. El carbón enciende hornos y generadores.', at: (w) => nearOre(w, 'carbon'), of: (w) => [made(w, 'carbon'), 6] },
    { text: 'Pon un horno', tip: 'Elige el horno en la barra de abajo y haz clic en el suelo. Con clic derecho lo recoges.', slot: 'horno', done: (w) => !!first(w, 'horno') },
    { text: 'Dale silicio y carbón', tip: 'Haz clic en el horno. En su panel, haz clic en el silicio y el carbón de tu mochila.', at: (w) => first(w, 'horno'), done: (w) => made(w, 'oblea') > 0 || w.ents.some((e) => e.k === 'horno' && e.busy) },
    { text: 'Saca tu primera oblea', tip: 'El horno convierte el silicio en obleas. Cuando aparezca una, haz clic en ella para guardarla.', at: (w) => first(w, 'horno'), done: (w) => made(w, 'oblea') > 0 && (w.bag.oblea > 0 || w.moved > 0) },
    { text: 'Pon un taladro sobre el silicio', tip: 'Saca mineral solo, sin que hagas nada. La flecha muestra por dónde lo entrega, y con R lo giras.', slot: 'taladro', at: (w) => nearOre(w, 'silicio'), done: (w) => !!first(w, 'taladro') },
    { text: 'Pon un generador con carbón', tip: 'Los taladros usan electricidad. Pon el generador cerca, ábrelo y dale carbón.', slot: 'generador', at: (w) => first(w, 'generador') || first(w, 'taladro'), done: (w) => w.ents.some((e) => e.k === 'generador' && (e.inv.carbon || e.fuel > 0)) },
    { text: 'Conéctalos con un poste', tip: 'El cuadro celeste muestra hasta dónde llega la electricidad: tiene que tocar el generador y el taladro.', slot: 'poste', at: (w) => first(w, 'taladro'), done: (w) => w.drilled > 0 || w.ents.some((e) => e.k === 'taladro' && e.p > 0) },
    { text: 'Lleva el silicio con una cinta', tip: 'Elige la cinta y arrastra desde la flecha del taladro hasta pasar al lado del horno.', slot: 'cinta', at: (w) => { const e = first(w, 'taladro'); return e && { x: spout(e)[0], y: spout(e)[1] }; }, done: (w) => w.ents.some((e) => isBelt(e) && e.lanes.some((l) => l.length)) },
    { text: 'Pon un brazo entre la cinta y el horno', tip: 'Toma del cuadro amarillo y deja en el verde. Gíralo con R hasta que el verde quede en el horno. También usa electricidad.', slot: 'brazo', at: (w) => first(w, 'horno'), done: (w) => w.moved > 0 },
    { text: '¡Ya trabaja sola!', tip: 'Así se arma todo: minerales, hornos, máquinas y más cintas. Con E fabricas piezas, con T investigas y con M ves el mapa. El calor atrae virus: prepara torretas.', ok: true, done: () => false },
  ];
  function nearOre(w, id) {
    const [hx, hy] = [Math.floor(w.hero.x), Math.floor(w.hero.y)];
    let best = null;
    for (let y = -24; y <= 24; y++) for (let x = -24; x <= 24; x++) { const d = Math.hypot(x, y); if ((!best || d < best.d) && tile(w, hx + x, hy + y).ore === id && oreLeft(w, hx + x, hy + y) && !at(w, hx + x, hy + y)) best = { x: hx + x, y: hy + y, d }; }
    if (best) return best;
    const [, x, y] = starts(w).find((o) => o[0] === id);
    return { x: Math.round(x), y: Math.round(y) };
  }
  const lesson = (w) => LESSONS[w.lesson] || null;
  function teach(w, events) {
    const l = lesson(w);
    if (!l || !(l.of ? l.of(w)[0] >= l.of(w)[1] : l.done(w))) return;
    w.lesson += 1;
    events.push({ t: 'lesson' });
  }

  const goal = (w) => GOALS.find((g) => !w.goals.includes(g.id) && !(g.peace && !w.hostile));

  // ---------- Azar repetible ----------
  function hash(seed, x, y, salt = 0) {
    let h = (seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(salt + 1, 2246822519)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = Math.imul(h ^ (h >>> 16), 2654435761);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  }
  function rnd(w) { w.rng = (w.rng + 1) | 0; return hash(w.seed, w.rng, 77, 9); }

  // ---------- Lo que se calcula y no se guarda ----------
  const views = new WeakMap();
  function view(w) {
    let v = views.get(w);
    if (!v) views.set(w, (v = { dirty: true, grid: new Map(), chunks: new Map(), regions: new Map(), relics: new Map(), nestCells: new Map(), order: [], nets: [] }));
    return v;
  }
  const key = (x, y) => (x + 32768) * 65536 + (y + 32768);
  const at = (w, x, y) => { refresh(w); return view(w).grid.get(key(x, y)); };
  const mid = (e) => { const s = BUILDS[e.k].size / 2; return { x: e.x + s, y: e.y + s }; };
  const isBelt = (e) => !!e && !!BUILDS[e.k].belt;

  // ---------- Mundo ----------
  const SPOTS = [[-11, -4], [10, -7], [-7, 10], [11, 9]];
  const START = [['silicio', 5.6], ['cobre', 5.2], ['carbon', 4.8], ['cuarzo', 4.2]];
  // Los cuatro minerales del inicio: cada mundo los reparte y los mueve a su manera.
  function starts(w) {
    const v = view(w);
    if (!v.starts) {
      const spots = SPOTS.map((p, i) => ({ p, k: hash(w.seed, i, 3, 60) })).sort((a, b) => a.k - b.k);
      const [cos, sin] = [[1, 0], [0, 1], [-1, 0], [0, -1]][Math.floor(hash(w.seed, 1, 1, 61) * 4)];
      v.starts = START.map(([id, r], i) => { const [x, y] = spots[i].p; const j = (n) => (hash(w.seed, i, n, 62) - 0.5) * 5; return [id, x * cos - y * sin + j(1), x * sin + y * cos + j(2), r]; });
    }
    return v.starts;
  }
  // Clima de cada zona: 0 pradera, 1 nieve, 2 arena, 3 tierra corrupta, con más nidos.
  function biome(w, x, y) {
    if (Math.hypot(x, y) < 46 + noise(w.seed, x / 9, y / 9, 73) * 12) return 0;
    if (noise(w.seed, x / 95, y / 95, 71) > 0.66) return 3;
    const n = noise(w.seed, x / 120, y / 120, 70);
    return n < 0.36 ? 1 : n > 0.64 ? 2 : 0;
  }
  const REGION = 34;
  function patchIn(w, rx, ry) {
    const v = view(w);
    const k = key(rx, ry);
    if (v.regions.has(k)) return v.regions.get(k);
    const h = (n) => hash(w.seed, rx, ry, n);
    let p = null;
    const [x, y] = [(rx + 0.25 + h(1) * 0.5) * REGION, (ry + 0.25 + h(2) * 0.5) * REGION];
    const far = Math.hypot(x, y);
    if (h(0) < 0.8 && far > 34) {
      const r = h(3);
      p = { id: far > 95 && h(6) < 0.2 ? 'oro' : r < 0.32 ? 'silicio' : r < 0.6 ? 'cobre' : r < 0.82 ? 'carbon' : 'cuarzo', x, y, r: 4.5 + h(4) * 4 + Math.min(4, far / 90), rich: 260 * (1 + far / 70) };
    }
    v.regions.set(k, p);
    return p;
  }
  function noise(seed, x, y, salt) {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const s = (t) => t * t * (3 - 2 * t);
    const [fx, fy] = [s(x - i), s(y - j)];
    const mix = (a, b, t) => a + (b - a) * t;
    return mix(mix(hash(seed, i, j, salt), hash(seed, i + 1, j, salt), fx), mix(hash(seed, i, j + 1, salt), hash(seed, i + 1, j + 1, salt), fx), fy);
  }
  // Casilla del mundo virgen: { ore, n } con mineral, { lake: true } o {}.
  const PLAIN = {};
  const LAKE = { lake: true };
  function tile(w, x, y) {
    const v = view(w);
    const k = key(x >> 5, y >> 5);
    let chunk = v.chunks.get(k);
    if (!chunk) {
      if (v.chunks.size > 1500) v.chunks.clear();
      chunk = new Array(1024);
      const [cx, cy] = [(x >> 5) * 32, (y >> 5) * 32];
      const near = starts(w).map(([id, px, py, r]) => ({ id, x: px, y: py, r, rich: 380 }));
      const [rx, ry] = [Math.floor(cx / REGION), Math.floor(cy / REGION)];
      for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) { const p = patchIn(w, rx + i, ry + j); if (p) near.push(p); }
      for (let j = 0; j < 32; j++) {
        for (let i = 0; i < 32; i++) {
          const [tx, ty] = [cx + i, cy + j];
          let out = PLAIN;
          for (const p of near) {
            const d = Math.hypot(tx + 0.5 - p.x, ty + 0.5 - p.y) + (noise(w.seed, tx / 3, ty / 3, 5) - 0.5) * 3.4;
            if (d < p.r) { out = { ore: p.id, n: Math.round(p.rich * (1.2 - d / p.r) + 20) }; break; }
          }
          if (out === PLAIN && Math.hypot(tx, ty) > 24 && noise(w.seed, tx / 13, ty / 13, 6) > 0.76) out = LAKE;
          chunk[j * 32 + i] = out;
        }
      }
      v.chunks.set(k, chunk);
    }
    return chunk[(y & 31) * 32 + (x & 31)];
  }
  const oreLeft = (w, x, y) => { const t = tile(w, x, y); return t.ore ? Math.max(0, t.n - (w.dug[`${x},${y}`] || 0)) : 0; };
  function dig(w, x, y) { const k = `${x},${y}`; w.dug[k] = (w.dug[k] || 0) + 1; }

  // Nidos: hay más lejos del inicio. Los destruidos quedan anotados.
  const NEST = 44;
  function nestsNear(w, x, y, reach) {
    if (!w.hostile) return [];
    const v = view(w);
    const out = [];
    for (let j = Math.floor((y - reach) / NEST); j <= Math.floor((y + reach) / NEST); j++) {
      for (let i = Math.floor((x - reach) / NEST); i <= Math.floor((x + reach) / NEST); i++) {
        const k = key(i, j);
        let n = v.nestCells.get(k);
        if (n === undefined) {
          const h = (s) => hash(w.seed, i, j, 20 + s);
          const p = { id: `${i},${j}`, x: Math.floor((i + 0.2 + h(1) * 0.6) * NEST) + 0.5, y: Math.floor((j + 0.2 + h(2) * 0.6) * NEST) + 0.5 };
          n = Math.hypot(p.x, p.y) > 58 && h(0) < (biome(w, p.x, p.y) === 3 ? 0.95 : 0.55) ? p : null;
          v.nestCells.set(k, n);
        }
        if (n && w.broken[n.id] !== true && Math.hypot(n.x - x, n.y - y) <= reach) out.push(n);
      }
    }
    for (const n of w.colonies) if (w.broken[n.id] !== true && Math.hypot(n.x - x, n.y - y) <= reach) out.push(n);
    return out;
  }
  // Tesoros perdidos: premian explorar. Los que ya abriste quedan anotados.
  const LOST = 48;
  function relicsNear(w, x, y, reach) {
    const v = view(w);
    const out = [];
    for (let j = Math.floor((y - reach) / LOST); j <= Math.floor((y + reach) / LOST); j++) {
      for (let i = Math.floor((x - reach) / LOST); i <= Math.floor((x + reach) / LOST); i++) {
        const k = key(i, j);
        if (!v.relics.has(k)) {
          const h = (n) => hash(w.seed, i, j, 80 + n);
          const p = { id: `${i},${j}`, x: Math.floor((i + 0.1 + h(1) * 0.8) * LOST) + 0.5, y: Math.floor((j + 0.1 + h(2) * 0.8) * LOST) + 0.5, luck: h(3) };
          v.relics.set(k, Math.hypot(p.x, p.y) > 26 && h(0) < 0.6 && !tile(w, Math.floor(p.x), Math.floor(p.y)).lake ? p : null);
        }
        const p = v.relics.get(k);
        if (p && !w.looted[p.id] && Math.hypot(p.x - x, p.y - y) <= reach) out.push(p);
      }
    }
    return out;
  }
  const LOOT = [{ cinta: 30, brazo: 5 }, { chip: 15, engranaje: 20 }, { bala: 60 }, { horno: 3, taladro: 2 }, { poste: 10, cable: 40 }];
  const RICH = [{ procesador: 8, chip: 20 }, { aleacion: 15 }, { lingote: 12 }, { panel: 3 }, { bala: 200 }];
  function loot(w, events) {
    for (const r of relicsNear(w, w.hero.x, w.hero.y, 1.8)) {
      const table = Math.hypot(r.x, r.y) > 120 ? RICH : LOOT;
      const items = table[Math.floor(r.luck * table.length)];
      w.looted[r.id] = 1;
      for (const [id, n] of Object.entries(items)) gain(w.bag, id, n);
      events.push({ t: 'loot', items, x: r.x, y: r.y });
    }
  }
  const nestMax = (n) => Math.round(300 + Math.hypot(n.x, n.y) * 2);

  // ---------- Partida ----------
  function create({ seed, hostile = true }) {
    return {
      v: 1, seed: seed | 0, rng: 0, t: 0, hostile, next: 1,
      hero: { x: 0.5, y: 0.5, hp: 100, hurt: 0, dir: 1, moving: false, cd: 0, shots: 0 },
      bag: { taladro: 2, horno: 2, generador: 1, poste: 6, cinta: 30, brazo: 6, carbon: 8, bala: 10 },
      ents: [], dug: {}, broken: {}, foes: [], queue: [], made: {}, done: [], got: {}, study: null, goals: [],
      drilled: 0, moved: 0, assembled: 0, nests: 0, launched: 0, kills: 0, optimized: 0, waves: 0, waveIn: 420, heat: 0, bosses: 0, colonies: [], spreadIn: 480, looted: {}, walked: 0, lesson: 0,
    };
  }

  // Una partida guardada que no calza se rechaza; lo que falte se completa.
  function load(saved) {
    if (!saved || saved.v !== 1 || !Array.isArray(saved.ents) || !saved.hero) return null;
    const w = { ...create({ seed: saved.seed }), ...saved };
    w.ents = w.ents.filter((e) => e && Object.hasOwn(BUILDS, e.k) && Number.isInteger(e.x) && Number.isInteger(e.y));
    return w;
  }
  const save = (w) => JSON.stringify(w, (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v));

  const has = (w, tech) => w.done.includes(tech);
  const unlocked = (w, id) => !ITEMS[id].tech || has(w, ITEMS[id].tech);
  function gain(bag, id, n = 1) { bag[id] = (bag[id] || 0) + n; if (bag[id] <= 0) delete bag[id]; }
  function record(w, id, n = 1) { w.made[id] = (w.made[id] || 0) + n; }

  // ---------- Construir ----------
  function blocked(w, k, x, y) {
    const { size } = BUILDS[k];
    const swap = isBeltKind(k);
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        if (tile(w, x + i, y + j).lake) return 'Ahí hay refrigerante.';
        const e = at(w, x + i, y + j);
        if (e && !(swap && isBeltKind(e.k))) return 'Ese lugar está ocupado.';
      }
    }
    if (k === 'taladro' && !drillOre(w, { x, y })) return 'El taladro va sobre un mineral.';
    return nestsNear(w, x, y, size + 4).length ? 'Hay un nido muy cerca.' : null;
  }
  const isBeltKind = (k) => k === 'cinta' || k === 'cintarapida' || k === 'tunel' || k === 'repartidor';

  function place(w, k, x, y, d = 0) {
    if (!Object.hasOwn(BUILDS, k)) return { error: 'Eso no se construye.' };
    const old = at(w, x, y);
    if (old && old.k === k && isBeltKind(k)) { // misma cinta: solo gira
      if (old.d === d) return { same: true };
      old.d = d;
      view(w).dirty = true;
      return { ent: old };
    }
    if (!w.bag[k]) return { error: `No te quedan: ${ITEMS[k].name.toLowerCase()}. Fabrica más con E.` };
    const error = blocked(w, k, x, y);
    if (error) return { error };
    let lanes = null;
    if (old) { lanes = old.lanes; if (k === 'repartidor' || old.k === 'repartidor') { spill(w, old); lanes = null; } gain(w.bag, old.k); w.ents.splice(w.ents.indexOf(old), 1); }
    gain(w.bag, k, -1);
    const b = BUILDS[k];
    const e = { id: w.next++, k, x, y, d: b.turn ? d : 0, hp: b.hp || 120 };
    if (b.belt) e.lanes = lanes || [[], []];
    else if (b.reach) Object.assign(e, { a: 0, hold: null });
    else if (k !== 'poste' && k !== 'muro' && k !== 'panel') Object.assign(e, { inv: {}, p: 0 });
    if (k === 'ensambladora') e.make = null;
    w.ents.push(e);
    view(w).dirty = true;
    return { ent: e };
  }

  function spill(w, e) { // lo que tenía adentro vuelve a la mochila
    for (const lane of e.lanes || []) for (const it of lane) gain(w.bag, it.i);
    for (const [id, n] of Object.entries(e.inv || {})) gain(w.bag, id, n);
    if (e.hold) gain(w.bag, e.hold);
  }
  function remove(w, x, y) {
    const e = at(w, x, y);
    if (!e) return null;
    spill(w, e);
    gain(w.bag, e.k);
    drop(w, e);
    return e;
  }
  function drop(w, e) { w.ents.splice(w.ents.indexOf(e), 1); view(w).dirty = true; }
  function rotate(w, x, y) {
    const e = at(w, x, y);
    if (!e || !BUILDS[e.k].turn) return false;
    e.d = (e.d + 1) % 4;
    view(w).dirty = true;
    return true;
  }

  // ---------- Conexiones: se rehacen solo cuando cambia algo ----------
  function refresh(w) {
    const v = view(w);
    if (!v.dirty) return;
    v.dirty = false;
    v.grid = new Map();
    for (const e of w.ents) { const { size } = BUILDS[e.k]; for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) v.grid.set(key(e.x + i, e.y + j), e); }
    const get = (x, y) => v.grid.get(key(x, y));
    v.link = new Map(); // datos de cada cinta: a dónde sigue y desde dónde llega
    const belts = w.ents.filter(isBelt);
    // Túneles: cada entrada busca su salida.
    const role = new Map();
    for (const e of belts.filter((b) => b.k === 'tunel').sort((a, b) => (a.x * DX[a.d] + a.y * DY[a.d]) - (b.x * DX[b.d] + b.y * DY[b.d]))) {
      if (role.has(e)) continue;
      role.set(e, { out: false });
      for (let i = 1; i <= 5; i++) {
        const o = get(e.x + DX[e.d] * i, e.y + DY[e.d] * i);
        if (o && o.k === 'tunel' && o.d === e.d && !role.has(o)) { role.set(e, { out: false, mate: o, gap: i }); role.set(o, { out: true, mate: e }); break; }
      }
    }
    const ahead = (e) => get(e.x + DX[e.d], e.y + DY[e.d]);
    // ¿Puede `from` entregar en `to` llegando con dirección d?
    const enters = (to, d) => isBelt(to) && (to.k === 'repartidor' || (to.k === 'tunel' ? !role.get(to).out && to.d === d : (to.d + 2) % 4 !== d));
    for (const e of belts) {
      const l = { next: null, outs: null, curve: null, tunnel: role.get(e) };
      if (e.k === 'repartidor') l.outs = [0, 1, 2, 3].map((d) => [d, get(e.x + DX[d], e.y + DY[d])]).filter(([d, o]) => o && o.k !== 'repartidor' && enters(o, d));
      else if (e.k === 'tunel' && !l.tunnel.out) l.next = l.tunnel.mate || null;
      else { const n = ahead(e); if (enters(n, e.d)) l.next = n; }
      v.link.set(e, l);
    }
    // Curvas: la que solo recibe por un costado dobla y conserva los dos carriles.
    for (const e of belts) {
      if (e.k !== 'cinta' && e.k !== 'cintarapida') continue;
      const feeds = (d) => { const o = get(e.x - DX[d], e.y - DY[d]); return isBelt(o) && o.k !== 'repartidor' && o.d === d && v.link.get(o).next === e; };
      const back = feeds(e.d) || get(e.x - DX[e.d], e.y - DY[e.d])?.k === 'repartidor';
      const [left, right] = [feeds((e.d + 1) % 4), feeds((e.d + 3) % 4)];
      if (!back && left !== right) v.link.get(e).curve = left ? (e.d + 1) % 4 : (e.d + 3) % 4; // dirección con la que llega
    }
    // Se mueven primero las de más adelante, para que la fila avance junta.
    v.order = [];
    const seen = new Set();
    for (const start of belts) {
      const path = [];
      let e = start;
      while (e && !seen.has(e)) { seen.add(e); path.push(e); e = v.link.get(e).next; }
      v.order.push(...path.reverse());
    }
    v.arms = w.ents.filter((e) => BUILDS[e.k].reach);
    v.machines = w.ents.filter((e) => e.inv || e.k === 'panel');
    // Redes eléctricas
    const poles = w.ents.filter((e) => e.k === 'poste');
    const cells = new Map();
    const { cover, wire } = BUILDS.poste;
    v.wires = [];
    const net = new Map();
    const bucket = (p) => key(Math.floor(p.x / wire), Math.floor(p.y / wire));
    const buckets = new Map();
    for (const p of poles) { const b = bucket(p); if (!buckets.has(b)) buckets.set(b, []); buckets.get(b).push(p); }
    const root = (p) => { while (net.get(p) !== p) p = net.get(p); return p; };
    for (const p of poles) net.set(p, p);
    const pairs = [];
    for (const p of poles) {
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const o of buckets.get(key(Math.floor(p.x / wire) + i, Math.floor(p.y / wire) + j)) || []) {
        const d = Math.hypot(o.x - p.x, o.y - p.y);
        if (o.id > p.id && d <= wire) pairs.push([d, p, o]);
      }
    }
    // Primero los más cercanos, y solo los cables que hacen falta.
    for (const [, p, o] of pairs.sort((a, b) => a[0] - b[0])) {
      const [a, b] = [root(p), root(o)];
      if (a !== b) { net.set(a, b); v.wires.push([p, o]); }
    }
    const nets = new Map();
    for (const p of poles) {
      const r = root(p);
      if (!nets.has(r)) nets.set(r, { makers: [], users: [], level: 0, supply: 0, demand: 0 });
      for (let j = -cover; j <= cover; j++) for (let i = -cover; i <= cover; i++) if (!cells.has(key(p.x + i, p.y + j))) cells.set(key(p.x + i, p.y + j), nets.get(r));
    }
    v.netOf = new Map();
    for (const e of w.ents) {
      const b = BUILDS[e.k];
      if (!b.use && !b.power) continue;
      let n = null;
      for (let j = 0; j < b.size && !n; j++) for (let i = 0; i < b.size && !n; i++) n = cells.get(key(e.x + i, e.y + j));
      if (!n) continue;
      v.netOf.set(e, n);
      (b.power ? n.makers : n.users).push(e);
    }
    v.nets = [...nets.values()];
    v.poleNet = (p) => nets.get(root(p));
  }

  // ---------- Cintas ----------
  // Cada carril es una lista de { i: objeto, p: avance 0..1 }, con el de más adelante primero.
  const tailRoom = (lane) => !lane.length || lane[lane.length - 1].p >= GAP;
  function insertAt(lane, item, p) {
    let n = 0;
    while (n < lane.length && lane[n].p > p) n++;
    if ((n > 0 && lane[n - 1].p - p < GAP) || (n < lane.length && p - lane[n].p < GAP)) return false;
    lane.splice(n, 0, { i: item, p });
    return true;
  }
  function handOver(w, from, to, it, lane, extra) { // pasa un objeto a la cinta siguiente
    const l = view(w).link.get(to);
    if (to.k === 'repartidor') {
      if (to.lanes[0].length >= 4) return false;
      to.lanes[0].push({ i: it.i, p: 0 });
      return true;
    }
    const side = to.k !== 'tunel' && from.d !== to.d && l.curve === null;
    if (side) return insertAt(to.lanes[from.d === (to.d + 1) % 4 ? 0 : 1], it.i, 0.5);
    if (!tailRoom(to.lanes[lane])) return false;
    to.lanes[lane].push({ i: it.i, p: Math.min(extra, to.lanes[lane].length ? to.lanes[lane][to.lanes[lane].length - 1].p - GAP : extra) });
    return true;
  }
  function moveBelts(w, dt) {
    const v = view(w);
    for (const e of v.order) {
      const l = v.link.get(e);
      if (e.k === 'repartidor') {
        const q = e.lanes[0];
        for (const it of q) it.p = Math.min(1, it.p + dt * 4);
        while (q.length && q[0].p >= 1 && l.outs.length) {
          let sent = false;
          for (let i = 0; i < l.outs.length && !sent; i++) {
            const turn = e.turn = ((e.turn || 0) + 1) % (l.outs.length * 2); // alterna salida y carril
            const [d, o] = l.outs[turn % l.outs.length];
            sent = handOver(w, { d }, o, q[0], turn < l.outs.length ? 0 : 1, 0) || handOver(w, { d }, o, q[0], turn < l.outs.length ? 1 : 0, 0);
          }
          if (!sent) break;
          q.shift();
        }
        continue;
      }
      const speed = BUILDS[e.k].belt * dt / (l.tunnel?.gap ? l.tunnel.gap * 0.6 : 1);
      for (let n = 0; n < 2; n++) {
        const lane = e.lanes[n];
        let limit = Infinity;
        for (let i = 0; i < lane.length; i++) {
          const it = lane[i];
          it.p = Math.min(it.p + speed, limit);
          if (it.p >= 1) {
            if (i === 0 && l.next && handOver(w, e, l.next, it, n, it.p - 1)) { lane.shift(); i--; continue; }
            it.p = 1;
          }
          limit = it.p - GAP;
        }
      }
    }
  }
  // Deja un objeto sobre la cinta llegando con dirección d: cae en el carril de más allá.
  function ontoBelt(e, item, d) {
    if (e.k === 'repartidor') return e.lanes[0].length < 4 && !!e.lanes[0].push({ i: item, p: 0 });
    return insertAt(e.lanes[d === (e.d + 3) % 4 ? 0 : 1], item, 0.5);
  }

  // ---------- Máquinas ----------
  const isOven = (e) => e.k === 'horno' || e.k === 'hornoelectrico';
  const total = (inv) => Object.values(inv).reduce((a, b) => a + b, 0);
  // ¿Cuántos más de este objeto le caben? 0 si no le sirve.
  function room(w, e, item) {
    const have = e.inv?.[item] || 0;
    if (e.k === 'cofre') return BUILDS.cofre.room - total(e.inv);
    if (e.k === 'generador') return item === 'carbon' ? 10 - have : 0;
    if (e.k === 'torreta') return item === 'bala' ? 20 - have : 0;
    if (e.k === 'laboratorio') return PACKS.includes(item) ? 10 - have : 0;
    if (e.k === 'plataforma') return Math.max(0, (ROCKET[item] || 0) - have);
    if (isOven(e)) {
      if (item === 'carbon') return e.k === 'horno' ? 10 - have : 0;
      if (!SMELT[item]) return 0;
      return Object.keys(SMELT).some((o) => o !== item && (e.inv[o] || e.busy === o)) ? 0 : 20 - have; // de a un mineral
    }
    if (e.k === 'ensambladora' && e.make) { const need = ITEMS[e.make].make[item]; return need ? Math.max(0, Math.max(need * 3, need + 4) - have) : 0; }
    return 0;
  }
  // ¿Le sirve este objeto, aunque ahora esté lleno?
  const accepted = (e, item) => ({ horno: item === 'carbon' || !!SMELT[item], hornoelectrico: !!SMELT[item], generador: item === 'carbon', torreta: item === 'bala', laboratorio: PACKS.includes(item), plataforma: !!ROCKET[item], ensambladora: !!e.make && !!ITEMS[e.make].make[item] })[e.k] || false;
  const accepts = (w, e, item) => (isBelt(e) ? true : room(w, e, item) > 0);
  const outputs = (e) => (e.k === 'cofre' ? Object.keys(e.inv) : isOven(e) ? Object.values(SMELT).filter((o) => e.inv[o]) : e.k === 'ensambladora' && e.make && e.inv[e.make] ? [e.make] : []);
  function put(w, e, item, d) {
    if (isBelt(e)) return ontoBelt(e, item, d);
    if (room(w, e, item) <= 0) return false;
    gain(e.inv, item);
    return true;
  }
  function takeFor(w, e, want) {
    if (isBelt(e)) {
      if (e.k === 'repartidor') return null;
      for (const lane of e.lanes) for (let i = 0; i < lane.length; i++) if (lane[i].p > 0.15 && want(lane[i].i)) return lane.splice(i, 1)[0].i;
      return null;
    }
    const item = outputs(e).find(want);
    if (item) gain(e.inv, item, -1);
    return item || null;
  }

  // Mineral que más hay bajo el taladro (cubre 4×4).
  function drillOre(w, e) {
    const sum = {};
    for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) { const n = oreLeft(w, e.x + i, e.y + j); if (n) { const { ore } = tile(w, e.x + i, e.y + j); sum[ore] = (sum[ore] || 0) + n; } }
    const best = Object.entries(sum).sort((a, b) => b[1] - a[1])[0];
    return best ? { id: best[0], n: best[1] } : null;
  }
  const spout = (e) => [[e.x + 2, e.y], [e.x + 1, e.y + 2], [e.x - 1, e.y + 1], [e.x, e.y - 1]][e.d]; // por dónde entrega
  const drillRate = (w) => 0.5 * (has(w, 'brocas') ? 1.4 : 1) * (1 + 0.15 * w.optimized);
  const craftRate = (w) => (has(w, 'turbo') ? 1.5 : 1);

  function runMachine(w, e, dt, power, events) {
    e.on = false;
    if (e.k === 'taladro') {
      if (e.p >= 1) { // con la salida tapada, espera
        const [x, y] = spout(e);
        const to = at(w, x, y);
        if (!to || !e.ore || !put(w, to, e.ore, e.d)) return;
        e.p = 0;
        w.drilled += 1;
        record(w, e.ore);
        e.ore = null;
      }
      if (!e.ore) {
        const found = (e.look || 0) <= 0 ? drillOre(w, e) : null;
        e.look = found ? 0 : (e.look || 2) - dt;
        if (!found) { e.dry = true; return; }
        e.dry = false;
        for (let n = 0; n < 16; n++) { // va rotando para gastar parejo
          e.spot = ((e.spot || 0) + 1) % 16;
          const [x, y] = [e.x - 1 + (e.spot % 4), e.y - 1 + (e.spot >> 2)];
          if (oreLeft(w, x, y) && tile(w, x, y).ore === found.id) { dig(w, x, y); e.ore = found.id; break; }
        }
      }
      e.on = true;
      e.p += dt * power * drillRate(w);
    } else if (isOven(e)) {
      const coal = e.k === 'horno';
      if (!e.busy) {
        const ore = Object.keys(SMELT).find((o) => e.inv[o]);
        if (!ore || Object.values(SMELT).some((o) => e.inv[o] && (o !== SMELT[ore] || e.inv[o] >= 20))) return;
        if (coal) { if (!e.fuel) { if (!e.inv.carbon) return; gain(e.inv, 'carbon', -1); e.fuel = 12; } e.fuel -= 1; }
        gain(e.inv, ore, -1);
        e.busy = ore;
        e.p = 0;
      }
      e.on = true;
      e.p += (dt * craftRate(w) * (coal ? 1 : power * 1.6)) / SMELT_TIME;
      if (e.p >= 1) { gain(e.inv, SMELT[e.busy]); record(w, SMELT[e.busy]); e.busy = null; e.p = 0; }
    } else if (e.k === 'ensambladora') {
      if (!e.make) return;
      const r = ITEMS[e.make];
      const n = r.n || 1;
      if (!e.busy) {
        if ((e.inv[e.make] || 0) >= Math.max(6, n * 3) || Object.entries(r.make).some(([id, k]) => (e.inv[id] || 0) < k)) return;
        for (const [id, k] of Object.entries(r.make)) gain(e.inv, id, -k);
        e.busy = e.make;
        e.p = 0;
      }
      e.on = true;
      e.p += (dt * power * 0.8 * craftRate(w)) / r.time;
      if (e.p >= 1) { gain(e.inv, e.make, n); record(w, e.make, n); w.assembled += n; e.busy = null; e.p = 0; }
    } else if (e.k === 'laboratorio') {
      const t = w.study && TECHS[w.study];
      if (!e.busy) {
        if (!t) return;
        const packs = PACKS.slice(0, t.packs);
        if (packs.some((p) => !e.inv[p])) return;
        for (const p of packs) gain(e.inv, p, -1);
        e.busy = w.study;
        e.p = 0;
      }
      e.on = true;
      e.p += (dt * power) / 5;
      if (e.p >= 1) { study(w, e.busy, events); e.busy = null; e.p = 0; }
    } else if (e.k === 'torreta') {
      e.p = Math.max(0, e.p - dt);
      if (e.p > 0 || (!e.inv.bala && !e.shots)) return;
      const c = mid(e);
      const foe = nearestFoe(w, c, BUILDS.torreta.range);
      if (!foe) return;
      if (!e.shots) { gain(e.inv, 'bala', -1); e.shots = 10; }
      e.shots -= 1;
      e.p = 0.14;
      e.aim = Math.atan2(foe.y - c.y, foe.x - c.x);
      shoot(w, c, foe, events);
    } else if (e.k === 'laser') {
      const c = mid(e);
      const foe = power > 0.05 && nearestFoe(w, c, BUILDS.laser.range);
      if (!foe) return;
      e.on = true;
      e.aim = Math.atan2(foe.y - c.y, foe.x - c.x);
      e.p += dt;
      if (e.p < 0.1) return;
      e.p = 0;
      shoot(w, c, foe, events, 1.1 * power, true);
    }
  }

  const techCost = (w, id) => (TECHS[id].endless ? Math.round(TECHS[id].cost * 1.4 ** w.optimized) : TECHS[id].cost);
  const canStudy = (w, id) => (TECHS[id].endless || !has(w, id)) && (TECHS[id].needs || []).every((n) => has(w, n));
  function setStudy(w, id) { if (!Object.hasOwn(TECHS, id) || !canStudy(w, id)) return false; w.study = id; return true; }
  function study(w, id, events) {
    if (!canStudy(w, id)) return; // otro laboratorio la terminó antes
    w.got[id] = (w.got[id] || 0) + 1;
    if (w.got[id] < techCost(w, id)) return;
    if (TECHS[id].endless) { w.optimized += 1; w.got[id] = 0; } else w.done.push(id);
    if (w.study === id && !TECHS[id].endless) w.study = null;
    events.push({ t: 'tech', id });
  }

  function moveArm(w, e, dt, power) {
    const b = BUILDS[e.k];
    const step = (dt * power) / 0.4;
    e.on = false;
    const from = at(w, e.x - DX[e.d] * b.reach, e.y - DY[e.d] * b.reach);
    const to = at(w, e.x + DX[e.d] * b.reach, e.y + DY[e.d] * b.reach);
    if (!e.hold) {
      if (e.a > 0) { e.a = Math.max(0, e.a - step); e.on = true; return; }
      if (!from || !to || power < 0.05 || BUILDS[from.k].reach) return;
      e.hold = takeFor(w, from, (item) => accepts(w, to, item));
      if (e.hold) e.on = true;
    } else {
      if (e.a < 1) { e.a = Math.min(1, e.a + step); e.on = true; return; }
      if (to && put(w, to, e.hold, e.d)) { e.hold = null; w.moved += 1; e.on = true; }
    }
  }

  function runPower(w, dt) {
    for (const n of view(w).nets) {
      n.demand = 0;
      for (const e of n.users) n.demand += e.on ? BUILDS[e.k].use : BUILDS[e.k].use * 0.04;
      let sun = 0;
      const burners = [];
      for (const e of n.makers) {
        if (e.k === 'panel') sun += BUILDS.panel.power;
        else { if (!(e.fuel > 0) && e.inv.carbon && n.demand > sun) { gain(e.inv, 'carbon', -1); e.fuel = COAL; } e.on = false; if (e.fuel > 0) burners.push(e); }
      }
      n.supply = sun + burners.length * BUILDS.generador.power;
      n.level = n.demand ? Math.min(1, n.supply / n.demand) : n.supply ? 1 : 0;
      const each = burners.length ? Math.min(BUILDS.generador.power, Math.max(0, n.demand - sun) / burners.length) : 0;
      for (const e of burners) { e.fuel = Math.max(0, e.fuel - each * dt); e.on = each > 1; }
    }
  }

  // ---------- A mano ----------
  // Fabrica con lo que haya, haciendo también las piezas intermedias. Devuelve qué falta si no alcanza.
  function plan(w, id, times = 1) {
    const bag = { ...w.bag };
    const cost = {};
    const left = {};
    const lack = {};
    let time = 0;
    const need = (item, n, deep) => {
      const spare = Math.min(n, left[item] || 0);
      if (spare) { gain(left, item, -spare); n -= spare; }
      if (deep) { const own = Math.min(n, bag[item] || 0); if (own) { gain(bag, item, -own); gain(cost, item, own); n -= own; } }
      if (!n) return;
      const r = ITEMS[item];
      if (!r.make || r.machine || !unlocked(w, item)) { gain(lack, item, n); return; }
      const runs = Math.ceil(n / (r.n || 1));
      time += runs * r.time;
      for (const [part, k] of Object.entries(r.make)) need(part, k * runs, true);
      const extra = runs * (r.n || 1) - n;
      if (extra) gain(left, item, extra);
    };
    need(id, (ITEMS[id].n || 1) * times, false);
    return { cost, left, lack, time, ok: !Object.keys(lack).length };
  }
  function craft(w, id, times = 1) {
    if (!Object.hasOwn(ITEMS, id) || !ITEMS[id].make || !unlocked(w, id)) return { error: 'Todavía no sabes fabricar eso.' };
    if (ITEMS[id].machine) return { error: `${ITEMS[id].name}: solo la hace una ensambladora.` };
    if (w.queue.length >= 12) return { error: 'La fila de fabricación está llena.' };
    const p = plan(w, id, times);
    if (!p.ok) return { error: `Te falta: ${Object.entries(p.lack).map(([i, n]) => `${n} de ${ITEMS[i].name.toLowerCase()}`).join(', ')}.` };
    for (const [i, n] of Object.entries(p.cost)) gain(w.bag, i, -n);
    w.queue.push({ id, n: (ITEMS[id].n || 1) * times, cost: p.cost, left: p.left, time: p.time, p: 0 });
    return { ok: true };
  }
  function cancel(w, i) {
    const q = w.queue.splice(i, 1)[0];
    if (q) for (const [id, n] of Object.entries(q.cost)) gain(w.bag, id, n);
  }
  function runQueue(w, dt, events) {
    const q = w.queue[0];
    if (!q) return;
    q.p += dt;
    if (q.p < q.time) return;
    w.queue.shift();
    gain(w.bag, q.id, q.n);
    record(w, q.id, q.n);
    for (const [id, n] of Object.entries(q.left)) gain(w.bag, id, n);
    events.push({ t: 'crafted', id: q.id, n: q.n });
  }
  // Mover entre la mochila y una máquina.
  function give(w, e, id, n = Infinity) {
    if (!e.inv) return 0;
    const k = Math.floor(Math.min(n, w.bag[id] || 0, room(w, e, id)));
    if (k <= 0) return 0;
    gain(w.bag, id, -k);
    gain(e.inv, id, k);
    return k;
  }
  function grab(w, e, id, n = Infinity) {
    const k = Math.min(n, e.inv?.[id] || 0);
    if (k > 0) { gain(e.inv, id, -k); gain(w.bag, id, k); }
    return k;
  }
  function setMake(w, e, id) {
    if (e.k !== 'ensambladora' || (id && (!ITEMS[id]?.make || !unlocked(w, id)))) return false;
    if (e.make === id) return true;
    if (e.busy) for (const [i, n] of Object.entries(ITEMS[e.busy].make)) gain(w.bag, i, n); // lo que estaba a medias
    for (const [i, n] of Object.entries(e.inv)) gain(w.bag, i, n);
    Object.assign(e, { make: id, inv: {}, busy: null, p: 0 });
    return true;
  }
  function launch(w, e) {
    if (e.k !== 'plataforma' || Object.entries(ROCKET).some(([id, n]) => (e.inv[id] || 0) < n)) return false;
    e.inv = {};
    w.launched += 1;
    return true;
  }

  // ---------- Virus ----------
  const evolution = (w) => 1 - Math.exp(-(w.t / 14400 + w.waves * 0.025 + w.nests * 0.02));
  const firepower = (w) => (has(w, 'cortafuegos') ? 12 : 6);
  function nearestFoe(w, p, range) {
    let best = null;
    let d = range;
    for (const f of w.foes) { const k = Math.hypot(f.x - p.x, f.y - p.y); if (f.hp > 0 && k < d) { d = k; best = f; } }
    return best;
  }
  function shoot(w, from, foe, events, force = 1, laser = false) {
    foe.hp -= firepower(w) * force;
    foe.hit = 0.1;
    events.push({ t: 'shot', x: from.x, y: from.y, tx: foe.x, ty: foe.y, laser });
    if (foe.hp <= 0) { w.kills += 1; if (FOES[foe.id].boss) w.bosses += 1; events.push({ t: 'die', x: foe.x, y: foe.y, id: foe.id }); }
  }
  function hatch(w, n, guard, boss) {
    const evo = evolution(w);
    const kinds = Object.keys(FOES).filter((id) => FOES[id].evo <= evo);
    const id = boss || kinds[Math.floor(rnd(w) ** 1.4 * kinds.length)];
    const hp = Math.round(FOES[id].hp * (1 + w.waves * (boss ? 0.06 : 0.015)));
    const a = rnd(w) * Math.PI * 2;
    w.foes.push({ id, key: w.next++, x: n.x + Math.cos(a) * 2, y: n.y + Math.sin(a) * 2, hp, max: hp, bite: 0, home: guard ? n.id : null });
  }
  const nestsBy = (w, p) => nestsNear(w, p.x, p.y, 170).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
  // Los virus fundan un nido nuevo, cada vez más cerca de tu fábrica.
  function spread(w, events) {
    const hot = w.ents.filter((e) => BUILDS[e.k].heat);
    if (!hot.length || w.colonies.length >= 24) return;
    const target = hot[Math.floor(rnd(w) * hot.length)];
    const from = nestsBy(w, target)[0];
    if (!from) return;
    for (let i = 0; i < 12; i++) {
      const k = 0.25 + rnd(w) * 0.25;
      const p = { x: Math.floor(from.x + (target.x - from.x) * k + (rnd(w) - 0.5) * 24) + 0.5, y: Math.floor(from.y + (target.y - from.y) * k + (rnd(w) - 0.5) * 24) + 0.5 };
      if (tile(w, Math.floor(p.x), Math.floor(p.y)).lake || w.ents.some((e) => Math.hypot(e.x - p.x, e.y - p.y) < 30) || nestsNear(w, p.x, p.y, 12).length || Math.hypot(w.hero.x - p.x, w.hero.y - p.y) < 25) continue;
      w.colonies.push({ id: `c${w.next++}`, ...p });
      events.push({ t: 'colony', ...p });
      return;
    }
  }
  function strike(w, x, y, base, events) { // daño a lo que haya en esa casilla
    const e = at(w, Math.floor(x), Math.floor(y));
    if (!e || BUILDS[e.k].flat) return;
    e.hp -= base.dmg;
    if (e.hp <= 0) { events.push({ t: 'broken', x: e.x, y: e.y, k: e.k }); drop(w, e); }
  }
  function explode(w, f, base, events) {
    f.hp = 0;
    events.push({ t: 'boom', x: f.x, y: f.y });
    for (const e of w.ents.filter((o) => { const c = mid(o); return Math.hypot(c.x - f.x, c.y - f.y) < base.boom + BUILDS[o.k].size / 2 - 0.5; })) { e.hp -= base.dmg; if (e.hp <= 0) { events.push({ t: 'broken', x: e.x, y: e.y, k: e.k }); drop(w, e); } }
    const h = w.hero;
    if (Math.hypot(h.x - f.x, h.y - f.y) < base.boom) { h.hp -= 30; h.hurt = 6; events.push({ t: 'ouch', n: 30 }); }
  }

  function runFoes(w, dt, events) {
    const h = w.hero;
    if (w.hostile) {
      if (w.heat > 15) w.waveIn -= dt;
      if (w.waveIn <= 0) {
        w.waveIn = Math.max(140, 250 - w.waves * 4);
        const target = w.ents.find((e) => BUILDS[e.k].heat) || h;
        const nests = nestsBy(w, target);
        if (nests.length && w.foes.length < 80) {
          w.waves += 1;
          const n = Math.min(45, 90 - w.foes.length, Math.round(2 + w.waves * 0.7 + w.heat / 90)); // nunca más de 90 a la vez
          const from = nests.slice(0, w.waves > 12 ? 3 : w.waves > 5 ? 2 : 1); // con el tiempo atacan por varios lados
          for (let i = 0; i < n; i++) hatch(w, from[i % from.length], false);
          const boss = w.waves % 8 === 0;
          if (boss) hatch(w, nests[0], false, 'kernel');
          events.push({ t: 'wave', n, boss, x: nests[0].x, y: nests[0].y });
        }
      }
      if (w.heat > 40) w.spreadIn -= dt;
      if (w.spreadIn <= 0) { w.spreadIn = 420; spread(w, events); }
      for (const n of nestsNear(w, h.x, h.y, 13)) { // el nido se defiende
        w.guard = (w.guard || 0) - dt;
        if (w.guard <= 0) { w.guard = 3.5; if (w.foes.filter((f) => f.home === n.id).length < 6) hatch(w, n, true); }
      }
    }
    const targets = w.foes.length ? w.ents.filter((e) => BUILDS[e.k].heat || BUILDS[e.k].range) : [];
    for (const f of w.foes) {
      const base = FOES[f.id];
      f.hit = Math.max(0, (f.hit || 0) - dt);
      f.bite -= dt;
      f.think = (f.think || 0) - dt;
      const toHero = Math.hypot(h.x - f.x, h.y - f.y);
      if (f.think <= 0) {
        f.think = 1.5;
        let best = null;
        let d = Infinity;
        for (const e of targets) { const c = mid(e); const k = Math.hypot(c.x - f.x, c.y - f.y); if (k < d) { d = k; best = c; } }
        f.goal = best;
      }
      const goal = toHero < 8 || !f.goal || f.home ? h : f.goal;
      if (f.home && toHero > 30) { f.hp = 0; continue; } // el guardián se rinde
      const [dx, dy] = [goal.x - f.x, goal.y - f.y];
      const d = Math.hypot(dx, dy) || 1;
      if (base.boom && d < 1.6) { explode(w, f, base, events); continue; }
      if (base.range && d < base.range) { // escupe desde lejos
        if (f.bite <= 0) {
          f.bite = 1.3;
          events.push({ t: 'spit', x: f.x, y: f.y, tx: goal.x, ty: goal.y });
          if (goal === h) { h.hp -= base.dmg; h.hurt = 6; events.push({ t: 'ouch', n: base.dmg }); } else strike(w, goal.x, goal.y, { dmg: base.dmg * 2 }, events);
        }
        continue;
      }
      if (goal === h && d < base.r + 0.5) {
        if (f.bite <= 0) { f.bite = 0.8; h.hp -= base.dmg; h.hurt = 6; events.push({ t: 'ouch', n: base.dmg }); }
        continue;
      }
      const [nx, ny] = [f.x + (dx / d) * base.speed * dt, f.y + (dy / d) * base.speed * dt];
      const wall = at(w, Math.floor(nx + (dx / d) * 0.3), Math.floor(ny + (dy / d) * 0.3));
      if (wall && !BUILDS[wall.k].flat) {
        if (base.boom) { explode(w, f, base, events); continue; }
        if (f.bite <= 0) {
          f.bite = 0.8;
          wall.hp -= base.dmg;
          events.push({ t: 'bite', x: f.x, y: f.y });
          if (wall.hp <= 0) { events.push({ t: 'broken', x: wall.x, y: wall.y, k: wall.k }); drop(w, wall); }
        }
      } else { f.x = nx; f.y = ny; }
    }
    for (let i = 0; i < w.foes.length; i++) for (let k = i + 1; k < w.foes.length; k++) { // que no se amontonen
      const [a, b] = [w.foes[i], w.foes[k]];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const d = Math.hypot(dx, dy) || 0.01;
      if (d < 0.7) { const s = ((0.7 - d) / d) * 0.2; a.x -= dx * s; a.y -= dy * s; b.x += dx * s; b.y += dy * s; }
    }
    w.foes = w.foes.filter((f) => f.hp > 0);
  }

  function runHero(w, input, dt, events) {
    const h = w.hero;
    const len = Math.hypot(input.x || 0, input.y || 0);
    h.moving = len > 0.1;
    if (h.moving) {
      w.walked += dt * 7;
      const v = (7 * (has(w, 'patines') ? 1.4 : 1) * dt) / Math.max(1, len);
      const [nx, ny] = [h.x + input.x * v, h.y + input.y * v];
      if (!tile(w, Math.floor(nx), Math.floor(h.y)).lake) h.x = nx;
      if (!tile(w, Math.floor(h.x), Math.floor(ny)).lake) h.y = ny;
      if (Math.abs(input.x) > 0.1) h.dir = input.x < 0 ? -1 : 1;
    }
    h.hurt = Math.max(0, h.hurt - dt);
    if (!h.hurt) h.hp = Math.min(100, h.hp + 12 * dt);
    if (h.hp <= 0) { Object.assign(h, { x: 0.5, y: 0.5, hp: 100, hurt: 0 }); events.push({ t: 'fainted' }); }
    // Picar a mano
    const t = input.dig;
    if (t && oreLeft(w, t.x, t.y) && Math.hypot(t.x + 0.5 - h.x, t.y + 0.5 - h.y) < 9) {
      if (!h.digAt || h.digAt.x !== t.x || h.digAt.y !== t.y) h.digAt = { x: t.x, y: t.y, p: 0 };
      h.digAt.p += dt / 0.55;
      if (h.digAt.p >= 1) { h.digAt.p = 0; const { ore } = tile(w, t.x, t.y); dig(w, t.x, t.y); gain(w.bag, ore); record(w, ore); events.push({ t: 'dug', id: ore, x: t.x, y: t.y }); }
    } else h.digAt = null;
    // Dispara sola si lleva munición; a los nidos también.
    h.cd = Math.max(0, h.cd - dt);
    if (!h.cd && (w.bag.bala || h.shots)) {
      const foe = nearestFoe(w, h, 8);
      const nest = !foe && nestsNear(w, h.x, h.y, 9)[0];
      if (foe || nest) {
        if (!h.shots) { gain(w.bag, 'bala', -1); h.shots = 10; }
        h.shots -= 1;
        h.cd = 0.13;
        if (foe) shoot(w, h, foe, events);
        else {
          const hp = (w.broken[nest.id] ?? nestMax(nest)) - firepower(w);
          events.push({ t: 'shot', x: h.x, y: h.y, tx: nest.x, ty: nest.y });
          w.broken[nest.id] = hp > 0 ? hp : true;
          if (hp <= 0) { w.nests += 1; events.push({ t: 'nest', x: nest.x, y: nest.y }); }
        }
      }
    }
  }

  function step(w, input, dt) {
    const events = [];
    refresh(w);
    const v = view(w);
    w.t += dt;
    runHero(w, input, dt, events);
    runQueue(w, dt, events);
    runPower(w, dt);
    const level = (e) => v.netOf.get(e)?.level || 0;
    let heat = 0;
    for (const e of v.machines) {
      if (!e.inv) continue;
      const on = e.on; // el generador ya decidió el suyo
      if (e.k !== 'generador') runMachine(w, e, dt, level(e), events);
      if (e.k === 'generador' ? on : e.on) heat += BUILDS[e.k].heat || 0;
    }
    w.heat += (heat - w.heat) * Math.min(1, dt / 20);
    moveBelts(w, dt);
    for (const e of v.arms) moveArm(w, e, dt, level(e));
    runFoes(w, dt, events);
    // Tu mascota repara lo que tiene cerca.
    w.fix = (w.fix || 0) - dt;
    if (w.fix <= 0) {
      w.fix = 0.5;
      for (const e of w.ents) { const max = BUILDS[e.k].hp || 120; if (e.hp < max && Math.hypot(e.x - w.hero.x, e.y - w.hero.y) < 7) e.hp = Math.min(max, e.hp + 10); }
      loot(w, events);
      teach(w, events);
      const g = goal(w);
      if (g) { const [n, of] = g.of(w); if (n >= of) { w.goals.push(g.id); events.push({ t: 'goal', id: g.id }); } }
    }
    return events;
  }

  // Por qué está parada una máquina: energia, carbon, mineral, bala, receta o null.
  function trouble(w, e, level) {
    const b = BUILDS[e.k];
    if (b.use && level < 0.05) return 'energia';
    if (e.k === 'taladro') return e.dry ? 'mineral' : null;
    if (e.k === 'horno') return !e.busy && !e.fuel && !e.inv.carbon ? 'carbon' : null;
    if (e.k === 'generador') return !(e.fuel > 0) && !e.inv.carbon ? 'carbon' : null;
    if (e.k === 'torreta') return e.inv.bala || e.shots ? null : 'bala';
    if (e.k === 'ensambladora') return e.make ? null : 'receta';
    return null;
  }

  const api = { hash, noise, trouble, accepted, COAL, DX, DY, ITEMS, SMELT, PACKS, BUILDS, ROCKET, TECHS, FOES, GOALS, LESSONS, lesson, starts, biome, relicsNear, create, load, save, step, tile, oreLeft, at, view, refresh, mid, isBelt, isBeltKind, blocked, place, remove, rotate, room, give, grab, setMake, outputs, launch, plan, craft, cancel, unlocked, has, canStudy, setStudy, techCost, goal, nestsNear, nestMax, spout, drillOre, evolution };
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.Factory = api;
})();
