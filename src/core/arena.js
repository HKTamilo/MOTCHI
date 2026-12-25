// Oleadas: tu mascota contra los bugs. Reglas puras: misma semilla y mismas teclas, misma partida.
// Daño de un golpe = (daño del arma + fichas) × multi. El multi sale de la mano que forman tus armas y de los comodines.
(() => {
  const Chess = typeof module !== 'undefined' ? require('./chess') : globalThis.Chess;
  const Web = typeof module !== 'undefined' ? require('./web') : globalThis.Web;
  const Land = typeof module !== 'undefined' ? require('./land') : globalThis.Land;
  const Wear = typeof module !== 'undefined' ? require('./wear') : globalThis.Wear;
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
    realeza: { name: 'Realeza', two: 'Rematas a los enemigos con menos de 12 % de vida', four: 'Rematas con menos de 25 %, y a los jefes con menos de 8 %' },
    suerte: { name: 'Suerte', two: '1 de cada 10 golpes hace ×4', four: '1 de cada 5 golpes hace ×4, y caen más monedas' },
  };
  // Dúos: dos armas que juntas hacen algo nuevo.
  const DUOS = {
    tormenta: { name: 'Tormenta de fuego', pair: ['ventilador', 'soplete'], text: 'El ventilador quema y llega más lejos' },
    superconductor: { name: 'Superconductor', pair: ['hielo', 'wifi'], text: 'El wifi salta a 4 más y hace el doble a lo frío' },
    centinela: { name: 'Centinela', pair: ['torreta', 'laser'], text: 'Las torretas disparan láser que atraviesa' },
    bombardeo: { name: 'Bombardeo', pair: ['correo', 'misil'], text: 'Un misil más, y explosiones más grandes' },
    implosion: { name: 'Implosión', pair: ['agujero', 'mina'], text: 'El agujero negro explota al cerrarse' },
    sierras: { name: 'Jaula de sierras', pair: ['escudo', 'disco'], text: 'Dos escudos más, y giran más lejos' },
    enroque: { name: 'Enroque', pair: ['torre', 'escudo'], text: '+6 de armadura, y la Torre llega más lejos' },
    fortaleza: { name: 'Fortaleza', pair: ['torre', 'torreta'], text: 'Las torretas duran el doble y disparan más rápido' },
    gambito: { name: 'Gambito de dama', pair: ['reina', 'alfil'], text: 'El Alfil dispara en las ocho direcciones' },
    nuclear: { name: 'Jaque nuclear', pair: ['reina', 'misil'], text: 'Los disparos de la Dama explotan' },
    carga: { name: 'Carga eléctrica', pair: ['caballo', 'nube'], text: 'El Caballo y la nube golpean dos veces' },
    casino: { name: 'Casino', pair: ['dado', 'monedero'], text: 'El dado nunca saca menos de 4' },
    granizada: { name: 'Granizada', pair: ['cubitos', 'ventilador'], text: 'Salen 3 cubitos más, y el ventilador enfría' },
    pinball: { name: 'Pinball', pair: ['rebote', 'cable'], text: 'La bola rebota 5 veces más, y cada rebote pega más fuerte' },
  };

  // kind: shot dispara, area golpea alrededor, whip golpea cerca del blanco, chain salta entre enemigos,
  // turret coloca torretas, mine deja minas, strike cae del cielo, orbit gira a tu alrededor,
  // rays dispara en direcciones fijas, como las piezas de ajedrez.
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
    torre: { name: 'Torre', text: 'Dispara en cruz y atraviesa', tags: ['realeza', 'impacto'], kind: 'rays', dmg: 9, cd: 1.15, range: 160, rays: 4, turn: 0, speed: 300, price: 9 },
    alfil: { name: 'Alfil', text: 'Dispara en diagonal y atraviesa', tags: ['realeza', 'filo'], kind: 'rays', dmg: 8, cd: 1, range: 160, rays: 4, turn: Math.PI / 4, speed: 300, price: 9 },
    caballo: { name: 'Caballo', text: 'Salta sobre el enemigo con más vida y lo aplasta', tags: ['realeza', 'maquina'], kind: 'strike', leap: true, dmg: 15, cd: 1.35, range: 180, blast: 32, price: 10 },
    reina: { name: 'Dama', text: 'Dispara en ocho direcciones y atraviesa', tags: ['realeza', 'fuego'], kind: 'rays', dmg: 9, cd: 1.4, range: 175, rays: 8, turn: 0, speed: 320, price: 14 },
    dado: { name: 'Dado', text: 'Su daño se multiplica por lo que salga, de 1 a 6', tags: ['suerte', 'impacto'], kind: 'shot', dmg: 3.5, cd: 1.1, range: 150, dice: true, speed: 230, price: 9 },
    monedero: { name: 'Tragamonedas', text: 'Dispara 2 monedas. Quien muere con ellas puede soltar otra', tags: ['suerte', 'maquina'], kind: 'shot', dmg: 4, cd: 0.7, range: 140, count: 2, spread: 0.25, gold: 0.25, price: 10 },
    rebote: { name: 'Bola loca', text: 'Rebota entre 5 enemigos', tags: ['suerte', 'voltaje'], kind: 'shot', dmg: 7, cd: 1.1, range: 150, bounce: 5, speed: 250, price: 10 },
    cubitos: { name: 'Hielera', text: 'Lanza de 3 a 8 cubitos que enfrían', tags: ['suerte', 'frio'], kind: 'shot', dmg: 3.5, cd: 1.15, range: 125, rand: [3, 8], spread: 1.1, slow: 1.2, price: 9 },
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
    reloj: { name: 'Reloj de ajedrez', text: '+6 segundos en los duelos, y atacas 8 % más rápido', rarity: 'comun', price: 5, apply: (s) => { s.think += 6; s.haste += 0.08; } },
    maestro: { name: 'Gran maestro', text: 'Acumula +0.3 multi por cada jaque mate que des', rarity: 'raro', price: 8, grows: true, apply: (s, run, n) => { s.mult += n * 0.3; }, onMate: (j) => { j.n += 1; } },
    peon: { name: 'Peón valiente', text: 'Acumula +0.08 multi por oleada. A las 8 se corona: además, ×1.5', rarity: 'raro', price: 7, grows: true, apply: (s, run, n) => { s.mult += n * 0.08; if (n >= 8) s.mult *= 1.5; }, onWave: (j) => { j.n += 1; } },
    arcoiris: { name: 'Arcoíris', text: '+0.25 multi por cada familia activa', rarity: 'epico', price: 9, apply: (s) => { s.mult += Object.values(s.level).filter(Boolean).length * 0.25; } },
    romance: { name: 'Dúo dinámico', text: '×1.5 multi si tienes un dúo de armas', rarity: 'epico', price: 9, apply: (s) => { if (Object.values(s.duos).some(Boolean)) s.mult *= 1.5; } },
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

  // Sellos (RUNES): se graban en un arma y solo cambian los golpes de esa arma. Con 3 armas de la misma runa, resuena: hace el doble.
  const RUNES = {
    brasa: { name: 'Sello de brasa', text: 'Los golpes del arma queman', price: 6 },
    escarcha: { name: 'Sello de escarcha', text: 'Los golpes del arma enfrían', price: 6 },
    trueno: { name: 'Sello del trueno', text: '20 % de que el golpe salte a otro enemigo', price: 7 },
    filo: { name: 'Sello del filo', text: '+20 % de críticos con esta arma', price: 7 },
    prisa: { name: 'Sello de la prisa', text: 'El arma ataca 25 % más rápido', price: 7 },
    gigante: { name: 'Sello del gigante', text: '+45 % de daño, pero ataca 12 % más lento', price: 7 },
    eco: { name: 'Sello del eco', text: '20 % de atacar otra vez al instante', price: 8 },
    sangre: { name: 'Sello de sangre', text: 'Te cura 1 cada 14 muertes de esta arma', price: 8 },
    fortuna: { name: 'Sello de la fortuna', text: '20 % de que sus víctimas suelten otra moneda', price: 6 },
  };
  const RESONANCE = 3;
  const sockets = (w) => (w.tier >= 3 ? 2 : 1);
  const runesOf = (w) => w.runes || [];

  // Mejoras: al terminar cada oleada eliges una de tres. Duran toda la partida y se acumulan hasta su máximo.
  const UPGRADES = {
    vida: { name: 'Corazón extra', text: '+6 de vida máxima', rarity: 'comun', max: 9, apply: (s, n) => { s.max += 6 * n; } },
    fuerza: { name: 'Músculo', text: '+8 % de daño', rarity: 'comun', max: 9, apply: (s, n) => { s.power += 0.08 * n; } },
    ritmo: { name: 'Pulso rápido', text: 'Atacas 6 % más rápido', rarity: 'comun', max: 9, apply: (s, n) => { s.haste += 0.06 * n; } },
    pies: { name: 'Pies ligeros', text: '+5 % de velocidad', rarity: 'comun', max: 5, apply: (s, n) => { s.speed *= 1 + 0.05 * n; } },
    piel: { name: 'Piel dura', text: '+2 de armadura', rarity: 'comun', max: 9, apply: (s, n) => { s.armor += 2 * n; } },
    punteria: { name: 'Puntería', text: '+5 % de golpes críticos', rarity: 'comun', max: 6, apply: (s, n) => { s.crit += 0.05 * n; } },
    onda: { name: 'Onda larga', text: 'Explosiones y golpes 10 % más grandes', rarity: 'comun', max: 5, apply: (s, n) => { s.reach *= 1 + 0.1 * n; } },
    manos: { name: 'Manos largas', text: 'Recoges monedas 30 % más lejos', rarity: 'comun', max: 4, apply: (s, n) => { s.pickup *= 1 + 0.3 * n; } },
    regen: { name: 'Autorreparación', text: 'Te curas 1 cada 9 segundos', rarity: 'raro', max: 3, apply: (s, n) => { s.regen += n / 9; } },
    colmillo: { name: 'Colmillo', text: 'Tus críticos hacen ×0.5 más', rarity: 'raro', max: 3, apply: (s, n) => { s.critMult += 0.5 * n; } },
    espinas: { name: 'Espinas', text: 'Quien te golpea de cerca recibe 6 veces ese daño', rarity: 'raro', max: 3, apply: (s, n) => { s.thorns += 6 * n; } },
    rebaja: { name: 'Cliente frecuente', text: 'La tienda te cobra 8 % menos', rarity: 'raro', max: 3, apply: (s, n) => { s.off += 0.08 * n; } },
    calma: { name: 'Mente fría', text: '+3 segundos en los duelos de ajedrez', rarity: 'raro', max: 2, apply: (s, n) => { s.think += 3 * n; } },
    multi: { name: 'Núcleo dorado', text: '+0.3 multi', rarity: 'epico', max: 4, apply: (s, n) => { s.mult += 0.3 * n; } },
    aliento: { name: 'Segundo aliento', text: 'La próxima vez que caigas, vuelves con media vida', rarity: 'epico', max: 1, apply: () => {} },
    bolsillo: { name: 'Bolsillo secreto', text: 'Un espacio más para comodines', rarity: 'epico', max: 1, apply: () => {} },
  };
  const UPGRADE_ODDS = { comun: 66, raro: 26, epico: 8 };
  const jokerSlots = (run) => MAX_JOKERS + (run.ups?.bolsillo || 0) + (run.web?.includes('fortuna3') ? 1 : 0);

  // move: chase persigue, shoot guarda distancia y dispara, charge embiste, ghost se vuelve intocable,
  // heal cura a los demás, leap salta encima, boss hace de todo. Sin from, solo aparece cuando otro lo llama.
  const FOES = {
    bug: { name: 'Carroñero', hp: 9, dmg: 4, speed: 40, r: 9, move: 'chase', from: 1, weight: 10 },
    spam: { name: 'Carta maldita', hp: 5, dmg: 3, speed: 62, r: 8, move: 'chase', from: 2, weight: 7 },
    gusano: { name: 'Devorador', hp: 30, dmg: 7, speed: 25, r: 11, move: 'chase', from: 3, weight: 5, coins: 2 },
    popup: { name: 'Vigía', hp: 13, dmg: 5, speed: 34, r: 10, move: 'shoot', from: 4, weight: 4, coins: 2 },
    virus: { name: 'Peste', hp: 20, dmg: 5, speed: 46, r: 10, move: 'chase', from: 5, weight: 5, splits: true },
    troyano: { name: 'Troyano', hp: 40, dmg: 10, speed: 30, r: 12, move: 'charge', from: 7, weight: 3, coins: 3 },
    zip: { name: 'Comprimido', hp: 30, dmg: 6, speed: 30, r: 11, move: 'chase', from: 5, weight: 3, coins: 2, bursts: 4 },
    fantasma: { name: 'Proceso fantasma', hp: 18, dmg: 6, speed: 50, r: 10, move: 'ghost', from: 6, weight: 4, coins: 2 },
    jinete: { name: 'Caballo negro', hp: 34, dmg: 9, speed: 36, r: 12, move: 'leap', from: 8, weight: 2, coins: 3 },
    respaldo: { name: 'Respaldo maldito', hp: 28, dmg: 4, speed: 34, r: 11, move: 'heal', from: 10, weight: 1.5, coins: 3 },
    gallina: { name: 'Gallina dorada', hp: 26, dmg: 0, speed: 84, r: 10, move: 'flee' },
    peon: { name: 'Peón negro', hp: 11, dmg: 5, speed: 54, r: 8, move: 'chase' },
    ventana: { name: 'Ventana Eterna', title: 'La que nunca se cierra', hp: 330, dmg: 8, speed: 30, r: 28, move: 'boss', boss: true },
    kernel: { name: 'Kernel Rojo', title: 'El corazón podrido del sistema', hp: 520, dmg: 11, speed: 36, r: 27, move: 'boss', boss: true },
    pantallazo: { name: 'Pantallazo Azul', title: 'El último error', hp: 620, dmg: 12, speed: 40, r: 27, move: 'boss', boss: true },
    rey: { name: 'Rey Negro', title: 'Nadie le ha dado jaque', hp: 440, dmg: 10, speed: 34, r: 27, move: 'boss', boss: true, calls: 'peon' },
  };

  // De repente pasa algo raro por unos segundos.
  const GAGS = {
    baile: { name: '¡Se armó la fiesta!', text: 'Los monstruos no pueden dejar de bailar', time: 6 },
    gigantes: { name: '¡Inflados!', text: 'Enormes, lentos y blanditos: reciben 60 % más de daño', time: 9 },
    patos: { name: 'Lluvia de patos', text: 'Pronóstico: goma maciza', time: 8 },
    gallina: { name: '¡La gallina dorada!', text: 'Atrápala antes de que se vaya: lleva una prenda', time: 14 },
  };

  // Cada mapa dura cuatro oleadas y termina en un jefe.
  const MAPS = [
    { id: 'placa', name: 'Placa madre', boss: 'ventana' },
    { id: 'tablero', name: 'El tablero', boss: 'rey' },
    { id: 'papelera', name: 'Papelera de reciclaje', boss: 'kernel' },
    { id: 'nube', name: 'La nube', boss: 'pantallazo' },
  ];

  // La grieta: de repente la oleada salta a este mapa gigante, que se ve en 3D. Ahí se puede saltar y hay altares con sellos.
  const RIFT = { id: 'abismo', name: 'La tercera dimensión', foe: 1.9, reach: 1.35, crowd: 2.2 };
  // Lo que se pilla en el mapa 3D. Las armas se gastan por munición y el resto por segundos.
  // Las armas se disparan a mano; su daño sale del promedio de las tuyas, así crecen contigo.
  const GEAR = {
    bazuca: { name: 'Bazuca', text: 'Dispara con clic o F. En el aire te lanza hacia arriba', ammo: 12, cd: 0.55, power: 6, speed: 330, blast: 85 },
    metralleta: { name: 'Metralleta', text: 'Mantén clic o F para disparar sin parar', ammo: 160, cd: 0.065, power: 0.6, speed: 480 },
    cohete: { name: 'Cohete', text: 'Mantén espacio en el aire para volar', time: 5 },
    patineta: { name: 'Patineta', text: 'Corres mucho más rápido', time: 14 },
    resortes: { name: 'Resortes', text: 'Saltas mucho más alto', time: 16 },
  };
  const BLAST_JUMP = 340;
  const ALTAR = { r: 40, time: 2.5 };
  const JUMP = 195;
  const GRAVITY = 480;
  const RUN = 1.55; // en la grieta se corre más
  const HOP = 0.6; // y cada salto seguido suma, hasta esto
  const aloft = (h, reach = 14) => h.z > reach; // en el aire nada del suelo te toca

  // Corruptos: enemigos de élite. Aparecen desde la oleada 4 y cada vez hay más.
  const ELITES = {
    veloz: { name: 'Veloz', color: '#ffd23d', speed: 1.55, hp: 2 },
    blindado: { name: 'Blindado', color: '#7db4ff', speed: 0.9, hp: 3.4 },
    explosivo: { name: 'Explosivo', color: '#ff5a2e', speed: 1.1, hp: 2.2 },
  };
  // Los mapas se repiten para siempre; cada vuelta son cuatro mapas y cuatro jefes.
  const mapOf = (wave) => MAPS[Math.floor((wave - 1) / 4) % MAPS.length];
  const lapOf = (wave) => Math.floor((wave - 1) / (4 * MAPS.length)) + 1;

  // Duelos: en plena pelea hay que dar mate en una jugada. Ganar limpia la pantalla y suma multi para siempre.
  const MATE_MULT = 0.1;
  const SLIP = 3; // segundos que cuesta una jugada equivocada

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
    const s = { hand: id, chips: 0, mult: HANDS[id].mult + (run.levels[id] || 0) * 0.25 + (run.mates || 0) * MATE_MULT, think: 0, jump: 1, gear: 1, echo: 0, execute: 0, ward: 0, double: false, power: 1, regen: 0, thorns: 0, off: 0, haste: 1, speed: 82, max: 30, armor: 0, crit: 0.05, pickup: 34, interest: 5 };
    Object.assign(s, synergies(run.weapons));
    s.haste += [0, 0.15, 0.4][s.level.maquina];
    s.crit += s.level.filo ? 0.15 : 0;
    s.critMult = s.level.filo > 1 ? 3 : 2;
    s.reach = [1, 1.25, 1.5][s.level.impacto];
    if (s.duos.enroque) s.armor += 6;
    s.resonance = {};
    for (const id of Object.keys(RUNES)) s.resonance[id] = run.weapons.filter((w) => runesOf(w).includes(id)).length >= RESONANCE;
    for (const [id, n] of Object.entries(run.ups || {})) UPGRADES[id].apply(s, n);
    for (const id of run.web || []) Web.NODES[id].apply(s, run);
    Wear.apply(s, run.wear || []);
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
  // 0 si el arma no tiene la runa, 1 si la tiene, 2 si además resuena.
  const rune = (list, id, s) => (list.includes(id) ? (s.resonance[id] ? 2 : 1) : 0);
  const damage = (w, s) => (weaponChips(w) + s.chips) * s.mult * s.power * (1 + 0.45 * rune(runesOf(w), 'gigante', s));
  const tempo = (w, s) => s.haste * (1 + 0.25 * rune(runesOf(w), 'prisa', s)) * (runesOf(w).includes('gigante') ? 0.88 : 1);

  function heal(run, n) {
    run.hero.hp = Math.min(run.hero.max, run.hero.hp + n);
  }

  // ---------- Partida ----------
  const newWeapon = (run, id) => ({ id, suit: pick(run, SUIT_IDS), rank: RANKS[0] + Math.floor(rnd(run) * (RANKS[1] - RANKS[0] + 1)), tier: 1, cd: 0 });

  // web: las runas que tienes desbloqueadas en la telaraña.
  function create({ seed, web = [], wear = [], owned = [] }) {
    const run = {
      v: 1, seed, rng: seed | 0, phase: 'pick', wave: 0, time: 0, clock: 0, coins: 0, kills: 0, key: 1, rerolls: 0,
      hero: { x: 0, y: 0, hp: 30, max: 30, safe: 0, dir: 1, moving: false },
      weapons: [], jokers: [], levels: {}, offers: [], map: null, foes: [], shots: [], darts: [], loot: [], turrets: [], mines: [], chests: [],
      spawnIn: 0, best: 0, mates: 0, ups: {}, gifts: null, blood: 0, chess: null, chessAt: [], seenChess: [], web: [...web],
      wear: [...wear], owned: [...owned], clothes: [], found: [], gag: null, gagAt: 0,
    };
    if (web.includes('fortuna0')) run.coins = 5;
    if (web.includes('vida3')) run.ups.aliento = 1;
    const pool = ['cursor', 'teclado', 'cable', 'hielo', 'ventilador', 'torreta', 'soplete', 'disco', 'escudo', 'nube', 'torre', 'alfil', 'dado', 'cubitos'];
    while (run.offers.length < 3) run.offers.push({ type: 'weapon', price: 0, card: newWeapon(run, pool.splice(Math.floor(rnd(run) * pool.length), 1)[0]) });
    if (web.includes('arsenal3')) for (const o of run.offers) o.card.tier = 2;
    return run;
  }

  // ---------- Terreno ----------
  const { ground } = Land;
  // Lo que se pisa: el terreno o la plataforma que haya encima.
  function surface(map, x, y, roofs = false) {
    let top = ground(map, x, y);
    if (roofs) for (const b of map.blocks) if (b.top > top && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) top = b.top;
    for (const b of map.low) if (b.top > top && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) top = b.top;
    return top;
  }

  // Correr y saltar en la grieta. h.z es la altura sobre lo que hay debajo.
  function moveDeep(run, input, s, dt, events) {
    const h = run.hero;
    const { map } = run;
    const under = surface(map, h.x, h.y, true);
    const from = under + h.z;
    const ride = run.gear.time;
    const pressed = input.jump && !h.held; // recién apretado, no mantenido
    h.held = !!input.jump;
    const len = Math.hypot(input.x, input.y);
    if (h.moving) {
      const [dx, dy] = [input.x / Math.max(1, len), input.y / Math.max(1, len)];
      const slope = h.z || under > ground(map, h.x, h.y) + 1 ? 0 : (ground(map, h.x + dx * 12, h.y + dy * 12) - ground(map, h.x, h.y)) / 12;
      const speed = s.speed * RUN * (1 + h.hop) * (ride.patineta ? 1.6 : 1) * clamp(1 - slope * 0.4, 0.6, 1.5); // cuesta abajo se vuela
      h.x += dx * speed * dt;
      h.y += dy * speed * dt;
      collide({ blocks: [...map.blocks, ...map.low].filter((b) => b.top > from + 6) }, h, 7); // volando se puede llegar a los techos
    }
    const floor = surface(map, h.x, h.y, true);
    h.roof = inBlock(map, h.x, h.y);
    if (!h.z) {
      h.chain = Math.max(0, h.chain - dt);
      if (!h.chain) h.hop = Math.max(0, h.hop - dt * 0.8);
      if (input.jump) {
        if (h.chain && h.moving) { h.hop = Math.min(HOP, h.hop + 0.12); if (h.hop >= HOP) run.flew = 1; }
        h.vz = JUMP * (ride.resortes ? 1.6 : 1) * s.jump + clamp(h.climb, 0, 160) * 0.5; // una rampa te lanza más alto
        h.z = Math.max(0.01, from + h.vz * dt - floor);
        events.push({ t: 'jump', hop: h.hop });
        return;
      }
      if (floor < from - 10) { h.vz = 0; h.z = from - floor; } // se acabó la plataforma
      else if (h.climb > 60 && floor < from + h.climb * 0.4 * dt) { h.vz = h.climb * 0.9; h.z = Math.max(0.01, from + h.vz * dt - floor); } // despega en la cima
      else h.climb = clamp((floor - from) / dt, -200, 200);
      return;
    }
    if (s.double && pressed && !h.twice) { h.twice = true; h.vz = JUMP * s.jump; events.push({ t: 'jump', hop: 0.6 }); }
    h.z = from + h.vz * dt - floor;
    h.vz -= GRAVITY * dt;
    h.jet = !!(input.jump && ride.cohete && h.vz < 150);
    if (h.jet) { // el combustible se gasta solo al usarlo
      h.vz = h.z > 380 ? Math.min(h.vz, 0) : Math.min(230, h.vz + 1500 * dt);
      ride.cohete = Math.max(0, ride.cohete - dt);
    }
    if (h.z <= 0) { Object.assign(h, { z: 0, vz: 0, climb: 0, chain: 0.2, twice: false }); events.push({ t: 'land', x: h.x, y: h.y }); }
  }

  function buildMap(run, base = mapOf(run.wave)) {
    run.map = Land.create({ id: base.id, name: base.name, deep: base === RIFT, seed: Math.floor(rnd(run) * 2 ** 31) });
    Object.assign(run.hero, { x: 0, y: 0 });
  }

  // El mundo no se acaba: al entrar en un trozo nuevo puede haber cofres, altares o cosas para pillar.
  function explore(run) {
    for (const c of Land.settle(run.map, run.hero.x, run.hero.y)) {
      const at = { x: c.x + 40 + c.r[0] * (run.map.size - 80), y: c.y + 40 + c.r[1] * (run.map.size - 80) };
      if (inBlock(run.map, at.x, at.y, 14)) continue;
      if (c.r[2] < (run.deep ? 0.2 : 0.08)) run.chests.push(at);
      else if (run.deep && c.r[2] < 0.28) run.altars.push({ ...at, charge: 0 });
      else if (run.deep && c.r[2] < 0.5) run.drops.push({ ...at, id: Object.keys(GEAR)[Math.floor(c.r[3] * Object.keys(GEAR).length)] });
    }
  }

  // Empuja un círculo fuera de los bloques. Devuelve si chocó.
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
    return touched;
  }

  const inBlock = (map, x, y, r = 0) => map.blocks.some((b) => x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r);

  function spotNear(run, lo, hi, r) {
    const h = run.hero;
    for (let i = 0; i < 60; i++) {
      const a = between(run, 0, Math.PI * 2);
      const d = between(run, lo, hi);
      const p = { x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d };
      if (!inBlock(run.map, p.x, p.y, r)) return p;
    }
    return null;
  }

  const isBossWave = (wave) => wave % 4 === 0;
  const waveTime = (wave) => Math.min(45, 24 + wave * 2);
  // Hasta la 12 crece suave; después cada oleada multiplica, así que ninguna partida es eterna.
  const toughness = (wave) => (1 + 0.38 * (wave - 1) + 0.085 * (wave - 1) ** 2) * 1.07 ** Math.max(0, wave - 12);

  // En qué segundos de la oleada aparece un duelo. El primero llega siempre en la oleada 2.
  function duelTimes(run) {
    const { wave } = run;
    if (wave < 2) return [];
    if (isBossWave(wave)) return rnd(run) < 0.6 ? [between(run, 6, 13)] : [];
    const at = [];
    if (wave === 2 || rnd(run) < 0.7) at.push(waveTime(wave) * between(run, 0.2, 0.5));
    if (wave >= 9 && rnd(run) < 0.45) at.push(waveTime(wave) * between(run, 0.62, 0.85));
    return at;
  }

  // La primera grieta llega siempre en la oleada 3; después, de sorpresa.
  const riftTime = (run) => (run.wave === 3 || (run.wave > 4 && !isBossWave(run.wave) && rnd(run) < 0.35) ? between(run, 3, 6) : 0);
  function openRift(run, events) {
    for (const c of run.loot) run.coins += c.n;
    run.home = { map: run.map, x: run.hero.x, y: run.hero.y };
    run.gag = null;
    buildMap(run, RIFT);
    Object.assign(run, { deep: true, riftAt: 0, foes: [], shots: [], darts: [], loot: [], turrets: [], mines: [], chests: [], altars: [], spawnIn: 1.4, time: run.time + 10 });
    run.hero.safe = 2.4;
    for (let i = 0; i < 9; i++) { const p = spotNear(run, 300, 1300, 14); if (p) (i < 6 ? run.chests : run.altars).push(i < 6 ? p : { ...p, charge: 0 }); }
    Object.assign(run, { drops: [], dropIn: 5, gear: { gun: null, time: {} } });
    dropGear(run, 'bazuca', 110, 190); // dos cosas cerca para empezar
    dropGear(run, 'patineta', 110, 190);
    for (let i = 0; i < 9; i++) dropGear(run, Object.keys(GEAR)[i % 5], 280, 1200);
    events.push({ t: 'rift' });
  }
  function dropGear(run, id, lo, hi) {
    const p = spotNear(run, lo, hi, 14);
    if (p) run.drops.push({ x: p.x, y: p.y, id });
  }
  function useGear(run, input, s, dt, events) {
    const h = run.hero;
    const { gear } = run;
    run.dropIn -= dt;
    if (run.dropIn <= 0) { run.dropIn = 5; if (run.drops.length < 14) dropGear(run, pick(run, Object.keys(GEAR)), 220, 480); }
    for (const id of Object.keys(gear.time)) {
      if (id !== 'cohete') gear.time[id] -= dt;
      if (gear.time[id] <= 0) { delete gear.time[id]; events.push({ t: 'spent', id }); }
    }
    run.drops = run.drops.filter((d) => {
      if (h.z > 60 || !near(d, h, 26)) return true;
      const g = GEAR[d.id];
      if (g.ammo) gear.gun = { id: d.id, ammo: Math.round(g.ammo * s.gear), cd: 0.15 };
      else gear.time[d.id] = g.time * s.gear;
      events.push({ t: 'gear', x: d.x, y: d.y, id: d.id });
      return false;
    });
    const { gun } = gear;
    if (!gun) return;
    gun.cd = Math.max(0, gun.cd - dt);
    if (!input.shoot || gun.cd > 0 || !run.weapons.length) return;
    const g = GEAR[gun.id];
    const dmg = (run.weapons.reduce((sum, w) => sum + damage(w, s), 0) / run.weapons.length) * g.power;
    gun.cd = g.cd;
    gun.ammo -= 1;
    if (gun.id === 'bazuca' && h.z > 0) { // el salto con cohete: explota a tus pies
      explode(run, h.x, h.y, g.blast, dmg, s, events, 'bazuca', []);
      h.vz = BLAST_JUMP;
      events.push({ t: 'boost' });
    } else {
      // Ayuda a apuntar: el enemigo más cercano a la mira, si está cerca de ella.
      let a = input.aim || 0;
      let best = 0.34;
      for (const f of run.foes) {
        if (f.hp <= 0 || f.ghost || !near(f, h, 420)) continue;
        const want = Math.atan2(f.y - h.y, f.x - h.x);
        const off = Math.abs(Math.atan2(Math.sin(want - (input.aim || 0)), Math.cos(want - (input.aim || 0))));
        if (off < best) { best = off; a = want; }
      }
      if (!g.blast) a += between(run, -0.05, 0.05);
      const life = g.blast ? 1.1 : 0.7;
      run.shots.push({ x: h.x + Math.cos(a) * 14, y: h.y + Math.sin(a) * 14, z: h.z, vx: Math.cos(a) * g.speed, vy: Math.sin(a) * g.speed, life, full: life, dmg, look: gun.id, runes: [], hit: [], pierce: 0, slow: 0, burn: 0, blast: g.blast || 0, pull: 0, home: 0, back: false, r: g.blast ? 9 : 6 });
      events.push({ t: 'gun', id: gun.id, a });
    }
    if (gun.ammo <= 0) { gear.gun = null; events.push({ t: 'spent', id: gun.id }); }
  }
  // Quédate dentro del círculo y el altar graba una runa al azar en el arma que menos tenga.
  function useAltars(run, dt, events) {
    run.altars = run.altars.filter((o) => {
      o.charge = near(o, run.hero, ALTAR.r) ? o.charge + dt : Math.max(0, o.charge - dt);
      if (o.charge < ALTAR.time) return true;
      const w = run.weapons.reduce((a, b) => (runesOf(b).length < runesOf(a).length ? b : a));
      const id = pick(run, Object.keys(RUNES).filter((r) => !runesOf(w).includes(r)));
      engrave(w, id);
      events.push({ t: 'altar', x: o.x, y: o.y, id, weapon: w.id });
      return false;
    });
  }

  function openDuel(run, s, events) {
    const level = run.wave < 6 ? 0 : run.wave < 12 ? 1 : 2;
    const seen = run.seenChess ||= [];
    let free = Chess.PUZZLES[level].filter((p) => !seen.includes(p));
    if (!free.length) { run.seenChess = []; free = Chess.PUZZLES[level]; }
    const puzzle = pick(run, free);
    run.seenChess.push(puzzle);
    const board = Chess.parse(puzzle);
    const limit = clamp(15 - Math.floor((run.wave - 2) / 2), 10, 15) + s.think;
    run.chess = { board: rnd(run) < 0.5 ? Chess.flip(board) : board, time: limit, limit };
    run.phase = 'chess';
    events.push({ t: 'chess' });
  }

  // Perder un duelo duele, pero nunca mata: quita un cuarto de la vida y llegan ocho peones.
  function loseDuel(run, events) {
    const h = run.hero;
    const { board } = run.chess;
    const n = Math.min(Math.ceil(h.hp) - 1, Math.round(h.max * 0.25));
    Object.assign(run, { phase: 'wave', chess: null });
    h.hp = Math.max(1, h.hp - n);
    h.safe = 1.5;
    tell(run, 'onHurt');
    events.push({ t: 'unmated', ...Chess.mates(board)[0] }, { t: 'ouch', x: h.x, y: h.y, n });
    for (let i = 0; i < 8; i++) { const p = spotNear(run, 115, 160, 8); if (p) spawn(run, 'peon', p); }
  }

  // Una jugada de las blancas. Devuelve error si es ilegal, wrong si no es mate, o mate con lo que pasó.
  function chessMove(run, from, to) {
    if (run.phase !== 'chess') return { error: 'No hay duelo.' };
    const { board } = run.chess;
    if (!Chess.moves(board, true).some((m) => m.from === from && m.to === to)) return { error: 'Esa jugada no se puede.' };
    if (!Chess.isMate(Chess.play(board, { from, to }), false)) { run.chess.time -= SLIP; return { wrong: true }; }
    const h = run.hero;
    const events = [{ t: 'mate', x: h.x, y: h.y, r: 330 }];
    Object.assign(run, { phase: 'wave', chess: null, mates: (run.mates || 0) + 1 });
    h.safe = 1.5;
    tell(run, 'onMate');
    const s = stats(run);
    const { best } = run;
    for (const f of [...run.foes]) if (near(f, h, 330)) hurtFoe(run, f, f.max * (FOES[f.id].boss ? 0.12 : 2), s, events, { sub: true, look: 'reina', sure: true });
    run.best = best; // el récord de daño es solo de tus armas
    run.foes = run.foes.filter((f) => f.hp > 0);
    run.coins += 4 + Math.floor(run.wave / 3);
    return { mate: true, events };
  }

  function startWave(run) {
    run.wave += 1;
    if (!run.map?.seen || (run.wave - 1) % 4 === 0) buildMap(run);
    else Land.renew(run.map);
    for (const k of ['wear', 'owned', 'found']) run[k] ||= []; // partidas guardadas antes de que hubiera prendas
    Object.assign(run, { phase: 'wave', foes: [], shots: [], darts: [], loot: [], turrets: [], mines: [], chests: [], offers: [], spawnIn: 0.6, time: waveTime(run.wave), clock: 0, chess: null, chessAt: duelTimes(run), deep: false, altars: [], drops: [], gear: { gun: null, time: {} }, riftAt: riftTime(run), clothes: [], found: [], hurt: false, gag: null, gagAt: run.wave > 1 && !isBossWave(run.wave) && rnd(run) < 0.55 ? between(run, 4, 12) : 0 });
    Object.assign(run.hero, { z: 0, vz: 0, hop: 0, chain: 0, climb: 0 });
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
    const hp = Math.round(base.hp * toughness(run.wave) * (run.deep && !base.boss ? 0.7 : 1)); // en la horda cada uno aguanta menos
    const foe = { key: run.key++, id, x: p.x, y: p.y, hp, max: hp, r: base.r, cd: between(run, 1, 2.2), slow: 0, rush: 0, dx: 0, dy: 0, side: rnd(run) < 0.5 ? 1 : -1, bite: 0, burn: 0, ...extra };
    run.foes.push(foe);
    return foe;
  }

  // sub marca los golpes que nacen de otro golpe (quemadura, chispa): no encadenan más efectos.
  function hurtFoe(run, foe, amount, s, events, { sub = false, look = '', burn = 0, gold = 0, sure = false, runes = [] } = {}) {
    if (foe.hp <= 0 || (foe.ghost && !sure)) return;
    const lucky = !sub && s.level.suerte > 0 && rnd(run) < s.level.suerte * 0.1;
    const crit = lucky || (!sub && rnd(run) < s.crit + 0.2 * rune(runes, 'filo', s));
    let k = lucky ? 4 : crit ? s.critMult : 1;
    if (foe.slow > 0) k *= [1, 1.25, 1.5][s.level.frio];
    if (foe.elite === 'blindado') k *= 0.7;
    if (run.gag?.id === 'gigantes') k *= 1.6;
    const n = Math.max(1, Math.round(amount * k));
    foe.hp -= n;
    if (foe.hp < foe.max * Math.max((FOES[foe.id].boss ? [0, 0, 0.08] : [0, 0.12, 0.25])[s.level.realeza], FOES[foe.id].boss ? 0 : s.execute)) foe.hp = 0; // remate
    run.best = Math.max(run.best, n);
    events.push({ t: 'hit', x: foe.x, y: foe.y - foe.r, n, crit, key: foe.key, look });
    if (!sub) {
      const heat = Math.max(burn, [0, 0.12, 0.24][s.level.fuego], 0.18 * rune(runes, 'brasa', s));
      if (heat) { foe.heat = Math.max(foe.burn > 0 ? foe.heat : 0, amount * heat); foe.burn = 2; foe.tick ??= 0.5; }
      if (s.level.frio && rnd(run) < 0.2 * s.level.frio) foe.slow = Math.max(foe.slow, 1.2);
      if (runes.includes('escarcha')) foe.slow = Math.max(foe.slow, 1.1 * rune(runes, 'escarcha', s));
      const jump = [0, 0.15, 0.35][s.level.voltaje] + 0.2 * rune(runes, 'trueno', s);
      if (jump && rnd(run) < jump) {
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
    if (base.boss) run.bosses = (run.bosses || 0) + 1;
    if (foe.id === 'gallina') run.hens = (run.hens || 0) + 1;
    dropWear(run, foe);
    if (foe.elite === 'explosivo') for (let i = 0; i < 8; i++) dart(run, foe, (i / 8) * Math.PI * 2, 80, base.dmg * 0.7);
    const coins = base.boss ? 12 : foe.id === 'gallina' ? 15 : foe.elite ? 4 : foe.child ? 0 : rnd(run) < (s.level.suerte > 1 ? 0.5 : 0.36) * (run.deep ? 0.5 : 1) ? base.coins || 1 : 0;
    if (runes.includes('sangre')) { run.blood = (run.blood || 0) + rune(runes, 'sangre', s); if (run.blood >= 14) { run.blood -= 14; heal(run, 1); } }
    const extra = gold + 0.2 * rune(runes, 'fortuna', s);
    if (extra && !foe.child && rnd(run) < extra) run.loot.push({ x: foe.x, y: foe.y, n: 1 });
    for (let i = 0; i < coins; i++) run.loot.push({ x: foe.x + between(run, -9, 9) * (base.boss ? 3 : 1), y: foe.y + between(run, -9, 9) * (base.boss ? 3 : 1), n: 1 });
    if (base.bursts) for (let i = 0; i < base.bursts; i++) spawn(run, 'spam', { x: foe.x + between(run, -12, 12), y: foe.y + between(run, -12, 12) }, { child: true });
    if (base.splits && !foe.child) {
      for (const d of [-1, 1]) spawn(run, foe.id, { x: foe.x + d * 9, y: foe.y }, { child: true, r: 6, hp: Math.ceil(foe.max * 0.35), max: Math.ceil(foe.max * 0.35) });
    }
  }

  // Los jefes siempre sueltan una prenda; el resto, de vez en cuando.
  const WEAR_ODDS = { boss: 1, elite: 0.05, foe: 0.008 };
  function dropWear(run, foe) {
    const base = FOES[foe.id];
    if (foe.child || !run.clothes) return;
    const hen = foe.id === 'gallina';
    if (rnd(run) >= (base.boss || hen ? WEAR_ODDS.boss : foe.elite ? WEAR_ODDS.elite : WEAR_ODDS.foe)) return;
    const from = hen ? pick(run, Object.keys(FOES).filter((id) => FOES[id].from)) : foe.id;
    const id = Wear.roll(from, run.owned, rnd(run));
    if (id) run.clothes.push({ x: foe.x, y: foe.y, id });
  }
  function takeWear(run, c, events) {
    const fresh = !run.owned.includes(c.id);
    if (fresh) run.owned.push(c.id);
    run.found.push(c.id);
    events.push({ t: 'wear', id: c.id, fresh, x: c.x, y: c.y });
  }

  function explode(run, x, y, r, dmg, s, events, look, runes) {
    for (const f of [...run.foes]) if (near(f, { x, y }, r + f.r)) hurtFoe(run, f, dmg, s, events, { look, runes });
    events.push({ t: 'blast', x, y, r, look });
  }

  function hurtHero(run, amount, s, events) {
    const h = run.hero;
    if (h.safe > 0 || run.phase !== 'wave') return;
    if (s.ward && !(h.ward > 0)) { // la burbuja se come el golpe
      h.ward = s.ward;
      h.safe = 0.45;
      events.push({ t: 'ward', x: h.x, y: h.y });
      return;
    }
    const grow = 1 + (run.wave - 1) * 0.12 + Math.max(0, run.wave - 12) * 0.08;
    const n = Math.max(1, Math.round((amount * grow * 12) / (12 + s.armor)));
    h.hp -= n;
    run.hurt = true;
    h.safe = 0.45;
    tell(run, 'onHurt');
    events.push({ t: 'ouch', x: h.x, y: h.y, n });
    if (h.hp <= 0 && run.ups?.aliento) { // se gasta al usarse
      delete run.ups.aliento;
      h.hp = Math.ceil(h.max / 2);
      h.safe = 2.5;
      events.push({ t: 'revive', x: h.x, y: h.y });
      return;
    }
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
      if (f.hp <= 0 || f.ghost || (skip && skip.includes(f.key))) continue;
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
    const far = run.deep ? RIFT.reach : 1;
    const h = run.hero;
    const dmg = damage(w, s);
    const look = w.id;
    const runes = runesOf(w);
    if (base.kind === 'orbit') {
      const list = orbs(run, i, s);
      for (const f of [...run.foes]) if (list.some((o) => near(f, o, f.r + 8))) hurtFoe(run, f, dmg, s, events, { look, runes });
      return true;
    }
    if (base.kind === 'turret' || base.kind === 'mine') {
      if (!run.foes.length) return false;
      if (base.kind === 'turret') run.turrets.push({ x: h.x, y: h.y, life: base.life * (s.duos.fortaleza ? 2 : 1), cd: 0.3, dmg, runes, range: base.range * far });
      else run.mines.push({ x: h.x, y: h.y, life: base.life, arm: 0.35, dmg, runes, blast: base.blast });
      events.push({ t: 'turret', x: h.x, y: h.y });
      return true;
    }
    if (base.kind === 'strike') {
      for (let k = 0; k < (s.duos.carga ? 2 : 1); k++) {
        const list = run.foes.filter((f) => f.hp > 0 && !f.ghost && near(f, h, base.range * far + f.r));
        if (!list.length) return k > 0;
        const f = base.leap ? list.reduce((a, b) => (b.hp > a.hp ? b : a)) : pick(run, list);
        events.push({ t: base.leap ? 'stomp' : 'strike', x: f.x, y: f.y });
        explode(run, f.x, f.y, base.blast * s.reach, dmg, s, events, look, runes);
      }
      return true;
    }
    const foe = closest(run.foes, h, base.range * far);
    if (!foe) return false;
    const from = hold(run, i);
    const angle = Math.atan2(foe.y - h.y, foe.x - h.x);
    if (base.kind === 'rays') {
      const n = base.rays * (w.id === 'alfil' && s.duos.gambito ? 2 : 1);
      const life = (base.range * (w.id === 'torre' && s.duos.enroque ? 1.5 : 1)) / base.speed;
      const blast = w.id === 'reina' && s.duos.nuclear ? 20 * s.reach : 0;
      for (let k = 0; k < n; k++) {
        const a = base.turn + (k / n) * Math.PI * 2;
        run.shots.push({ x: h.x, y: h.y, vx: Math.cos(a) * base.speed, vy: Math.sin(a) * base.speed, life, full: life, dmg, look, runes, hit: [], pierce: blast ? 1 : 99, slow: 0, burn: 0, blast, pull: 0, home: 0, back: false, r: 7 });
      }
      events.push({ t: 'shot', id: w.id, i, x: from.x, y: from.y, a: 0 });
    } else if (base.kind === 'shot') {
      const aim = Math.atan2(foe.y - from.y, foe.x - from.x);
      const count = (base.rand ? base.rand[0] + Math.floor(rnd(run) * (base.rand[1] - base.rand[0] + 1)) : base.count || 1) + (w.id === 'misil' && s.duos.bombardeo ? 1 : 0) + (w.id === 'cubitos' && s.duos.granizada ? 3 : 0);
      const face = base.dice ? Math.max(s.duos.casino ? 4 : 1, 1 + Math.floor(rnd(run) * 6)) : 0;
      for (let k = 0; k < count; k++) {
        const a = aim + (count > 1 ? (k / (count - 1) - 0.5) * base.spread : 0) + (base.jitter ? between(run, -base.jitter, base.jitter) : 0);
        const speed = base.speed || 260;
        const life = base.life || (base.range + 30) / speed;
        run.shots.push({
          x: from.x, y: from.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life, full: life, dmg: dmg * (face || 1), look, runes, face, gold: base.gold || 0, bounce: base.bounce ? base.bounce + (s.duos.pinball ? 5 : 0) : 0, hit: [], pierce: base.pierce || 0, slow: base.slow || 0, burn: base.burn || 0,
          blast: (base.blast || 0) * s.reach * (s.duos.bombardeo ? 1.3 : 1), pull: (base.pull || 0) * s.reach, home: base.home || 0, back: !!base.back, r: base.back ? 9 : base.jitter ? 10 : 4,
        });
      }
      events.push({ t: 'shot', id: w.id, i, x: from.x, y: from.y, a: aim });
    } else if (base.kind === 'area') {
      const r = base.range * far * s.reach * (s.duos.tormenta ? 1.3 : 1);
      for (const f of [...run.foes]) if (near(f, h, r + f.r)) hurtFoe(run, f, dmg, s, events, { look, runes, burn: s.duos.tormenta ? 0.2 : 0 });
      if (s.duos.granizada) for (const f of run.foes) if (near(f, h, r + f.r)) f.slow = Math.max(f.slow, 1);
      events.push({ t: 'area', x: h.x, y: h.y, r, hot: s.duos.tormenta });
    } else if (base.kind === 'whip') {
      const reach = Math.min(base.range * far * s.reach, Math.hypot(foe.x - h.x, foe.y - h.y));
      const p = { x: h.x + Math.cos(angle) * reach, y: h.y + Math.sin(angle) * reach };
      for (const f of [...run.foes]) {
        if (!near(f, p, base.radius * s.reach + f.r)) continue;
        if (!FOES[f.id].boss) { f.x += Math.cos(angle) * base.push; f.y += Math.sin(angle) * base.push; }
        hurtFoe(run, f, dmg, s, events, { look, runes });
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
        hurtFoe(run, f, dmg * (s.duos.superconductor && f.slow > 0 ? 2 : 1), s, events, { look, runes });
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
    const k = run.deep ? RIFT.reach : 1;
    p.x += p.vx * dt * k;
    p.y += p.vy * dt * k;
    p.life -= dt;
    if (p.pull) {
      p.beat = (p.beat || 0) - dt;
      const bite = p.beat <= 0;
      if (bite) p.beat = 0.35;
      for (const f of [...run.foes]) {
        const d = Math.hypot(p.x - f.x, p.y - f.y) || 1;
        if (d > p.pull + f.r || f.hp <= 0) continue;
        if (!FOES[f.id].boss && d > 6) { f.x += ((p.x - f.x) / d) * 78 * dt; f.y += ((p.y - f.y) / d) * 78 * dt; }
        if (bite) hurtFoe(run, f, p.dmg, s, events, { look: p.look, runes: p.runes });
      }
      if (p.life <= 0 && s.duos.implosion) explode(run, p.x, p.y, p.pull, p.dmg * 5, s, events, 'agujero', p.runes);
      return;
    }
    for (const f of [...run.foes]) {
      if (f.hp <= 0 || f.ghost || p.life <= 0 || !near(f, p, f.r + p.r) || p.hit.includes(f.key)) continue;
      p.hit.push(f.key);
      if (p.slow) f.slow = p.slow;
      if (s.level.impacto > 1 && !FOES[f.id].boss) { const v = Math.hypot(p.vx, p.vy) || 1; f.x += (p.vx / v) * 9; f.y += (p.vy / v) * 9; }
      if (p.blast) explode(run, p.x, p.y, p.blast, p.dmg, s, events, p.look, p.runes);
      else hurtFoe(run, f, p.dmg, s, events, { look: p.look, burn: p.burn, gold: p.gold, runes: p.runes });
      if (p.bounce > 0) { // salta al siguiente que no haya tocado
        const other = closest(run.foes, p, 120, p.hit);
        p.bounce -= 1;
        if (s.duos.pinball) p.dmg *= 1.15;
        if (!other) { p.life = 0; break; }
        const a = Math.atan2(other.y - p.y, other.x - p.x);
        const v = Math.hypot(p.vx, p.vy);
        Object.assign(p, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7, full: 0.7 });
        break;
      }
      if (p.hit.length > p.pierce) p.life = 0;
    }
  }

  function dart(run, foe, angle, speed, dmg) {
    run.darts.push({ x: foe.x, y: foe.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 3.2, dmg });
  }

  const LEAP = 1; // segundos que un Caballo negro pasa en el aire
  function startGag(run, events) {
    run.gagAt = 0;
    const id = pick(run, Object.keys(GAGS));
    run.gag = { id, time: GAGS[id].time, next: 0.4 };
    const p = id === 'gallina' && spotNear(run, 130, 180, 12);
    if (p) spawn(run, 'gallina', p);
    events.push({ t: 'gag', id });
  }
  function playGag(run, s, dt, events) {
    const g = run.gag;
    g.time -= dt;
    g.next -= dt;
    if (g.id === 'patos' && g.next <= 0) {
      g.next = 0.32;
      const close = run.foes.filter((f) => f.hp > 0 && near(f, run.hero, run.deep ? 380 : 230));
      const p = close.length ? pick(run, close) : spotNear(run, 40, 180, 4);
      const hit = run.weapons.reduce((n, w) => n + damage(w, s), 0) / Math.max(1, run.weapons.length);
      if (p) { const [x, y] = [p.x, p.y]; explode(run, x, y, 36, hit * 1.6, s, events, 'pato', []); events.push({ t: 'duck', x, y }); }
    }
    if (g.time > 0) return;
    if (g.id === 'gallina') { const hen = run.foes.find((f) => f.id === 'gallina'); if (hen) { events.push({ t: 'escape', x: hen.x, y: hen.y }); run.foes = run.foes.filter((f) => f !== hen); } }
    run.gag = null;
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
    if (d > (run.deep ? 640 : 460) && base.move !== 'flee') { // el mundo no tiene fin, pero nadie se queda atrás: reaparece por delante
      let p = null;
      for (let i = 0; i < 6; i++) { p = spotNear(run, run.deep ? 320 : 230, run.deep ? 460 : 300, f.r) || p; if (p && (p.x - h.x) * (h.mx || 0) + (p.y - h.y) * (h.my || 0) >= 0) break; }
      if (p) { [f.x, f.y] = [p.x, p.y]; f.air = 0; f.rush = 0; return; }
    }
    let speed = base.speed * (run.deep ? RIFT.foe : 1) * (f.child ? 1.25 : 1) * (1 + run.wave * 0.012) * (f.slow > 0 ? (base.boss ? 0.8 : 0.5) : 1) * (f.elite ? ELITES[f.elite].speed : 1);
    if (f.burn > 0) {
      f.burn -= dt;
      f.tick -= dt;
      if (f.tick <= 0) { f.tick = 0.5; hurtFoe(run, f, f.heat, s, events, { sub: true, look: 'soplete' }); if (f.hp <= 0) return; }
    }
    if (run.gag?.id === 'baile' && !base.boss) { f.rush = 0; f.air = 0; return; }
    if (run.gag?.id === 'gigantes') speed *= 0.75;
    let [mx, my] = [dx / d, dy / d];
    if (base.move === 'flee') { // corre en zigzag y se cansa cada tanto
      const zig = Math.sin(run.clock * 5 + f.key) * 0.9;
      [mx, my] = d < 210 ? [-mx - my * zig, -my + mx * zig] : [-my * f.side, mx * f.side];
      if (run.clock % 3 < 0.9) speed *= 0.35;
    }

    if (base.move === 'shoot') {
      if (d < 95) { mx = -mx; my = -my; } else if (d < 135) { [mx, my] = [-my * f.side, mx * f.side]; }
      if (f.cd <= 0 && d < 200) { dart(run, f, Math.atan2(dy, dx), 95, base.dmg); f.cd = 2.4; }
    }
    if (base.move === 'ghost' && f.cd <= 0) { f.ghost = !f.ghost; f.cd = f.ghost ? 1.4 : 2.4; }
    if (base.move === 'heal') {
      if (d < 120) { mx = -mx; my = -my; } else if (d < 170) { [mx, my] = [-my * f.side, mx * f.side]; }
      if (f.cd <= 0) {
        f.cd = 2.6;
        for (const o of run.foes) if (o !== f && o.hp > 0 && near(o, f, 95)) o.hp = Math.min(o.max, o.hp + Math.round(o.max * (FOES[o.id].boss ? 0.02 : 0.15)));
        events.push({ t: 'mend', x: f.x, y: f.y, r: 95 });
      }
    }
    if (base.move === 'leap') {
      if (f.air > 0) { // en el aire: cae justo donde estabas al saltar
        const k = Math.min(1, dt / f.air);
        f.x += (f.tx - f.x) * k;
        f.y += (f.ty - f.y) * k;
        f.air -= dt;
        if (f.air <= 0) {
          collide(run.map, f, f.r);
          events.push({ t: 'slam', x: f.x, y: f.y, r: 30 });
          if (near(f, h, 30) && !aloft(h)) hurtHero(run, base.dmg, s, events);
          f.bite = 0.5;
        }
        return;
      }
      if (f.cd <= 0 && d < 190) { f.air = LEAP; f.tx = h.x; f.ty = h.y; f.cd = 2.8; return; }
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
          for (let i = 0; i < (angry ? 5 : 3); i++) { const p = spotNear(run, 120, 190, 8); if (p) spawn(run, base.calls || 'bug', p); }
        } else { f.rush = 1.3; [f.dx, f.dy] = [dx / d, dy / d]; }
        f.cd = base.boss ? (angry ? 1.5 : 2.2) : 3.2;
      }
    }
    f.x += mx * speed * dt;
    f.y += my * speed * dt;
    // Los fantasmas atraviesan los bloques; si te subes a un techo, la horda trepa.
    if (base.move !== 'ghost' && !(run.deep && h.roof) && collide(run.map, f, f.r) && f.rush <= 0) { // rodea el bloque en vez de quedarse pegado
      f.x += -my * f.side * speed * dt;
      f.y += mx * f.side * speed * dt;
      if (rnd(run) < dt * 0.4) f.side *= -1;
    }
    if (base.dmg && f.bite <= 0 && !f.ghost && !aloft(h, f.r + 12) && near(f, h, f.r + 7)) {
      if (s.thorns && h.safe <= 0) hurtFoe(run, f, base.dmg * toughness(run.wave) ** 0.5 * s.thorns, s, events, { sub: true, look: 'cable' });
      hurtHero(run, base.dmg, s, events);
      f.bite = 0.8;
    }
  }

  function step(run, input, dt) {
    const events = [];
    if (run.phase === 'chess') { // la pelea se congela mientras piensas
      run.chess.time -= dt;
      if (run.chess.time <= 0) loseDuel(run, events);
      return events;
    }
    if (run.phase !== 'wave') return events;
    const s = stats(run);
    const h = run.hero;
    run.clock += dt;
    h.max = s.max;
    h.safe = Math.max(0, h.safe - dt);
    h.ward = Math.max(0, (h.ward || 0) - dt);
    if (s.regen) heal(run, s.regen * dt);
    if (run.riftAt && run.clock >= run.riftAt) {
      openRift(run, events);
      return events;
    }
    if (run.chessAt?.length && run.clock >= run.chessAt[0]) {
      run.chessAt.shift();
      openDuel(run, s, events);
      return events;
    }

    const len = Math.hypot(input.x, input.y);
    h.moving = len > 0.1;
    if (h.moving) {
      [h.mx, h.my] = [input.x, input.y];
      if (!run.deep) {
        h.x += (input.x / Math.max(1, len)) * s.speed * dt;
        h.y += (input.y / Math.max(1, len)) * s.speed * dt;
        collide(run.map, h, 7);
      }
      if (Math.abs(input.x) > 0.1) h.dir = input.x < 0 ? -1 : 1;
    }

    if (run.deep) {
      moveDeep(run, input, s, dt, events);
      useGear(run, input, s, dt, events);
      useAltars(run, dt, events);
    }

    explore(run);
    if (run.gagAt && run.clock >= run.gagAt) startGag(run, events);
    if (run.gag) playGag(run, s, dt, events);

    // Llegada de enemigos
    const boss = isBossWave(run.wave);
    run.spawnIn -= dt;
    if (run.spawnIn <= 0 && run.foes.length < (run.deep ? 150 : 120)) {
      const kinds = Object.entries(FOES).filter(([, f]) => f.from && f.from <= run.wave).map(([id, f]) => [id, f.weight]);
      const count = Math.round((boss ? lapOf(run.wave) : 1 + Math.floor((run.wave + 1) / 3) + Math.floor(rnd(run) * 2)) * (run.deep ? RIFT.crowd : 1));
      const eliteOdds = clamp((run.wave - 3) * 0.022, 0, 0.4);
      for (let i = 0; i < count; i++) {
        const p = run.deep ? spotNear(run, 300, 460, 10) : spotNear(run, 215, 290, 10);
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
      w.cd -= dt * tempo(w, s);
      if (w.cd > 0) return;
      const echo = 0.2 * rune(runesOf(w), 'eco', s) + s.echo;
      w.cd = !fire(run, i, s, events) ? 0.05 : echo && rnd(run) < echo ? Math.min(0.12, WEAPONS[w.id].cd) : WEAPONS[w.id].cd;
    });
    for (const t of run.turrets) {
      t.life -= dt;
      t.cd -= dt * s.haste;
      if (t.cd > 0) continue;
      const foe = closest(run.foes, t, t.range);
      if (!foe) continue;
      const a = Math.atan2(foe.y - t.y, foe.x - t.x);
      const beam = s.duos.centinela;
      run.shots.push({ x: t.x, y: t.y - 6, vx: Math.cos(a) * (beam ? 420 : 260), vy: Math.sin(a) * (beam ? 420 : 260), life: 0.7, full: 0.7, dmg: t.dmg, runes: t.runes, look: beam ? 'laser' : 'torreta', pierce: beam ? 99 : 0, blast: 0, slow: 0, burn: 0, pull: 0, r: 4, hit: [] });
      t.a = a;
      t.cd = s.duos.fortaleza ? 0.38 : 0.6;
    }
    run.turrets = run.turrets.filter((t) => t.life > 0);
    for (const m of run.mines) {
      m.life -= dt;
      m.arm -= dt;
      if (m.arm > 0 || !run.foes.some((f) => f.hp > 0 && near(f, m, f.r + 10))) continue;
      m.life = 0;
      explode(run, m.x, m.y, m.blast * s.reach * (s.duos.bombardeo ? 1.3 : 1), m.dmg, s, events, 'mina', m.runes);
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
      if (!(run.deep && h.roof) && inBlock(run.map, p.x, p.y)) p.life = 0; // los bloques sirven para cubrirse
      else if (near(p, h, 8) && !aloft(h)) { hurtHero(run, p.dmg, s, events); p.life = 0; }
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

    if (run.clothes) run.clothes = run.clothes.filter((c) => {
      const d = Math.hypot(h.x - c.x, h.y - c.y);
      if (d < 13) { takeWear(run, c, events); return false; }
      if (d < Math.max(60, s.pickup) || c.pulled) { c.pulled = true; c.x += ((h.x - c.x) / d) * 260 * dt; c.y += ((h.y - c.y) / d) * 260 * dt; }
      return true;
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
    for (const c of run.clothes || []) takeWear(run, c, events);
    run.clothes = [];
    run.gag = null;
    run.done = run.wave;
    if (!run.hurt && run.wave > 2) run.clean = (run.clean || 0) + 1;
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
    if (run.deep) { // se vuelve al mapa de siempre
      Object.assign(run, { map: run.home.map, deep: false, altars: [], drops: [], gear: { gun: null, time: {} } });
      Object.assign(run.hero, { roof: false, jet: false });
      Object.assign(run.hero, { x: run.home.x, y: run.home.y, z: 0, vz: 0 });
      run.home = null;
    }
    run.phase = 'shop';
    tell(run, 'onWave');
    run.rerolls = 0;
    run.gifts = gifts(run);
    stock(run);
    events.push({ t: 'shop' });
  }

  // Tres mejoras distintas. Después de un jefe, ninguna es común.
  function gifts(run) {
    const list = [];
    const odds = Object.entries(UPGRADE_ODDS).filter(([r]) => !isBossWave(run.wave) || r !== 'comun');
    while (list.length < 3) {
      const free = Object.keys(UPGRADES).filter((id) => !list.includes(id) && (run.ups?.[id] || 0) < UPGRADES[id].max);
      if (!free.length) break;
      const rarity = weighted(run, odds);
      const same = free.filter((id) => UPGRADES[id].rarity === rarity);
      list.push(pick(run, same.length ? same : free));
    }
    return list;
  }

  function choose(run, i) {
    const id = run.phase === 'shop' && run.gifts?.[i];
    if (!id) return { error: 'Esa mejora ya no está.' };
    run.ups = { ...run.ups, [id]: (run.ups?.[id] || 0) + 1 };
    run.gifts = null;
    return { id };
  }

  // ---------- Tienda ----------
  function stock(run) {
    const offers = [];
    const taken = run.jokers.map((j) => j.id);
    for (let i = 0; i < 2; i++) {
      // A veces ofrece un arma que ya tienes, para poder fusionar, o una que combine con ella.
      const mine = run.weapons.length ? pick(run, run.weapons).id : null;
      const luck = rnd(run);
      const kin = Object.keys(WEAPONS).filter((id) => mine && id !== mine && (WEAPONS[id].tags.some((t) => WEAPONS[mine].tags.includes(t)) || Object.values(DUOS).some((d) => d.pair.includes(id) && d.pair.includes(mine))));
      const card = newWeapon(run, mine && luck < 0.3 ? mine : mine && luck < 0.65 ? pick(run, kin) : pick(run, Object.keys(WEAPONS)));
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
    // Runa o retoque. Después de un jefe siempre hay una runa.
    if (rnd(run) < 0.6 || (isBossWave(run.wave) && !run.rerolls)) { const id = pick(run, Object.keys(RUNES)); offers.push({ type: 'rune', id, price: RUNES[id].price + Math.floor(run.wave * 0.4) }); } else { const id = pick(run, Object.keys(TWEAKS)); offers.push({ type: 'tweak', id, price: TWEAKS[id].price }); }
    const { off } = stats(run);
    for (const o of offers) o.price = Math.max(1, Math.round(o.price * (1 - off)));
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

  // ¿La oferta se pone sobre un arma? ¿Y se puede poner en esta?
  const needsTarget = (o) => o.type === 'rune' || (o.type === 'tweak' && !!TWEAKS[o.id].target);
  function targetError(run, o, w) {
    if (o.type !== 'rune') return tweakError(run, o.id, w);
    if (!w) return 'Elige un arma.';
    return runesOf(w).includes(o.id) ? 'Esa arma ya tiene ese sello.' : null;
  }
  // Graba la runa; si no queda espacio, borra la más antigua.
  const engrave = (w, id) => { w.runes = [...runesOf(w).filter((r) => r !== id), id].slice(-sockets(w)); };

  function buy(run, index, target) {
    const o = run.offers[index];
    if (!o || (run.phase !== 'shop' && run.phase !== 'pick')) return { error: 'Eso ya no está.' };
    if (run.coins < o.price) return { error: `Te faltan ${o.price - run.coins} monedas.` };
    if (o.type === 'weapon') {
      if (run.weapons.length >= SLOTS) return { error: 'Llevas 6 armas. Vende o fusiona una.' };
      run.weapons.push(o.card);
    } else if (o.type === 'joker') {
      if (run.jokers.length >= jokerSlots(run)) return { error: `Llevas ${jokerSlots(run)} comodines. Vende uno.` };
      run.jokers.push({ id: o.id, n: 0, price: o.price });
    } else {
      const w = run.weapons[target];
      const error = targetError(run, o, w);
      if (error) return { error };
      if (o.type === 'rune') engrave(w, o.id);
      else if (o.id === 'sube') w.rank += 1;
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
    const own = runesOf(run.weapons[i]);
    for (const id of [...runesOf(run.weapons[other]), ...own]) engrave(run.weapons[i], id); // las suyas quedan primero en la fila para conservarse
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
    run.gifts = null;
    startWave(run);
    return {};
  }

  // Oleadas superadas y puntos que se convierten en monedas para la máquina.
  const cleared = (run) => (run.phase === 'shop' ? run.wave : Math.max(0, run.wave - 1));
  const score = (run) => cleared(run) * 50 + Math.floor(run.kills / 5);

  // Cambia lo que lleva puesto en plena partida.
  const dress = (run, ids) => { run.wear = [...ids]; run.hero.max = stats(run).max; run.hero.hp = Math.min(run.hero.hp, run.hero.max); };

  const api = {
    dress,
    SLOTS, MAX_JOKERS, RANKS, SUITS, FAMILIES, DUOS, ELITES, WEAPONS, HANDS, JOKERS, TWEAKS, FOES, MAPS,
    create, step, stats, hand, damage, weaponChips, buy, sell, sellPrice, fuse, partner, moveJoker, reroll, rerollPrice, tweakError, next, inBlock, isBossWave, mapOf, lapOf, cleared, score, startWave, ground, surface, HOP, GEAR, RIFT, ALTAR, RUNES, RESONANCE, UPGRADES, sockets, runesOf, tempo, jokerSlots, choose, needsTarget, targetError, chessMove, SLIP, MATE_MULT, LEAP, synergies, hold, orbs, closest, GAGS,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.Arena = api;
})();
