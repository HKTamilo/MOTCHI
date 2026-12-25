// Datos del juego. Lo usan el proceso principal (require) y las ventanas (<script>).
(() => {
  const TRAITS = {
    curioso: { name: 'Curiosidad', adj: 'curioso', form: 'cursor' },
    jugueton: { name: 'Juego', adj: 'juguetón', form: 'turbo' },
    mimoso: { name: 'Cariño', adj: 'mimoso', form: 'cache' },
    gloton: { name: 'Apetito', adj: 'glotón', form: 'kernel' },
  };

  const FORMS = {
    egg: { name: 'Huevo', stage: 0 },
    bit: { name: 'Bit', stage: 1 },
    byte: { name: 'Byte', stage: 2 },
    cursor: { name: 'Cursor', stage: 3 },
    turbo: { name: 'Turbo', stage: 3 },
    cache: { name: 'Caché', stage: 3 },
    kernel: { name: 'Kernel', stage: 3 },
  };

  // XP acumulada necesaria para pasar a la siguiente etapa.
  const STAGE_XP = [5, 60, 260];

  const FOODS = {
    manzana: { name: 'Manzana', price: 0, fill: 14 },
    brocoli: { name: 'Brócoli', price: 2, fill: 20 },
    galleta: { name: 'Galleta', price: 3, fill: 16 },
    pizza: { name: 'Pizza', price: 5, fill: 32 },
    sushi: { name: 'Sushi', price: 6, fill: 28 },
    helado: { name: 'Helado', price: 4, fill: 18 },
  };

  const GAMES = {
    arena: { name: 'Oleadas', desc: 'Roguelike infinito: combina armas y cartas contra oleadas cada vez más difíciles. Da más monedas que los otros.', window: true },
    fabrica: { name: 'La Fábrica', desc: 'Un mundo infinito: saca minerales, arma cintas y máquinas que fabrican solas, investiga y defiéndete de los virus.', window: true },
    lluvia: { name: 'Lluvia de comida', desc: 'Atrapa la comida y esquiva los bugs.' },
    memoria: { name: 'Memotest', desc: 'Encuentra las parejas con pocos intentos.' },
    eco: { name: 'Eco', desc: 'Repite la secuencia, cada vez más larga.' },
  };

  const ITEMS = {
    disquete: { name: 'Disquete', rarity: 'común', text: 'Guarda 1,44 MB de nostalgia.' },
    tecla: { name: 'Tecla Esc', rarity: 'común', text: 'Alguien quiso escapar.' },
    pila: { name: 'Pila usada', rarity: 'común', text: 'Le queda un 3 %.' },
    cable: { name: 'Cable misterioso', rarity: 'común', text: 'Nadie sabe de qué era.' },
    carpeta: { name: 'Carpeta vacía', rarity: 'común', text: 'Se llama "Nueva carpeta (7)".' },
    cookie: { name: 'Cookie aceptada', rarity: 'común', text: 'La aceptó sin leer nada.' },
    disco: { name: 'CD rayado', rarity: 'raro', text: 'Salta siempre en la mejor parte.' },
    reloj: { name: 'Reloj de arena', rarity: 'raro', text: 'Un momento, por favor.' },
    puntero: { name: 'Puntero perdido', rarity: 'raro', text: 'Estaba en el otro monitor.' },
    chip: { name: 'Chip antiguo', rarity: 'raro', text: 'Todavía sueña a 8 bits.' },
    bug: { name: 'Bug dorado', rarity: 'legendario', text: 'No es un error, es una joya.' },
    pixel: { name: 'Píxel muerto', rarity: 'legendario', text: 'Descansa en paz, 1024×768.' },
  };

  const SLOTS = {
    pared: 'Pared', piso: 'Piso', alfombra: 'Alfombra', cuadro: 'Cuadro',
    izquierda: 'Rincón izquierdo', derecha: 'Rincón derecho', gorro: 'Accesorio', carcasa: 'Carcasa',
  };

  const DECOR = {
    'pared-lisa': { slot: 'pared', name: 'Lisa', price: 0 },
    'pared-rayas': { slot: 'pared', name: 'Rayas', price: 30 },
    'pared-lunares': { slot: 'pared', name: 'Lunares', price: 40 },
    'pared-noche': { slot: 'pared', name: 'Noche', price: 60 },
    'pared-ladrillo': { slot: 'pared', name: 'Ladrillo', price: 45 },
    'pared-palacio': { slot: 'pared', name: 'Palacio', price: 80 },
    'piso-madera': { slot: 'piso', name: 'Madera', price: 0 },
    'piso-damero': { slot: 'piso', name: 'Damero', price: 30 },
    'piso-cesped': { slot: 'piso', name: 'Césped', price: 45 },
    'piso-marmol': { slot: 'piso', name: 'Mármol', price: 70 },
    'alfombra-redonda': { slot: 'alfombra', name: 'Redonda', price: 20 },
    'alfombra-arcoiris': { slot: 'alfombra', name: 'Arcoíris', price: 35 },
    'alfombra-persa': { slot: 'alfombra', name: 'Persa', price: 60 },
    'cuadro-montana': { slot: 'cuadro', name: 'Montaña', price: 20 },
    'cuadro-marciano': { slot: 'cuadro', name: 'Marciano', price: 35 },
    'cuadro-corazon': { slot: 'cuadro', name: 'Neón', price: 40 },
    'cuadro-oceano': { slot: 'cuadro', name: 'Velero', price: 45 },
    'izq-planta': { slot: 'izquierda', name: 'Planta', price: 0 },
    'izq-lampara': { slot: 'izquierda', name: 'Lámpara', price: 25 },
    'izq-libros': { slot: 'izquierda', name: 'Biblioteca', price: 50 },
    'izq-gato': { slot: 'izquierda', name: 'Torre de gato', price: 65 },
    'der-compu': { slot: 'derecha', name: 'Compu retro', price: 45 },
    'der-pecera': { slot: 'derecha', name: 'Pecera', price: 55 },
    'der-arcade': { slot: 'derecha', name: 'Arcade', price: 90 },
    'der-chimenea': { slot: 'derecha', name: 'Chimenea', price: 110 },
    'gorro-mono': { slot: 'gorro', name: 'Moño', price: 20 },
    'gorro-gorra': { slot: 'gorro', name: 'Gorra', price: 25 },
    'gorro-auriculares': { slot: 'gorro', name: 'Auriculares', price: 40 },
    'gorro-corona': { slot: 'gorro', name: 'Corona', price: 120 },
    'carcasa-mandarina': { slot: 'carcasa', name: 'Mandarina', price: 15, color: '#f0713a' },
    'carcasa-laguna': { slot: 'carcasa', name: 'Laguna', price: 0, color: '#1f8a8c' },
    'carcasa-cereza': { slot: 'carcasa', name: 'Cereza', price: 15, color: '#c8324f' },
    'carcasa-grafito': { slot: 'carcasa', name: 'Grafito', price: 15, color: '#474d57' },
  };

  const REQUIRED_SLOTS = ['pared', 'piso', 'carcasa'];

  const RARITIES = {
    inicial: { name: 'Inicial', color: '#d77757', rate: 3 },
    comun: { name: 'Común', color: '#8f9bb0', weight: 50, refund: 8, rate: 2 },
    raro: { name: 'Raro', color: '#3f8fe0', weight: 26, refund: 12, rate: 3 },
    epico: { name: 'Épico', color: '#a24fe0', weight: 14, refund: 25, rate: 5 },
    legendario: { name: 'Legendario', color: '#f0a020', weight: 7, refund: 60, rate: 8 },
    mitico: { name: 'Mítico', color: '#e8364f', weight: 2.5, refund: 120, rate: 12 },
    secreto: { name: 'Secreto', color: '#14b8a6', weight: 0.5, refund: 250, rate: 20 },
  };

  // look: ver src/shared/creatures.js. Agregar una especie es agregar una línea.
  const SPECIES = {
    byte: { name: 'Byte', rarity: 'inicial', look: { c: '#46b6c6', shape: 'wide', ears: 'bear', inner: '#a8ecf2', belly: '#c9f4f6' } },
    gato: { name: 'Miga', rarity: 'comun', look: { c: '#f2a65a', ears: 'cat', inner: '#ffd9b8', tail: 'cat', mark: ['stripes', '#c9713a'], belly: '#fff0dc' } },
    rana: { name: 'Charco', rarity: 'comun', look: { c: '#7cc655', shape: 'wide', ears: 'frog', belly: '#e6f7bf' } },
    pollito: { name: 'Pío', rarity: 'comun', look: { c: '#ffd64f', ears: 'crest', inner: '#ff9b42', beak: '#ff9b42', limb: '#ff9b42' } },
    conejo: { name: 'Nube', rarity: 'comun', look: { c: '#e9e4f2', ears: 'bunny', inner: '#ffb7c8', tail: 'puff' } },
    hongo: { name: 'Tino', rarity: 'comun', look: { c: '#f5e3c6', shape: 'mush', cap: '#e04b4b' } },
    gota: { name: 'Gota', rarity: 'comun', look: { c: '#5cb8f0', shape: 'blob', mark: ['spots', '#a6def9'] } },
    zorro: { name: 'Canela', rarity: 'raro', look: { c: '#f08a3c', ears: 'fox', inner: '#5e3328', tail: 'fox', mark: ['muzzle', '#fff3e2'], limb: '#5e3328' } },
    pinguino: { name: 'Frac', rarity: 'raro', look: { c: '#3b4a6b', shape: 'tall', mark: ['muzzle', '#f7f9fc'], beak: '#ffab3d', limb: '#ffab3d' } },
    panda: { name: 'Bambú', rarity: 'raro', look: { c: '#f4f4f0', shape: 'wide', ears: 'bear', earC: '#39394a', inner: '#39394a', mark: ['patches', '#39394a'], eyes: '#ffffff', limb: '#39394a' } },
    ajolote: { name: 'Lolo', rarity: 'raro', look: { c: '#ffb3c9', shape: 'round', ears: 'gills', inner: '#e8557f', belly: '#fff0f4' } },
    cactus: { name: 'Pincho', rarity: 'raro', look: { c: '#4fa86a', shape: 'tall', mark: ['ribs', '#3b8854'], flower: '#ff7fae' } },
    fantasma: { name: 'Buu', rarity: 'epico', look: { c: '#dcd9ff', shape: 'ghost', aura: '#b9a8ff' } },
    dragon: { name: 'Brasa', rarity: 'epico', look: { c: '#e2553f', ears: 'horns', inner: '#ffd27a', tail: 'dragon', wings: '#ff9a4d', belly: '#ffe2a8' } },
    robot: { name: 'Tuerca', rarity: 'epico', look: { c: '#c2ccdc', shape: 'box', ears: 'antenna', inner: '#ff7a4d', mark: ['panel', '#243056'], eyes: '#5df0dd' } },
    pulpo: { name: 'Tinta', rarity: 'epico', look: { c: '#8a5fd3', shape: 'octo', mark: ['spots', '#b797f0'] } },
    unicornio: { name: 'Iris', rarity: 'legendario', look: { c: '#fdf4ff', ears: 'unicorn', inner: '#ffc2dd', tail: 'puff', aura: '#ffe07a' } },
    fenix: { name: 'Ascua', rarity: 'legendario', look: { c: '#ff7a2e', ears: 'crest', inner: '#ffe14d', wings: '#ffc93d', beak: '#ffe14d', belly: '#ffd98a', aura: '#ff4d2e' } },
    kitsune: { name: 'Luna', rarity: 'legendario', look: { c: '#eef2ff', ears: 'fox', inner: '#6f8cff', tail: 'twin', mark: ['stars', '#8fa6ff'], eyes: '#3c57d6', aura: '#a9baff' } },
    galaxia: { name: 'Nébula', rarity: 'mitico', look: { c: '#43309a', ears: 'horns', inner: '#7df0ff', tail: 'dragon', wings: '#c452e0', mark: ['stars', '#ffffff'], eyes: '#7df0ff', aura: '#f58bff' } },
    dorado: { name: 'Midas', rarity: 'mitico', look: { c: '#f5bd2f', ears: 'cat', inner: '#fff1b0', tail: 'twin', mark: ['spots', '#ffe98a'], eyes: '#8a1f3a', aura: '#ffffff' } },
    glitch: { name: 'Gl1tch', rarity: 'secreto', look: { c: '#ff3d81', shape: 'box', ears: 'cat', inner: '#ffffff', glitch: true, aura: '#2de2e6' } },
  };
  // Píxeles de pantalla por cada píxel de la mascota en el escritorio.
  const SIZES = { 2: 'Chica', 3: 'Mediana', 4: 'Grande' };
  const PULL_PRICE = 30;
  const PITY = 10; // cada tantas tiradas sale épico o mejor
  const BALLS = [['roja', '#ff6a5c'], ['amarilla', '#ffc93d'], ['verde', '#58c96a'], ['azul', '#58a8ff'], ['morada', '#b07cf5']];
  const COMBO = 3; // bolas seguidas del mismo color para asegurar raro o mejor
  const LUCK = { doble: 0.1, lluvia: 0.12 }; // sorpresas que pueden venir con cualquier bola

  // Habitaciones del hotel. Entran dos huéspedes en cada una.
  const ROOMS = [
    { name: 'Bosque', price: 0 }, { name: 'Salón', price: 0 }, { name: 'Playa', price: 60 },
    { name: 'Noche', price: 120 }, { name: 'Laboratorio', price: 200 }, { name: 'Ático mágico', price: 320 },
  ];
  const HOTEL_CAP_HOURS = 8;
  const RANK = Object.keys(RARITIES);
  // Se alojan las mascotas que tienes, menos la que te acompaña; primero las más raras.
  const guests = (state) => [api.START, ...Object.keys(state.pets)]
    .filter((id) => SPECIES[id] && id !== state.skin)
    .sort((x, y) => RANK.indexOf(SPECIES[y].rarity) - RANK.indexOf(SPECIES[x].rarity))
    .slice(0, state.hotel.rooms * 2);
  const income = (state) => guests(state).reduce((sum, id) => sum + RARITIES[SPECIES[id].rarity].rate, 0);
  const MAX_CUSTOMS = 12;

  // Misiones del día: of es un contador de progress() en pet.js y goal, cuánto hay que sumar hoy.
  const MISSIONS = {
    mimos: { text: 'Hazle 8 mimos', of: 'mimos', goal: 8, pay: 12, icon: 'corazon' },
    comidas: { text: 'Dale 3 comidas', of: 'comidas', goal: 3, pay: 15, icon: 'manzana' },
    bano: { text: 'Báñala una vez', of: 'banos', goal: 1, pay: 12, icon: 'jabon' },
    explorar: { text: 'Mándala a explorar 2 veces', of: 'exploraciones', goal: 2, pay: 25, icon: 'mapa' },
    jugar: { text: 'Juega 3 minijuegos', of: 'minijuegos', goal: 3, pay: 25, icon: 'control' },
    oleadas: { text: 'Termina una partida de Oleadas', of: 'batallas', goal: 1, pay: 30, icon: 'espada' },
    garra: { text: 'Saca 2 bolas de la máquina', of: 'tiradas', goal: 2, pay: 25, icon: 'huevo' },
    hotel: { text: 'Cobra las monedas del hotel', of: 'cobros', goal: 1, pay: 12, icon: 'campana' },
  };
  const MISSIONS_A_DAY = 3;
  const ALL_DONE = 30; // premio por cobrar las tres

  // Logros: se cobran una sola vez. steps son metas con su premio: bronce, plata y oro.
  const MEDALS = {
    coleccion: { name: 'Gran hotelero', text: 'mascotas distintas', of: 'especies', steps: [[5, 40], [12, 90], [21, 250]] },
    tesoros: { name: 'Cazatesoros', text: 'tesoros distintos', of: 'tesoros', steps: [[4, 30], [8, 60], [12, 150]] },
    oleada: { name: 'Sobreviviente', text: 'la oleada más alta', of: 'oleada', steps: [[5, 30], [10, 80], [20, 250]] },
    racha: { name: 'Inseparables', text: 'días seguidos', of: 'racha', steps: [[3, 30], [7, 80], [30, 300]] },
    mimos: { name: 'Mano suave', text: 'mimos', of: 'mimos', steps: [[50, 20], [250, 60], [1000, 150]] },
    chef: { name: 'Chef', text: 'comidas', of: 'comidas', steps: [[20, 20], [100, 60], [300, 150]] },
    jugador: { name: 'Buen jugador', text: 'minijuegos', of: 'minijuegos', steps: [[10, 20], [50, 60], [200, 150]] },
    viajera: { name: 'Trotamundos', text: 'exploraciones', of: 'exploraciones', steps: [[5, 20], [25, 60], [100, 150]] },
    decorador: { name: 'Buen gusto', text: 'objetos de decoración', of: 'decoracion', steps: [[12, 30], [20, 80], [30, 200]] },
    cumplidor: { name: 'Palabra cumplida', text: 'misiones', of: 'misiones', steps: [[5, 30], [30, 90], [100, 250]] },
  };

  const api = {
    START: 'byte', // la mascota con la que se parte
    MISSIONS, MISSIONS_A_DAY, ALL_DONE, MEDALS,
    SIZES, RARITIES, SPECIES, PULL_PRICE, PITY, BALLS, COMBO, LUCK, ROOMS, HOTEL_CAP_HOURS, guests, income, MAX_CUSTOMS,
    TRAITS, FORMS, STAGE_XP, FOODS, GAMES, ITEMS, SLOTS, DECOR, REQUIRED_SLOTS };
  // src/local/mascota.js es opcional y no se publica: puede cambiar la mascota inicial.
  if (typeof module !== 'undefined') {
    module.exports = api;
    if (require('node:fs').existsSync(`${__dirname}/../local/mascota.js`)) require('../local/mascota.js')(api);
  } else {
    globalThis.Catalog = api;
    if (new URLSearchParams(location.search).has('local')) document.write('<script src="../local/mascota.js"></script>');
  }
})();
